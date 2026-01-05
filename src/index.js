import { fetchAllPatients } from './patient-service.js';
import { analyzeAllPatients } from './risk-engine.js';
import { submitAssessment } from './submission-service.js';
import { logger } from './logger.js';

const run = async () => {
  logger.info('Starting assessment run');
  const patients = await fetchAllPatients();
  logger.info('Patients retrieved', { count: patients.length });

  const results = analyzeAllPatients(patients);
  logger.info('Analysis complete', {
    highRisk: results.highRiskPatients.length,
    fever: results.feverPatients.length,
    dataQuality: results.dataQualityIssues.length
  });

  const payload = {
    high_risk_patients: results.highRiskPatients,
    fever_patients: results.feverPatients,
    data_quality_issues: results.dataQualityIssues
  };

  const response = await submitAssessment(payload);
  logger.info('Done', { status: response?.results?.status, score: response?.results?.percentage });
};

run().catch((err) => {
  logger.error('Fatal error', { message: err.message, stack: err.stack });
  process.exitCode = 1;
});
