#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { REPO_ROOT } from './lib/commandManifest.mjs';
import {
  COMMAND_GAPS,
  COMMAND_MANIFEST,
} from '../src/shared/api/generated/commandManifest.generated.ts';

const CHECK = process.argv.includes('--check');
const OUTPUT = path.join(REPO_ROOT, 'tests', 'eval', 'tools.jsonl');
const PROFILE = 'core';
const VARIANTS = ['base', 'documented', 'bounded'];

function sample(schema, key, variant) {
  const type = schema && typeof schema === 'object' ? schema.type : 'string';
  if (schema && Array.isArray(schema.enum) && schema.enum.length > 0) {
    return schema.enum[variant % schema.enum.length];
  }
  if (type === 'object') {
    const value = {};
    const properties = schema.properties && typeof schema.properties === 'object' ? schema.properties : {};
    for (const [childKey, childSchema] of Object.entries(properties)) {
      value[childKey] = sample(childSchema, childKey, variant);
    }
    return value;
  }
  if (type === 'array') return [];
  if (type === 'integer' || type === 'number') return variant === 2 ? 2 : 1;
  if (type === 'boolean') return variant === 1;
  const base = key === 'id' || key === 'projectId' ? 'default' : key === 'q' || key === 'query' ? 'wiki' : key === 'path' ? 'wiki/index.md' : 'core';
  return variant === 2 ? `${base}-eval` : base;
}

function buildRequest(tool, variant) {
  const properties = tool.inputSchema && tool.inputSchema.properties && typeof tool.inputSchema.properties === 'object'
    ? tool.inputSchema.properties
    : {};
  const request = {};
  for (const [key, schema] of Object.entries(properties)) {
    if (key === 'headers') continue;
    request[key] = sample(schema, key, variant);
  }
  return request;
}

const tools = COMMAND_MANIFEST.mcpTools
  .filter(tool => tool.profiles.includes(PROFILE) && !tool.mutating)
  .sort((a, b) => a.name.localeCompare(b.name));

if (tools.length < 14) throw new Error(`Too few ${PROFILE} read-only tools: ${tools.length}`);
if (COMMAND_GAPS.length > 0) throw new Error(`Command manifest has ${COMMAND_GAPS.length} gaps`);

const lines = [];
for (const tool of tools) {
  VARIANTS.forEach((variant, index) => {
    lines.push(JSON.stringify({
      id: `${tool.name}:${variant}`,
      name: tool.name,
      operationId: tool.operationId,
      profile: PROFILE,
      variant,
      request: buildRequest(tool, index),
    }));
  });
}
if (lines.length < 40) throw new Error(`Tool eval suite too small: ${lines.length}`);

const content = `${lines.join('\n')}\n`;
if (CHECK) {
  const current = await readFile(OUTPUT, 'utf8');
  if (current !== content) throw new Error('tests/eval/tools.jsonl is stale; run npm run eval:suites');
} else {
  await writeFile(OUTPUT, content, 'utf8');
}
