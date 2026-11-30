export interface GgufValidationResult {
  valid: boolean;
  reason?: string;
  version?: number;
  tensorCount?: number;
}

const MAGIC = Buffer.from('GGUF', 'utf8');
const MAX_METADATA_ENTRIES = 10_000;
const MAX_STRING_BYTES = 16 * 1024 * 1024;

function safeNumber(value: bigint): number | undefined {
  return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : undefined;
}

/** Bounded, side-effect free header check used before a GGUF is registered. */
export function validateGgufHeader(buffer: Buffer, declaredSize: number = buffer.byteLength): GgufValidationResult {
  if (buffer.byteLength < 24) return { valid: false, reason: 'header is shorter than 24 bytes' };
  if (!buffer.subarray(0, 4).equals(MAGIC)) return { valid: false, reason: 'missing GGUF magic' };

  const version = buffer.readUInt32LE(4);
  if (version !== 2 && version !== 3) return { valid: false, reason: `unsupported GGUF version ${version}` };

  let offset = 8;
  const readU64 = (): number | undefined => {
    if (offset + 8 > buffer.byteLength) return undefined;
    const value = safeNumber(buffer.readBigUInt64LE(offset));
    offset += 8;
    return value;
  };

  const tensorCount = readU64();
  const metadataCount = readU64();
  if (tensorCount === undefined || metadataCount === undefined) {
    return { valid: false, reason: 'truncated counts' };
  }
  if (tensorCount > 100_000 || metadataCount > MAX_METADATA_ENTRIES) {
    return { valid: false, reason: 'implausible tensor or metadata count' };
  }

  const skipString = (): boolean => {
    const length = readU64();
    if (length === undefined || length > MAX_STRING_BYTES || offset + length > buffer.byteLength) return false;
    offset += length;
    return true;
  };

  for (let index = 0; index < metadataCount; index += 1) {
    if (!skipString()) return { valid: false, reason: 'truncated metadata key' };
    if (offset + 4 > buffer.byteLength) return { valid: false, reason: 'truncated metadata type' };
    const valueType = buffer.readUInt32LE(offset);
    offset += 4;
    if (valueType === 8) {
      if (!skipString()) return { valid: false, reason: 'truncated metadata string' };
      continue;
    }
    if (valueType >= 10 && valueType <= 13) {
      const count = readU64();
      if (count === undefined || count > 100_000) return { valid: false, reason: 'implausible metadata array' };
      if (valueType === 10) {
        for (let item = 0; item < count; item += 1) if (!skipString()) return { valid: false, reason: 'truncated string array' };
      } else if (valueType === 11) {
        if (offset + Number(count) * 8 > buffer.byteLength) return { valid: false, reason: 'truncated float array' };
        offset += Number(count) * 8;
      } else if (valueType === 12) {
        if (offset + Number(count) * 4 > buffer.byteLength) return { valid: false, reason: 'truncated int array' };
        offset += Number(count) * 4;
      } else {
        if (offset + Number(count) > buffer.byteLength) return { valid: false, reason: 'truncated bool array' };
        offset += Number(count);
      }
      continue;
    }
    const widths: Record<number, number> = { 0: 1, 1: 2, 2: 4, 3: 8, 4: 4, 5: 8, 6: 2, 7: 4, 9: 8 };
    const width = widths[valueType];
    if (!width) return { valid: false, reason: `unsupported metadata type ${valueType}` };
    if (offset + width > buffer.byteLength) return { valid: false, reason: 'truncated metadata value' };
    offset += width;
  }

  if (declaredSize < buffer.byteLength) return { valid: false, reason: 'declared size is smaller than the header' };
  return { valid: true, version, tensorCount };
}
