import test from 'node:test';
import assert from 'node:assert/strict';
import { MarkdownParser } from '@shared/domain/markdownParser';
import { buildNoteLinkIndex, resolveLinkTargetFromIndex } from '@shared/domain/linkIndex';
import type { WikiNote } from '@shared/domain/wiki';

function note(partial: Partial<WikiNote> & Pick<WikiNote, 'id' | 'title' | 'path'>): WikiNote {
  return {
    content: '',
    tags: [],
    frontmatter: {},
    outboundLinks: [],
    backlinks: [],
    ...partial,
  };
}

const notes: WikiNote[] = [
  note({ id: 'index', title: 'Root index', path: 'wiki/index.md', folder: 'wiki' }),
  note({ id: 'index', title: 'Folder index', path: 'wiki/topic/index.md', folder: 'wiki/topic' }),
  note({ id: 'alpha', title: 'Alpha Note', path: 'wiki/topic/alpha.md', folder: 'wiki/topic', outboundLinks: ['index', 'topic/index', 'Beta Note', 'topic/beta.md'] }),
  note({ id: 'beta', title: 'Beta Note', path: 'wiki/topic/beta.md', folder: 'wiki/topic', outboundLinks: ['alpha'] }),
];

test('indexed resolver matches the linear resolver precedence', () => {
  const parser = new MarkdownParser();
  const index = buildNoteLinkIndex(notes);
  for (const target of ['index', 'topic/index', 'Alpha Note', 'topic/beta.md', 'beta', 'missing']) {
    assert.equal(
      resolveLinkTargetFromIndex(target, index)?.path,
      parser.resolveLinkTarget(target, notes)?.path,
      `target ${target}`,
    );
  }
});

test('computeBacklinks resolves every link on a large synthetic vault', () => {
  const parser = new MarkdownParser();
  const size = 2000;
  const synthetic: WikiNote[] = [];
  for (let i = 0; i < size; i++) {
    synthetic.push(note({
      id: `note-${i}`,
      title: `Note ${i}`,
      path: `wiki/note-${i}.md`,
      folder: 'wiki',
      outboundLinks: [`note-${(i + 1) % size}`, `Note ${(i + 2) % size}`],
    }));
  }

  const started = performance.now();
  const result = parser.computeBacklinks(synthetic);
  const elapsed = performance.now() - started;

  assert.equal(result.length, size);
  const totalBacklinks = result.reduce((sum, n) => sum + n.backlinks.length, 0);
  assert.equal(totalBacklinks, size * 2, 'every outbound link should produce one backlink');
  assert.ok(elapsed < 2000, `computeBacklinks took ${elapsed.toFixed(0)}ms on ${size} notes`);
});
