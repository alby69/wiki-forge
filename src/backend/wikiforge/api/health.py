"""
src/backend/wikiforge/api/health.py

Unified Knowledge Base Health & Metrics Engine for Wiki-Forge.
Aggregates metrics from okf_stats, shacl_validator, ke_maturity, cq_runner,
calculates L1-L4 Maturity Level, generates Next Best Actions, writes
.wiki-forge/health/STATUS.md and appends historical snapshots to
.wiki-forge/health/metrics/history.jsonl.
"""

import json
import os
import re
import time
import hashlib
from pathlib import Path
from typing import Any, Dict, List, Optional

from src.backend.wikiforge.state_root import (
    HEALTH_EVAL_REPORT,
    HEALTH_HISTORY,
    HEALTH_STATUS,
    canonical_path,
)
from src.backend.wikiforge.semantics.shacl_validator import validate_shacl
from src.backend.wikiforge.semantics.markdown_parser import parse_markdown_file
from src.backend.wikiforge.ingest.quality_report import read_report
from rdflib import Graph

try:
    from scripts.ke_maturity import assess_ke_maturity
except ImportError:
    assess_ke_maturity = None


# A0 — labels actually emitted by scripts/cq_validator.py. The old parser only
# looked for "❌ Unanswered" / "[FAILED]" and could report cq_gaps = 0 with real
# knowledge gaps, letting the L4 gate pass falsely.
_CQ_SUMMARY_RE = re.compile(r"uncovered\s*\(knowledge gaps\)[^0-9]{0,16}(\d+)", re.IGNORECASE)
_CQ_SUMMARY_LINE_RE = re.compile(r"uncovered\s*\(knowledge gaps\).*:", re.IGNORECASE)
_CQ_GAP_MARKERS = (
    "scoperte (knowledge gap)",
    "uncovered (knowledge gaps)",
    "unanswered",
    "[failed]",
    "uncovered",
)


def count_cq_gaps(report_text: str) -> int:
    """Count unanswered competency questions in a CQ validation report.

    The validator summary (`- ❌ **Uncovered (Knowledge Gaps)**: N`) is
    authoritative. Without it, each detailed status line carrying a known gap
    label counts once. Matching is case-insensitive and emoji-independent, so
    cosmetic changes to the report cannot silently disable the L4 gate.
    """
    lines = report_text.splitlines()

    for line in lines:
        match = _CQ_SUMMARY_RE.search(line)
        if match:
            return int(match.group(1))

    count = 0
    for line in lines:
        if _CQ_SUMMARY_LINE_RE.search(line):
            continue  # summary without a parseable number, not a finding
        lowered = line.lower()
        if any(marker in lowered for marker in _CQ_GAP_MARKERS):
            count += 1
    return count


def count_contradictions(all_notes: Any) -> int:
    notes = all_notes.values() if isinstance(all_notes, dict) else all_notes
    supports_by_note: Dict[str, set[str]] = {}
    contradicts_by_note: Dict[str, set[str]] = {}
    for note in notes:
        note_id = note.get("id", "")
        content = str(note.get("content", ""))
        supports: set[str] = set()
        contradicts: set[str] = set()
        for predicate, bucket in (("supports", supports), ("contradicts", contradicts)):
            for match in re.findall(rf"\[\[{predicate}::([^\]]+)\]\]", content, re.IGNORECASE):
                target = match.split("|")[0].strip().lower()
                if target:
                    bucket.add(target)
        normalized = str(note_id).lower()
        supports_by_note[normalized] = supports
        contradicts_by_note[normalized] = contradicts

    contradictions: set[tuple[str, str]] = set()
    for note_id, targets in contradicts_by_note.items():
        for target in targets:
            if target in supports_by_note.get(note_id, set()) or note_id in supports_by_note.get(target, set()):
                contradictions.add(tuple(sorted((note_id, target))))
    return len(contradictions)


