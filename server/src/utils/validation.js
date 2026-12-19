/**
 * Shared input validation helpers returning clear, user-facing errors.
 */
export function parseNumber(value, { label, min = 0, max = Number.MAX_SAFE_INTEGER, integer = false, defaultValue } = {}) {
  if (value === undefined || value === null || value === '') {
    if (defaultValue !== undefined) return { ok: true, value: defaultValue };
    return { ok: false, error: `${label} is required.` };
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return { ok: false, error: `${label} must be a valid number.` };
  }
  if (integer && !Number.isInteger(num)) {
    return { ok: false, error: `${label} must be a whole number.` };
  }
  if (num < min) {
    return { ok: false, error: `${label} cannot be less than ${min}.` };
  }
  if (num > max) {
    return { ok: false, error: `${label} cannot exceed ${max.toLocaleString('en-IN')}.` };
  }
  return { ok: true, value: num };
}

export function validateCostInput(body = {}) {
  const errors = [];
  const vmSizeRaw = String(body.vmSize ?? 'medium').toLowerCase();
  const vmSize = ['small', 'medium', 'large'].includes(vmSizeRaw) ? vmSizeRaw : null;
  if (!vmSize) errors.push('VM size must be small, medium, or large.');

  const sizingBasisRaw = String(body.sizingBasis ?? 'average').toLowerCase();
  const sizingBasis = ['average', 'peak'].includes(sizingBasisRaw) ? sizingBasisRaw : 'average';

  const avgRps = parseNumber(body.avgRps, { label: 'Average requests/sec', min: 0, max: 100000, defaultValue: 185 });
  const peakRps = parseNumber(body.peakRps, { label: 'Peak requests/sec', min: 0, max: 200000, defaultValue: 460 });
  const users = parseNumber(body.users, { label: 'Expected users', min: 1, max: 10000000, integer: true, defaultValue: 150 });
  const storageGb = parseNumber(body.storageGb, { label: 'Storage (GB)', min: 0, max: 10000000, defaultValue: 500 });
  const transferGb = parseNumber(body.transferGb, { label: 'Outbound data transfer (GB)', min: 0, max: 10000000, defaultValue: 300 });
  const targetUtilizationPct = parseNumber(body.targetUtilization, { label: 'Target utilization (%)', min: 10, max: 100, defaultValue: 70 });
  const hours = parseNumber(body.hours, { label: 'Monthly hours', min: 1, max: 744, defaultValue: 720 });
  const budgetMonthly = parseNumber(body.budgetMonthly, { label: 'Monthly budget (INR)', min: 0, max: 1000000000, defaultValue: 0 });

  for (const r of [avgRps, peakRps, users, storageGb, transferGb, targetUtilizationPct, hours, budgetMonthly]) {
    if (!r.ok) errors.push(r.error);
  }

  if (avgRps.ok && peakRps.ok && peakRps.value < avgRps.value) {
    errors.push('Peak requests/sec must be greater than or equal to average requests/sec.');
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      vmSize,
      sizingBasis,
      avgRps: avgRps.value,
      peakRps: peakRps.value,
      users: users.value,
      storageGb: storageGb.value,
      transferGb: transferGb.value,
      targetUtilization: targetUtilizationPct.value / 100,
      targetUtilizationPct: targetUtilizationPct.value,
      hours: hours.value,
      budgetMonthly: budgetMonthly.value,
    },
  };
}

