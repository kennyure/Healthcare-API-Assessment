import { config } from './config.js';

const parseBloodPressure = (bp) => {
  if (bp === null || bp === undefined || bp === '') return null;
  
  const str = String(bp).trim();
  if (!str.includes('/')) return null;
  
  const [systolicStr, diastolicStr] = str.split('/');
  const systolic = parseFloat(systolicStr);
  const diastolic = parseFloat(diastolicStr);
  
  if (isNaN(systolic) || isNaN(diastolic)) return null;
  if (systolicStr.trim() === '' || diastolicStr.trim() === '') return null;
  
  return { systolic, diastolic };
};

const calculateBPScore = (bp) => {
  const parsed = parseBloodPressure(bp);
  if (!parsed) return { score: 0, valid: false };
  
  const { systolic, diastolic } = parsed;
  
  if (systolic >= 140 || diastolic >= 90) return { score: 4, valid: true };
  if (systolic >= 130 || diastolic > 80) return { score: 3, valid: true };
  if (systolic >= 120 && diastolic <= 80) return { score: 2, valid: true };
  if (systolic < 120 && diastolic < 80) return { score: 1, valid: true };
  
  return { score: 1, valid: true };
};

const parseTemperature = (temp) => {
  if (temp === null || temp === undefined || temp === '') return null;
  const value = typeof temp === 'number' ? temp : parseFloat(String(temp).trim());
  return isNaN(value) ? null : value;
};

const calculateTempScore = (temp) => {
  const value = parseTemperature(temp);
  if (value === null) return { score: 0, valid: false };
  
  if (value >= config.thresholds.highFeverTemp) return { score: 2, valid: true };
  if (value >= config.thresholds.feverTemp) return { score: 1, valid: true };
  return { score: 0, valid: true };
};

const parseAge = (age) => {
  if (age === null || age === undefined || age === '') return null;
  const value = typeof age === 'number' ? age : parseFloat(String(age).trim());
  return isNaN(value) ? null : value;
};

const calculateAgeScore = (age) => {
  const value = parseAge(age);
  if (value === null) return { score: 0, valid: false };
  
  if (value > 65) return { score: 2, valid: true };
  return { score: 1, valid: true };
};

export const analyzePatient = (patient) => {
  const patientId = patient.patient_id || patient.patientId || patient.id;
  
  const bp = patient.blood_pressure || patient.bloodPressure || patient.bp;
  const temp = patient.temperature || patient.temp;
  const age = patient.age;
  
  const bpResult = calculateBPScore(bp);
  const tempResult = calculateTempScore(temp);
  const ageResult = calculateAgeScore(age);
  
  const totalScore = bpResult.score + tempResult.score + ageResult.score;
  const hasDataQualityIssue = !bpResult.valid || !tempResult.valid || !ageResult.valid;
  
  const tempValue = parseTemperature(temp);
  const hasFever = tempValue !== null && tempValue >= config.thresholds.feverTemp;
  const isHighRisk = config.thresholds.highRiskStrictGreater
    ? totalScore > config.thresholds.highRiskScore
    : totalScore >= config.thresholds.highRiskScore;
  
  return {
    patientId,
    totalScore,
    isHighRisk,
    hasFever,
    hasDataQualityIssue,
    breakdown: {
      bp: bpResult,
      temp: tempResult,
      age: ageResult
    }
  };
};

export const analyzeAllPatients = (patients) => {
  const results = {
    highRiskPatients: [],
    feverPatients: [],
    dataQualityIssues: [],
    allAnalysis: []
  };
  
  for (const patient of patients) {
    const analysis = analyzePatient(patient);
    results.allAnalysis.push(analysis);
    
    const canIncludeHighRisk = config.policy.excludeDataQualityFromHighRisk
      ? !analysis.hasDataQualityIssue
      : true;

    if (analysis.isHighRisk && canIncludeHighRisk) {
      results.highRiskPatients.push(analysis.patientId);
    }
    if (analysis.hasFever) {
      results.feverPatients.push(analysis.patientId);
    }
    if (analysis.hasDataQualityIssue) {
      results.dataQualityIssues.push(analysis.patientId);
    }
  }
  
  return results;
};
