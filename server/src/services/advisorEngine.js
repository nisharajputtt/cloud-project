import { calculateCostComparison } from './costEngine.js';
import { rateCard } from '../config/rateCard.js';

const APP_TYPE_LABELS = {
  'web-app': 'Web Application',
  erp: 'College / Enterprise ERP',
  'food-delivery': 'Food Delivery Application',
  ecommerce: 'E-commerce Website',
  lms: 'Learning Management System',
  'api-service': 'REST / Microservices API',
  'ready-software': 'Ready-to-use Business Software',
  'custom-infra': 'Custom Servers / Legacy Infrastructure',
  'data-analytics': 'Data & Analytics Pipeline',
};

const SENSITIVITY_LABELS = {
  low: 'Low (Public / non-sensitive)',
  medium: 'Medium (Standard business / user data)',
  high: 'High (Regulated / financial / academic records)',
};

const TRAFFIC_LABELS = {
  steady: 'Steady (24×7 flat demand)',
  'business-hours': 'Business hours (predictable daytime peaks)',
  spiky: 'Spiky (sharp unpredictable bursts)',
  seasonal: 'Seasonal (campaign / exam surges)',
};

/**
 * Transparent rule-based Service Model (IaaS / PaaS / SaaS) and
 * Deployment Model (Public / Private / Hybrid / Community) advisor.
 */
