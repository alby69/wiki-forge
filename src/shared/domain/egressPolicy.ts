export interface EgressPolicy {
  allowedHosts?: readonly string[];
  allowedSchemes?: readonly string[];
}

export interface EgressDecision {
  allowed: boolean;
  reason?: string;
  url: string;
  scheme?: string;
  host?: string;
  resolvedIps?: string[];
}

export interface EgressAuditEntry extends EgressDecision {
  timestamp: string;
}

const auditLog: EgressAuditEntry[] = [];

export function clearEgressAuditLog(): void {
  auditLog.length = 0;
}

export function getEgressAuditLog(): EgressAuditEntry[] {
  return [...auditLog];
}

function record(decision: EgressDecision): EgressDecision {
  auditLog.push({ ...decision, timestamp: new Date().toISOString() });
  return decision;
}

export function isPrivateIp(ip: string): boolean {
  let normalized = ip.trim().toLowerCase();
  // Node's URL.hostname keeps IPv6 literals in brackets (e.g. "[::1]").
  if (normalized.startsWith('[') && normalized.endsWith(']')) {
    normalized = normalized.slice(1, -1);
  }
  if (normalized === '169.254.169.254') return true;
  if (normalized === 'localhost' || normalized === '0.0.0.0' || normalized === '::' || normalized === '::1') return true;

  const ipv4 = normalized.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const parts = ipv4.slice(1).map(Number);
    if (parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) return true;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (normalized.includes(':')) {
    if (normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80')) return true;
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice('::ffff:'.length);
      return isPrivateIp(mapped);
    }
    return false;
  }

  return false;
}

function hostMatchesAllowlist(host: string, allowed: readonly string[]): boolean {
  const lower = host.toLowerCase();
  return allowed.some((entry) => {
    const e = entry.trim().toLowerCase();
    if (e.startsWith('*.')) {
      const suffix = e.slice(1);
      return lower.endsWith(suffix) && lower.length > suffix.length;
    }
    return e === lower;
  });
}

function syncDecision(url: string, policy: EgressPolicy = {}): EgressDecision {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { allowed: false, reason: 'invalid URL', url };
  }

  const scheme = parsed.protocol.replace(/:$/, '');
  const host = parsed.hostname;

  const allowedSchemes = policy.allowedSchemes && policy.allowedSchemes.length > 0 ? policy.allowedSchemes : ['http', 'https'];
  if (!allowedSchemes.includes(scheme)) {
    return { allowed: false, reason: 'scheme not allowed', url, scheme, host };
  }

  if (policy.allowedHosts && policy.allowedHosts.length > 0 && !hostMatchesAllowlist(host, policy.allowedHosts)) {
    return { allowed: false, reason: 'host not in allowlist', url, scheme, host };
  }

  if (isPrivateIp(host)) {
    return { allowed: false, reason: 'host is not allowed (private/loopback/link-local/metadata)', url, scheme, host };
  }

  return { allowed: true, reason: 'ok', url, scheme, host };
}

export function evaluateEgressSync(url: string, policy: EgressPolicy = {}): EgressDecision {
  return record(syncDecision(url, policy));
}

export async function evaluateEgress(
  url: string,
  policy: EgressPolicy = {},
  options: { resolve?: (host: string) => Promise<string[]> } = {},
): Promise<EgressDecision> {
  const sync = syncDecision(url, policy);
  if (!sync.allowed || !sync.host) return record(sync);

  let resolver = options.resolve;
  if (!resolver) {
    try {
      const dns = await import('node:dns');
      resolver = async (host: string) => {
        try {
          const result = await dns.promises.lookup(host, { all: true });
          return result.map((r) => r.address);
        } catch {
          return [];
        }
      };
    } catch {
      resolver = async () => [];
    }
  }

  let resolved: string[] = [];
  try {
    resolved = await resolver(sync.host);
  } catch {
    resolved = [];
  }

  if (resolved.length === 0) {
    if (options.resolve) {
      return record({ allowed: false, reason: 'DNS resolution failed', url: sync.url, scheme: sync.scheme, host: sync.host });
    }
  }

  for (const ip of resolved) {
    if (isPrivateIp(ip)) {
      return record({
        allowed: false,
        reason: 'DNS resolves to private/loopback/link-local address',
        url: sync.url,
        scheme: sync.scheme,
        host: sync.host,
        resolvedIps: resolved,
      });
    }
  }

  return record({ allowed: true, reason: 'ok', url: sync.url, scheme: sync.scheme, host: sync.host, resolvedIps: resolved });
}

export const validateEgressUrl = evaluateEgressSync;
export const isEgressAllowed = evaluateEgressSync;
export const checkEgress = evaluateEgress;