export function validateAutoscaleInput(body = {}) {
  const errors = [];
  const allowedInstances = ['vm-small', 'vm-medium', 'vm-large', 'paas', 'small', 'medium', 'large'];
  const instanceRaw = String(body.instanceType ?? 'vm-medium').toLowerCase();
  if (!allowedInstances.includes(instanceRaw)) {
    errors.push('Instance type must be vm-small, vm-medium, vm-large, or paas.');
  }

  const minRes = parseNumber(body.minInstances ?? body.baseInstances, {
    label: 'Minimum instances',
    min: 1,
    max: 500,
    integer: true,
    defaultValue: 1,
  });
  const maxRes = parseNumber(body.maxInstances, {
    label: 'Maximum instances',
    min: 1,
    max: 500,
    integer: true,
    defaultValue: 10,
  });
  const utilRes = parseNumber(body.targetUtilization ?? body.threshold, {
    label: 'Target utilization (%)',
    min: 10,
    max: 95,
    defaultValue: 70,
  });
  const delayRes = parseNumber(body.scaleUpDelayHours, {
    label: 'Scale-up delay (hours)',
    min: 0,
    max: 6,
    integer: true,
    defaultValue: 1,
  });

  for (const r of [minRes, maxRes, utilRes, delayRes]) {
    if (!r.ok) errors.push(r.error);
  }

  if (minRes.ok && maxRes.ok && minRes.value > maxRes.value) {
    errors.push(`Minimum instances (${minRes.value}) cannot be greater than maximum instances (${maxRes.value}).`);
  }

  let hourlyRps = null;
  if (Array.isArray(body.hourlyRps)) {
    if (body.hourlyRps.length !== 24) {
      errors.push('Hourly workload curve must contain exactly 24 hourly RPS values.');
    } else {
      const parsed = [];
      for (let i = 0; i < 24; i++) {
        const v = Number(body.hourlyRps[i]);
        if (!Number.isFinite(v) || v < 0 || v > 200000) {
          errors.push(`Hour ${String(i).padStart(2, '0')}:00 RPS must be a number between 0 and 200,000.`);
          break;
        }
        parsed.push(Math.round(v * 100) / 100);
      }
      if (parsed.length === 24) hourlyRps = parsed;
    }
  }

  if (errors.length > 0) return { ok: false, errors };

  const normalizedType = ['small', 'medium', 'large'].includes(instanceRaw) ? `vm-${instanceRaw}` : instanceRaw;

  return {
    ok: true,
    data: {
      instanceType: normalizedType,
      minInstances: minRes.value,
      maxInstances: maxRes.value,
      targetUtilizationPct: utilRes.value,
      targetUtilization: utilRes.value / 100,
      scaleUpDelayHours: delayRes.value,
      hourlyRps,
      workloadPreset: body.workloadPreset ? String(body.workloadPreset) : 'college-erp',
    },
  };
}

export function validateAdvisorInput(body = {}) {
  const errors = [];
  const workloadName = String(body.workloadName ?? 'Untitled Workload').trim().slice(0, 120) || 'Untitled Workload';
  const appType = String(body.appType ?? body.workload ?? 'web-app').toLowerCase();
  const sensitivity = String(body.sensitivity ?? 'medium').toLowerCase();
  const trafficPattern = String(body.trafficPattern ?? 'business-hours').toLowerCase();
  const controlNeed = String(body.controlNeed ?? body.control ?? 'medium').toLowerCase();
  const teamSize = String(body.teamSize ?? body.technicalTeam ?? 'small').toLowerCase();

  const users = parseNumber(body.users, { label: 'Expected users', min: 1, max: 10000000, integer: true, defaultValue: 500 });
  const avgRps = parseNumber(body.avgRps, { label: 'Average requests/sec', min: 0, max: 100000, defaultValue: 120 });
  const peakRps = parseNumber(body.peakRps, { label: 'Peak requests/sec', min: 0, max: 200000, defaultValue: 300 });
  const storageGb = parseNumber(body.storageGb, { label: 'Storage (GB)', min: 0, max: 10000000, defaultValue: 500 });
  const transferGb = parseNumber(body.transferGb, { label: 'Outbound data transfer (GB)', min: 0, max: 10000000, defaultValue: 300 });
  const budgetMonthly = parseNumber(body.budgetMonthly, { label: 'Monthly budget (INR)', min: 0, max: 1000000000, defaultValue: 25000 });

  for (const r of [users, avgRps, peakRps, storageGb, transferGb, budgetMonthly]) {
    if (!r.ok) errors.push(r.error);
  }
  if (avgRps.ok && peakRps.ok && peakRps.value < avgRps.value) {
    errors.push('Peak requests/sec must be greater than or equal to average requests/sec.');
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      workloadName,
      appType,
      users: users.value,
      avgRps: avgRps.value,
      peakRps: peakRps.value,
      storageGb: storageGb.value,
      transferGb: transferGb.value,
      budgetMonthly: budgetMonthly.value,
      sensitivity: ['low', 'medium', 'high'].includes(sensitivity) ? sensitivity : 'medium',
      trafficPattern: ['steady', 'business-hours', 'spiky', 'seasonal'].includes(trafficPattern) ? trafficPattern : 'business-hours',
      controlNeed: ['low', 'medium', 'high'].includes(controlNeed) ? controlNeed : 'medium',
      teamSize: ['small', 'medium', 'large'].includes(teamSize) ? teamSize : 'small',
      multiOrgShared: Boolean(body.multiOrgShared),
    },
  };
}
