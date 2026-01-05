import { config } from './config.js';
import { logger } from './logger.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const calculateBackoff = (attempt) => {
  const delay = config.retry.baseDelayMs * Math.pow(2, attempt);
  const jitter = Math.random() * 250;
  return Math.min(delay + jitter, config.retry.maxDelayMs);
};

const withTimeout = (promise, ms) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return Promise.race([
    promise(controller),
    new Promise((_, reject) => {
      controller.signal.addEventListener('abort', () =>
        reject(new Error('Request aborted by timeout'))
      );
    })
  ]).finally(() => clearTimeout(timer));
};

const fetchWithRetry = async (url, options, attempt = 0) => {
  const doFetch = (controller) =>
    fetch(url, { ...options, signal: controller.signal });

  try {
    const response = await withTimeout(doFetch, config.retry.timeoutMs);

    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      const delay = retryAfter
        ? parseInt(retryAfter, 10) * 1000
        : calculateBackoff(attempt);
      logger.warn('Rate limited, retrying', { attempt, delay });
      await sleep(delay);
      if (attempt + 1 >= config.retry.maxAttempts) throw new Error('Max retries reached after 429');
      return fetchWithRetry(url, options, attempt + 1);
    }

    if (response.status >= 500 && attempt + 1 < config.retry.maxAttempts) {
      const delay = calculateBackoff(attempt);
      logger.warn('Server error, retrying', { status: response.status, attempt, delay });
      await sleep(delay);
      return fetchWithRetry(url, options, attempt + 1);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status}: ${response.statusText}${body ? ` :: ${body}` : ''}`);
    }

    return response.json();
  } catch (error) {
    if (attempt + 1 < config.retry.maxAttempts && error.message.includes('timeout')) {
      const delay = calculateBackoff(attempt);
      logger.warn('Timeout, retrying', { attempt, delay });
      await sleep(delay);
      return fetchWithRetry(url, options, attempt + 1);
    }
    if (attempt + 1 < config.retry.maxAttempts && error.name !== 'AbortError') {
      const delay = calculateBackoff(attempt);
      logger.warn('Fetch failed, retrying', { attempt, delay, message: error.message });
      await sleep(delay);
      return fetchWithRetry(url, options, attempt + 1);
    }
    throw error;
  }
};

const getHeaders = () => ({
  'x-api-key': config.apiKey,
  'Content-Type': 'application/json'
});

export const getPatientsPage = async (page = 1, limit = config.pagination.limit) => {
  const url = `${config.baseUrl}/patients?page=${page}&limit=${limit}`;
  return fetchWithRetry(url, { method: 'GET', headers: getHeaders() });
};

export const postAssessment = async (payload) => {
  const url = `${config.baseUrl}/submit-assessment`;
  return fetchWithRetry(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload)
  });
};
