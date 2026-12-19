import { Router } from 'express';
import {
  getHealth,
  getPresets,
  getRateCard,
  postAdvisorRecommend,
  postAutoscaleSimulate,
  postCostEstimate,
} from '../controllers/apiController.js';
import {
  getAllScenarios,
  getOneScenario,
  postScenario,
  putScenario,
  removeScenario,
} from '../controllers/scenarioController.js';

const router = Router();

router.get('/health', getHealth);
router.get('/rate-card', getRateCard);
router.get('/presets', getPresets);

router.post('/advisor/recommend', postAdvisorRecommend);
router.post('/cost/estimate', postCostEstimate);
router.post('/autoscale/simulate', postAutoscaleSimulate);

router.get('/scenarios', getAllScenarios);
router.get('/scenarios/:id', getOneScenario);
router.post('/scenarios', postScenario);
router.put('/scenarios/:id', putScenario);
router.delete('/scenarios/:id', removeScenario);

export default router;
