import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { error, json, type ApiResult } from '../api/http';
import type { CommandContext, DomainModule, MessageBus } from '../bus/messageBus';
import { ChangesetStore } from '../changesetStore';
import { spawnManaged } from '../process/scriptRunner';

type Payload = Record<string, unknown>;
type ResolveProjectRoot = (projectId: string) => Promise<string>;

interface CommandResult {
  code: number;
  stdout: string;
  stderr: string;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf-8').digest('hex');
}

function remoteRepository(url: string): { owner: string; repo: string } | undefined {
  const https = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url);
  if (https) return { owner: https[1], repo: https[2] };
  const ssh = /^git@github\.com:([^/]+)\/([^/]+?)(?:\.git)?$/.exec(url);
  if (ssh) return { owner: ssh[1], repo: ssh[2] };
  return undefined;
}

export class GitSyncModule implements DomainModule {
  readonly name = 'git-sync';

  constructor(private readonly resolveRoot: ResolveProjectRoot) {}

  register(bus: MessageBus): void {
    bus.register<Payload>('git.status', (_payload, context) => this.status(context.projectId));
    bus.register<Payload>('git.roundtrip', (payload, context) => this.roundtrip(payload, context));
  }

  private async run(args: readonly string[], cwd: string): Promise<CommandResult> {
    const result = await spawnManaged({
      command: 'git',
      args: [...args],
      cwd,
      timeoutMs: 60_000,
      maxOutputBytes: 2 * 1024 * 1024,
      envAllowlist: ['PATH', 'HOME', 'USER', 'SHELL', 'TMPDIR', 'LANG', 'LC_ALL', 'GITHUB_TOKEN'],
    }).done;
    if (result.error) throw result.error;
    return { code: result.code, stdout: result.stdout, stderr: result.stderr.trim() };
  }

  private async requireRepo(root: string): Promise<void> {
    const check = await this.run(['rev-parse', '--is-inside-work-tree'], root);
    if (check.code !== 0 || check.stdout.trim() !== 'true') throw new Error('Project root is not a Git work tree');
  }

  async status(projectId: string): Promise<ApiResult> {
    try {
      const root = await this.resolveRoot(projectId);
      await this.requireRepo(root);
      const result = await this.run(['status', '--porcelain=v1', '-b', '--untracked-files=all'], root);
      const lines = result.stdout.trim().split('\n').filter(Boolean);
      const branch = /^##\s+([^\s.]+)/.exec(lines[0] ?? '')?.[1] ?? 'unknown';
      const changes = Math.max(0, lines.length - 1);
      return json({ success: true, root, branch, clean: changes === 0, changes });
    } catch (err) {
      return error(String(err), 500);
    }
  }

  async roundtrip(payload: Payload, context: CommandContext): Promise<ApiResult> {
    try {
      const changesetId = asString(payload.id) ?? asString(payload.changesetId);
      if (!changesetId) return error('Field "id" is required', 400);
      const root = await this.resolveRoot(context.projectId);
      await this.requireRepo(root);
      const changeset = await new ChangesetStore(root).get(changesetId);
      if (changeset.status !== 'applied') {
        return error(`Changeset '${changesetId}' is '${changeset.status}', not applied`, 400);
      }
      const files = changeset.edits
        .filter((edit) => edit.action !== 'delete')
        .map((edit) => edit.file);
      if (files.length === 0) return error('Applied changeset has no files to commit', 400);

      const before: Record<string, string> = {};
      for (const file of files) {
        before[file] = sha256(await fs.readFile(path.resolve(root, file), 'utf-8'));
      }

      const currentBranch = (await this.run(['rev-parse', '--abbrev-ref', 'HEAD'], root)).stdout.trim();
      const branch = asString(payload.branch) ?? currentBranch;
      if (branch !== currentBranch) {
        const exists = await this.run(['show-ref', '--verify', `--quiet`, `refs/heads/${branch}`], root);
        await this.run(exists.code === 0 ? ['checkout', branch] : ['checkout', '-b', branch], root);
      }

      await this.run(['add', '--', ...files], root);
      const message = asString(payload.message) ?? `Wiki-Forge: apply ${changesetId}`;
      const committed = await this.run(['commit', '-m', message], root);
      if (committed.code !== 0) return error(committed.stderr || 'git commit failed', 400);

      const commit = (await this.run(['rev-parse', 'HEAD'], root)).stdout.trim();
      const verified: Record<string, string> = {};
      for (const file of files) {
        const shown = await this.run(['show', `HEAD:${file}`], root);
        if (shown.code !== 0) return error(`Missing '${file}' in commit ${commit}`, 500);
        const hash = sha256(shown.stdout);
        if (hash !== before[file]) {
          return error(`SHA256 round-trip failed for '${file}'`, 500);
        }
        verified[file] = hash;
      }

      let pushed = false;
      if (payload.push === true) {
        const pushedResult = await this.run(['push', '-u', 'origin', branch], root);
        if (pushedResult.code !== 0) return error(pushedResult.stderr || 'git push failed', 400);
        pushed = true;
      }

      let pullRequestUrl: string | undefined;
      if (payload.pr === true) {
        const token = process.env.GITHUB_TOKEN;
        if (!token) return error('GITHUB_TOKEN is required to create a pull request', 400);
        const remote = await this.run(['remote', 'get-url', 'origin'], root);
        if (remote.code !== 0) return error('No origin remote configured', 400);
        const repository = remoteRepository(remote.stdout.trim());
        if (!repository) return error('origin is not a supported GitHub repository', 400);
        const response = await fetch(`https://api.github.com/repos/${repository.owner}/${repository.repo}/pulls`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'User-Agent': 'wiki-forge-git-sync',
          },
          body: JSON.stringify({
            title: message,
            head: branch,
            base: 'main',
            body: `Changeset ${changesetId} applied by Wiki-Forge review.`,
          }),
        });
        if (!response.ok) return error(`GitHub PR creation failed: ${response.status}`, 502);
        const created = await response.json() as { html_url?: string };
        pullRequestUrl = created.html_url;
      }

      return json({
        success: true,
        changesetId,
        commit,
        branch,
        files,
        sha256: verified,
        pushed,
        ...(pullRequestUrl ? { pullRequestUrl } : {}),
      });
    } catch (err) {
      return error(String(err), 500);
    }
  }
}

export function createGitSyncModule(resolveRoot: ResolveProjectRoot): GitSyncModule {
  return new GitSyncModule(resolveRoot);
}
