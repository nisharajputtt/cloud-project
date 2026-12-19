import { getInstanceSpec, rateCard } from '../config/rateCard.js';
import { workloadPresets } from '../config/presets.js';

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/**
 * Real 24-hour causal auto-scaling simulator following Cloud Hackathon 2026 Problem 2 rules:
 *  - Required instances: ceil(rps / (instanceCapacity * targetUtilization)), bounded below by minInstances
 *  - Scale-up delay: 1 hour (newly requested instances only serve traffic from the next hour)
 *  - Minimum instances: always >= 1 and <= maxInstances
 *  - Causal controller: hour h decisions take effect at hour h + scaleUpDelayHours (no future lookahead)
 */
export function runAutoscaleSimulation(input) {
  const {
    instanceType = 'vm-medium',
    minInstances = 1,
    maxInstances = 10,
    targetUtilizationPct = 70,
    scaleUpDelayHours = 1,
    workloadPreset = 'college-erp',
  } = input;

  const targetUtilization = targetUtilizationPct / 100;
  const spec = getInstanceSpec(instanceType);
  const preset = workloadPresets[workloadPreset] || workloadPresets['college-erp'];
  const hourlyRps = Array.isArray(input.hourlyRps) && input.hourlyRps.length === 24
    ? input.hourlyRps
    : preset.hourlyRps;

  const effectiveCapacityPerInstance = spec.capacityRps * targetUtilization;

  // pendingArrivals[h] = instances that finish provisioning and become active at the start of hour h
  const pendingArrivals = new Array(24).fill(0);
  let activeInstances = minInstances;
  let pendingDownTarget = null;

  const data = [];
  let totalCostDaily = 0;
  let totalOverProvisionedInstanceHours = 0;
  let overProvisionedCostDaily = 0;
  let slaBreachHours = 0;
  let hardOverloadHours = 0;
  let scaleUpEvents = 0;
  let scaleDownEvents = 0;

  for (let h = 0; h < 24; h++) {
    // 1. Apply scheduled arrivals (from scale-up delay) or scale-down from previous hour
    if (pendingArrivals[h] > 0) {
      activeInstances = Math.min(maxInstances, activeInstances + pendingArrivals[h]);
    } else if (pendingDownTarget !== null) {
      activeInstances = Math.max(minInstances, Math.min(maxInstances, pendingDownTarget));
    }
    pendingDownTarget = null;

    const rps = Number(hourlyRps[h]);
    const uncappedRequired = Math.max(minInstances, Math.ceil(rps / effectiveCapacityPerInstance));
    const requiredInstances = Math.min(maxInstances, uncappedRequired);
    const cappedByMax = uncappedRequired > maxInstances;

    const totalRawCapacity = activeInstances * spec.capacityRps;
    const totalTargetCapacity = totalRawCapacity * targetUtilization;

    // Raw CPU utilization % of currently active instances (can exceed 100% if overloaded!)
    const rawUtilizationPct = totalRawCapacity > 0 ? round2((rps / totalRawCapacity) * 100) : 0;
    const cpuUtilizationPct = Math.min(100, rawUtilizationPct);

    const slaBreach = rps > totalTargetCapacity + 1e-9;
    const hardOverload = rps > totalRawCapacity + 1e-9;

    let breachReason = 'None';
    if (hardOverload) {
      breachReason = cappedByMax ? 'Hard overload (>100% cap reached)' : 'Hard overload (>100% scale-up delay)';
    } else if (slaBreach) {
      breachReason = cappedByMax ? 'Max instance cap reached' : `Scale-up delay (${scaleUpDelayHours} hr)`;
    }

    if (slaBreach) slaBreachHours++;
    if (hardOverload) hardOverloadHours++;

    const overProvisioned = Math.max(0, activeInstances - uncappedRequired);
    const hourCost = round2(activeInstances * spec.hourlyRate);
    const hourWasteCost = round2(overProvisioned * spec.hourlyRate);

    totalCostDaily += hourCost;
    totalOverProvisionedInstanceHours += overProvisioned;
    overProvisionedCostDaily += hourWasteCost;

    // 2. Causal scaling controller decision for future hours
    const inFlightArrivals = pendingArrivals.slice(h + 1).reduce((s, n) => s + n, 0);
    const projectedInstances = activeInstances + inFlightArrivals;
    let scaleAction = 'Hold';
    let scaleDelta = 0;

    if (requiredInstances > projectedInstances) {
      const addCount = requiredInstances - projectedInstances;
      const arrivalHour = h + scaleUpDelayHours;
      if (scaleUpDelayHours === 0) {
        // Immediate scaling (only if user explicitly sets 0 delay)
        activeInstances = Math.min(maxInstances, activeInstances + addCount);
        scaleAction = `Scale up (+${addCount} active now)`;
      } else if (arrivalHour < 24) {
        pendingArrivals[arrivalHour] += addCount;
        scaleAction = `Scale up (+${addCount} → ${String(arrivalHour).padStart(2, '0')}:00)`;
      } else {
        scaleAction = `Scale up (+${addCount} queued past 23:00)`;
      }
      scaleDelta = addCount;
      scaleUpEvents++;
    } else if (requiredInstances < activeInstances && inFlightArrivals === 0 && h < 23) {
      scaleDelta = requiredInstances - activeInstances;
      pendingDownTarget = requiredInstances;
      scaleAction = `Scale down (${scaleDelta} → ${String(h + 1).padStart(2, '0')}:00)`;
      scaleDownEvents++;
    }

    data.push({
      hourIndex: h,
      hour: `${String(h).padStart(2, '0')}:00`,
      rps: round2(rps),
      requiredInstances,
      uncappedRequired,
      activeInstances,
      pendingIncoming: pendingArrivals[h],
      rawCapacityRps: totalRawCapacity,
      targetCapacityRps: round2(totalTargetCapacity),
      cpuUtilizationPct,
      rawUtilizationPct,
      slaBreach,
      hardOverload,
      cappedByMax,
      breachReason,
      overProvisioned,
      hourlyCost: hourCost,
      wasteCost: hourWasteCost,
      scaleAction,
      scaleDelta,
    });
  }

  const peakInstances = Math.max(...data.map((d) => d.activeInstances));
  const peakRequiredInstances = Math.max(...data.map((d) => d.requiredInstances));
  const averageInstances = round2(data.reduce((s, d) => s + d.activeInstances, 0) / 24);
  const peakRps = Math.max(...data.map((d) => d.rps));
  const averageRps = round2(data.reduce((s, d) => s + d.rps, 0) / 24);
  const monthlyProjectedCost = round2(totalCostDaily * 30);
  const overProvisionedCostMonthly = round2(overProvisionedCostDaily * 30);

  // Compare against static peak provisioning for insight
  const staticPeakCostDaily = round2(peakRequiredInstances * spec.hourlyRate * 24);
  const staticPeakCostMonthly = round2(staticPeakCostDaily * 30);
  const savingsVsStaticMonthly = round2(staticPeakCostMonthly - monthlyProjectedCost);

  return {
    settings: {
      instanceType: spec.id,
      instanceName: spec.name,
      instanceSpec: spec.spec,
      instanceCapacityRps: spec.capacityRps,
      hourlyRate: spec.hourlyRate,
      minInstances,
      maxInstances,
      targetUtilizationPct,
      effectiveCapacityPerInstance: round2(effectiveCapacityPerInstance),
      scaleUpDelayHours,
      workloadPreset,
    },
    data,
    summary: {
      peakInstances,
      peakRequiredInstances,
      averageInstances,
      peakRps,
      averageRps,
      slaBreachHours,
      hardOverloadHours,
      scaleUpEvents,
      scaleDownEvents,
      totalOverProvisionedInstanceHours,
      dailyCost: round2(totalCostDaily),
      monthlyProjectedCost,
      overProvisionedCostDaily: round2(overProvisionedCostDaily),
      overProvisionedCostMonthly,
      staticPeakCostMonthly,
      savingsVsStaticMonthly,
      costTimeBasis: '24-hour simulated compute cost (projected × 30 days = 720 hrs/month)',
      currency: 'INR',
    },
    policy: `Target ${targetUtilizationPct}% utilization (${round2(effectiveCapacityPerInstance)} eff. req/s per ${spec.name}), min ${minInstances} / max ${maxInstances} instances, ${scaleUpDelayHours}-hour scale-up delay.`,
    formula: `required = max(${minInstances}, ceil(RPS / (${spec.capacityRps} × ${targetUtilization})))`,
    disclaimer: rateCard.disclaimer,
  };
}
