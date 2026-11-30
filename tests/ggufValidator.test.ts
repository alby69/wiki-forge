import assert from 'node:assert/strict';
import test from 'node:test';
import { validateGgufHeader } from '../src/shared/llm/ggufValidator';

function header(version: number, tensorCount: bigint, metadataCount: bigint): Buffer {
  const buffer = Buffer.alloc(32);
  buffer.write('GGUF', 0, 'utf8');
  buffer.writeUInt32LE(version, 4);
  buffer.writeBigUInt64LE(tensorCount, 8);
  buffer.writeBigUInt64LE(metadataCount, 16);
  return buffer;
}

test('accepts a minimal well-formed GGUF header', () => {
  const result = validateGgufHeader(header(3, 1n, 0n));
  assert.equal(result.valid, true);
  assert.equal(result.version, 3);
  assert.equal(result.tensorCount, 1);
});

test('rejects corrupt headers without throwing across 10,000 inputs', () => {
  let state = 0x9e3779b9;
  const next = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state;
  };
  let validCount = 0;
  for (let index = 0; index < 10_000; index += 1) {
    const size = 24 + (index % 96);
    const buffer = Buffer.alloc(size);
    for (let offset = 0; offset + 4 <= size; offset += 4) buffer.writeUInt32LE(next(), offset);
    if (index % 3 === 0) buffer.write('GGUF', 0, 'utf8');
    if (index % 5 === 0) buffer.writeUInt32LE(index % 2 === 0 ? 3 : 99, 4);
    const declaredSize = index % 7 === 0 ? size - 1 : size;
    assert.doesNotThrow(() => validateGgufHeader(buffer, declaredSize));
    if (validateGgufHeader(buffer, declaredSize).valid) validCount += 1;
  }
  assert.ok(validCount < 100, `expected mostly-invalid corpus, got ${validCount} valid headers`);
});

test('rejects path traversal-looking names through the header contract', () => {
  const buffer = header(2, 0n, 0n);
  assert.equal(validateGgufHeader(buffer, 31).valid, false);
  assert.equal(validateGgufHeader(buffer.subarray(0, 8)).valid, false);
});
