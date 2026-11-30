import { ROUTES } from '@shared/api/contracts';
import type { JsonSchema } from '@shared/api/contracts';
import { COMMAND_MANIFEST } from '@shared/api/generated/commandManifest.generated';
import {
  LEGACY_MCP_TOOLS,
  mcpInputSchemaForRoute,
  mcpToolDescriptionForRoute,
  mcpToolNameForRoute,
} from './definitions';
import { profilesForTool } from './profiles';
import type { McpProfile } from './profiles';
import type { McpToolDescriptor } from './definitions';

export { LEGACY_MCP_TOOLS, mcpInputSchemaForRoute, mcpToolDescriptionForRoute, mcpToolNameForRoute };
export { MCP_PROFILES, isMcpProfile, estimateMcpToolTokens, lintMcpToolProfiles } from './profiles';
export type { McpProfile } from './profiles';
export type { McpToolDescriptor };

export const ROUTE_MCP_TOOLS: readonly McpToolDescriptor[] = ROUTES.map((route) => ({
  name: mcpToolNameForRoute(route.id),
  operationId: route.id,
  description: mcpToolDescriptionForRoute(route),
  inputSchema: mcpInputSchemaForRoute(route),
  mutating: route.method !== 'GET',
  legacy: false,
  profiles: profilesForTool({
    name: mcpToolNameForRoute(route.id),
    operationId: route.id,
    description: mcpToolDescriptionForRoute(route),
    inputSchema: mcpInputSchemaForRoute(route),
    mutating: route.method !== 'GET',
  }),
}));

export const MCP_TOOL_DESCRIPTORS: readonly McpToolDescriptor[] = COMMAND_MANIFEST.mcpTools.map((tool) => ({
  name: tool.name,
  operationId: tool.operationId,
  description: tool.description,
  inputSchema: tool.inputSchema as JsonSchema,
  mutating: tool.mutating,
  legacy: tool.legacy,
  profiles: (tool.profiles ?? []) as readonly McpProfile[],
}));