export function generateRecommendation(input) {
  const {
    workloadName,
    appType,
    users,
    avgRps,
    peakRps,
    storageGb,
    transferGb,
    budgetMonthly,
    sensitivity,
    trafficPattern,
    controlNeed,
    teamSize,
    multiOrgShared,
  } = input;

  const peakToAvgRatio = avgRps > 0 ? Number((peakRps / avgRps).toFixed(2)) : 1;

  // Compute real ABES Cloud costs to factor budget into the recommendation
  const costComparison = calculateCostComparison({
    vmSize: peakRps >= 400 ? 'large' : peakRps >= 180 ? 'medium' : 'small',
    sizingBasis: trafficPattern === 'steady' ? 'peak' : 'average',
    avgRps,
    peakRps,
    users,
    storageGb,
    transferGb,
    targetUtilization: rateCard.defaultTargetUtilization,
    hours: rateCard.hoursPerMonth,
    budgetMonthly,
  });

  const costById = Object.fromEntries(costComparison.options.map((o) => [o.id, o]));
  const saasCost = costById['saas'].total;
  const paasCost = costById['paas'].total;
  const iaasCost = Math.min(costById['on-demand-iaas'].total, costById['reserved-iaas'].total);

  // ---- Service model scoring ----
  const serviceScores = { IaaS: 0, PaaS: 0, SaaS: 0 };
  const serviceRules = [];

  if (appType === 'ready-software') {
    serviceScores.SaaS += 4;
    serviceRules.push('Ready-to-use business software strongly favors SaaS (+4 SaaS).');
  } else if (appType === 'custom-infra' || appType === 'data-analytics') {
    serviceScores.IaaS += 4;
    serviceRules.push(`Workload type "${APP_TYPE_LABELS[appType] || appType}" requires OS/network control (+4 IaaS).`);
  } else if (['web-app', 'food-delivery', 'api-service', 'ecommerce'].includes(appType)) {
    serviceScores.PaaS += 3;
    serviceScores.IaaS += 1;
    serviceRules.push(`Custom application "${APP_TYPE_LABELS[appType] || appType}" benefits from managed PaaS deployment (+3 PaaS, +1 IaaS).`);
  } else if (['erp', 'lms'].includes(appType)) {
    serviceScores.SaaS += 2;
    serviceScores.PaaS += 2;
    serviceRules.push(`"${APP_TYPE_LABELS[appType] || appType}" can run as turnkey SaaS or customizable PaaS (+2 SaaS, +2 PaaS).`);
  }

  if (controlNeed === 'low') {
    serviceScores.SaaS += 3;
    serviceRules.push('Low infrastructure control requirement favors turnkey SaaS (+3 SaaS).');
  } else if (controlNeed === 'medium') {
    serviceScores.PaaS += 3;
    serviceRules.push('Medium control requirement (app & config level) aligns with PaaS (+3 PaaS).');
  } else {
    serviceScores.IaaS += 3;
    serviceRules.push('High control requirement (OS, kernel, custom networking) favors IaaS (+3 IaaS).');
  }

  if (teamSize === 'small') {
    serviceScores.SaaS += 2;
    serviceScores.PaaS += 2;
    serviceRules.push('Small engineering team benefits from minimal ops overhead (+2 SaaS, +2 PaaS).');
  } else if (teamSize === 'medium') {
    serviceScores.PaaS += 2;
    serviceScores.IaaS += 1;
    serviceRules.push('Medium team balances delivery speed and flexibility (+2 PaaS, +1 IaaS).');
  } else {
    serviceScores.IaaS += 2;
    serviceRules.push('Large experienced team can efficiently operate IaaS fleets (+2 IaaS).');
  }

  if (peakToAvgRatio >= 2.2 || trafficPattern === 'spiky' || trafficPattern === 'seasonal') {
    serviceScores.PaaS += 2;
    serviceScores.IaaS += 1;
    serviceRules.push(`High traffic burst ratio (${peakToAvgRatio}×) rewards elastic auto-scaling (+2 PaaS, +1 IaaS).`);
  }

  if (users <= 150 && controlNeed !== 'high' && appType !== 'custom-infra') {
    serviceScores.SaaS += 2;
    serviceRules.push(`Modest user base (${users} users) keeps SaaS licences affordable at ₹${saasCost.toLocaleString('en-IN')}/mo (+2 SaaS).`);
  } else if (users >= 1000) {
    serviceScores.PaaS += 1;
    serviceScores.IaaS += 1;
    serviceRules.push(`Large user base (${users.toLocaleString('en-IN')} users) makes per-user SaaS pricing expensive (₹${saasCost.toLocaleString('en-IN')}/mo), favoring PaaS/IaaS (+1 PaaS, +1 IaaS).`);
  }

  if (budgetMonthly > 0) {
    if (saasCost <= budgetMonthly && appType !== 'custom-infra' && controlNeed !== 'high') {
      serviceScores.SaaS += 1;
      serviceRules.push(`SaaS estimate (₹${saasCost.toLocaleString('en-IN')}/mo) fits within budget (+1 SaaS).`);
    }
    if (paasCost <= budgetMonthly) {
      serviceScores.PaaS += 1;
      serviceRules.push(`PaaS estimate (₹${paasCost.toLocaleString('en-IN')}/mo) fits within budget (+1 PaaS).`);
    }
    if (iaasCost <= budgetMonthly) {
      serviceScores.IaaS += 1;
      serviceRules.push(`Lowest IaaS estimate (₹${iaasCost.toLocaleString('en-IN')}/mo) fits within budget (+1 IaaS).`);
    }
  }

  const rankedServices = Object.entries(serviceScores).sort((a, b) => b[1] - a[1]);
  const serviceModel = rankedServices[0][0];
  const serviceRunnerUp = rankedServices[1][0];

  // ---- Deployment model scoring ----
  const deployScores = {
    'Public Cloud': 0,
    'Private Cloud': 0,
    'Hybrid Cloud': 0,
    'Community Cloud': 0,
  };
  const deployRules = [];

  if (multiOrgShared) {
    deployScores['Community Cloud'] += 6;
    deployRules.push('Explicit shared multi-institution/consortium requirement strongly favors Community Cloud (+6 Community).');
  } else if ((appType === 'erp' || appType === 'lms') && sensitivity === 'high' && teamSize !== 'large') {
    deployScores['Community Cloud'] += 4;
    deployRules.push('Academic/institutional system with sensitive records and compact team fits a shared Community Cloud (+4 Community).');
  }

  if (multiOrgShared && sensitivity === 'high') {
    deployScores['Community Cloud'] += 2;
    deployRules.push('Peer institutions sharing regulated/academic records maximize compliance efficiency on Community Cloud (+2 Community).');
  }

  if (sensitivity === 'high') {
    deployScores['Private Cloud'] += 3;
    deployScores['Hybrid Cloud'] += 2;
    deployRules.push('High data sensitivity demands stronger isolation and compliance (+3 Private, +2 Hybrid).');
  } else if (sensitivity === 'medium') {
    deployScores['Public Cloud'] += 2;
    deployScores['Hybrid Cloud'] += 2;
    deployRules.push('Medium sensitivity supports standard cloud security on Public or Hybrid Cloud (+2 Public, +2 Hybrid).');
  } else {
    deployScores['Public Cloud'] += 4;
    deployRules.push('Low sensitivity maximizes cost efficiency on multi-tenant Public Cloud (+4 Public).');
  }

  if (trafficPattern === 'spiky' || trafficPattern === 'seasonal' || peakToAvgRatio >= 2.2) {
    deployScores['Public Cloud'] += 2;
    deployScores['Hybrid Cloud'] += 3;
    deployRules.push(`Burst demand (${peakToAvgRatio}× peak-to-average) favors Public/Hybrid elasticity (+3 Hybrid, +2 Public).`);
  } else if (trafficPattern === 'steady') {
    deployScores['Private Cloud'] += 2;
    deployScores['Public Cloud'] += 1;
    deployRules.push('Steady predictable workload allows dedicated capacity planning (+2 Private, +1 Public).');
  } else {
    deployScores['Public Cloud'] += 2;
    deployRules.push('Predictable business-hours load runs economically on Public Cloud (+2 Public).');
  }

  if (controlNeed === 'high' && teamSize === 'large') {
    deployScores['Private Cloud'] += 3;
    deployRules.push('High control need backed by a large team supports operating a Private Cloud (+3 Private).');
  } else if (budgetMonthly > 0 && budgetMonthly <= 30000) {
    deployScores['Public Cloud'] += 2;
    deployRules.push(`Tight monthly budget (₹${budgetMonthly.toLocaleString('en-IN')}) discourages dedicated Private infrastructure (+2 Public).`);
  }

  if (sensitivity === 'high' && (trafficPattern === 'spiky' || trafficPattern === 'seasonal')) {
    deployScores['Hybrid Cloud'] += 2;
    deployRules.push('Combining sensitive core data with bursty public traffic strongly favors Hybrid Cloud (+2 Hybrid).');
  }

  if (teamSize === 'small' && !multiOrgShared) {
    deployScores['Public Cloud'] += 2;
    deployRules.push('Small team avoids capital-heavy private datacenter operations (+2 Public).');
  }

  const rankedDeployments = Object.entries(deployScores).sort((a, b) => b[1] - a[1]);
  const deploymentModel = rankedDeployments[0][0];
  const deploymentRunnerUp = rankedDeployments[1][0];

  // Pick corresponding estimated monthly cost option for the recommended service model
  let recommendedCostOption = costById['paas'];
  if (serviceModel === 'SaaS') recommendedCostOption = costById['saas'];
  else if (serviceModel === 'IaaS') {
    recommendedCostOption =
      trafficPattern === 'steady' || peakToAvgRatio < 1.5
        ? costById['reserved-iaas']
        : costById['on-demand-iaas'];
  }

  const details = getModelDetails(serviceModel, deploymentModel);
  const withinBudget = budgetMonthly > 0 ? recommendedCostOption.total <= budgetMonthly : true;
  const budgetDelta = budgetMonthly > 0 ? Number((budgetMonthly - recommendedCostOption.total).toFixed(2)) : 0;

  return {
    workloadName,
    inputSummary: {
      appType,
      appTypeLabel: APP_TYPE_LABELS[appType] || appType,
      users,
      avgRps,
      peakRps,
      peakToAvgRatio,
      storageGb,
      transferGb,
      budgetMonthly,
      sensitivity,
      sensitivityLabel: SENSITIVITY_LABELS[sensitivity] || sensitivity,
      trafficPattern,
      trafficLabel: TRAFFIC_LABELS[trafficPattern] || trafficPattern,
      controlNeed,
      teamSize,
      multiOrgShared,
    },
    serviceModel,
    serviceRunnerUp,
    serviceScores,
    deploymentModel,
    deploymentRunnerUp,
    deployScores,
    decisionTrace: {
      serviceRules,
      deployRules,
    },
    reason: buildNarrative({
      workloadName,
      serviceModel,
      deploymentModel,
      serviceScores,
      deployScores,
      peakToAvgRatio,
      sensitivity,
      teamSize,
      recommendedCostOption,
      cheapestOption: costComparison.cheapestOption,
      withinBudget,
      budgetMonthly,
    }),
    advantages: details.advantages,
    limitations: details.limitations,
    deploymentRationale: details.deploymentRationale,
    suitability: {
      score: Math.min(98, Math.max(62, Math.round(62 + (rankedServices[0][1] + rankedDeployments[0][1]) * 1.9))),
      withinBudget,
      budgetDelta,
      recommendedOptionName: recommendedCostOption.name,
      estimatedMonthlyCost: recommendedCostOption.total,
      cheapestOptionName: costComparison.cheapestOption.name,
      cheapestMonthlyCost: costComparison.cheapestOption.total,
    },
    costComparison,
    note: 'Generated via transparent rule-based scoring on the fictional ABES Cloud Hackathon 2026 rate card. Use Cost Calculator and Auto-scaling Simulator to validate workload behavior.',
  };
}

