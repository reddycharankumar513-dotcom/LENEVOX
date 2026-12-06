import { safeFetchExternalText, validateSafePublicUrl } from '../security/ssrf.js';
import type { JobVerificationIndicator, JobVerificationReport, JobVerificationStatus } from '../../src/shared/types.js';

const SHORTENED_DOMAINS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'cutt.ly', 'rb.gy', 'shorturl.at',
]);

const OFFICIAL_CAREER_DOMAINS = [
  'careers.google.com',
  'jobs.careers.microsoft.com',
  'careers.microsoft.com',
  'amazon.jobs',
  'metacareers.com',
  'jobs.apple.com',
  'nvidia.wd5.myworkdayjobs.com',
  'careers.tcs.com',
  'ibegin.tcs.com',
  'careers.infosys.com',
  'careers.wipro.com',
  'myworkdayjobs.com',
  'greenhouse.io',
  'lever.co',
  'ashbyhq.com',
  'linkedin.com',
  'naukri.com',
  'internshala.com',
];

const SCAM_KEYWORDS = [
  { pattern: /registration\s*fee|security\s*deposit|training\s*fee|refundable\s*deposit/i, label: 'Mentions upfront registration, training, or deposit fees', severity: 'critical' as const },
  { pattern: /whatsapp\s*only|telegram\s*interview|dm\s*on\s*telegram/i, label: 'Requests off-platform messaging (WhatsApp/Telegram) for hiring', severity: 'warning' as const },
  { pattern: /guaranteed\s*job|100%\s*placement|no\s*interview\s*required|instant\s*offer/i, label: 'Unrealistic hiring guarantee without interview process', severity: 'warning' as const },
  { pattern: /aadhaar|pan\s*card|bank\s*pin|cvv|otp/i, label: 'Requests sensitive identity or banking credentials upfront', severity: 'critical' as const },
  { pattern: /@(gmail|yahoo|outlook|hotmail)\.com/i, label: 'References personal webmail instead of corporate recruiter domain', severity: 'warning' as const },
];

async function lookupRdap(domain: string): Promise<{ registrar?: string; registrationDate?: string; domainAgeDays?: number } | undefined> {
  const apexParts = domain.split('.');
  const rootDomain = apexParts.length > 2 ? apexParts.slice(-2).join('.') : domain;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(rootDomain)}`, {
      signal: controller.signal,
      headers: { Accept: 'application/rdap+json,application/json' },
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as any;
    const regEvent = Array.isArray(data.events)
      ? data.events.find((e: any) => e.eventAction === 'registration')
      : undefined;
    const registrationDate: string | undefined = regEvent?.eventDate;
    const domainAgeDays = registrationDate
      ? Math.max(0, Math.floor((Date.now() - Date.parse(registrationDate)) / (1000 * 60 * 60 * 24)))
      : undefined;

    let registrar: string | undefined;
    if (Array.isArray(data.entities)) {
      const regEntity = data.entities.find((e: any) => Array.isArray(e.roles) && e.roles.includes('registrar'));
      const fn = regEntity?.vcardArray?.[1]?.find((item: any) => item[0] === 'fn');
      if (fn && typeof fn[3] === 'string') registrar = fn[3];
    }
    return { registrar, registrationDate, domainAgeDays };
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

async function checkGoogleWebRisk(urlToCheck: string): Promise<'clean' | 'flagged' | 'unconfigured' | 'error'> {
  const apiKey = process.env.GOOGLE_WEB_RISK_API_KEY?.trim();
  if (!apiKey) return 'unconfigured';
  try {
    const endpoint = `https://webrisk.googleapis.com/v1/uris:search?threatTypes=MALWARE&threatTypes=SOCIAL_ENGINEERING&threatTypes=UNWANTED_SOFTWARE&uri=${encodeURIComponent(urlToCheck)}&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, { method: 'GET' });
    if (!res.ok) return 'error';
    const data = (await res.json()) as any;
    return data.threat ? 'flagged' : 'clean';
  } catch {
    return 'error';
  }
}

async function checkVirusTotal(urlToCheck: string): Promise<'clean' | 'flagged' | 'unconfigured' | 'error'> {
  const apiKey = process.env.VIRUSTOTAL_API_KEY?.trim();
  if (!apiKey) return 'unconfigured';
  try {
    const urlId = Buffer.from(urlToCheck).toString('base64url');
    const res = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      headers: { 'x-apikey': apiKey },
    });
    if (res.status === 404) return 'clean';
    if (!res.ok) return 'error';
    const data = (await res.json()) as any;
    const malicious = data?.data?.attributes?.last_analysis_stats?.malicious ?? 0;
    return malicious > 0 ? 'flagged' : 'clean';
  } catch {
    return 'error';
  }
}

