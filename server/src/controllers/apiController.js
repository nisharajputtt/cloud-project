import { rateCard } from '../config/rateCard.js';
import { getPresetList } from '../config/presets.js';
import { getStorageInfo } from '../config/db.js';
import { validateAdvisorInput, validateAutoscaleInput, validateCostInput } from '../utils/validation.js';
import { calculateCostComparison } from '../services/costEngine.js';
import { generateRecommendation } from '../services/advisorEngine.js';
import { runAutoscaleSimulation } from '../services/autoscaleEngine.js';

export function getHealth(_req, res) {
  const storage = getStorageInfo();
  res.json({
    status: 'ok',
    project: 'CloudZen',
    service: 'CloudZen API',
    version: '2.0.0',
    storage: storage.mode,
    timestamp: new Date().toISOString(),
  });
}

export function getRateCard(_req, res) {
  res.json(rateCard);
}

export function getPresets(_req, res) {
  res.json({ presets: getPresetList() });
}

export function postCostEstimate(req, res) {
  const check = validateCostInput(req.body);
  if (!check.ok) {
    return res.status(400).json({ error: check.errors[0], details: check.errors });
  }
  const result = calculateCostComparison(check.data);
  return res.json(result);
}

export function postAdvisorRecommend(req, res) {
  const check = validateAdvisorInput(req.body);
  if (!check.ok) {
    return res.status(400).json({ error: check.errors[0], details: check.errors });
  }
  const result = generateRecommendation(check.data);
  return res.json(result);
}

export function postAutoscaleSimulate(req, res) {
  const check = validateAutoscaleInput(req.body);
  if (!check.ok) {
    return res.status(400).json({ error: check.errors[0], details: check.errors });
  }
  const result = runAutoscaleSimulation(check.data);
  return res.json(result);
}
