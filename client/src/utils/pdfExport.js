import { jsPDF } from 'jspdf';
import { formatDate, moneyPdf } from './format.js';

const COLORS = {
  primary: [79, 127, 220],      // #4f7fdc
  primaryDark: [38, 60, 99],    // #263c63
  primarySoft: [234, 241, 255], // #eaf1ff
  accentGreen: [54, 184, 142],  // #36b88e
  accentOrange: [223, 155, 87], // #df9b57
  accentRed: [214, 91, 82],     // #d65b52
  text: [32, 43, 60],           // #202b3c
  muted: [115, 128, 148],       // #738094
  border: [226, 232, 240],      // #e2e8f0
  panelBg: [247, 249, 253],     // #f7f9fd
};

export function exportScenarioPdf({ scenarioName, workload, recommendation, costComparison, autoscaleSimulation, createdAt }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = 0;

  const ensureSpace = (needed) => {
    if (y + needed > pageH - 16) {
      doc.addPage();
      y = 16;
    }
  };

  const addSectionTitle = (numLabel, title) => {
    ensureSpace(16);
    y += 4;
    doc.setFillColor(...COLORS.primarySoft);
    doc.roundedRect(margin, y, contentW, 8, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.primaryDark);
    doc.text(`${numLabel}. ${title}`, margin + 3, y + 5.5);
    y += 12;
  };

  const addWrapped = (text, fontSize = 8.5, color = COLORS.text, indent = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text || ''), contentW - indent);
    ensureSpace(lines.length * (fontSize * 0.48) + 2);
    doc.text(lines, margin + indent, y);
    y += lines.length * (fontSize * 0.46) + 2;
  };

  // --- PAGE 1 HEADER ---
  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 0, pageW, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('CloudZen', margin, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Simplifying Intelligent Cloud Decisions  |  ABES Cloud Hackathon 2026', margin, 20);
  doc.setFontSize(8);
  doc.text(`Generated: ${formatDate(new Date().toISOString())}`, pageW - margin, 20, { align: 'right' });
  doc.text(`Scenario: ${scenarioName || workload?.workloadName || 'Untitled Scenario'}`, margin, 25.5);

  y = 37;

  // --- 1. Scenario & Workload Details ---
  addSectionTitle('1', 'Scenario & Workload Profile');
  const w = workload || recommendation?.inputSummary || {};
  const profileRows = [
    ['Scenario Name', scenarioName || w.workloadName || '—', 'Application Type', recommendation?.inputSummary?.appTypeLabel || w.appType || '—'],
    ['Expected Users', String(w.users ?? '—'), 'Monthly Budget', w.budgetMonthly ? moneyPdf(w.budgetMonthly) : 'Not specified'],
    ['Average RPS', `${w.avgRps ?? '—'} req/s`, 'Peak RPS', `${w.peakRps ?? '—'} req/s`],
    ['Storage', `${w.storageGb ?? '—'} GB`, 'Outbound Transfer', `${w.transferGb ?? '—'} GB/month`],
    ['Data Sensitivity', String(w.sensitivity || '—').toUpperCase(), 'Traffic Pattern', String(w.trafficPattern || '—')],
    ['Team Size', String(w.teamSize || '—'), 'Created Date', formatDate(createdAt || new Date().toISOString())],
  ];

  doc.setFontSize(8);
  profileRows.forEach((row) => {
    ensureSpace(7);
    doc.setDrawColor(...COLORS.border);
    doc.setFillColor(...COLORS.panelBg);
    doc.rect(margin, y, contentW, 6.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.muted);
    doc.text(row[0], margin + 2, y + 4.2);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLORS.text);
    doc.text(String(row[1]).slice(0, 28), margin + 35, y + 4.2);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.muted);
    doc.text(row[2], margin + 94, y + 4.2);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLORS.text);
    doc.text(String(row[3]).slice(0, 30), margin + 128, y + 4.2);
    y += 6.2;
  });

  // --- 2. Recommendations ---
  if (recommendation) {
    addSectionTitle('2', 'Cloud Service & Deployment Recommendations');
    ensureSpace(22);
    const boxW = (contentW - 6) / 2;

    doc.setFillColor(...COLORS.primarySoft);
    doc.setDrawColor(...COLORS.primary);
    doc.roundedRect(margin, y, boxW, 19, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text('RECOMMENDED SERVICE MODEL', margin + 4, y + 5.5);
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.primaryDark);
    doc.text(recommendation.serviceModel || '—', margin + 4, y + 12.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(`Runner-up: ${recommendation.serviceRunnerUp || '—'}  |  Score: ${recommendation.suitability?.score ?? '—'}/100`, margin + 4, y + 16.8);

    doc.setFillColor(238, 250, 245);
    doc.setDrawColor(...COLORS.accentGreen);
    doc.roundedRect(margin + boxW + 6, y, boxW, 19, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text('RECOMMENDED DEPLOYMENT MODEL', margin + boxW + 10, y + 5.5);
    doc.setFontSize(14);
    doc.setTextColor(32, 110, 82);
    doc.text(recommendation.deploymentModel || '—', margin + boxW + 10, y + 12.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(`Runner-up: ${recommendation.deploymentRunnerUp || '—'}`, margin + boxW + 10, y + 16.8);

    y += 23;

    addSectionTitle('3', 'Explanation & Decision Rationale');
    addWrapped(recommendation.reason, 8.5, COLORS.text);
    if (recommendation.deploymentRationale) {
      addWrapped(`Deployment rationale: ${recommendation.deploymentRationale}`, 8.2, COLORS.muted);
    }

    if (Array.isArray(recommendation.advantages) && recommendation.advantages.length) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLORS.primaryDark);
      ensureSpace(6);
      doc.text('Key Advantages:', margin, y);
      y += 4.2;
      recommendation.advantages.forEach((a) => addWrapped(`• ${a}`, 7.8, COLORS.text, 2));
    }

    if (Array.isArray(recommendation.limitations) && recommendation.limitations.length) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLORS.accentOrange);
      ensureSpace(6);
      doc.text('Limitations to Plan For:', margin, y);
      y += 4.2;
      recommendation.limitations.forEach((l) => addWrapped(`• ${l}`, 7.8, COLORS.text, 2));
    }
  }

  // --- 4. Monthly Cost Comparison ---
  if (costComparison?.options?.length) {
    addSectionTitle('4', 'Monthly Cost Comparison (All 5 Infrastructure Options)');
    const cols = [
      { label: 'Option', x: margin + 2, w: 42 },
      { label: 'Sizing', x: margin + 45, w: 48 },
      { label: 'Compute/CapEx', x: margin + 94, w: 26 },
      { label: 'Storage+Egress', x: margin + 122, w: 26 },
      { label: 'Total / Mo', x: margin + 150, w: 29 },
    ];

    ensureSpace(8);
    doc.setFillColor(...COLORS.primaryDark);
    doc.rect(margin, y, contentW, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    cols.forEach((c) => doc.text(c.label, c.x, y + 4.4));
    y += 6.5;

    costComparison.options.forEach((opt) => {
      ensureSpace(7);
      const isBest = opt.isCheapest;
      doc.setFillColor(...(isBest ? [234, 248, 243] : [255, 255, 255]));
      doc.setDrawColor(...COLORS.border);
      doc.rect(margin, y, contentW, 6.5, 'FD');

      const b = opt.breakdown || {};
      const computePart = (b.compute || 0) + (b.userLicences || 0) + (b.hardwareAmortized || 0) + (b.powerAndOps || 0);
      const dataPart = (b.storage || 0) + (b.dataTransfer || 0);

      doc.setFont('helvetica', isBest ? 'bold' : 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...COLORS.text);
      doc.text(`${opt.name}${isBest ? ' *' : ''}`, cols[0].x, y + 4.4);
      doc.text(String(opt.instanceLabel || '').slice(0, 32), cols[1].x, y + 4.4);
      doc.text(moneyPdf(computePart), cols[2].x, y + 4.4);
      doc.text(moneyPdf(dataPart), cols[3].x, y + 4.4);
      doc.setFont('helvetica', 'bold');
      doc.text(moneyPdf(opt.total), cols[4].x, y + 4.4);
      y += 6.5;
    });

    y += 2;
    addWrapped(`* Cheapest option: ${costComparison.cheapestOption?.name} at ${moneyPdf(costComparison.cheapestOption?.total)}/month. Spread between cheapest and highest option: ${moneyPdf(costComparison.maxSpread)}/month.`, 7.8, COLORS.muted);

    // Draw Monthly Cost Bar Chart
    ensureSpace(50);
    drawCostBarChart(doc, costComparison.options, margin, y, contentW, 42);
    y += 46;

    // --- 5. Detailed Breakdown ---
    addSectionTitle('5', 'Detailed Line-Item Cost Breakdown');
    costComparison.options.forEach((opt) => {
      ensureSpace(11);
      const b = opt.breakdown || {};
      const parts = [];
      if (b.compute > 0) parts.push(`Compute: ${moneyPdf(b.compute)}`);
      if (b.userLicences > 0) parts.push(`User Licences: ${moneyPdf(b.userLicences)}`);
      if (b.hardwareAmortized > 0) parts.push(`HW Amort (36mo): ${moneyPdf(b.hardwareAmortized)}`);
      if (b.powerAndOps > 0) parts.push(`Power/Ops: ${moneyPdf(b.powerAndOps)}`);
      if (b.storage > 0) parts.push(`Storage: ${moneyPdf(b.storage)}`);
      if (b.dataTransfer > 0) parts.push(`Egress: ${moneyPdf(b.dataTransfer)}`);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.primaryDark);
      doc.text(`${opt.name} — ${moneyPdf(opt.total)}/mo (${opt.differenceFromCheapest > 0 ? `+${moneyPdf(opt.differenceFromCheapest)} vs cheapest` : 'Cheapest'})`, margin, y);
      y += 3.8;
      addWrapped(`${parts.join('  |  ')}  —  ${opt.note || ''}`, 7.3, COLORS.muted, 2);
    });
  }

  // --- 6. Auto-scaling Simulation Summary & Chart ---
  if (autoscaleSimulation?.data?.length) {
    addSectionTitle('6', '24-Hour Auto-scaling Simulation Summary');
    const s = autoscaleSimulation.summary || {};
    const st = autoscaleSimulation.settings || {};
    addWrapped(
      `Instance: ${st.instanceName} (${st.instanceSpec}, ${st.instanceCapacityRps} req/s, Rs. ${st.hourlyRate}/hr)  |  Target Util: ${st.targetUtilizationPct}%  |  Min/Max: ${st.minInstances}/${st.maxInstances}  |  Scale-up delay: ${st.scaleUpDelayHours} hr`,
      7.8,
      COLORS.text
    );

    ensureSpace(18);
    const kpis = [
      ['Peak Instances', String(s.peakInstances ?? '—')],
      ['Avg Instances', String(s.averageInstances ?? '—')],
      ['SLA Breach Hrs', String(s.slaBreachHours ?? 0)],
      ['Over-prov. Hrs', String(s.totalOverProvisionedInstanceHours ?? 0)],
      ['30-Day Proj. Cost', moneyPdf(s.monthlyProjectedCost)],
    ];
    const kW = contentW / kpis.length;
    kpis.forEach(([label, val], idx) => {
      const kx = margin + idx * kW;
      doc.setFillColor(...COLORS.panelBg);
      doc.setDrawColor(...COLORS.border);
      doc.rect(kx + (idx > 0 ? 1 : 0), y, kW - (idx > 0 ? 1 : 0), 14, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(...COLORS.muted);
      doc.text(label, kx + 3, y + 4.8);
      doc.setFontSize(9.5);
      doc.setTextColor(...(label === 'SLA Breach Hrs' && Number(val) > 0 ? COLORS.accentRed : COLORS.primaryDark));
      doc.text(val, kx + 3, y + 10.6);
    });
    y += 18;

    addWrapped(`Daily simulated compute cost: ${moneyPdf(s.dailyCost)}/day  |  Projected 30-day cost: ${moneyPdf(s.monthlyProjectedCost)}/month  |  Over-provisioning waste: ${moneyPdf(s.overProvisionedCostMonthly)}/month  |  Scale-up events: ${s.scaleUpEvents ?? 0}`, 7.6, COLORS.muted);

    // Draw 24-hour Scaling Chart
    ensureSpace(64);
    drawScalingChart(doc, autoscaleSimulation.data, margin, y, contentW, 52);
    y += 58;
  }

  // --- 7. Assumptions & Disclaimer ---
  addSectionTitle('7', 'Calculation Assumptions & Pricing Disclaimer');
  const assumptions = costComparison?.assumptions || [
    'Standard billing month is 720 hours (30 days × 24 hours).',
    'Required instances formula: ceil(RPS / (instance capacity × target utilization)), minimum 1.',
    'Scale-up delay is 1 hour: newly added instances serve traffic only from the next hour.',
    'Reserved IaaS applies a 40% discount and bills 720 hours/month.',
    'On-premise CapEx (Rs. 2,40,000) is amortized over 36 months plus Rs. 3,000/month power & ops per server.',
    'ABES Cloud is a fictional academic rate card for Cloud Hackathon 2026 Problem 2.',
  ];
  assumptions.forEach((a) => addWrapped(`• ${a}`, 7.4, COLORS.muted, 1));

  // Page footers
  const pageCount = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.border);
    doc.line(margin, pageH - 11, pageW - margin, pageH - 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.muted);
    doc.text('CloudZen — Simplifying Intelligent Cloud Decisions  |  ABES Cloud Hackathon 2026', margin, pageH - 7);
    doc.text(`Page ${p} of ${pageCount}`, pageW - margin, pageH - 7, { align: 'right' });
  }

  const safeSlug = String(scenarioName || workload?.workloadName || 'cloudzen-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`${safeSlug || 'cloudzen'}-report.pdf`);
}

