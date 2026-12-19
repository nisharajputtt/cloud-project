import {
  createScenario,
  deleteScenario,
  getScenarioById,
  listScenarios,
  updateScenario,
} from '../services/scenarioStore.js';
import { calculateCostComparison } from '../services/costEngine.js';
import { generateRecommendation } from '../services/advisorEngine.js';
import { runAutoscaleSimulation } from '../services/autoscaleEngine.js';
import { validateAdvisorInput, validateAutoscaleInput, validateCostInput } from '../utils/validation.js';

export async function getAllScenarios(_req, res) {
  try {
    const scenarios = await listScenarios();
    res.json({ count: scenarios.length, scenarios });
  } catch (err) {
    console.error('Failed to list scenarios:', err);
    res.status(500).json({ error: 'Could not retrieve saved scenarios.' });
  }
}

export async function getOneScenario(req, res) {
  try {
    const scenario = await getScenarioById(req.params.id);
    if (!scenario) return res.status(404).json({ error: 'Scenario not found.' });
    res.json(scenario);
  } catch (err) {
    console.error('Failed to get scenario:', err);
    res.status(500).json({ error: 'Could not retrieve scenario.' });
  }
}

export async function postScenario(req, res) {
  try {
    const body = req.body || {};
    const name = String(body.name || body.workload?.workloadName || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Scenario name is required.' });
    }

    const workload = body.workload || {};

    // Recompute missing or stale analytical sections on the server for consistency
    let recommendation = body.recommendation || null;
    if (!recommendation) {
      const advisorCheck = validateAdvisorInput({ ...workload, workloadName: name });
      if (advisorCheck.ok) recommendation = generateRecommendation(advisorCheck.data);
    }

    let costComparison = body.costComparison || null;
    if (!costComparison) {
      const costCheck = validateCostInput(workload);
      if (costCheck.ok) costComparison = calculateCostComparison(costCheck.data);
    }

    let autoscaleSimulation = body.autoscaleSimulation || null;
    if (!autoscaleSimulation) {
      const scaleCheck = validateAutoscaleInput({
        ...workload,
        instanceType: workload.instanceType || (workload.vmSize ? `vm-${workload.vmSize}` : 'vm-medium'),
        targetUtilization: workload.targetUtilization ?? 70,
      });
      if (scaleCheck.ok) autoscaleSimulation = runAutoscaleSimulation(scaleCheck.data);
    }

    const created = await createScenario({
      name,
      workload,
      serviceModel: body.serviceModel || recommendation?.serviceModel || null,
      deploymentModel: body.deploymentModel || recommendation?.deploymentModel || null,
      recommendation,
      costComparison,
      autoscaleSimulation,
    });

    res.status(201).json(created);
  } catch (err) {
    console.error('Failed to create scenario:', err);
    res.status(500).json({ error: 'Could not save scenario.' });
  }
}

export async function putScenario(req, res) {
  try {
    const body = req.body || {};
    const updated = await updateScenario(req.params.id, body);
    if (!updated) return res.status(404).json({ error: 'Scenario not found.' });
    res.json(updated);
  } catch (err) {
    console.error('Failed to update scenario:', err);
    res.status(500).json({ error: 'Could not update scenario.' });
  }
}

export async function removeScenario(req, res) {
  try {
    const deleted = await deleteScenario(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Scenario not found.' });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    console.error('Failed to delete scenario:', err);
    res.status(500).json({ error: 'Could not delete scenario.' });
  }
}
