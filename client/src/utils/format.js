export const money = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

export const moneyExact = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);

export const moneyPdf = (n) =>
  `Rs. ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(Number(n) || 0))}`;

export const num = (n) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(Number(n) || 0);

export const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const BREAKDOWN_LABELS = {
  compute: 'Compute',
  memory: 'Memory (bundled)',
  storage: 'Storage',
  dataTransfer: 'Data transfer out',
  userLicences: 'SaaS user licences',
  hardwareAmortized: 'Hardware (36-mo amort.)',
  powerAndOps: 'Power & operations',
};
