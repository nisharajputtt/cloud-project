import React from 'react';
import {
  ArrowUpRight,
  Award,
  Calculator,
  FileDown,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Field, NumberField } from '../components/UiPrimitives.jsx';
import { BREAKDOWN_LABELS, money } from '../utils/format.js';

export default function CostCalculatorPage({
  input,
  setInput,
  cost,
  loading,
  onCalculate,
  onOpenSave,
  onExportPdf,
}) {
  const update = (key, val) => setInput((prev) => ({ ...prev, [key]: val }));

  const peakInvalid = input.peakRps !== '' && input.avgRps !== '' && Number(input.peakRps) < Number(input.avgRps);
  const negativeError = (val) => (val !== '' && Number(val) < 0 ? 'Cannot be negative' : undefined);

  const stackedData = (cost?.options || []).map((opt) => ({
    name: opt.shortName || opt.name,
    Compute: Math.round((opt.breakdown?.compute || 0) + (opt.breakdown?.hardwareAmortized || 0) + (opt.breakdown?.powerAndOps || 0)),
    Licences: Math.round(opt.breakdown?.userLicences || 0),
    Storage: Math.round(opt.breakdown?.storage || 0),
    Egress: Math.round(opt.breakdown?.dataTransfer || 0),
    total: opt.total,
  }));

  return (
    <div className="stack-gap">
      <div className="tool-layout cost-layout">
        <section className="panel form-panel">
          <div className="panel-head">
            <div>
              <h3>Configure workload parameters</h3>
              <p>Compares all 5 official options side by side using the ABES Cloud rate card.</p>
            </div>
            <div className="panel-icon">
              <Calculator size={18} />
            </div>
          </div>

          <div className="two-fields">
            <Field
              label="IaaS VM size"
              value={input.vmSize}
              onChange={(v) => update('vmSize', v)}
              options={[
                ['small', 'Small — 2 vCPU, 4 GB (₹4/hr, 100 rps)'],
                ['medium', 'Medium — 4 vCPU, 8 GB (₹8/hr, 200 rps)'],
                ['large', 'Large — 8 vCPU, 16 GB (₹16/hr, 400 rps)'],
              ]}
            />
            <Field
              label="Cloud sizing basis"
              value={input.sizingBasis}
              onChange={(v) => update('sizingBasis', v)}
              options={[
                ['average', 'Average RPS (elastic scaling)'],
                ['peak', 'Peak RPS (static provisioning)'],
              ]}
            />
          </div>

          <div className="two-fields">
            <NumberField
              label="Average requests / sec"
              value={input.avgRps}
              min={0}
              onChange={(v) => update('avgRps', v)}
              error={negativeError(input.avgRps)}
            />
            <NumberField
              label="Peak requests / sec"
              value={input.peakRps}
              min={0}
              onChange={(v) => update('peakRps', v)}
              error={peakInvalid ? 'Must be ≥ average RPS' : negativeError(input.peakRps)}
            />
          </div>

          <div className="two-fields">
            <NumberField
              label="Storage (GB)"
              value={input.storageGb}
              min={0}
              onChange={(v) => update('storageGb', v)}
              error={negativeError(input.storageGb)}
              helper="₹2 / GB-month"
            />
            <NumberField
              label="Outbound data transfer (GB)"
              value={input.transferGb}
              min={0}
              onChange={(v) => update('transferGb', v)}
              error={negativeError(input.transferGb)}
              helper="₹5 / GB"
            />
          </div>

          <div className="two-fields">
            <NumberField
              label="Expected users (for SaaS)"
              value={input.users}
              min={1}
              step={1}
              onChange={(v) => update('users', v)}
              helper="₹120 / user / month"
            />
            <NumberField
              label="Target utilization (%)"
              value={input.targetUtilization}
              min={10}
              max={100}
              onChange={(v) => update('targetUtilization', v)}
              helper="Problem 2 default: 70%"
            />
          </div>

          <div className="two-fields">
            <NumberField
              label="Monthly billed hours"
              value={input.hours}
              min={1}
              max={744}
              onChange={(v) => update('hours', v)}
              helper="Reserved IaaS always bills 720 hrs"
            />
            <NumberField
              label="Monthly budget (INR)"
              value={input.budgetMonthly}
              min={0}
              onChange={(v) => update('budgetMonthly', v)}
            />
          </div>

          <button
            type="button"
            className="primary-btn full-btn"
            onClick={onCalculate}
            disabled={loading || peakInvalid}
          >
            {loading ? 'Calculating…' : 'Compare all 5 options'} <ArrowUpRight size={16} />
          </button>
        </section>

        <section className="panel estimate-panel">
          <div className="estimate-head">
            <div>
              <span className="result-label">CHEAPEST SUITABLE OPTION</span>
              <h2>{cost?.cheapestOption ? money(cost.cheapestOption.total) : '—'}</h2>
              <p>
                {cost?.cheapestOption
                  ? `${cost.cheapestOption.name} · Max spread ${money(cost.maxSpread)}/mo`
                  : 'Run comparison to view totals'}
              </p>
            </div>
            <div className="result-actions">
              <button type="button" className="icon-chip-btn" onClick={onOpenSave} disabled={!cost}>
                <Save size={14} /> Save
              </button>
              <button type="button" className="icon-chip-btn" onClick={onExportPdf} disabled={!cost}>
                <FileDown size={14} /> PDF
              </button>
            </div>
          </div>

          {cost && (
            <>
              <div className="chart chart-md">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stackedData} margin={{ top: 10, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#7c8799' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#7c8799' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)}
                    />
                    <Tooltip formatter={(value, name) => [money(value), name]} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Bar dataKey="Compute" stackId="a" fill="#4f7fdc" />
                    <Bar dataKey="Licences" stackId="a" fill="#8b74d8" />
                    <Bar dataKey="Storage" stackId="a" fill="#36b88e" />
                    <Bar dataKey="Egress" stackId="a" fill="#df9b57" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="ranking-strip">
                {(cost.ranking || []).map((r, i) => (
                  <div className={`rank-chip ${i === 0 ? 'best' : ''}`} key={r.id}>
                    <span>#{i + 1} {r.name}</span>
                    <b>{money(r.total)}</b>
                    <small>{i === 0 ? 'Cheapest' : `+${money(r.differenceFromCheapest)}`}</small>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {cost?.options?.length > 0 && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Detailed 5-option cost breakdown</h3>
              <p>Individual monthly line items, sizing formula, and variance from the cheapest option</p>
            </div>
          </div>

          <div className="compare-cards-grid">
            {cost.options.map((opt) => (
              <div className={`compare-card ${opt.isCheapest ? 'cheapest' : ''}`} key={opt.id}>
                <div className="compare-card-top">
                  <div>
                    <span className="opt-cat">{opt.category}</span>
                    <h4>{opt.name}</h4>
                  </div>
                  {opt.isCheapest && (
                    <span className="mini-badge green">
                      <Award size={12} /> Cheapest
                    </span>
                  )}
                </div>

                <div className="opt-price">
                  {money(opt.total)}
                  <span>/month</span>
                </div>
                <div className="opt-diff">
                  {opt.isCheapest
                    ? 'Lowest total monthly cost'
                    : `+${money(opt.differenceFromCheapest)} (+${opt.percentAboveCheapest}%) vs cheapest`}
                </div>
                <div className="opt-meta">
                  <b>{opt.instanceLabel}</b>
                  <small>{opt.unitRateText}</small>
                  {opt.withinBudget !== null && (
                    <span className={`mini-badge ${opt.withinBudget ? 'green' : 'orange'}`}>
                      {opt.withinBudget ? 'Within budget' : 'Above budget'}
                    </span>
                  )}
                </div>

                <div className="opt-breakdown">
                  {Object.entries(opt.breakdown || {})
                    .filter(([, v]) => v > 0)
                    .map(([k, v]) => (
                      <div className="cost-row" key={k}>
                        <span>{BREAKDOWN_LABELS[k] || k}</span>
                        <b>{money(v)}</b>
                      </div>
                    ))}
                </div>
                <p className="opt-note">{opt.note}</p>
              </div>
            ))}
          </div>

          <details className="trace-details mt-sm" open>
            <summary>Calculation assumptions & methodology</summary>
            <div className="trace-body">
              <ul>
                {(cost.assumptions || []).map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          </details>

          <div className="info-note">
            <ShieldCheck size={16} />
            <span>Prices are sourced centrally from the backend ABES Cloud rate card API (`/api/rate-card`). Memory is bundled in VM hourly rates and never double-charged.</span>
          </div>
        </section>
      )}
    </div>
  );
}
