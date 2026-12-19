import React, { useState } from 'react';
import {
  BookmarkCheck,
  FileDown,
  GitCompareArrows,
  RotateCcw,
  Save,
  Trash2,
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
import { formatDate, money, num } from '../utils/format.js';

export default function ScenariosPage({
  scenarios,
  storageMode,
  onOpenSave,
  onRestore,
  onDelete,
  onExportScenarioPdf,
}) {
  const [selectedIds, setSelectedIds] = useState([]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const compared = scenarios.filter((s) => selectedIds.includes(s.id));
  const chartData = compared.map((s) => ({
    name: s.name.length > 18 ? `${s.name.slice(0, 18)}…` : s.name,
    Cheapest: Math.round(s.costComparison?.cheapestOption?.total || 0),
    'Recommended': Math.round(s.recommendation?.suitability?.estimatedMonthlyCost || 0),
    'Auto-scale 30d': Math.round(s.autoscaleSimulation?.summary?.monthlyProjectedCost || 0),
  }));

  return (
    <div className="stack-gap">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Saved workload scenarios ({scenarios.length})</h3>
            <p>
              Persisted via <b>{storageMode === 'mongodb' ? 'MongoDB' : 'atomic JSON file storage'}</b> — survives browser refresh and backend restart. Select 2 to 4 scenarios to compare side by side.
            </p>
          </div>
          <button type="button" className="primary-btn compact-btn" onClick={onOpenSave}>
            <Save size={15} /> Save current workspace
          </button>
        </div>

        {scenarios.length === 0 ? (
          <div className="empty-result">
            <div className="empty-icon">
              <BookmarkCheck size={24} />
            </div>
            <h3>No scenarios saved yet</h3>
            <p>Save your active workload configuration to build a comparison history and export PDF reports.</p>
          </div>
        ) : (
          <div className="scenario-grid">
            {scenarios.map((s) => {
              const isChecked = selectedIds.includes(s.id);
              const cheapest = s.costComparison?.cheapestOption;
              const sim = s.autoscaleSimulation?.summary;
              return (
                <div className={`scenario-card ${isChecked ? 'selected' : ''}`} key={s.id}>
                  <div className="scenario-card-head">
                    <label className="scenario-check">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelect(s.id)}
                      />
                      <span>Compare</span>
                    </label>
                    <span className={`mini-badge ${s.isSample ? 'purple' : 'blue'}`}>
                      {s.isSample ? 'Sample' : 'Saved'}
                    </span>
                  </div>

                  <h4>{s.name}</h4>
                  <small className="scenario-date">{formatDate(s.createdAt)}</small>

                  <div className="scenario-badges">
                    <span className="pill-soft">{s.serviceModel || '—'}</span>
                    <span className="pill-soft green">{s.deploymentModel || '—'}</span>
                  </div>

                  <div className="scenario-metrics">
                    <div>
                      <span>Users / Peak RPS</span>
                      <b>{num(s.workload?.users)} / {num(s.workload?.peakRps)} rps</b>
                    </div>
                    <div>
                      <span>Cheapest option</span>
                      <b className="text-green">{cheapest ? `${money(cheapest.total)}` : '—'}</b>
                    </div>
                    <div>
                      <span>Peak instances</span>
                      <b>{sim?.peakInstances ?? '—'} ({sim?.slaBreachHours ?? 0} breach hr)</b>
                    </div>
                  </div>

                  <div className="scenario-actions">
                    <button type="button" className="icon-chip-btn" onClick={() => onRestore(s)}>
                      <RotateCcw size={13} /> Restore
                    </button>
                    <button type="button" className="icon-chip-btn" onClick={() => onExportScenarioPdf(s)}>
                      <FileDown size={13} /> PDF
                    </button>
                    <button
                      type="button"
                      className="icon-chip-btn danger"
                      onClick={() => {
                        if (window.confirm(`Delete scenario "${s.name}"?`)) {
                          setSelectedIds((prev) => prev.filter((id) => id !== s.id));
                          onDelete(s.id);
                        }
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {compared.length >= 2 && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>
                <GitCompareArrows size={16} className="inline-icon" /> Side-by-side scenario comparison ({compared.length})
              </h3>
              <p>Comparing cost models, scaling behavior, and architecture recommendations</p>
            </div>
            <button type="button" className="icon-chip-btn" onClick={() => setSelectedIds([])}>
              Clear selection
            </button>
          </div>

          <div className="chart chart-md">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: '#7c8799' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 10.5, fill: '#7c8799' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)}
                />
                <Tooltip formatter={(val) => money(val)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Cheapest" fill="#36b88e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Recommended" fill="#4f7fdc" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Auto-scale 30d" fill="#df9b57" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="table-scroll mt-sm">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  {compared.map((s) => (
                    <th key={s.id}>{s.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>Service Model</b></td>
                  {compared.map((s) => <td key={s.id}>{s.serviceModel || '—'}</td>)}
                </tr>
                <tr>
                  <td><b>Deployment Model</b></td>
                  {compared.map((s) => <td key={s.id}>{s.deploymentModel || '—'}</td>)}
                </tr>
                <tr>
                  <td><b>Users / Storage / Egress</b></td>
                  {compared.map((s) => (
                    <td key={s.id}>
                      {num(s.workload?.users)} / {num(s.workload?.storageGb)} GB / {num(s.workload?.transferGb)} GB
                    </td>
                  ))}
                </tr>
                <tr>
                  <td><b>Avg / Peak RPS</b></td>
                  {compared.map((s) => (
                    <td key={s.id}>{num(s.workload?.avgRps)} / {num(s.workload?.peakRps)} rps</td>
                  ))}
                </tr>
                <tr>
                  <td><b>Cheapest Option</b></td>
                  {compared.map((s) => (
                    <td key={s.id} className="text-green">
                      <b>{s.costComparison?.cheapestOption?.name}</b> ({money(s.costComparison?.cheapestOption?.total)})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td><b>Peak / Avg Instances</b></td>
                  {compared.map((s) => (
                    <td key={s.id}>
                      {s.autoscaleSimulation?.summary?.peakInstances ?? '—'} / {s.autoscaleSimulation?.summary?.averageInstances ?? '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td><b>SLA Breach Hours</b></td>
                  {compared.map((s) => (
                    <td key={s.id}>{s.autoscaleSimulation?.summary?.slaBreachHours ?? 0} hrs</td>
                  ))}
                </tr>
                <tr>
                  <td><b>Over-provisioned Waste</b></td>
                  {compared.map((s) => (
                    <td key={s.id}>{money(s.autoscaleSimulation?.summary?.overProvisionedCostMonthly)}/mo</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