export async function verifyJobPostingUrl(submittedUrl: string, optionalDescriptionText?: string): Promise<JobVerificationReport> {
  const parsed = await validateSafePublicUrl(submittedUrl);
  const host = parsed.hostname.toLowerCase();
  const isShortenedUrl = SHORTENED_DOMAINS.has(host);
  const httpsValid = parsed.protocol === 'https:';

  const indicators: JobVerificationIndicator[] = [];

  if (!httpsValid) {
    indicators.push({
      label: 'Insecure HTTP protocol',
      severity: 'warning',
      detail: 'URL uses unencrypted HTTP instead of HTTPS.',
    });
  } else {
    indicators.push({
      label: 'HTTPS transport enabled',
      severity: 'positive',
      detail: 'Note: HTTPS alone does not prove employer legitimacy.',
    });
  }

  if (isShortenedUrl) {
    indicators.push({
      label: 'URL shortener detected',
      severity: 'warning',
      detail: `Shortened domain (${host}) obscures the final destination.`,
    });
  }

  let finalUrl = parsed.toString();
  let finalHost = host;
  let fetchedTitle = '';
  let fetchedText = '';
  let statusCode = 0;
  let fetchSucceeded = false;

  try {
    const fetched = await safeFetchExternalText(parsed.toString());
    finalUrl = fetched.finalUrl;
    finalHost = new URL(finalUrl).hostname.toLowerCase();
    statusCode = fetched.statusCode;
    fetchSucceeded = fetched.statusCode >= 200 && fetched.statusCode < 400;

    const titleMatch = fetched.htmlText.match(/<title[^>]*>([^<]{1,160})<\/title>/i);
    if (titleMatch) fetchedTitle = titleMatch[1].replace(/\s+/g, ' ').trim();

    fetchedText = fetched.htmlText
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 15000);

    if (fetched.redirectCount > 0) {
      indicators.push({
        label: `Redirect chain (${fetched.redirectCount} hop${fetched.redirectCount > 1 ? 's' : ''})`,
        severity: finalHost !== host ? 'warning' : 'neutral',
        detail: `Resolved final destination: ${finalHost}`,
      });
    }

    if (statusCode === 404 || statusCode === 410) {
      indicators.push({
        label: 'Listing unavailable',
        severity: 'warning',
        detail: `Target returned HTTP ${statusCode}. Posting may be expired or removed.`,
      });
    }
  } catch (err) {
    indicators.push({
      label: 'Remote page retrieval unavailable',
      severity: 'neutral',
      detail: err instanceof Error ? err.message : 'Unable to fetch remote posting HTML.',
    });
  }

  const combinedText = `${optionalDescriptionText || ''} ${fetchedText}`.trim();
  for (const rule of SCAM_KEYWORDS) {
    if (rule.pattern.test(combinedText)) {
      indicators.push({
        label: rule.label,
        severity: rule.severity,
        detail: 'Detected in posting text or supplied description.',
      });
    }
  }

  const [rdapInfo, googleWebRisk, virusTotal] = await Promise.all([
    lookupRdap(finalHost),
    checkGoogleWebRisk(finalUrl),
    checkVirusTotal(finalUrl),
  ]);

  if (rdapInfo?.domainAgeDays !== undefined && rdapInfo.domainAgeDays < 60) {
    indicators.push({
      label: 'Recently registered domain',
      severity: 'warning',
      detail: `Domain registered ${rdapInfo.domainAgeDays} days ago (${rdapInfo.registrationDate?.slice(0, 10)}).`,
    });
  } else if (rdapInfo?.domainAgeDays !== undefined) {
    indicators.push({
      label: 'Established domain registration',
      severity: 'positive',
      detail: `RDAP age: ${rdapInfo.domainAgeDays} days${rdapInfo.registrar ? ` · Registrar: ${rdapInfo.registrar}` : ''}.`,
    });
  }

  if (googleWebRisk === 'flagged' || virusTotal === 'flagged') {
    indicators.push({
      label: 'Threat intelligence alert',
      severity: 'critical',
      detail: 'URL flagged by external threat reputation service.',
    });
  }

  const isKnownOfficialCareerHost = OFFICIAL_CAREER_DOMAINS.some(
    (allowed) => finalHost === allowed || finalHost.endsWith(`.${allowed}`)
  );

  let status: JobVerificationStatus = 'Unverified';
  const hasCritical = indicators.some((i) => i.severity === 'critical');
  const warningCount = indicators.filter((i) => i.severity === 'warning').length;

  if (statusCode === 404 || statusCode === 410) {
    status = 'Expired or unavailable';
  } else if (hasCritical) {
    status = 'High risk';
  } else if (warningCount >= 2) {
    status = 'Suspicious';
  } else if (isKnownOfficialCareerHost && httpsValid && googleWebRisk !== 'flagged') {
    status = 'Official source confirmed';
  } else if (fetchSucceeded && httpsValid && (rdapInfo?.domainAgeDays ?? 0) > 180 && warningCount === 0) {
    status = 'Likely legitimate';
  } else {
    status = 'Unverified';
  }

  const domainParts = finalHost.split('.');
  const companyGuess =
    domainParts.length >= 2 ? domainParts[domainParts.length - 2].toUpperCase() : finalHost;

  return {
    id: `jv_${Date.now()}`,
    submittedUrl: parsed.toString(),
    finalUrl,
    domain: finalHost,
    company: companyGuess,
    jobTitle: fetchedTitle || 'Job Posting Analysis',
    status,
    httpsValid,
    isShortenedUrl,
    rdapInfo,
    externalChecks: { googleWebRisk, virusTotal },
    indicators,
    officialCareersHint: `Verify directly on the company's official careers domain (avoid applying solely via unverified short links).`,
    recommendedActions: [
      status === 'High risk' || status === 'Suspicious'
        ? 'Do not pay any registration/training fee or share Aadhaar/PAN/banking details.'
        : 'Cross-check this role on the employer’s official corporate career website.',
      'Ensure recruiter communication comes from an official corporate email domain.',
    ],
    verifiedAt: new Date().toISOString(),
    disclaimer:
      'Job Shield surfaces technical and textual risk indicators. It does not guarantee employer authenticity or declare fraud without conclusive evidence.',
  };
}
