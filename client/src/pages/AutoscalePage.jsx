import React from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  FileDown,
  Gauge,
  RefreshCw,
  Save,
  Server,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertBanner, Field, NumberField, Stat } from '../components/UiPrimitives.jsx';
import { money, num } from '../utils/format.js';

export default function AutoscalePage({
  input,
  setInput,
  presets,
  onSelectPreset,
  scale,
  loading,
  onSimulate,
  onOpenSave,
  onExportPdf,
}) {
  const update = (key, val) => setInput((prev) => ({ ...prev, [key]: val }));

  const minVal = Number(input.minInstances);
  const maxVal = Number(input.maxInstances);
  const minInvalid = input.minInstances === '' || !Number.isInteger(minVal) || minVal < 1;
  const maxInvalid = input.maxInstances === '' || !Number.isInteger(maxVal) || maxVal < 1;
  const rangeInvalid = !minInvalid && !maxInvalid && minVal > maxVal;
  const utilInvalid = input.targetUtilization === '' || Number(input.targetUtilization) < 10 || Number(input.targetUtilization) > 95;
  const hasValidationError = minInvalid || maxInvalid || rangeInvalid || utilInvalid;

  const updateHourRps = (idx, value) => {
    const parsed = value === '' ? 0 : Math.max(0, Number(value) || 0);
    setInput((prev) => {
      const next = [...(prev.hourlyRps || new Array(24).fill(0))];
      next[idx] = parsed;
      return { ...prev, workloadPreset: 'custom', hourlyRps: next };
    });
  };

  const applyMultiplier = (factor) => {
    setInput((prev) => ({
      ...prev,
      workloadPreset: 'custom',
      hourlyRps: (prev.hourlyRps || []).map((v) => Math.max(0, Math.round(v * factor))),
    }));
  };

  const s = scale?.summary;

  return (
    <div className="stack-gap">
      <div className="panel scaling-controls">
        <div className="panel-head">
          <div>
            <h3>24-hour simulation settings</h3>
            <p>
              Formula: <code>ceil(RPS / (instance capacity × target utilization))</code> · Newly added instances become active next hour.
            </p>
          </div>
          <div className="result-actions">
            <button type="button" className="icon-chip-btn" onClick={onOpenSave} disabled={!scale}>
              <Save size={14} /> Save
            </button>
            <button type="button" className="icon-chip-btn" onClick={onExportPdf} disabled={!scale}>
              <FileDown size={14} /> PDF
            </button>
          </div>
        </div>

        <div className="scale-fields-grid">
          <Field
            label="Workload preset"
            value={input.workloadPreset}
            onChange={(v) => {
              if (v === 'custom') update('workloadPreset', 'custom');
              else {
                const found = presets.find((p) => p.id === v);
                if (found) onSelectPreset(found);
              }
            }}
            options={[
              ...presets.map((p) => [p.id, p.name]),
              ['custom', 'Custom 24-hr curve'],
            ]}
          />
          <Field
            label="Instance type"
            value={input.instanceType}
            onChange={(v) => update('instanceType', v)}
            options={[
              ['vm-small', 'IaaS VM Small (₹4/hr · 100 rps)'],
              ['vm-medium', 'IaaS VM Medium (₹8/hr · 200 rps)'],
              ['vm-large', 'IaaS VM Large (₹16/hr · 400 rps)'],
              ['paas', 'PaaS App Instance (₹6/hr · 150 rps)'],
            ]}
          />
          <NumberField
            label="Min instances"
            value={input.minInstances}
            min={1}
            max={500}
            step={1}
            onChange={(v) => update('minInstances', v)}
            error={minInvalid ? 'Whole number ≥ 1' : rangeInvalid ? 'Must be ≤ Max' : undefined}
          />
          <NumberField
            label="Max instances"
            value={input.maxInstances}
            min={1}
            max={500}
            step={1}
            onChange={(v) => update('maxInstances', v)}
            error={maxInvalid ? 'Whole number ≥ 1' : rangeInvalid ? 'Must be ≥ Min' : undefined}
          />
          <NumberField
            label="Target utilization (%)"
            value={input.targetUtilization}
            min={10}
            max={95}
            step={1}
            onChange={(v) => update('targetUtilization', v)}
            error={utilInvalid ? '10% to 95%' : undefined}
          />
          <NumberField
            label="Scale-up delay (hrs)"
            value={input.scaleUpDelayHours}
            min={0}
            max={6}
            step={1}
            onChange={(v) => update('scaleUpDelayHours', v)}
            helper="Problem 2: 1 hr"
          />
          <button
            type="button"
            className="primary-btn scale-run-btn"
            onClick={onSimulate}
            disabled={loading || hasValidationError}
          >
            <RefreshCw size={16} /> {loading ? 'Running…' : 'Run simulation'}
          </button>
        </div>

        {rangeInvalid && (
          <div className="mt-sm">
            <AlertBanner
              type="error"
              message={`Invalid instance range: Minimum instances (${minVal}) cannot be greater than maximum instances (${maxVal}). Adjust Min or Max to run the simulation.`}
            />
          </div>
        )}
      </div>

      <div className="stats-grid five-cols scale-stats">
        <Stat
          icon={Server}
          label="Peak active instances"
          value={s ? s.peakInstances : '—'}
          change={s ? `Peak required: ${s.peakRequiredInstances}` : '24-hour max'}
          tone="purple"
        />
        <Stat
          icon={Activity}
          label="Average instances"
          value={s ? s.averageInstances : '—'}
          change={s ? `Avg load: ${num(s.averageRps)} req/s` : 'Across 24 hours'}
          tone="blue"
        />
        <Stat
          icon={Clock}
          label="Simulated compute cost"
          value={s ? money(s.monthlyProjectedCost) : '—'}
          change={s ? `${money(s.dailyCost)}/day × 30 days` : '720 hrs/mo basis'}
          tone="green"
        />
        <Stat
          icon={AlertTriangle}
          label="SLA breach hours"
          value={s ? s.slaBreachHours : '—'}
          change={s ? `${s.hardOverloadHours} hard overload (>100%)` : 'Above target util'}
          tone={s?.slaBreachHours > 0 ? 'orange' : 'green'}
        />
        <Stat
          icon={TrendingDown}
          label="Over-provisioning waste"
          value={s ? `${s.totalOverProvisionedInstanceHours} inst-hr` : '—'}
          change={s ? `${money(s.overProvisionedCostMonthly)}/mo idle waste` : 'Idle surplus capacity'}
          tone="orange"
        />
      </div>

      <section className="panel chart-panel large-chart">
        <div className="panel-head">
          <div>
            <h3>Required vs active instances & CPU utilization</h3>
            <p>Visualizes 1-hour scale-up lag, capacity shortfalls, and CPU load across 24 hours</p>
          </div>
          {scale && (
            <span className="demo-tag">
              {scale.settings?.instanceName} · {scale.settings?.effectiveCapacityPerInstance} eff. req/s/inst
            </span>
          )}
        </div>
        <div className="chart">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={scale?.data || []} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
              <XAxis dataKey="hour" tick={{ fontSize: 10.5, fill: '#8791a3' }} interval={1} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 10.5, fill: '#8791a3' }} axisLine={false} tickLine={false} label={{ value: 'Instances', angle: -90, position: 'insideLeft', style: { fontSize: 10, fill: '#8791a3' } }} />
              <YAxis yAxisId="right" orientation="right" domain={[0, 120]} tick={{ fontSize: 10.5, fill: '#8791a3' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine yAxisId="right" y={Number(input.targetUtilization) || 70} stroke="#df9b57" strokeDasharray="4 4" label={{ value: 'Target %', position: 'insideTopRight', fontSize: 10, fill: '#c87f35' }} />
              <Bar yAxisId="left" dataKey="requiredInstances" name="Required instances" fill="#36b88e" radius={[3, 3, 0, 0]} maxBarSize={18} />
              <Bar yAxisId="left" dataKey="activeInstances" name="Active instances" fill="#4f7fdc" radius={[3, 3, 0, 0]} maxBarSize={18} />
              <Line yAxisId="right" type="monotone" dataKey="rawUtilizationPct" name="CPU utilization (%)" stroke="#df6b57" strokeWidth={2.2} dot={{ r: 2.5 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        {scale && (
          <div className="info-note">
            <Gauge size={16} />
            <span>
              <b>Policy:</b> {scale.policy} <b>Cost basis:</b> {s?.costTimeBasis}.{' '}
              {s?.savingsVsStaticMonthly > 0
                ? `Auto-scaling saves ${money(s.savingsVsStaticMonthly)}/month vs static peak provisioning (${money(s.staticPeakCostMonthly)}/mo).`
                : ''}
            </span>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Edit 24-hour workload curve (requests/sec)</h3>
            <p>Customize individual hours or scale the curve, then run the simulation</p>
          </div>
          <div className="curve-tools">
            <button type="button" className="icon-chip-btn" onClick={() => applyMultiplier(0.75)}>−25%</button>
            <button type="button" className="icon-chip-btn" onClick={() => applyMultiplier(1.25)}>+25% Spike</button>
            <button type="button" className="icon-chip-btn" onClick={() => applyMultiplier(1.5)}>+50% Surge</button>
          </div>
        </div>
        <div className="hourly-editor-grid">
          {(input.hourlyRps || []).map((val, idx) => (
            <label className="hour-cell" key={idx}>
              <span>{String(idx).padStart(2, '0')}h</span>
              <input
                type="number"
                min={0}
                max={200000}
                value={val}
                onChange={(e) => updateHourRps(idx, e.target.value)}
              />
            </label>
          ))}
        </div>
      </section>

      {scale?.data?.length > 0 && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Hourly scaling & SLA event log</h3>
              <p>Complete breakdown of incoming RPS, active capacity, scaling decisions, and breaches</p>
            </div>
            <span className="muted-label">
              {s.scaleUpEvents} SCALE-UP · {s.scaleDownEvents} SCALE-DOWN · {s.slaBreachHours} BREACHES
            </span>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hour</th>
                  <th>Incoming RPS</th>
                  <th>Required</th>
                  <th>Active</th>
                  <th>CPU Util %</th>
                  <th>Over-prov.</th>
                  <th>Hour Cost</th>
                  <th>Scale Action</th>
                  <th>SLA Status</th>
                </tr>
              </thead>
              <tbody>
                {scale.data.map((row) => (
                  <tr key={row.hour} className={row.slaBreach ? 'row-breach' : ''}>
                    <td><b>{row.hour}</b></td>
                    <td>{row.rps}</td>
                    <td>
                      {row.requiredInstances}
                      {row.cappedByMax && <span className="mini-tag">cap</span>}
                    </td>
                    <td>
                      <b>{row.activeInstances}</b>
                      {row.pendingIncoming > 0 && <span className="mini-tag blue">+{row.pendingIncoming} in</span>}
                    </td>
                    <td className={row.rawUtilizationPct > 100 ? 'text-red' : row.slaBreach ? 'text-orange' : ''}>
                      {row.rawUtilizationPct}%
                    </td>
                    <td>{row.overProvisioned}</td>
                    <td>{money(row.hourlyCost)}</td>
                    <td className="action-cell">{row.scaleAction}</td>
                    <td>
                      {row.slaBreach ? (
                        <span className={`mini-badge ${row.hardOverload ? 'red' : 'orange'}`}>
                          {row.breachReason}
                        </span>
                      ) : (
                        <span className="mini-badge green">OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
