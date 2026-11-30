export interface ThreeWayMergeResult {
  merged: string;
  conflicts: number;
  hasConflicts: boolean;
}

function countOccurrences(lines: string[], value: string): number {
  return lines.reduce((n, line) => (line === value ? n + 1 : n), 0);
}

function mergeLines(base: string[], ours: string[], theirs: string[]): { lines: string[]; conflicts: number } {
  // Common prefix
  let i = 0;
  while (
    i < base.length && i < ours.length && i < theirs.length &&
    base[i] === ours[i] && base[i] === theirs[i]
  ) i++;

  // Common suffix
  let j = 0;
  while (
    j < base.length - i && j < ours.length - i && j < theirs.length - i &&
    base[base.length - 1 - j] === ours[ours.length - 1 - j] &&
    base[base.length - 1 - j] === theirs[theirs.length - 1 - j]
  ) j++;

  const prefix = base.slice(0, i);
  const suffix = j > 0 ? base.slice(base.length - j) : [];
  const bMid = base.slice(i, base.length - (j || 0));
  const oMid = ours.slice(i, ours.length - (j || 0));
  const tMid = theirs.slice(i, theirs.length - (j || 0));

  if (bMid.length === 0 && oMid.length === 0 && tMid.length === 0) {
    return { lines: [...prefix, ...suffix], conflicts: 0 };
  }

  const bKey = bMid.join('\n');
  const oKey = oMid.join('\n');
  const tKey = tMid.join('\n');

  if (oKey === bKey) {
    return { lines: [...prefix, ...tMid, ...suffix], conflicts: 0 };
  }
  if (tKey === bKey) {
    return { lines: [...prefix, ...oMid, ...suffix], conflicts: 0 };
  }
  if (oKey === tKey) {
    return { lines: [...prefix, ...oMid, ...suffix], conflicts: 0 };
  }

  // Try to split on a unique common anchor line.
  for (let k = 0; k < bMid.length; k++) {
    const anchor = bMid[k];
    if (countOccurrences(bMid, anchor) === 1 &&
        countOccurrences(oMid, anchor) === 1 &&
        countOccurrences(tMid, anchor) === 1) {
      const oi = oMid.indexOf(anchor);
      const ti = tMid.indexOf(anchor);
      const left = mergeLines(bMid.slice(0, k), oMid.slice(0, oi), tMid.slice(0, ti));
      const right = mergeLines(bMid.slice(k + 1), oMid.slice(oi + 1), tMid.slice(ti + 1));
      return {
        lines: [...prefix, ...left.lines, anchor, ...right.lines, ...suffix],
        conflicts: left.conflicts + right.conflicts,
      };
    }
  }

  // Conflict.
  return {
    lines: [
      ...prefix,
      '<<<<<<< ours',
      ...oMid,
      '=======',
      ...tMid,
      '>>>>>>> theirs',
      ...suffix,
    ],
    conflicts: 1,
  };
}

export function threeWayMerge(base: string, ours: string, theirs: string): ThreeWayMergeResult {
  const baseLines = base.split(/\n/);
  const oursLines = ours.split(/\n/);
  const theirsLines = theirs.split(/\n/);
  const result = mergeLines(baseLines, oursLines, theirsLines);
  const conflicts = result.conflicts || result.lines.filter((l) => l === '<<<<<<< ours').length;
  return {
    merged: result.lines.join('\n'),
    conflicts,
    hasConflicts: conflicts > 0,
  };
}
