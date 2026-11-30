import type { JsonSchema } from '@shared/api/contracts';

export const MCP_PROFILES = ['core', 'research', 'study', 'review', 'automation', 'admin'] as const;
export type McpProfile = typeof MCP_PROFILES[number];

export interface McpProfileTool {
  readonly name: string;
  readonly operationId?: string;
  readonly description: string;
  readonly inputSchema: JsonSchema | Record<string, unknown>;
  readonly mutating: boolean;
  readonly profiles?: readonly McpProfile[];
}

const CORE_TOOL_NAMES = new Set([
  'wf_docs_openapi',
  'wf_auth_me',
  'wf_ui_access',
  'wf_graph_status',
  'wf_skills_list',
  'wf_help_list',
  'wf_help_get',
  'wf_projects_stats',
  'wf_changesets_list',
  'wf_review_snapshots',
  'wf_review_digest',
  'wf_research_search',
  'wf_research_backlinks',
  'wf_wiki_notes_list',
  'search_wiki',
]);

const PRIMARY_PROFILES: Readonly<Record<string, McpProfile>> = {
  research: 'research',
  docs: 'research',
  help: 'research',
  skills: 'research',
  study: 'study',
  review: 'review',
  reviews: 'review',
  changesets: 'review',
  scripts: 'automation',
  schedule: 'automation',
  ingest: 'automation',
  ke: 'automation',
  chat: 'automation',
  templates: 'automation',
  files: 'automation',
  users: 'admin',
  projects: 'admin',
  auth: 'admin',
  ui: 'admin',
};

const DESCRIPTION_VERBS = new Set([
  'Activate', 'Add', 'Aggregate', 'Append', 'Apply', 'Approve', 'Archive', 'Build',
  'Calculate', 'Cancel', 'Cerca', 'Check', 'Clone', 'Compute', 'Convert', 'Create',
  'Delete', 'Deterministic', 'Disable', 'Download', 'Enable', 'Enqueue', 'Estrae',
  'Execute', 'Export', 'Extract', 'Generate', 'Get', 'Individua', 'Import', 'List',
  'LLM', 'Merge', 'Move', 'Open', 'Parse', 'Process', 'Promote', 'Publish', 'Raggruppa',
  'Read', 'Reconcile', 'Record', 'Remove', 'Rename', 'Report', 'Resolve', 'Restore',
  'Row-based', 'Run', 'Save', 'Sign', 'Soft-delete', 'Stage', 'Subscribe', 'Suggest',
  'Synchronize', 'Trace', 'Unregister', 'Update', 'Upload', 'Validate', 'Valuta',
  'Esegue',
]);

export const MCP_PROFILE_TOKEN_BUDGETS: Readonly<Record<McpProfile, number>> = {
  core: 3000,
  research: 12000,
  study: 12000,
  review: 12000,
  automation: 12000,
  admin: 24000,
};

export function isMcpProfile(value: unknown): value is McpProfile {
  return typeof value === 'string' && (MCP_PROFILES as readonly string[]).includes(value);
}

export function ensureMcpToolDescription(description: string): string {
  const value = description.trim();
  const first = value.split(/\s+/, 1)[0]?.replace(/[^A-Za-z-]/g, '') ?? '';
  if (DESCRIPTION_VERBS.has(first)) return value;
  return `Get ${value.charAt(0).toLowerCase()}${value.slice(1)}`;
}

export function profilesForTool(tool: McpProfileTool): readonly McpProfile[] {
  const prefix = tool.operationId?.split('.', 1)[0] ?? '';
  let primary = PRIMARY_PROFILES[prefix] ?? 'admin';
  if (prefix === 'graph') primary = tool.mutating ? 'admin' : 'research';
  if (prefix === 'wiki') primary = tool.mutating ? 'admin' : 'study';
  const profiles = new Set<McpProfile>([primary]);
  if (CORE_TOOL_NAMES.has(tool.name)) profiles.add('core');
  return MCP_PROFILES.filter((profile) => profiles.has(profile));
}

export function estimateMcpToolTokens(tool: McpProfileTool): number {
  const schema = typeof tool.inputSchema === 'string' ? tool.inputSchema : JSON.stringify(tool.inputSchema ?? {});
  return Math.ceil((tool.name.length + tool.description.length + schema.length) / 4);
}

export function lintMcpToolProfiles(tools: readonly McpProfileTool[]): string[] {
  const errors: string[] = [];
  const tokens = Object.fromEntries(MCP_PROFILES.map((profile) => [profile, 0])) as Record<McpProfile, number>;
  let coreCount = 0;

  for (const tool of tools) {
    const label = tool.name || '<unnamed>';
    if (!tool.description) errors.push(`${label}: tool description is empty.`);
    else if (tool.description.length > 160) errors.push(`${label}: description exceeds 160 characters.`);
    else if (!DESCRIPTION_VERBS.has(tool.description.split(/\s+/, 1)[0]?.replace(/[^A-Za-z-]/g, '') ?? '')) {
      errors.push(`${label}: description must start with an approved verb.`);
    }
    if (!tool.profiles || tool.profiles.length === 0) {
      errors.push(`${label}: tool is not assigned to any MCP profile.`);
      continue;
    }
    for (const profile of tool.profiles) {
      if (!isMcpProfile(profile)) {
        errors.push(`${label}: unknown MCP profile '${String(profile)}'.`);
        continue;
      }
      tokens[profile] += estimateMcpToolTokens(tool);
    }
    if (tool.profiles.includes('core')) {
      coreCount += 1;
      if (tool.mutating) errors.push(`${label}: mutating tool cannot be in the core profile.`);
    }
  }

  if (coreCount > 15) errors.push(`core profile exposes ${coreCount} tools (limit 15).`);
  for (const profile of MCP_PROFILES) {
    const budget = MCP_PROFILE_TOKEN_BUDGETS[profile];
    if (tokens[profile] > budget) {
      errors.push(`${profile} profile token estimate ${tokens[profile]} exceeds budget ${budget}.`);
    }
  }
  return errors;
}
