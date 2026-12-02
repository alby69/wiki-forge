/**
 * Phase 98b — block-level resolution for `threeWayMerge` conflicts.
 *
 * The merge engine emits Git-style markers. This module turns the merged text
 * into addressable blocks so the UI can offer "ours", "theirs", "both" or a
 * hand-edited resolution per block, instead of forcing a raw textarea edit.
 */

export type ConflictChoice = 'ours' | 'theirs' | 'both';

export interface ConflictBlock {
  id: number;
  ours: string;
  theirs: string;
}

export type ConflictSegment =
  | { type: 'text'; text: string }
  | { type: 'conflict'; block: ConflictBlock };

export interface ConflictResolutionResult {
  text: string;
  unresolved: number;
}

const OURS = '<<<<<<< ours';
const SEPARATOR = '=======';
const THEIRS = '>>>>>>> theirs';

/** Split merged text into plain-text and conflict segments, preserving bytes. */
export function parseConflicts(content: string): ConflictSegment[] {
  const lines = content.split('\n');
  const segments: ConflictSegment[] = [];
  let text: string[] = [];
  let ours: string[] = [];
  let theirs: string[] = [];
  let state: 'text' | 'ours' | 'theirs' = 'text';
  let nextId = 1;

  const flushText = (): void => {
    if (text.length > 0) {
      segments.push({ type: 'text', text: text.join('\n') });
      text = [];
    }
  };

  for (const line of lines) {
    if (state === 'text' && line === OURS) {
      flushText();
      ours = [];
      theirs = [];
      state = 'ours';
    } else if (state === 'ours' && line === SEPARATOR) {
      state = 'theirs';
    } else if (state === 'theirs' && line === THEIRS) {
      segments.push({ type: 'conflict', block: { id: nextId++, ours: ours.join('\n'), theirs: theirs.join('\n') } });
      state = 'text';
    } else if (state === 'ours') {
      ours.push(line);
    } else if (state === 'theirs') {
      theirs.push(line);
    } else {
      text.push(line);
    }
  }

  // An unterminated conflict is treated as text so a malformed merge is never
  // silently discarded: the caller still sees the raw markers.
  if (state !== 'text') {
    const raw = [OURS, ...ours, ...(state === 'theirs' ? [SEPARATOR, ...theirs] : '')];
    text.push(...raw);
  }
  flushText();
  return segments;
}

export function conflictBlocks(content: string): ConflictBlock[] {
  return parseConflicts(content)
    .filter((segment): segment is { type: 'conflict'; block: ConflictBlock } => segment.type === 'conflict')
    .map((segment) => segment.block);
}

function chosenLines(block: ConflictBlock, choice: ConflictChoice | string | undefined): string[] | undefined {
  if (choice === 'ours') return block.ours.split('\n');
  if (choice === 'theirs') return block.theirs.split('\n');
  if (choice === 'both') return [...block.ours.split('\n'), ...block.theirs.split('\n')];
  if (typeof choice === 'string') return choice.split('\n');
  return undefined;
}

/**
 * Replace every conflict block with its chosen resolution.
 *
 * `choices` maps block ids to a preset or to arbitrary replacement text. Any
 * block without a choice keeps its markers and is counted as unresolved.
 */
export function resolveConflicts(
  content: string,
  choices: Record<number, ConflictChoice | string> = {},
): ConflictResolutionResult {
  const output: string[] = [];
  let unresolved = 0;

  for (const segment of parseConflicts(content)) {
    if (segment.type === 'text') {
      output.push(segment.text);
      continue;
    }
    const lines = chosenLines(segment.block, choices[segment.block.id]);
    if (!lines) {
      unresolved += 1;
      output.push(OURS, segment.block.ours, SEPARATOR, segment.block.theirs, THEIRS);
    } else {
      output.push(lines.join('\n'));
    }
  }

  return { text: output.join('\n'), unresolved };
}

/** True when the text still contains a complete conflict marker triplet. */
export function hasConflictMarkers(content: string): boolean {
  return conflictBlocks(content).length > 0;
}
