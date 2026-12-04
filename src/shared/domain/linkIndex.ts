import type { WikiNote } from './wiki';

/**
 * Pre-computed lookup tables for [[wikilink]] resolution.
 *
 * The original resolver scanned the whole note array for every link, making
 * backlink computation and `/audit` O(notes × links) — the dominant cost on
 * 10k+ note vaults (Phase 102). This index keeps the exact same precedence as
 * `MarkdownParser.resolveLinkTarget` while resolving each link in O(1).
 */
export interface NoteLinkIndex {
  byId: Map<string, WikiNote>;
  byFolderId: Map<string, WikiNote>;
  byTitle: Map<string, WikiNote>;
  byPath: Map<string, WikiNote>;
}

function putFirst<K, V>(map: Map<K, V>, key: K, value: V): void {
  if (!map.has(key)) map.set(key, value);
}

function stripMarkdownExtension(value: string): string {
  return value.replace(/\.md$/i, '');
}

function normalisePath(value: string): string {
  return stripMarkdownExtension(
    value.replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase(),
  );
}

function pathSuffixes(pathValue: string): string[] {
  const segments = pathValue.split('/').filter(Boolean);
  const suffixes: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    suffixes.push(segments.slice(i).join('/'));
  }
  return suffixes;
}

export function buildNoteLinkIndex(notes: WikiNote[]): NoteLinkIndex {
  const byId = new Map<string, WikiNote>();
  const byFolderId = new Map<string, WikiNote>();
  const byTitle = new Map<string, WikiNote>();
  const byPath = new Map<string, WikiNote>();

  for (const note of notes) {
    const id = (note.id || '').toLowerCase();
    putFirst(byId, id, note);
    if (note.folder) {
      putFirst(byFolderId, `${note.folder}/${note.id}`.toLowerCase(), note);
    }
    putFirst(byTitle, (note.title || '').toLowerCase(), note);

    const normalisedPath = normalisePath(note.path || '');
    if (normalisedPath) {
      for (const suffix of pathSuffixes(normalisedPath)) {
        putFirst(byPath, suffix, note);
      }
    }
  }

  return { byId, byFolderId, byTitle, byPath };
}

/** Indexed equivalent of `MarkdownParser.resolveLinkTarget`. */
export function resolveLinkTargetFromIndex(target: string, index: NoteLinkIndex): WikiNote | null {
  const trimmed = target.trim();
  const lower = trimmed.toLowerCase();
  const stem = trimmed.includes('/') ? trimmed.substring(trimmed.lastIndexOf('/') + 1) : trimmed;
  const stemLower = stem.toLowerCase();

  return (
    index.byId.get(lower) ??
    index.byFolderId.get(lower) ??
    index.byId.get(stemLower) ??
    index.byTitle.get(lower) ??
    index.byPath.get(normalisePath(trimmed)) ??
    null
  );
}
