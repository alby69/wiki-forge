import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = process.cwd();

function read(relativePath: string): string {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(root, relativePath));
}

test('Phase 103 community files are real guides, not stubs', () => {
  const contributing = read('CONTRIBUTING.md');
  assert.ok(contributing.length > 1500, 'CONTRIBUTING.md should explain setup, verification and PR flow');
  assert.match(contributing, /npm run verify/);
  assert.match(contributing, /Conventional Commits/);

  const coc = read('CODE_OF_CONDUCT.md');
  assert.match(coc, /Contributor Covenant/);
  assert.match(coc, /Enforcement/);

  const citation = read('CITATION.cff');
  assert.match(citation, /^cff-version: 1\.2\.0/m);
  assert.match(citation, /^repository-code: "https:\/\/github\.com\/alby69\/wiki-forge"/m);
  assert.match(citation, /^license: MIT/m);
  assert.match(citation, /^authors:/m);

  assert.match(read('LICENSE'), /MIT License/);
});

test('Phase 103 compose defines the four distributable images', () => {
  const compose = read('docker-compose.prod.yml');
  for (const service of ['ui', 'api', 'kg-api', 'worker']) {
    assert.match(compose, new RegExp(`^  ${service}:`, 'm'), `missing ${service} service`);
  }
  for (const image of ['wiki-forge-ui', 'wiki-forge-api', 'wiki-forge-kg-api', 'wiki-forge-worker']) {
    assert.ok(compose.includes(image), `missing ${image} image reference`);
  }
  assert.match(compose, /GHCR_OWNER:-\w+/);
  assert.match(compose, /WF_VERSION:-latest/);
  assert.match(compose, /WIKIFORGE_ADMIN_PASSWORD/);
  assert.match(compose, /WIKIFORGE_USER_STORE_FILE/);
});

test('Phase 103 images run as non-root and expose the expected entrypoints', () => {
  const dockerfiles: Array<[string, string]> = [
    ['Dockerfile.ui', 'httpServer.ts'],
    ['Dockerfile.api', 'httpServer.ts'],
    ['Dockerfile.kg-api', 'api_server:app'],
    ['Dockerfile.worker', 'bin/worker.ts'],
  ];
  for (const [file, entrypoint] of dockerfiles) {
    assert.ok(exists(file), `missing ${file}`);
    const dockerfile = read(file);
    assert.match(dockerfile, /^USER node$/m, `${file} must drop root`);
    assert.ok(dockerfile.includes(entrypoint), `${file} must start ${entrypoint}`);
  }
});

test('Phase 103 release workflow publishes images in the same run', () => {
  const release = read('.github/workflows/release.yml');
  assert.match(release, /semantic-release/);
  assert.match(release, /uses: \.\/\.github\/workflows\/docker-publish\.yml/);
  // semantic-release v24 does not emit `new_release_*` outputs, so the job
  // must derive published/version from the tag created on HEAD in this run.
  assert.match(release, /git tag --points-at HEAD/);
  assert.match(release, /echo "published=\$published" >> "\$GITHUB_OUTPUT"/);
  assert.match(release, /echo "version=\$version" >> "\$GITHUB_OUTPUT"/);
  assert.match(release, /id-token: write/);

  const publish = read('.github/workflows/docker-publish.yml');
  assert.match(publish, /^  workflow_call:/m);
  assert.match(publish, /docker\/build-push-action/);
  assert.match(publish, /cosign sign --yes/);
  assert.match(publish, /cosign verify/);
  for (const image of ['wiki-forge-ui', 'wiki-forge-api', 'wiki-forge-kg-api', 'wiki-forge-worker']) {
    assert.ok(publish.includes(image), `publish workflow missing ${image}`);
  }
});

test('Phase 103 English README and quickstart document the demo container run', () => {
  for (const file of ['README.en.md', 'docs/guida/TRY_IN_5_MINUTES.md']) {
    const content = read(file);
    assert.match(content, /docker run/, `${file} must show a standalone container run`);
    assert.match(content, /WIKIFORGE_ADMIN_PASSWORD/, `${file} must document the bootstrap password`);
    assert.match(content, /docker-compose\.prod\.yml/, `${file} must point at the prod compose file`);
  }
  assert.ok(exists('docs/riferimenti/screenshots/login.jpg'));
  assert.ok(exists('docs/riferimenti/screenshots/workspace.jpg'));
});

test('Phase 103 release recovery evidence is documented', () => {
  const roadmap = read('ROADMAP.md');
  assert.match(roadmap, /Phase 103/);
  assert.match(roadmap, /v1\.1\.1/);
  assert.match(roadmap, /docker run/);
  assert.match(roadmap, /cosign verify/);
});