def count_source_drift(all_notes: Any, repo_root: Path) -> int:
    notes = all_notes.values() if isinstance(all_notes, dict) else all_notes
    drifted_notes = 0
    for note in notes:
        sources = note.get("frontmatter", {}).get("sources") or []
        if isinstance(sources, dict):
            sources = [sources]
        has_drift = False
        for source in sources:
            if not isinstance(source, dict):
                continue
            resource = str(source.get("resource") or source.get("id") or "").strip()
            expected = str(source.get("sha256") or "").strip()
            if not resource or not expected:
                continue
            candidates = [
                repo_root / resource,
                repo_root / "raw" / resource,
                repo_root / "wiki" / resource,
            ]
            source_file = next((candidate for candidate in candidates if candidate.is_file()), None)
            if source_file is None:
                continue
            actual = hashlib.sha256(source_file.read_bytes()).hexdigest()
            if actual.lower() != expected.lower():
                has_drift = True
                break
        if has_drift:
            drifted_notes += 1
    return drifted_notes


def read_retrieval_eval(repo_root: Path) -> Dict[str, Any]:
    """Summarize the latest retrieval evaluation for the Health Score.

    A missing report is normal (the runner has not been executed yet); a
    malformed one is surfaced as unavailable rather than crashing health.
    """
    path = canonical_path(repo_root, HEALTH_EVAL_REPORT)
    if not path.is_file():
        return {"available": False, "passed": False, "path": HEALTH_EVAL_REPORT}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {"available": False, "passed": False, "path": HEALTH_EVAL_REPORT}
    if not isinstance(data, dict):
        return {"available": False, "passed": False, "path": HEALTH_EVAL_REPORT}

    raw_metrics = data.get("metrics", {})
    metrics = raw_metrics if isinstance(raw_metrics, dict) else {}
    hybrid = metrics.get("hybrid", {})
    hybrid = hybrid if isinstance(hybrid, dict) else {}
    effective_metrics = dict(hybrid)
    for key in ("recall@5", "mrr", "citation_precision", "correct_abstention_rate"):
        if key not in effective_metrics and key in metrics:
            effective_metrics[key] = metrics[key]
    summary: Dict[str, Any] = {
        "available": True,
        "passed": bool(data.get("passed", False)),
        "margin_ok": bool(data.get("margin_ok", False)),
        "question_count": int(data.get("question_count", 0)),
        "generated_at": str(data.get("generated_at", "")),
        "path": HEALTH_EVAL_REPORT,
    }
    for key in ("recall@5", "mrr", "citation_precision", "correct_abstention_rate"):
        try:
            summary[key] = round(float(effective_metrics.get(key, 0.0)), 4)
        except (TypeError, ValueError):
            summary[key] = 0.0
    return summary


