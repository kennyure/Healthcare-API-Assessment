import { describe, it } from 'node:test';
import assert from 'node:assert';
import { analyzePatient, analyzeAllPatients } from '../src/risk-engine.js';

describe('risk-engine', () => {
  it('scores blood pressure boundaries', () => {
    const low = analyzePatient({ patient_id: 'A', blood_pressure: '118/78', age: 30, temperature: 98.6 });
    const elevated = analyzePatient({ patient_id: 'B', blood_pressure: '125/75', age: 30, temperature: 98.6 });
    const stage1 = analyzePatient({ patient_id: 'C', blood_pressure: '132/82', age: 30, temperature: 98.6 });
    const stage2 = analyzePatient({ patient_id: 'D', blood_pressure: '145/92', age: 30, temperature: 98.6 });

    assert.strictEqual(low.breakdown.bp.score, 1);
    assert.strictEqual(elevated.breakdown.bp.score, 2);
    assert.strictEqual(stage1.breakdown.bp.score, 3);
    assert.strictEqual(stage2.breakdown.bp.score, 4);
  });

  it('flags invalid data and excludes from high-risk when configured', () => {
    const analysis = analyzeAllPatients([
      { patient_id: 'X', blood_pressure: 'INVALID', age: 70, temperature: 102 },
      { patient_id: 'Y', blood_pressure: '150/95', age: 70, temperature: 102 }
    ]);

    assert.deepStrictEqual(new Set(analysis.dataQualityIssues), new Set(['X']));
    assert.ok(analysis.highRiskPatients.includes('Y'));
    assert.ok(!analysis.highRiskPatients.includes('X'));
  });

  it('identifies fever and high-risk totals', () => {
    const patient = analyzePatient({ patient_id: 'Z', blood_pressure: '130/85', age: 40, temperature: 100 });
    assert.ok(patient.hasFever);
    assert.ok(patient.isHighRisk);
  });
});

