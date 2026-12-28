/**
 * Deterministic Phase 117 compile response for E2E mock LLM fixtures.
 *
 * `CompileService` sends the JSON operations prompt with `Source id:` and the
 * raw body wrapped in `<untrusted-content>`. The model only supplies a literal
 * quote; the code computes the `[^src:ID#Lx-Ly]` anchor and validates the note.
 */
export function compileOperationResponse(prompt) {
  const sourceId = /^Source id:\s*(.+)$/m.exec(prompt)?.[1]?.trim() ?? 'raw-e2e';
  const untrusted = /<untrusted-content>\s*([\s\S]*?)\s*<\/untrusted-content>/.exec(prompt)?.[1] ?? '';
  const quote = untrusted
    .split(/\r?\n/)
    .map(line => line.trim())
    .find(line => line.length >= 3) ?? 'Documento caricato dal flusso end-to-end.';
  const summary = quote.replace(/\s+/g, ' ');

  return JSON.stringify({
    operations: [
      {
        op: 'create_note',
        title: 'E2E Compiled Note',
        folder: 'general',
        claims: [
          {
            testo: `Nota compilata dal mock E2E: ${summary}`,
            source_id: sourceId,
            citazione_letterale: quote,
          },
        ],
      },
    ],
  });
}

export function isCompilePrompt(message) {
  return message.includes('Compile the untrusted raw source');
}