def compute_health_metrics(repo_root: Path, wiki_dir: Optional[Path] = None) -> Dict[str, Any]:
    if wiki_dir is None:
        wiki_dir = repo_root / "wiki"

    raw_dir = repo_root / "raw"
    status_md_path = canonical_path(repo_root, HEALTH_STATUS)
    history_file = canonical_path(repo_root, HEALTH_HISTORY)
    status_md_path.parent.mkdir(parents=True, exist_ok=True)
    history_file.parent.mkdir(parents=True, exist_ok=True)

    # 1. Pipeline counts
    raw_pending = 0
    if raw_dir.exists():
        for p in raw_dir.rglob("*.md"):
            if "_COMPILED" not in p.name:
                raw_pending += 1

    wiki_articles = 0
    all_notes = []
    known_ids = set()
    verified_stable_count = 0
    stable_count = 0
    notes_with_fm = 0

    if wiki_dir.exists():
        for p in wiki_dir.rglob("*.md"):
            if p.name in ("index.md", "log.md") or "versions" in p.parts:
                continue
            wiki_articles += 1
            try:
                content = p.read_text(encoding="utf-8")
                parsed = parse_markdown_file(p)
                parsed_dict = {
                    "id": parsed.note_id,
                    "title": parsed.title,
                    "frontmatter": parsed.frontmatter,
                    "content": content,
                    "outbound_links": [link.target_id for link in parsed.links]
                }
                all_notes.append(parsed_dict)
                known_ids.add(parsed.note_id.lower())
                known_ids.add(parsed.title.lower())
                stem = p.stem.lower()
                known_ids.add(stem)

                fm = parsed.frontmatter
                if fm:
                    notes_with_fm += 1

                st = fm.get("status")
                if st == "stable":
                    stable_count += 1
                    v = fm.get("verified", [])
                    if isinstance(v, str):
                        v = [v]
                    if any("human:" in str(x) or (isinstance(x, dict) and "human:" in str(x.get("by", ""))) for x in (v or [])):
                        verified_stable_count += 1
            except Exception:
                continue

    # 2. Orphans & Broken links
    orphans = 0
    broken_links = 0
    if all_notes:
        backlink_counts = {n["id"]: 0 for n in all_notes}
        for n in all_notes:
            for target in n.get("outbound_links", []):
                t_clean = target.lower().strip()
                if t_clean in backlink_counts:
                    backlink_counts[t_clean] += 1
                if t_clean and t_clean not in known_ids and t_clean != "index":
                    broken_links += 1

        for n in all_notes:
            if backlink_counts.get(n["id"], 0) == 0:
                orphans += 1

    orphan_ratio = round(orphans / wiki_articles, 3) if wiki_articles > 0 else 0.0

    # 3. SHACL violations
    shacl_violations = 0
    ttl_path = repo_root / "knowledge_graph.ttl"
    if not ttl_path.exists():
        ttl_path = repo_root / "output" / "wiki_export.ttl"
    shapes_path = repo_root / "src" / "backend" / "wikiforge" / "config" / "shapes.ttl"

    if ttl_path.exists() and shapes_path.exists():
        try:
            g = Graph()
            g.parse(str(ttl_path), format="turtle")
            res = validate_shacl(g, str(shapes_path))
            shacl_violations = len(res.get("violations", []))
        except Exception:
            shacl_violations = 0

    # 4. Competency Questions gaps
    cq_gaps = 0
    cq_file = wiki_dir / "competency_questions.md"
    cq_report = repo_root / "output" / "cq_validation_report.md"
    if cq_report.exists():
        try:
            rep_text = cq_report.read_text(encoding="utf-8")
            cq_gaps = count_cq_gaps(rep_text)
        except Exception:
            cq_gaps = 0
    elif cq_file.exists():
        try:
            cq_text = cq_file.read_text(encoding="utf-8")
            cq_gaps = len([line for line in cq_text.splitlines() if line.strip().startswith("- Q") or line.strip().startswith("1.") or line.strip().startswith("2.")])
        except Exception:
            cq_gaps = 0

    # 5. Retrieval evaluation (Phase 94)
    retrieval_eval = read_retrieval_eval(repo_root)
    ingestion_report = read_report(repo_root)
    ingestion_summary = ingestion_report["summary"]
    ingestion_losses = int(ingestion_summary.get("losses", 0) or 0)
    ingestion_warnings = int(ingestion_summary.get("warnings", 0) or 0)
    ingestion_duplicates = int(ingestion_summary.get("duplicates", 0) or 0)

    contradictions = count_contradictions(all_notes)
    source_drift_notes = count_source_drift(all_notes, repo_root)
    notes = all_notes.values() if isinstance(all_notes, dict) else all_notes
    needs_review_notes = sum(
        1
        for note in notes
        if str(note.get("frontmatter", {}).get("status", "")).lower() == "needs_review"
    )

    # 6. KE Maturity Score (0-100)
    ke_maturity_score = 0.0
    overall_stage = "L1 - Seeded"
    if assess_ke_maturity:
        try:
            mat_res = assess_ke_maturity(repo_root, wiki_dir)
            overall_stage = mat_res.get("overall_stage", "L1")
            avg_lvl = mat_res.get("average_level", 1.0)
            ke_maturity_score = round((avg_lvl / 4.0) * 100, 1)
        except Exception:
            ke_maturity_score = 50.0

    # Determine Maturity Level L1-L4
    maturity_level = "L1"
    maturity_label = "L1 - Seeded"

    if wiki_articles > 0 and notes_with_fm > 0:
        maturity_level = "L1"
        maturity_label = "L1 - Seeded"

    if wiki_articles > 0 and shacl_violations == 0 and broken_links == 0:
        maturity_level = "L2"
        maturity_label = "L2 - Structured"

    if maturity_level in ("L2", "L3") and orphan_ratio < 0.05 and ke_maturity_score >= 60.0:
        maturity_level = "L3"
        maturity_label = "L3 - Connected"

    if (
        maturity_level in ("L3", "L4")
        and cq_gaps == 0
        and (stable_count == 0 or verified_stable_count == stable_count)
        and contradictions == 0
        and source_drift_notes == 0
        and ingestion_losses == 0
    ):
        maturity_level = "L4"
        maturity_label = "L4 - Trusted"

    # Overall Health Score 0-100
    health_score = 100.0
    if shacl_violations > 0:
        health_score -= min(30, shacl_violations * 10)
    if broken_links > 0:
        health_score -= min(20, broken_links * 5)
    if orphan_ratio > 0.1:
        health_score -= 15
    if cq_gaps > 0:
        health_score -= min(15, cq_gaps * 5)
    if raw_pending > 0:
        health_score -= min(10, raw_pending * 2)
    if retrieval_eval["available"] and not retrieval_eval["passed"]:
        health_score -= 5
    if contradictions > 0:
        health_score -= min(10, contradictions * 5)
    if source_drift_notes > 0:
        health_score -= min(15, source_drift_notes * 5)
    if ingestion_losses > 0:
        health_score -= min(10, ingestion_losses * 2)

    health_score = max(0.0, round(health_score, 1))

    # Next Best Actions Engine
    next_best_actions = []

    if shacl_violations > 0:
        next_best_actions.append({
            "id": "ke.ontological-integrity",
            "title": "Validate and Fix SHACL Ontological Integrity",
            "description": f"Resolve {shacl_violations} SHACL shape violations in knowledge graph.",
            "severity": "high",
            "impact": "high",
            "effort": "low",
            "priority": 9.0,
        })

    if raw_pending > 0:
        next_best_actions.append({
            "id": "ke.compile",
            "title": "Compile Staged Raw Sources into Wiki Notes",
            "description": f"Process {raw_pending} pending files in raw/ into structured notes.",
            "severity": "medium",
            "impact": "high",
            "effort": "medium",
            "priority": 8.0,
        })

    if ingestion_losses > 0:
        next_best_actions.append({
            "id": "ingest.quality-review",
            "title": "Review ingestion quality warnings",
            "description": (
                f"Resolve {ingestion_losses} conversion losses "
                f"({ingestion_warnings} total warnings, {ingestion_duplicates} duplicates) "
                "from the latest ingestion report."
            ),
            "severity": "high",
            "impact": "high",
            "effort": "medium",
            "priority": 7.0,
        })

    if broken_links > 0 or orphan_ratio > 0.05:
        next_best_actions.append({
            "id": "user.weekly-check",
            "title": "Weekly KB Maintenance & Link Audit",
            "description": f"Fix {broken_links} broken links and address orphan ratio ({round(orphan_ratio*100, 1)}%).",
            "severity": "medium",
            "impact": "medium",
            "effort": "low",
            "priority": 7.5,
        })

    if cq_gaps > 0:
        next_best_actions.append({
            "id": "ke.validate-cq",
            "title": "Validate Competency Questions Coverage",
            "description": f"Evaluate and fill {cq_gaps} unanswered competency questions.",
            "severity": "medium",
            "impact": "medium",
            "effort": "medium",
            "priority": 6.5,
        })

    if contradictions > 0 or source_drift_notes > 0 or needs_review_notes > 0:
        next_best_actions.append({
            "id": "ke.weekly-staleness",
            "title": "Review contradictions, source drift and stale notes",
            "description": (
                f"Resolve {contradictions} contradictions, {source_drift_notes} drifted notes "
                f"and {needs_review_notes} notes needing review."
            ),
            "severity": "high",
            "impact": "high",
            "effort": "medium",
            "priority": 8.0,
        })

    if retrieval_eval["available"] and not retrieval_eval["passed"]:
        next_best_actions.append({
            "id": "retrieval.eval-regression",
            "title": "Fix Hybrid Retrieval Regression",
            "description": (
                f"Recall@5={retrieval_eval.get('recall@5')}, MRR={retrieval_eval.get('mrr')}; "
                "rerun `npm run eval:check`."
            ),
            "severity": "high",
            "impact": "high",
            "effort": "medium",
            "priority": 8.5,
        })

    if ke_maturity_score < 80.0:
        next_best_actions.append({
            "id": "ke.export-semantic",
            "title": "Export Enterprise Semantic RDF Graph",
            "description": "Generate W3C JSON-LD and Turtle exports for GraphRAG integration.",
            "severity": "low",
            "impact": "high",
            "effort": "low",
            "priority": 5.0,
        })

    next_best_actions.sort(key=lambda x: x["priority"], reverse=True)

    timestamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    payload = {
        "timestamp": timestamp,
        "health_score": health_score,
        "maturity_level": maturity_level,
        "maturity_label": maturity_label,
        "ke_maturity_score": ke_maturity_score,
        "retrieval_eval": retrieval_eval,
        "metrics": {
            "shacl_violations": shacl_violations,
            "cq_gaps": cq_gaps,
            "raw_pending": raw_pending,
            "wiki_articles": wiki_articles,
            "orphan_ratio": orphan_ratio,
            "orphans": orphans,
            "broken_links": broken_links,
            "stable_notes": stable_count,
            "verified_stable_notes": verified_stable_count,
            "contradictions": contradictions,
            "source_drift_notes": source_drift_notes,
            "needs_review_notes": needs_review_notes,
            "ingestion_report_available": ingestion_report["available"],
            "ingestion_warnings": ingestion_warnings,
            "ingestion_losses": ingestion_losses,
            "ingestion_duplicates": ingestion_duplicates,
            "retrieval_eval_available": retrieval_eval["available"],
            "retrieval_eval_passed": retrieval_eval["passed"],
        },
        "next_best_actions": next_best_actions,
    }

    # Write .wiki-forge/health/STATUS.md
    status_content = generate_status_markdown(payload)
    status_md_path.write_text(status_content, encoding="utf-8")

    # Append snapshot to .wiki-forge/health/metrics/history.jsonl
    with history_file.open("a", encoding="utf-8") as f:
        f.write(json.dumps(payload) + "\n")

    return payload