function buildNarrative({
  workloadName,
  serviceModel,
  deploymentModel,
  peakToAvgRatio,
  sensitivity,
  teamSize,
  recommendedCostOption,
  cheapestOption,
  withinBudget,
  budgetMonthly,
}) {
  const budgetPhrase =
    budgetMonthly > 0
      ? withinBudget
        ? `fits within your ₹${budgetMonthly.toLocaleString('en-IN')}/month budget`
        : `exceeds your ₹${budgetMonthly.toLocaleString('en-IN')}/month budget (consider ${cheapestOption.name} at ₹${cheapestOption.total.toLocaleString('en-IN')}/month or rightsizing traffic/storage)`
      : 'is priced using the official ABES Cloud rate card';

  return `For "${workloadName}", ${serviceModel} on a ${deploymentModel} scored highest based on your ${teamSize} team, ${sensitivity} sensitivity profile, and ${peakToAvgRatio}× peak-to-average traffic ratio. The matching cost option (${recommendedCostOption.name}) is estimated at ₹${recommendedCostOption.total.toLocaleString('en-IN')}/month, which ${budgetPhrase}.`;
}

function getModelDetails(serviceModel, deploymentModel) {
  const serviceMap = {
    IaaS: {
      advantages: [
        'Full control over OS, kernel tuning, custom middleware, and network topology.',
        'Supports Reserved IaaS (40% discount at 720 hrs/month) for predictable baseline fleets.',
        'Ideal for legacy migration, custom security agents, and specialized runtimes.',
        'Clear horizontal scaling options across Small (100 rps), Medium (200 rps), and Large (400 rps) VMs.',
      ],
      limitations: [
        'Team is responsible for OS patching, backups, hardening, and scaling scripts.',
        'Higher operational burden for small teams without dedicated DevOps engineers.',
        'Idle over-provisioned VMs continue accruing hourly charges.',
      ],
    },
    PaaS: {
      advantages: [
        'Managed OS, runtime, and patching drastically lower DevOps overhead.',
        'Smooth auto-scaling at ₹6/hour per 150 req/s instance for spiky web and API workloads.',
        'Faster developer iteration and standardized CI/CD deployment workflows.',
        'Balances application flexibility with predictable managed infrastructure.',
      ],
      limitations: [
        'Less low-level control over host OS, kernel modules, and custom networking.',
        'Potential vendor lock-in to managed platform APIs and runtime conventions.',
        'Outliers with massive sustained steady load may cost slightly more than Reserved IaaS.',
      ],
    },
    SaaS: {
      advantages: [
        'Zero server provisioning, patching, or auto-scaling configuration required.',
        'Predictable per-user billing (₹120/user/month) with unlimited simulated infrastructure capacity.',
        'Fastest time to launch — ideal for small teams and standard business workflows.',
        'Storage and outbound transfer are included in the subscription fee in this model.',
      ],
      limitations: [
        'Cost scales linearly with user count; large consumer apps quickly become expensive.',
        'Limited customization of underlying architecture, database, or compliance controls.',
        'Vendor dependency for uptime, roadmap, and data export policies.',
      ],
    },
  };

  const deployNotes = {
    'Public Cloud': 'Leverages shared hyperscale infrastructure for lowest upfront cost, rapid provisioning, and elastic burst capacity.',
    'Private Cloud': 'Isolates compute and storage for strict governance, sensitive institutional records, and deterministic security policies.',
    'Hybrid Cloud': 'Keeps sensitive core systems in a controlled private environment while bursting spiky user-facing traffic to the public cloud.',
    'Community Cloud': 'Shares infrastructure costs and compliance governance among peer institutions (e.g., colleges or hospitals) with similar mandates.',
  };

  return {
    advantages: serviceMap[serviceModel].advantages,
    limitations: serviceMap[serviceModel].limitations,
    deploymentRationale: deployNotes[deploymentModel],
  };
}
