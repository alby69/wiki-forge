#!/usr/bin/env node
/**
 * Standalone read-only checker for any Obsidian vault.
 * Zero dependencies: `node wf-check.mjs <cartella> [--json]`.
 */
import { checkVault, formatVaultReport } from '../scripts/wfCheckCore.mjs';

const argv = process.argv.slice(2);
const JSON_MODE = argv.includes('--json');
const HELP = argv.includes('--help') || argv.includes('-h');
const target = argv.find(arg => !arg.startsWith('-'));

if (HELP || !target) {
  process.stdout.write('Usage: wf-check <cartella> [--json]\n\nRead-only deterministic Obsidian vault checker.\nExit 0 = healthy, 1 = issues found, 2 = bad invocation.\n');
  process.exitCode = HELP || target ? 0 : 2;
} else {
  const report = await checkVault(target);
  process.stdout.write(`${JSON_MODE ? JSON.stringify(report, null, 2) : formatVaultReport(report)}\n`);
  process.exitCode = report.ok ? 0 : 1;
}
