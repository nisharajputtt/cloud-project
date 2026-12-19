import { BILLING_HOURS_PER_MONTH, rateCard } from '../config/rateCard.js';

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/**
 * Required instances for a given RPS load:
 *   ceil(rps / (instanceCapacity * targetUtilization)), minimum 1
 */
export function requiredInstancesForRps(rps, instanceCapacity, targetUtilization = rateCard.defaultTargetUtilization) {
  if (rps <= 0) return 1;
  const effectiveCap = instanceCapacity * targetUtilization;
  return Math.max(1, Math.ceil(rps / effectiveCap));
}

/**
 * Compare all five official infrastructure options from ABES Cloud Problem 2:
 *  1. On-demand IaaS
 *  2. Reserved IaaS (40% discount, 720 billed hours/month)
 *  3. PaaS (₹6/hour, 150 rps)
 *  4. SaaS (₹120/user/month, unlimited simulated infra capacity)
 *  5. On-premise (₹2,40,000 / 36 mo + ₹3,000/mo ops per VM Large-equivalent server)
 */
export function calculateCostComparison(input) {
  const {
    vmSize = 'medium',
    sizingBasis = 'average',
    avgRps = 185,
    peakRps = 460,
    users = 150,
    storageGb = 500,
    transferGb = 300,
    targetUtilization = rateCard.defaultTargetUtilization,
    hours = BILLING_HOURS_PER_MONTH,
    budgetMonthly = 0,
  } = input;

  const vm = rateCard.iaasVms[vmSize] || rateCard.iaasVms.medium;
  const paas = rateCard.paas;
  const onPrem = rateCard.onPremise;

  const storageCost = round2(storageGb * rateCard.storage.pricePerGbMonth);
  const transferCost = round2(transferGb * rateCard.dataTransferOut.pricePerGb);

  // RPS used for elastic cloud sizing vs fixed peak hardware sizing
  const cloudSizingRps = sizingBasis === 'peak' ? peakRps : avgRps;

  // 1. On-demand IaaS
  const onDemandInstances = requiredInstancesForRps(cloudSizingRps, vm.capacityRps, targetUtilization);
  const onDemandCompute = round2(onDemandInstances * vm.hourlyRate * hours);
  const onDemandTotal = round2(onDemandCompute + storageCost + transferCost);

  // 2. Reserved IaaS — always billed 720 hours/month with 40% discount
  const reservedInstances = requiredInstancesForRps(cloudSizingRps, vm.capacityRps, targetUtilization);
  const reservedHourlyDiscounted = round2(vm.hourlyRate * (1 - rateCard.reservedIaas.discountRate));
  const reservedHours = rateCard.reservedIaas.billedHoursPerMonth;
  const reservedCompute = round2(reservedInstances * reservedHourlyDiscounted * reservedHours);
  const reservedDiscountSavings = round2(
    reservedInstances * vm.hourlyRate * reservedHours * rateCard.reservedIaas.discountRate
  );
  const reservedTotal = round2(reservedCompute + storageCost + transferCost);

  // 3. PaaS App Instance
  const paasInstances = requiredInstancesForRps(cloudSizingRps, paas.capacityRps, targetUtilization);
  const paasCompute = round2(paasInstances * paas.hourlyRate * hours);
  const paasTotal = round2(paasCompute + storageCost + transferCost);

  // 4. SaaS Subscription (user licences only; no separate infra/storage/egress charge)
  const saasLicences = round2(users * rateCard.saas.pricePerUserMonth);
  const saasTotal = saasLicences;

  // 5. On-premise Server (VM Large equivalent = 400 rps; physical capacity must handle peak RPS)
  const onPremServers = requiredInstancesForRps(peakRps, onPrem.capacityRps, targetUtilization);
  const onPremHardwareAmortized = round2(onPremServers * onPrem.monthlyAmortizedCost);
  const onPremOps = round2(onPremServers * onPrem.monthlyOpsCost);
  const onPremTotal = round2(onPremHardwareAmortized + onPremOps + storageCost + transferCost);

  const rawOptions = [
    {
      id: 'on-demand-iaas',
      name: 'On-demand IaaS',
      shortName: 'IaaS On-demand',
      category: 'IaaS',
      instances: onDemandInstances,
      instanceLabel: `${onDemandInstances} × ${vm.name} (${vm.spec})`,
      unitRateText: `₹${vm.hourlyRate}/hr × ${hours} hrs`,
      capacityRps: onDemandInstances * vm.capacityRps,
      effectiveCapacityRps: round2(onDemandInstances * vm.capacityRps * targetUtilization),
      breakdown: {
        compute: onDemandCompute,
        memory: 0, // Bundled inside VM hourly rate
        storage: storageCost,
        dataTransfer: transferCost,
        userLicences: 0,
        hardwareAmortized: 0,
        powerAndOps: 0,
      },
      total: onDemandTotal,
      note: `Memory (${vm.memoryGb} GB/VM) is included in the VM tier hourly price. Sized on ${sizingBasis} RPS (${cloudSizingRps} req/s).`,
    },
    {
      id: 'reserved-iaas',
      name: 'Reserved IaaS',
      shortName: 'IaaS Reserved',
      category: 'IaaS',
      instances: reservedInstances,
      instanceLabel: `${reservedInstances} × ${vm.name} (40% discount)`,
      unitRateText: `₹${reservedHourlyDiscounted}/hr × ${reservedHours} hrs`,
      capacityRps: reservedInstances * vm.capacityRps,
      effectiveCapacityRps: round2(reservedInstances * vm.capacityRps * targetUtilization),
      discountSavings: reservedDiscountSavings,
      breakdown: {
        compute: reservedCompute,
        memory: 0,
        storage: storageCost,
        dataTransfer: transferCost,
        userLicences: 0,
        hardwareAmortized: 0,
        powerAndOps: 0,
      },
      total: reservedTotal,
      note: `40% discount saves ₹${reservedDiscountSavings.toLocaleString('en-IN')}/month vs 720-hr on-demand. Always billed for 720 hrs/month.`,
    },
    {
      id: 'paas',
      name: 'PaaS',
      shortName: 'PaaS',
      category: 'PaaS',
      instances: paasInstances,
      instanceLabel: `${paasInstances} × PaaS App Instance`,
      unitRateText: `₹${paas.hourlyRate}/hr × ${hours} hrs`,
      capacityRps: paasInstances * paas.capacityRps,
      effectiveCapacityRps: round2(paasInstances * paas.capacityRps * targetUtilization),
      breakdown: {
        compute: paasCompute,
        memory: 0,
        storage: storageCost,
        dataTransfer: transferCost,
        userLicences: 0,
        hardwareAmortized: 0,
        powerAndOps: 0,
      },
      total: paasTotal,
      note: `Managed runtime & OS included. Sized on ${sizingBasis} RPS (${cloudSizingRps} req/s) at 150 req/s per instance.`,
    },
    {
      id: 'saas',
      name: 'SaaS',
      shortName: 'SaaS',
      category: 'SaaS',
      instances: null,
      instanceLabel: `${users.toLocaleString('en-IN')} user licences`,
      unitRateText: `₹${rateCard.saas.pricePerUserMonth}/user/month`,
      capacityRps: null,
      effectiveCapacityRps: null,
      breakdown: {
        compute: 0,
        memory: 0,
        storage: 0,
        dataTransfer: 0,
        userLicences: saasLicences,
        hardwareAmortized: 0,
        powerAndOps: 0,
      },
      total: saasTotal,
      note: 'Unlimited infrastructure capacity for simulation. Storage & data transfer are bundled in the per-user licence.',
    },
    {
      id: 'on-premise',
      name: 'On-premise',
      shortName: 'On-prem',
      category: 'On-premise',
      instances: onPremServers,
      instanceLabel: `${onPremServers} × VM Large-equiv. server`,
      unitRateText: `₹${round2(onPrem.monthlyAmortizedCost).toLocaleString('en-IN')}/mo capex + ₹${onPrem.monthlyOpsCost.toLocaleString('en-IN')}/mo ops`,
      capacityRps: onPremServers * onPrem.capacityRps,
      effectiveCapacityRps: round2(onPremServers * onPrem.capacityRps * targetUtilization),
      breakdown: {
        compute: 0,
        memory: 0,
        storage: storageCost,
        dataTransfer: transferCost,
        userLicences: 0,
        hardwareAmortized: onPremHardwareAmortized,
        powerAndOps: onPremOps,
      },
      total: onPremTotal,
      note: `Physical servers cannot auto-scale, so sized for peak RPS (${peakRps} req/s). CapEx ₹2,40,000 amortized over 36 months + ₹3,000/mo power & ops per server.`,
    },
  ];

  const sortedByTotal = [...rawOptions].sort((a, b) => a.total - b.total);
  const cheapest = sortedByTotal[0];
  const mostExpensive = sortedByTotal[sortedByTotal.length - 1];

  const options = rawOptions.map((opt) => {
    const diff = round2(opt.total - cheapest.total);
    const pct = cheapest.total > 0 ? round2((diff / cheapest.total) * 100) : 0;
    return {
      ...opt,
      isCheapest: opt.id === cheapest.id,
      differenceFromCheapest: diff,
      percentAboveCheapest: pct,
      withinBudget: budgetMonthly > 0 ? opt.total <= budgetMonthly : null,
    };
  });

  return {
    currency: 'INR',
    inputs: {
      vmSize,
      vmName: vm.name,
      sizingBasis,
      avgRps,
      peakRps,
      users,
      storageGb,
      transferGb,
      targetUtilizationPct: round2(targetUtilization * 100),
      hours,
      budgetMonthly,
    },
    options,
    ranking: [...options].sort((a, b) => a.total - b.total).map((o) => ({
      id: o.id,
      name: o.name,
      total: o.total,
      differenceFromCheapest: o.differenceFromCheapest,
    })),
    cheapestOption: options.find((o) => o.id === cheapest.id),
    maxSpread: round2(mostExpensive.total - cheapest.total),
    assumptions: [
      `Standard billing month is ${BILLING_HOURS_PER_MONTH} hours (30 days × 24 hours).`,
      `Required instances formula: ceil(RPS / (instance capacity × ${round2(targetUtilization * 100)}% target utilization)), minimum 1.`,
      `Cloud compute (On-demand IaaS, Reserved IaaS, PaaS) is sized using ${sizingBasis} RPS (${cloudSizingRps} req/s).`,
      'Memory cost is bundled into IaaS VM hourly pricing and is not double-charged separately.',
      'Reserved IaaS applies a 40% discount and bills 720 hours/month regardless of idle time.',
      'SaaS includes managed infrastructure, storage, and outbound transfer in the ₹120/user/month fee.',
      `On-premise hardware is sized for peak RPS (${peakRps} req/s) because physical servers cannot elastically scale.`,
      'On-premise CapEx (₹2,40,000/server) is amortized linearly over 36 months (₹6,666.67/month) plus ₹3,000/month power & ops.',
      'Storage (₹2/GB-month) and outbound data transfer (₹5/GB) apply to IaaS, Reserved IaaS, PaaS, and On-premise.',
      rateCard.disclaimer,
    ],
  };
}
