/**
 * Official fictional ABES Cloud rate card — Cloud Hackathon 2026 Problem 2.
 * Single source of truth used by Cost Calculator, Cloud Advisor,
 * Auto-scaling Simulator, PDF exports, and Rate Card UI.
 *
 * All prices are in INR (₹). Standard month = 720 hours (30 days × 24 hours).
 */
export const BILLING_HOURS_PER_MONTH = 720;
export const DEFAULT_TARGET_UTILIZATION = 0.7;
export const DEFAULT_SCALE_UP_DELAY_HOURS = 1;
export const DEFAULT_MIN_INSTANCES = 1;

export const rateCard = {
  provider: 'ABES Cloud',
  version: 'Hackathon-2026-P2',
  currency: 'INR',
  hoursPerMonth: BILLING_HOURS_PER_MONTH,
  defaultTargetUtilization: DEFAULT_TARGET_UTILIZATION,
  defaultScaleUpDelayHours: DEFAULT_SCALE_UP_DELAY_HOURS,
  disclaimer:
    'ABES Cloud is a fictional academic rate card provided for Cloud Hackathon 2026 Problem 2. Prices are illustrative and do not reflect commercial cloud vendor pricing.',

  iaasVms: {
    small: {
      id: 'vm-small',
      key: 'small',
      name: 'IaaS VM Small',
      spec: '2 vCPU, 4 GB RAM',
      vcpu: 2,
      memoryGb: 4,
      hourlyRate: 4,
      capacityRps: 100,
    },
    medium: {
      id: 'vm-medium',
      key: 'medium',
      name: 'IaaS VM Medium',
      spec: '4 vCPU, 8 GB RAM',
      vcpu: 4,
      memoryGb: 8,
      hourlyRate: 8,
      capacityRps: 200,
    },
    large: {
      id: 'vm-large',
      key: 'large',
      name: 'IaaS VM Large',
      spec: '8 vCPU, 16 GB RAM',
      vcpu: 8,
      memoryGb: 16,
      hourlyRate: 16,
      capacityRps: 400,
    },
  },

  reservedIaas: {
    discountRate: 0.4, // 40% discount on any VM size
    billedHoursPerMonth: BILLING_HOURS_PER_MONTH,
    label: 'Reserved IaaS – any size',
    notes: '40% discount applied; always billed for 720 hours/month regardless of utilization.',
  },

  paas: {
    id: 'paas',
    name: 'PaaS App Instance',
    spec: 'Managed runtime & OS',
    hourlyRate: 6,
    capacityRps: 150,
  },

  saas: {
    id: 'saas',
    name: 'SaaS Subscription',
    spec: 'Fully managed software',
    pricePerUserMonth: 120,
    capacityRps: null, // Unlimited infrastructure capacity for this simulation
    capacityLabel: 'Unlimited infrastructure capacity (simulation)',
  },

  onPremise: {
    id: 'on-premise',
    name: 'On-premise Server',
    spec: 'VM Large equivalent (8 vCPU, 16 GB RAM)',
    oneTimeCost: 240000,
    amortizationMonths: 36,
    monthlyAmortizedCost: 240000 / 36, // ₹6,666.67/month
    monthlyOpsCost: 3000, // Power, cooling, maintenance
    capacityRps: 400,
  },

  storage: {
    pricePerGbMonth: 2,
    unit: 'GB-month',
  },

  dataTransferOut: {
    pricePerGb: 5,
    unit: 'GB outbound',
  },

  // Flat summary rows for UI display & API consumers
  tableRows: [
    { id: 'vm-small', category: 'Compute', option: 'IaaS VM Small – 2 vCPU, 4 GB', price: '₹4/hour', capacity: '100 req/s' },
    { id: 'vm-medium', category: 'Compute', option: 'IaaS VM Medium – 4 vCPU, 8 GB', price: '₹8/hour', capacity: '200 req/s' },
    { id: 'vm-large', category: 'Compute', option: 'IaaS VM Large – 8 vCPU, 16 GB', price: '₹16/hour', capacity: '400 req/s' },
    { id: 'reserved-iaas', category: 'Discount', option: 'Reserved IaaS – any size', price: '40% discount', capacity: 'Charged 720 hrs/month' },
    { id: 'paas', category: 'Platform', option: 'PaaS app instance', price: '₹6/hour', capacity: '150 req/s' },
    { id: 'saas', category: 'Software', option: 'SaaS subscription', price: '₹120/user/month', capacity: 'Unlimited (simulation)' },
    {
      id: 'on-premise',
      category: 'Hardware',
      option: 'On-premise server – VM Large equivalent',
      price: '₹2,40,000 / 36 mo + ₹3,000/mo ops',
      capacity: '400 req/s',
    },
    { id: 'storage', category: 'Storage', option: 'Storage', price: '₹2/GB-month', capacity: 'Per entered GB' },
    { id: 'egress', category: 'Network', option: 'Data transfer out', price: '₹5/GB', capacity: 'Per outbound GB' },
  ],
};

export function getInstanceSpec(instanceType = 'vm-medium') {
  const key = String(instanceType).toLowerCase();
  if (key === 'vm-small' || key === 'small') return { ...rateCard.iaasVms.small, model: 'iaas' };
  if (key === 'vm-large' || key === 'large') return { ...rateCard.iaasVms.large, model: 'iaas' };
  if (key === 'paas') return { ...rateCard.paas, model: 'paas' };
  return { ...rateCard.iaasVms.medium, model: 'iaas' };
}
