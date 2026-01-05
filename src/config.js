import 'dotenv/config';

const toNumber = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const apiKey =
  process.env.X_API_KEY ||
  process.env.ASSESSMENT_API_KEY ||
  process.env.API_KEY;

const resolvedApiKey = apiKey || (process.env.NODE_ENV === 'test' ? 'test-key' : null);

if (!resolvedApiKey) {
  throw new Error('Missing API key. Set X_API_KEY (or ASSESSMENT_API_KEY).');
}

export const config = {
  apiKey: resolvedApiKey,
  baseUrl: process.env.BASE_URL || 'https://assessment.ksensetech.com/api',
  pagination: {
    limit: toNumber(process.env.PAGE_LIMIT, 20),
    startPage: 1,
    maxPages: toNumber(process.env.MAX_PAGES, 20)
  },
  retry: {
    maxAttempts: toNumber(process.env.MAX_RETRY_ATTEMPTS, 5),
    baseDelayMs: toNumber(process.env.RETRY_BASE_DELAY_MS, 500),
    maxDelayMs: toNumber(process.env.RETRY_MAX_DELAY_MS, 8000),
    timeoutMs: toNumber(process.env.FETCH_TIMEOUT_MS, 15000)
  },
  thresholds: {
    highRiskScore: toNumber(process.env.HIGH_RISK_SCORE, 4),
    highRiskStrictGreater: process.env.HIGH_RISK_STRICT === 'true',
    feverTemp: toNumber(process.env.FEVER_TEMP, 99.6),
    highFeverTemp: toNumber(process.env.HIGH_FEVER_TEMP, 101.0)
  },
  policy: {
    excludeDataQualityFromHighRisk:
      (process.env.EXCLUDE_DATA_QUALITY_FROM_HIGH_RISK || 'true') !== 'false'
  }
};