def generate_status_markdown(data: Dict[str, Any]) -> str:
    m = data["metrics"]
    actions = data["next_best_actions"]
    retrieval_eval = data.get("retrieval_eval") or {"available": False}
    if retrieval_eval.get("available"):
        eval_label = "PASS" if retrieval_eval.get("passed") else "FAIL"
        eval_row = (
            f"`{eval_label}` · recall@5 `{retrieval_eval.get('recall@5')}` · "
            f"MRR `{retrieval_eval.get('mrr')}` · citations `{retrieval_eval.get('citation_precision')}` · "
            f"non-so `{retrieval_eval.get('correct_abstention_rate')}`"
        )
    else:
        eval_row = "`not run` (`npm run eval:check`)"
    action_items = "\n".join([f"- **[{a['id']}]** {a['title']} — *{a['description']}*" for a in actions]) or "- None (Knowledge base fully healthy!)"

    return f"""# Wiki-Forge Knowledge Base Status & Health Summary

**Updated**: `{data['timestamp']}`
**Health Score**: **{data['health_score']} / 100**
**Maturity Level**: **{data['maturity_label']}** (KE Score: {data['ke_maturity_score']}/100)

---

## 📊 Core Health Metrics
| Metric | Value | Threshold / Status |
|---|---|---|
| **Wiki Articles** | `{m['wiki_articles']}` | Total notes in `wiki/` |
| **Raw Pending Ingestion** | `{m['raw_pending']}` | Staged files in `raw/` |
| **SHACL Violations** | `{m['shacl_violations']}` | Target: `0` |
| **Competency Question Gaps** | `{m['cq_gaps']}` | Target: `0` |
| **Orphan Ratio** | `{round(m['orphan_ratio']*100, 1)}%` ({m['orphans']} notes) | Target: `< 5%` |
| **Broken Links** | `{m['broken_links']}` | Target: `0` |
| **Verified Stable Notes** | `{m['verified_stable_notes']} / {m['stable_notes']}` | Target: 100% human-verified |
| **Contradictions** | `{m['contradictions']}` | Target: `0` |
| **Source Drift Notes** | `{m['source_drift_notes']}` | Target: `0` |
| **Needs Review Notes** | `{m['needs_review_notes']}` | Review proposals only |
| **Ingestion Losses** | `{m['ingestion_losses']}` | Target: `0` |
| **Ingestion Warnings** | `{m['ingestion_warnings']}` | `{m['ingestion_duplicates']}` duplicates skipped |
| **Retrieval Eval** | {eval_row} | Target: hybrid > lexical baseline + fixed margin |

---

## 🎯 Next Best Actions
{action_items}

---
*Generated automatically by Wiki-Forge Health Engine. Agent directive: read this file or query `/api/v1/health` at session startup.*
"""
