import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  'instance-data',
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // unique local
    if (lower.startsWith('fe80:')) return true; // link-local
    if (lower.startsWith('::ffff:')) {
      const v4 = lower.replace('::ffff:', '');
      return isPrivateOrReservedIp(v4);
    }
    return false;
  }

  return true;
}

export async function validateSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL syntax.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are permitted.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Embedded credentials in URLs are not permitted.');
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Access to internal or local hostnames is blocked.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Access to private, loopback, or metadata IP addresses is blocked.');
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0) {
      throw new Error('Domain did not resolve to any DNS records.');
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        throw new Error('Resolved IP address belongs to a blocked private or metadata network.');
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('blocked')) {
      throw err;
    }
    // DNS may fail in offline sandboxes; allow caller to mark URL unverified without leaking local network
    throw new Error(`DNS resolution failed for ${host}.`);
  }

  return parsed;
}

export async function safeFetchExternalText(
  rawUrl: string,
  options: { timeoutMs?: number; maxBytes?: number; maxRedirects?: number } = {}
): Promise<{ finalUrl: string; statusCode: number; htmlText: string; redirectCount: number }> {
  const timeoutMs = options.timeoutMs ?? 6000;
  const maxBytes = options.maxBytes ?? 300_000;
  const maxRedirects = options.maxRedirects ?? 4;

  let currentUrl = await validateSafePublicUrl(rawUrl);
  let redirectCount = 0;

  while (redirectCount <= maxRedirects) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'LearnovaJobShieldBot/1.0 (+https://learnova.in)',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return { finalUrl: currentUrl.toString(), statusCode: response.status, htmlText: '', redirectCount };
        }
        const nextUrl = new URL(location, currentUrl);
        currentUrl = await validateSafePublicUrl(nextUrl.toString());
        redirectCount += 1;
        continue;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        return { finalUrl: currentUrl.toString(), statusCode: response.status, htmlText: '', redirectCount };
      }

      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            chunks.push(value.subarray(0, value.byteLength - (total - maxBytes)));
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }

      const decoder = new TextDecoder('utf-8', { fatal: false });
      const htmlText = decoder.decode(Buffer.concat(chunks));
      return {
        finalUrl: currentUrl.toString(),
        statusCode: response.status,
        htmlText,
        redirectCount,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Exceeded maximum safe redirect hops.');
}