function drawCostBarChart(doc, options, x, y, w, h) {
  doc.setFillColor(...COLORS.panelBg);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLORS.primaryDark);
  doc.text('Monthly Cost Comparison (INR)', x + 4, y + 5.5);

  const maxVal = Math.max(...options.map((o) => o.total), 1);
  const plotX = x + 36;
  const plotW = w - 64;
  const startY = y + 9.5;
  const rowH = (h - 12) / options.length;

  options.forEach((opt, i) => {
    const ry = startY + i * rowH;
    const barW = Math.max(1.5, (opt.total / maxVal) * plotW);

    doc.setFont('helvetica', opt.isCheapest ? 'bold' : 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...COLORS.text);
    doc.text(opt.shortName || opt.name, x + 4, ry + rowH * 0.58);

    doc.setFillColor(...(opt.isCheapest ? COLORS.accentGreen : COLORS.primary));
    doc.roundedRect(plotX, ry + 0.8, barW, Math.max(2.6, rowH - 2.2), 0.7, 0.7, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...COLORS.muted);
    doc.text(moneyPdf(opt.total), plotX + barW + 2, ry + rowH * 0.58);
  });
}

function drawScalingChart(doc, data, x, y, w, h) {
  doc.setFillColor(...COLORS.panelBg);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLORS.primaryDark);
  doc.text('24-Hour Instance Scaling: Required vs Active Instances (Red dot = SLA breach)', x + 4, y + 5.5);

  // Legend
  doc.setFillColor(...COLORS.primary);
  doc.rect(x + w - 62, y + 3.2, 3, 2.2, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.3);
  doc.setTextColor(...COLORS.muted);
  doc.text('Active', x + w - 58, y + 5.2);

  doc.setFillColor(...COLORS.accentGreen);
  doc.rect(x + w - 43, y + 3.2, 3, 2.2, 'F');
  doc.text('Required', x + w - 39, y + 5.2);

  doc.setFillColor(...COLORS.accentRed);
  doc.circle(x + w - 21, y + 4.3, 1.1, 'F');
  doc.text('Breach', x + w - 18.5, y + 5.2);

  const plotX = x + 11;
  const plotY = y + 9.5;
  const plotW = w - 15;
  const plotH = h - 18;

  const maxInst = Math.max(...data.map((d) => Math.max(d.activeInstances, d.requiredInstances)), 2);

  // Grid lines
  doc.setDrawColor(228, 234, 244);
  doc.setLineWidth(0.15);
  for (let i = 0; i <= 4; i++) {
    const gy = plotY + (plotH * i) / 4;
    doc.line(plotX, gy, plotX + plotW, gy);
    const val = Math.round(maxInst - (maxInst * i) / 4);
    doc.setFontSize(5.8);
    doc.setTextColor(...COLORS.muted);
    doc.text(String(val), plotX - 2, gy + 1.2, { align: 'right' });
  }

  const slotW = plotW / data.length;
  const barW = Math.max(1.2, slotW * 0.36);

  data.forEach((d, idx) => {
    const bx = plotX + idx * slotW + 0.6;
    const reqH = (d.requiredInstances / maxInst) * plotH;
    const actH = (d.activeInstances / maxInst) * plotH;

    // Required bar
    doc.setFillColor(...COLORS.accentGreen);
    doc.rect(bx, plotY + plotH - reqH, barW, reqH, 'F');

    // Active bar
    doc.setFillColor(...COLORS.primary);
    doc.rect(bx + barW + 0.3, plotY + plotH - actH, barW, actH, 'F');

    if (d.slaBreach) {
      doc.setFillColor(...COLORS.accentRed);
      doc.circle(bx + barW, plotY + plotH - Math.max(reqH, actH) - 1.5, 0.9, 'F');
    }

    if (idx % 3 === 0 || idx === 23) {
      doc.setFontSize(5.6);
      doc.setTextColor(...COLORS.muted);
      doc.text(String(d.hour).slice(0, 2), bx + barW, plotY + plotH + 4.2, { align: 'center' });
    }
  });
}
