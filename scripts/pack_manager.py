#!/usr/bin/env python3
"""Manage domain packs."""

import argparse
import json
import shutil
import sys
from pathlib import Path

try:
    import tomllib
except ImportError:  # pragma: no cover
    tomllib = None

REPO_ROOT = Path(__file__).resolve().parents[1]
PACKS_DIR = REPO_ROOT / "packs"
MANIFEST_DIRNAME = ".packs"


class PackError(ValueError, FileNotFoundError):
    """Raised for unknown packs or unsafe paths."""


def _read_toml(path: Path) -> dict:
    if tomllib is None:
        # Minimal fallback for pack.toml (flat key = "value")
        data = {}
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            data[key.strip()] = val.strip().strip('"').strip("'")
        return data
    with path.open("rb") as f:
        return tomllib.load(f)


def _validate_pack_name(name) -> str:
    if not isinstance(name, str) or not name.strip():
        raise PackError(f"Invalid pack name: {name!r}")
    name = name.strip()
    if "/" in name or "\\" in name or ".." in name or name in (".", ".."):
        raise PackError(f"Unsafe pack name (path traversal): {name!r}")
    if not (PACKS_DIR / name).is_dir():
        raise PackError(f"Pack not found: {name}")
    if not (PACKS_DIR / name / "pack.toml").is_file():
        raise PackError(f"Pack missing pack.toml: {name}")
    return name


def read_pack_manifest(name: str) -> dict:
    name = _validate_pack_name(name)
    return _read_toml(PACKS_DIR / name / "pack.toml")


def list_packs():
    out = []
    if PACKS_DIR.exists():
        for d in sorted(PACKS_DIR.iterdir()):
            if d.is_dir() and (d / "pack.toml").is_file():
                out.append(d.name)
    return out


def _pack_wiki_files(name: str) -> list[Path]:
    wiki_src = PACKS_DIR / name / "wiki"
    files = []
    if wiki_src.exists():
        for f in wiki_src.rglob("*"):
            if f.is_file():
                files.append(f.relative_to(wiki_src))
    return files


def _manifest_path(target: Path) -> Path:
    return target / MANIFEST_DIRNAME


def _pack_manifest_file(target: Path, name: str) -> Path:
    return _manifest_path(target) / f"{name}.json"


def install_pack(name: str, target: Path, *, print_warning: bool = True):
    name = _validate_pack_name(name)
    src = PACKS_DIR / name
    target = Path(target)
    target.mkdir(parents=True, exist_ok=True)

    manifest = _read_toml(src / "pack.toml")
    warning = manifest.get("warning")
    if print_warning and warning:
        print(f"WARNING: {warning}", file=sys.stderr)

    installed_rel = []
    wiki_src = src / "wiki"
    if wiki_src.exists():
        for f in wiki_src.rglob("*"):
            if f.is_file():
                rel = f.relative_to(wiki_src)
                dest = target / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(f, dest)
                installed_rel.append(rel.as_posix())

    # Record installed file list for scoped removal.
    mdir = _manifest_path(target)
    mdir.mkdir(parents=True, exist_ok=True)
    _pack_manifest_file(target, name).write_text(
        json.dumps({"pack": name, "files": installed_rel}, indent=2),
        encoding="utf-8",
    )

    return {
        "installed": name,
        "target": str(target),
        "files": installed_rel,
        "warning": warning,
    }


def _remove_files(target: Path, rel_files: list[str]) -> list[str]:
    removed = []
    for rel in rel_files:
        # Guard against traversal in stored manifests.
        if ".." in Path(rel).parts or Path(rel).is_absolute():
            continue
        p = target / rel
        if p.is_file():
            p.unlink()
            removed.append(rel)
        # Remove empty parents up to target.
        parent = p.parent
        while parent != target and parent.exists():
            try:
                next(parent.iterdir())
                break
            except StopIteration:
                parent.rmdir()
                parent = parent.parent
    return removed


def remove_pack(name, target=None):
    # Support flexible argument order: (name, target) or (target, name) or (target).
    if target is None:
        # Assume first arg is target path; remove all installed packs found in manifests.
        target = Path(name)
        name = None
    else:
        # Determine which is the pack name vs target path.
        if isinstance(name, Path) and not isinstance(target, Path):
            # name=target, target=name
            name, target = target, name
        target = Path(target)

    target.mkdir(parents=True, exist_ok=True)

    if name is None:
        # Remove every pack recorded in target/.packs
        mdir = _manifest_path(target)
        removed_all = {}
        if mdir.exists():
            for mf in sorted(mdir.glob("*.json")):
                try:
                    data = json.loads(mf.read_text(encoding="utf-8"))
                except Exception:
                    continue
                pname = data.get("pack") or mf.stem
                try:
                    _validate_pack_name(pname)
                except PackError:
                    # Still remove manifest entry but skip unknown.
                    pass
                removed = _remove_files(target, data.get("files", []))
                removed_all[pname] = removed
                mf.unlink(missing_ok=True)
        # Clean manifest dir if empty.
        try:
            if _manifest_path(target).exists() and not any(_manifest_path(target).iterdir()):
                _manifest_path(target).rmdir()
        except Exception:
            pass
        return {"removed": "all", "target": str(target), "files": removed_all}

    # Single pack removal.
    name = _validate_pack_name(name)

    mfile = _pack_manifest_file(target, name)
    rel_files = []
    if mfile.exists():
        try:
            data = json.loads(mfile.read_text(encoding="utf-8"))
            rel_files = data.get("files", [])
        except Exception:
            rel_files = []
    else:
        # Fallback: use current pack wiki file list.
        rel_files = [p.as_posix() for p in _pack_wiki_files(name)]

    removed = _remove_files(target, rel_files)
    mfile.unlink(missing_ok=True)
    try:
        if _manifest_path(target).exists() and not any(_manifest_path(target).iterdir()):
            _manifest_path(target).rmdir()
    except Exception:
        pass

    return {"removed": name, "target": str(target), "files": removed}


def main():
    parser = argparse.ArgumentParser(description="Pack manager")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    ins = sub.add_parser("install")
    ins.add_argument("name")
    ins.add_argument("--target", default="wiki")
    rem = sub.add_parser("remove")
    rem.add_argument("name")
    rem.add_argument("--target", default="wiki")
    args = parser.parse_args()

    if args.cmd == "list":
        print(json.dumps({"packs": list_packs()}))
    elif args.cmd == "install":
        target = Path(args.target)
        if not target.is_absolute():
            target = REPO_ROOT / target
        result = install_pack(args.name, target)
        print(json.dumps(result))
    elif args.cmd == "remove":
        target = Path(args.target)
        if not target.is_absolute():
            target = REPO_ROOT / target
        result = remove_pack(args.name, target)
        print(json.dumps(result))


if __name__ == "__main__":
    main()
