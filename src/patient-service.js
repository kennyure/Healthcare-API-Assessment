import { config } from './config.js';
import { getPatientsPage } from './api-client.js';
import { logger } from './logger.js';

const normalizePatients = (response) => {
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.patients)) return response.patients;
  if (Array.isArray(response)) return response;
  return [];
};

export const fetchAllPatients = async () => {
  const patients = [];
  let page = config.pagination.startPage;
  const limit = config.pagination.limit;

  while (page <= config.pagination.maxPages) {
    logger.info('Fetching page', { page, limit });
    const response = await getPatientsPage(page, limit);
    const data = normalizePatients(response);
    if (data.length === 0) break;
    patients.push(...data);

    const pagination = response.pagination || response.meta || {};
    const hasNext =
      pagination.hasNext ??
      pagination.has_next ??
      (pagination.totalPages && page < pagination.totalPages) ??
      false;

    if (!hasNext) break;
    page += 1;
  }

  const unique = new Map();
  for (const p of patients) {
    const id = p.patient_id || p.patientId || p.id;
    if (!id) continue;
    if (!unique.has(id)) unique.set(id, p);
  }

  const result = Array.from(unique.values());
  logger.info('Fetched patients', { count: result.length });
  return result;
};

