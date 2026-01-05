import { postAssessment } from './api-client.js';
import { logger } from './logger.js';

export const submitAssessment = async (payload) => {
  logger.info('Submitting assessment', {
    highRiskCount: payload.high_risk_patients.length,
    feverCount: payload.fever_patients.length,
    dataQualityCount: payload.data_quality_issues.length
  });
  const response = await postAssessment(payload);
  logger.info('Submission response', { success: response?.success, status: response?.results?.status });
  return response;
};

