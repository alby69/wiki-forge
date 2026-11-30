import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as toml from 'smol-toml';
import type { RbacConfig } from './rbacConfig';

export interface AclEntry {
  scope: string;
  roles: string[];
}

function collectEntries(parsed: unknown): AclEntry[] {
  const entries: AclEntry[] = [];
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return entries;
  const record = parsed as Record<string, unknown>;

  for (const table of ['scopes', 'acl', 'projectAcls', 'acls']) {
    const value = record[table];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [scope, roles] of Object.entries(value as Record<string, unknown>)) {
        if (Array.isArray(roles) && roles.every((r) => typeof r === 'string')) {
          entries.push({ scope, roles: roles as string[] });
        }
      }
    }
  }

  for (const table of ['scope', 'scopes_list', 'entries']) {
    const value = record[table];
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const r = item as Record<string, unknown>;
          const scope = typeof r.path === 'string' ? r.path : (typeof r.scope === 'string' ? r.scope : '');
          const roles = Array.isArray(r.roles) ? r.roles.filter((x): x is string => typeof x === 'string') : [];
          if (scope) entries.push({ scope, roles });
        }
      }
    }
  }

  for (const [key, value] of Object.entries(record)) {
    if (['scopes', 'acl', 'projectAcls', 'acls', 'scope', 'scopes_list', 'entries'].includes(key)) continue;
    if (Array.isArray(value) && value.every((v) => typeof v === 'string')) {
      entries.push({ scope: key, roles: value as string[] });
    }
  }

  return entries;
}

export async function loadAclFile(rootDir: string): Promise<AclEntry[]> {
  const filePath = path.join(rootDir, '.wiki-forge', 'acl.toml');
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return collectEntries(toml.parse(content));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw err;
  }
}

export function loadAclFileSync(rootDir: string): AclEntry[] {
  const filePath = path.join(rootDir, '.wiki-forge', 'acl.toml');
  try {
    const fsSync = require('node:fs') as typeof import('node:fs');
    const content = fsSync.readFileSync(filePath, 'utf-8');
    return collectEntries(toml.parse(content));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    return [];
  }
}

function applyEntries(config: RbacConfig, entries: AclEntry[], projectId: string): RbacConfig {
  for (const entry of entries) {
    const scope = entry.scope.trim().replace(/^\/+|\/+$/g, '');
    if (!scope || scope === projectId || scope === 'default') {
      config.projectAcls[projectId] = entry.roles;
      if (scope === 'default') config.defaultAcl = entry.roles;
      continue;
    }
    const key = scope.startsWith(projectId + '/') ? scope : `${projectId}/${scope}`;
    config.projectAcls[key] = entry.roles;
  }
  return config;
}

export async function applyAclFile(config: RbacConfig, rootDir: string, projectId = 'default'): Promise<RbacConfig> {
  const entries = await loadAclFile(rootDir);
  return applyEntries(config, entries, projectId);
}

export function applyAclFileSync(config: RbacConfig, rootDir: string, projectId = 'default'): RbacConfig {
  const entries = loadAclFileSync(rootDir);
  return applyEntries(config, entries, projectId);
}
