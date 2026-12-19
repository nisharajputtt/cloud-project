import fs from 'node:fs';
import crypto from 'node:crypto';
import { getMongoDb, getScenariosFilePath, getStorageInfo } from '../config/db.js';
import { workloadPresets } from '../config/presets.js';
import { calculateCostComparison } from './costEngine.js';
import { generateRecommendation } from './advisorEngine.js';
import { runAutoscaleSimulation } from './autoscaleEngine.js';

function buildSeedScenarios() {
  const keys = ['college-erp', 'food-delivery', 'ecommerce'];
  return keys.map((key, idx) => {
    const p = workloadPresets[key];
    const workload = {
      workloadName: p.name,
      appType: p.appType,
      users: p.users,
      avgRps: p.avgRps,
      peakRps: p.peakRps,
      storageGb: p.storageGb,
      transferGb: p.transferGb,
      budgetMonthly: p.budgetMonthly,
      sensitivity: p.sensitivity,
      trafficPattern: p.trafficPattern,
      controlNeed: p.controlNeed,
      teamSize: p.teamSize,
      multiOrgShared: p.multiOrgShared,
      vmSize: p.vmSize,
      sizingBasis: 'average',
      targetUtilization: p.targetUtilization,
      minInstances: p.minInstances,
      maxInstances: p.maxInstances,
      scaleUpDelayHours: 1,
      workloadPreset: p.id,
      hourlyRps: p.hourlyRps,
    };

    const recommendation = generateRecommendation(workload);
    const costComparison = calculateCostComparison({
      vmSize: workload.vmSize,
      sizingBasis: workload.sizingBasis,
      avgRps: workload.avgRps,
      peakRps: workload.peakRps,
      users: workload.users,
      storageGb: workload.storageGb,
      transferGb: workload.transferGb,
      targetUtilization: workload.targetUtilization / 100,
      hours: 720,
      budgetMonthly: workload.budgetMonthly,
    });
    const autoscaleSimulation = runAutoscaleSimulation({
      instanceType: `vm-${workload.vmSize}`,
      minInstances: workload.minInstances,
      maxInstances: workload.maxInstances,
      targetUtilizationPct: workload.targetUtilization,
      scaleUpDelayHours: 1,
      workloadPreset: workload.workloadPreset,
      hourlyRps: workload.hourlyRps,
    });

    const createdAt = new Date(Date.now() - (3 - idx) * 3600 * 1000).toISOString();
    return {
      id: `sample-${key}`,
      name: `${p.name} (Sample)`,
      isSample: true,
      workload,
      serviceModel: recommendation.serviceModel,
      deploymentModel: recommendation.deploymentModel,
      recommendation,
      costComparison,
      autoscaleSimulation,
      createdAt,
      updatedAt: createdAt,
    };
  });
}

function readJsonStore() {
  const filePath = getScenariosFilePath();
  if (!fs.existsSync(filePath)) {
    const initial = { initialized: true, scenarios: buildSeedScenarios() };
    writeJsonStore(initial);
    return initial;
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) {
    return { initialized: true, scenarios: parsed };
  }
  return {
    initialized: Boolean(parsed.initialized),
    scenarios: Array.isArray(parsed.scenarios) ? parsed.scenarios : [],
  };
}

function writeJsonStore(store) {
  const filePath = getScenariosFilePath();
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export async function ensureSeeded() {
  const { mode } = getStorageInfo();
  if (mode === 'mongodb') {
    const db = getMongoDb();
    const meta = await db.collection('meta').findOne({ _id: 'seed_state' });
    if (!meta) {
      const seeds = buildSeedScenarios();
      if (seeds.length > 0) {
        await db.collection('scenarios').insertMany(seeds.map((s) => ({ ...s, _id: s.id })));
      }
      await db.collection('meta').insertOne({ _id: 'seed_state', initialized: true, seededAt: new Date().toISOString() });
    }
    return;
  }
  readJsonStore();
}

export async function listScenarios() {
  const { mode } = getStorageInfo();
  if (mode === 'mongodb') {
    const db = getMongoDb();
    const docs = await db.collection('scenarios').find({}).sort({ createdAt: -1 }).toArray();
    return docs.map(({ _id, ...rest }) => rest);
  }
  const store = readJsonStore();
  return [...store.scenarios].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getScenarioById(id) {
  const { mode } = getStorageInfo();
  if (mode === 'mongodb') {
    const db = getMongoDb();
    const doc = await db.collection('scenarios').findOne({ id });
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return rest;
  }
  const store = readJsonStore();
  return store.scenarios.find((s) => s.id === id) || null;
}

export async function createScenario(payload) {
  const now = new Date().toISOString();
  const id = `scn-${crypto.randomUUID().slice(0, 8)}`;
  const scenario = {
    id,
    name: String(payload.name || payload.workload?.workloadName || 'Saved Scenario').trim().slice(0, 120),
    isSample: false,
    workload: payload.workload || {},
    serviceModel: payload.serviceModel || payload.recommendation?.serviceModel || null,
    deploymentModel: payload.deploymentModel || payload.recommendation?.deploymentModel || null,
    recommendation: payload.recommendation || null,
    costComparison: payload.costComparison || null,
    autoscaleSimulation: payload.autoscaleSimulation || null,
    createdAt: now,
    updatedAt: now,
  };

  const { mode } = getStorageInfo();
  if (mode === 'mongodb') {
    const db = getMongoDb();
    await db.collection('scenarios').insertOne({ ...scenario, _id: id });
    return scenario;
  }

  const store = readJsonStore();
  store.scenarios.unshift(scenario);
  writeJsonStore(store);
  return scenario;
}

export async function updateScenario(id, payload) {
  const now = new Date().toISOString();
  const { mode } = getStorageInfo();
  if (mode === 'mongodb') {
    const db = getMongoDb();
    const existing = await db.collection('scenarios').findOne({ id });
    if (!existing) return null;
    const { _id, ...rest } = existing;
    const updated = {
      ...rest,
      ...payload,
      id,
      name: payload.name ? String(payload.name).trim().slice(0, 120) : rest.name,
      isSample: false,
      updatedAt: now,
    };
    await db.collection('scenarios').replaceOne({ id }, { ...updated, _id: id });
    return updated;
  }

  const store = readJsonStore();
  const idx = store.scenarios.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  const updated = {
    ...store.scenarios[idx],
    ...payload,
    id,
    name: payload.name ? String(payload.name).trim().slice(0, 120) : store.scenarios[idx].name,
    isSample: false,
    updatedAt: now,
  };
  store.scenarios[idx] = updated;
  writeJsonStore(store);
  return updated;
}

export async function deleteScenario(id) {
  const { mode } = getStorageInfo();
  if (mode === 'mongodb') {
    const db = getMongoDb();
    const result = await db.collection('scenarios').deleteOne({ id });
    return result.deletedCount > 0;
  }
  const store = readJsonStore();
  const before = store.scenarios.length;
  store.scenarios = store.scenarios.filter((s) => s.id !== id);
  if (store.scenarios.length === before) return false;
  writeJsonStore(store);
  return true;
}
