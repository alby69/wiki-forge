import type { WikiNote, Backlink } from './wiki';
import {
  buildNoteLinkIndex,
  resolveLinkTargetFromIndex,
  type NoteLinkIndex,
} from './linkIndex';

export class MarkdownParser {
  /**
   * Extracts WikiLinks formatted as [[target]] or [[target|label]]
   *
   * Code spans/fences are stripped first: the docs show the syntax as
   * `` `[[wikilink]]` ``, and that example used to be counted as a real link
   * (and reported as a broken one by /audit).
   */
  public extractWikiLinks(content: string): string[] {
    const source = content
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`\n]*`/g, '');
    const wikiLinkRegex = /\[\[([^\]\|#]+)(?:#[^\]\|]+)?(?:\|[^\]]+)?\]\]/g;
    const links: string[] = [];
    let match: RegExpExecArray | null;

    while ((match = wikiLinkRegex.exec(source)) !== null) {
      const target = match[1].trim();
      if (target && !links.includes(target)) {
        links.push(target);
      }
    }

    return links;
  }

  /**
   * Extracts tags from content (#tag format and YAML frontmatter tags)
   */
  public extractTags(content: string, frontmatterTags?: string[]): string[] {
    const tagSet = new Set<string>(frontmatterTags || []);
    const inlineTagRegex = /(?:^|\s)#([a-zA-Z0-9_\-\/]+)/g;
    let match: RegExpExecArray | null;

    while ((match = inlineTagRegex.exec(content)) !== null) {
      const tag = match[1].trim();
      // Ignore GitHub-style line anchors used in citations (e.g. `#L454-L468`).
      if (tag && !/^[lL]\d+(-[lL]\d+)*$/.test(tag)) {
        tagSet.add(tag);
      }
    }

    return Array.from(tagSet);
  }

  /**
   * Simple YAML Frontmatter parser for Markdown strings
   */
  public parseFrontmatter(rawContent: string): {
    frontmatter: Record<string, unknown>;
    content: string;
    frontmatterRaw: string;
  } {
    const frontmatterRegex = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
    const match = frontmatterRegex.exec(rawContent);

    if (!match) {
      return { frontmatter: {}, content: rawContent, frontmatterRaw: '' };
    }

    const frontmatterRaw = match[0];
    const yamlBlock = match[1];
    const content = rawContent.slice(match[0].length);
    const frontmatter: Record<string, unknown> = {};
    const lines = yamlBlock.split('\n');

    const unquote = (value: string): string => {
      const trimmed = value.trim();
      if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) {
        return trimmed.slice(1, -1).replace(/''/g, "'");
      }
      if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
        return trimmed
          .slice(1, -1)
          .replace(/\\"/g, '"')
          .replace(/\\n/g, '\n')
          .replace(/\\\\/g, '\\');
      }
      return trimmed;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Only capture top-level mapping keys. Indented lines belong to nested
      // mappings/sequences (e.g. the `sources:` list) and would otherwise
      // clobber their parent's value — notably a source's `title:` overwriting
      // the note's real title.
      if (/^\s/.test(line) || line.trimStart().startsWith('-')) continue;

      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;

      const key = line.slice(0, colonIdx).trim();
      const value = line.slice(colonIdx + 1).trim();

      if (value.startsWith('[') && value.endsWith(']')) {
        frontmatter[key] = value
          .slice(1, -1)
          .split(',')
          .map(item => unquote(item))
          .filter(Boolean);
      } else if (value === '') {
        // Block-style list: `key:` followed by `- item` lines (indented by
        // convention in this repo, but PyYAML may emit them flush-left too).
        const items: string[] = [];
        for (let j = i + 1; j < lines.length; j++) {
          const item = lines[j].trim();
          if (!item.startsWith('- ')) break;
          const body = item.slice(2).trim();
          if (body) items.push(unquote(body));
        }
        frontmatter[key] = items;
      } else {
        frontmatter[key] = unquote(value);
      }
    }

    return { frontmatter, content, frontmatterRaw };
  }

  /**
   * Extracts the verification actors from an OKF v0.2 `verified` block.
   *
    * The spec allows several shapes (docs/standard/OKF_SPEC.md §4-§6):
   *   verified:
   *     - by: human:alby69
   *       at: 2026-09-02T12:30:00Z
   * or a flat scalar / inline array:
   *   verified: [human:alby69, process:compile]
   *
   * The trust tier keys off the actor string (`human:*` => human-reviewed),
   * so this returns the list of actors regardless of the concrete shape.
   * Because the frontmatter parser only keeps top-level keys, the nested
   * `- by:` entries would otherwise be invisible to the trust-tier logic.
   */
  public extractVerifiedActors(rawContent: string): string[] {
    const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---/.exec(rawContent);
    if (!fmMatch) return [];

    const lines = fmMatch[1].split('\n');
    const actors: string[] = [];
    let inVerified = false;
    let verifiedIndent = 0;

    for (const line of lines) {
      const indent = (line.match(/^\s*/)?.[0].length) ?? 0;
      const trimmed = line.trim();

      if (!inVerified && indent === 0 && /^verified\s*:/.test(trimmed)) {
        inVerified = true;
        verifiedIndent = indent;
        const inline = trimmed.slice(trimmed.indexOf(':') + 1).trim();
        if (inline.startsWith('[') && inline.endsWith(']')) {
          for (const item of inline.slice(1, -1).split(',')) {
            const actor = item.trim().replace(/^['"]|['"]$/g, '');
            if (actor) actors.push(actor);
          }
        } else if (inline) {
          actors.push(inline.replace(/^['"]|['"]$/g, ''));
        }
        continue;
      }

      if (!inVerified) continue;

      // A new top-level key ends the verified block.
      if (trimmed && indent <= verifiedIndent) {
        inVerified = false;
        continue;
      }
      if (!trimmed) continue;

      // Nested form: `- by: human:alby69` or `- human:alby69`, plus the
      // continuation line `by: human:alby69` without a leading dash.
      const item = trimmed.replace(/^-\s*/, '');
      const byMatch = item.match(/^by\s*:\s*(.+)$/);
      const actor = (byMatch ? byMatch[1] : item).trim().replace(/^['"]|['"]$/g, '');
      if (actor && !/^at\s*:/i.test(actor)) actors.push(actor);
    }

    return actors;
  }

  /**
   * Processes a raw note file to produce a structured WikiNote
   */
  public parseNote(
    id: string,
    title: string,
    rawContent: string,
    folder: string = '',
    notePath: string = ''
  ): WikiNote {
    const { frontmatter, content, frontmatterRaw } = this.parseFrontmatter(rawContent);
    const fTags = Array.isArray(frontmatter.tags) ? (frontmatter.tags as string[]) : [];
    const tags = this.extractTags(content, fTags);
    const outboundLinks = this.extractWikiLinks(content);

    // Prefer the OKF-aware extraction (handles nested `- by:` objects); fall
    // back to a flat inline array / scalar string when present.
    let verified = this.extractVerifiedActors(rawContent);
    if (verified.length === 0) {
      if (Array.isArray(frontmatter.verified)) {
        verified = (frontmatter.verified as unknown[]).map(v => String(v).trim()).filter(Boolean);
      } else if (typeof frontmatter.verified === 'string' && frontmatter.verified.trim()) {
        verified = [frontmatter.verified.trim()];
      }
    }

    const status = typeof frontmatter.status === 'string' ? frontmatter.status.toLowerCase() : 'draft';
    const staleAfter = typeof frontmatter.stale_after === 'string' ? frontmatter.stale_after : undefined;

    let trustTier: 'human-reviewed' | 'machine-confirmed' | 'unverified' = 'unverified';
    if (verified.some(v => v.startsWith('human:'))) {
      trustTier = 'human-reviewed';
    } else if (verified.length > 0) {
      trustTier = 'machine-confirmed';
    }

    return {
      id,
      title: (frontmatter.title as string) || title,
      content,
      frontmatterRaw,
      rawContent,
      folder,
      path: notePath,
      tags,
      frontmatter,
      outboundLinks,
      backlinks: [],
      status,
      verified,
      staleAfter,
      trustTier,
    };
  }

  /**
   * Resolves a [[wikilink]] target to a concrete note.
   *
   * Supports several notations actually used in vaults:
   *   - [[stem]]                      (same folder)
   *   - [[folder/stem]]               (cross-folder, explicit)
   *   - [[Some Title]]                (by title)
   * Matching is case-insensitive and tolerant of a leading folder prefix.
   */
  public resolveLinkTarget(target: string, notes: WikiNote[]): WikiNote | null {
    const t = target.trim();
    const tLower = t.toLowerCase();
    const tStem = t.includes('/') ? t.substring(t.lastIndexOf('/') + 1) : t;
    const tStemLower = tStem.toLowerCase();

    // 1. exact id (with or without folder prefix)
    let found = notes.find(n => n.id.toLowerCase() === tLower);
    if (found) return found;
    // 2. folder/stem form on the note id
    found = notes.find(n => `${n.folder}/${n.id}`.toLowerCase() === tLower);
    if (found) return found;
    // 3. bare stem (folder prefix stripped from the target)
    found = notes.find(n => n.id.toLowerCase() === tStemLower);
    if (found) return found;
    // 4. by title
    found = notes.find(n => n.title.toLowerCase() === tLower);
    if (found) return found;
    // 5. by relative path (with or without trailing .md); tolerates a leading
    //    "./" and backslashes. Covers agent-cited sources such as
    //    "analisi/linee-guida-tesi-hr.md" or "analisi/linee-guida-tesi-hr".
    const tPath = tLower.replace(/^\.\//, '').replace(/\.md$/i, '');
    found = notes.find(n => {
      const np = (n.path || '').replace(/\\/g, '/').toLowerCase().replace(/\.md$/i, '');
      return np === tPath || np.endsWith('/' + tPath);
    });
    return found || null;
  }

  /** Builds the indexed resolver used by hot paths (backlinks, graph, audit). */
  public buildLinkIndex(notes: WikiNote[]): NoteLinkIndex {
    return buildNoteLinkIndex(notes);
  }

  public resolveLinkTargetFromIndex(target: string, index: NoteLinkIndex): WikiNote | null {
    return resolveLinkTargetFromIndex(target, index);
  }

  /**
   * Computes backlinks across a collection of parsed WikiNotes.
   *
   * Phase 102: resolve with a pre-computed index instead of scanning every note
   * for every outbound link. On a 10k-note vault this turns O(n²) into O(n).
   */
  public computeBacklinks(notes: WikiNote[]): WikiNote[] {
    // Key by file path, not by id: every folder has an `index.md`, so eight
    // notes share the id "index" and a Map keyed by id silently dropped seven
    // of them (the audit counted 28 notes instead of 35).
    const keyOf = (note: WikiNote): string => note.path || note.id;
    const noteMap = new Map<string, WikiNote>();
    notes.forEach(note => noteMap.set(keyOf(note), { ...note, backlinks: [] }));

    const indexedNotes = Array.from(noteMap.values());
    const linkIndex = this.buildLinkIndex(indexedNotes);

    notes.forEach(sourceNote => {
      sourceNote.outboundLinks.forEach(targetId => {
        const targetNote = this.resolveLinkTargetFromIndex(targetId, linkIndex);

        if (targetNote) {
          const backlink: Backlink = {
            sourceId: sourceNote.id,
            sourceTitle: sourceNote.title,
            contextSnippet: `Linked from ${sourceNote.title}`,
          };
          if (!targetNote.backlinks.some(b => b.sourceId === sourceNote.id)) {
            targetNote.backlinks.push(backlink);
          }
        }
      });
    });

    return indexedNotes;
  }
}
