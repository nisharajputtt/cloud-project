import React from 'react';
import {
  Activity,
  ArrowUpRight,
  BookmarkCheck,
  Calculator,
  Cloud,
  Cpu,
  FileDown,
  Gauge,
  Layers3,
  Network,
  Save,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { QuickAction, Stat } from '../components/UiPrimitives.jsx';
import { money, num } from '../utils/format.js';

export default function OverviewPage({
  workload,
  advice,
  cost,
  scale,
  scenariosCount,
  onNavigate,
  onOpenSave,
  onExportPdf,
}) {
  const cheapest = cost?.cheapestOption;
  const costChartData = (cost?.options || []).map((o) => ({
    name: o.shortName || o.name,
    total: o.total,
    isCheapest: o.isCheapest,
  }));

  const peakRps = scale?.summary?.peakRps ?? workload?.peakRps ?? 0;
  const peakInstances = scale?.summary?.peakInstances ?? null;
  const slaBreaches = scale?.summary?.slaBreachHours ?? 0;

  return (
    <>
      <div className="welcome-banner">
        <div>
          <div className="banner-tag">
            <Sparkles size={13} /> CLOUDZEN · SIMPLIFYING INTELLIGENT CLOUD DECISIONS
          </div>
          <h2>Make smarter cloud decisions.</h2>
          <p>
            Evaluate IaaS, PaaS, SaaS, and On-premise options against the official ABES Cloud rate card,
            simulate 24-hour auto-scaling with a 1-hour delay, and export decision-ready PDF reports.
          </p>
          <div className="banner-actions">
            <button type="button" onClick={() => onNavigate('Cloud Advisor')}>
              Open Cloud Advisor <ArrowUpRight size={16} />
            </button>
            <button type="button" className="banner-ghost-btn" onClick={onOpenSave}>
              <Save size={15} /> Save Scenario
            </button>
            <button type="button" className="banner-ghost-btn" onClick={onExportPdf}>
              <FileDown size={15} /> Export PDF
            </button>
          </div>
        </div>
        <div className="banner-art">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="cloud-core">
            <Cloud size={42} />
          </div>
          <div className="float-card fc-one">
            <Cpu size={15} /> Compute
          </div>
          <div className="float-card fc-two">
            <Network size={15} /> Scale
          </div>
          <div className="float-card fc-three">
            <ShieldCheck size={15} /> Secure
          </div>
        </div>
      </div>

      <div className="workload-strip">
        <div>
          <span className="strip-label">ACTIVE WORKLOAD</span>
          <b>{workload?.workloadName || 'Untitled Workload'}</b>
        </div>
        <div className="strip-metrics">
          <span>Users: <b>{num(workload?.users)}</b></span>
          <span>Avg RPS: <b>{num(workload?.avgRps)}</b></span>
          <span>Peak RPS: <b>{num(workload?.peakRps)}</b></span>
          <span>Storage: <b>{num(workload?.storageGb)} GB</b></span>
          <span>Egress: <b>{num(workload?.transferGb)} GB/mo</b></span>
        </div>
      </div>

      <div className="section-title">
        <div>
          <h3>At a glance</h3>
          <p>Calculated directly from your active workload and ABES Cloud rate card</p>
        </div>
        <span className="muted-label">LIVE CALCULATIONS</span>
      </div>

      <div className="stats-grid">
        <Stat
          icon={Calculator}
          label="Lowest estimated monthly cost"
          value={cheapest ? money(cheapest.total) : '—'}
          change={cheapest ? `Cheapest: ${cheapest.name}` : 'Run cost calculator'}
          tone="blue"
        />
        <Stat
          icon={Sparkles}
          label="Recommended models"
          value={advice ? `${advice.serviceModel}` : '—'}
          change={advice ? `${advice.deploymentModel} deployment` : 'Run Cloud Advisor'}
          tone="purple"
          badge={advice?.suitability?.score ? { text: `${advice.suitability.score}% fit`, tone: 'purple' } : null}
        />
        <Stat
          icon={Server}
          label="Peak demand & instances"
          value={peakInstances !== null ? `${peakInstances} inst.` : '—'}
          change={`Peak load: ${num(peakRps)} req/s · ${slaBreaches} SLA breach hr${slaBreaches === 1 ? '' : 's'}`}
          tone={slaBreaches > 0 ? 'orange' : 'green'}
        />
        <Stat
          icon={BookmarkCheck}
          label="Saved scenarios"
          value={scenariosCount}
          change="Persisted across refreshes & restarts"
          tone="green"
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>Monthly cost comparison</h3>
              <p>All five official ABES Cloud options (INR / month)</p>
            </div>
            <span className="legend">
              <i className="dot-green" /> Cheapest
              <i /> Other
            </span>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: '#7c8799' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#7c8799' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)}
                />
                <Tooltip formatter={(value) => [money(value), 'Monthly cost']} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {costChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.isCheapest ? '#36b88e' : '#5882db'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel quick-panel">
          <div className="panel-head">
            <div>
              <h3>Quick navigation</h3>
              <p>Jump straight into any CloudZen module</p>
            </div>
          </div>
          <QuickAction
            icon={Sparkles}
            title="Cloud Advisor"
            desc="Score service & deployment models with rule traces"
            onClick={() => onNavigate('Cloud Advisor')}
          />
          <QuickAction
            icon={Calculator}
            title="Cost Calculator"
            desc="Compare IaaS, Reserved, PaaS, SaaS & On-premise"
            onClick={() => onNavigate('Cost Calculator')}
          />
          <QuickAction
            icon={Activity}
            title="Auto-scaling Simulator"
            desc="24-hr workload curve, 1-hr delay & SLA breaches"
            onClick={() => onNavigate('Auto-scaling')}
          />
          <QuickAction
            icon={BookmarkCheck}
            title="Saved Scenarios"
            desc={`Compare, restore, or export (${scenariosCount} saved)`}
            onClick={() => onNavigate('Saved Scenarios')}
          />
          <QuickAction
            icon={Layers3}
            title="ABES Cloud Rate Card"
            desc="Inspect official Hackathon 2026 pricing"
            onClick={() => onNavigate('Rate Card')}
          />
        </section>
      </div>

      <section className="panel chart-panel mt-panel">
        <div className="panel-head">
          <div>
            <h3>24-hour simulated workload & capacity</h3>
            <p>
              Incoming requests/sec vs active raw capacity ({scale?.settings?.instanceName || 'VM Medium'},{' '}
              {scale?.settings?.targetUtilizationPct ?? 70}% target utilization)
            </p>
          </div>
          <span className="legend">
            <i /> RPS load
            <i className="dot-green" /> Target capacity
          </span>
        </div>
        <div className="chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={scale?.data || []} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id="rpsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5487ed" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#5487ed" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
              <XAxis dataKey="hour" tick={{ fontSize: 10.5, fill: '#8791a3' }} interval={2} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10.5, fill: '#8791a3' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Area type="monotone" dataKey="targetCapacityRps" name="Target capacity (req/s)" stroke="#36b88e" strokeWidth={2} strokeDasharray="4 4" fill="none" />
              <Area type="monotone" dataKey="rps" name="Incoming RPS" stroke="#5487ed" strokeWidth={2.5} fill="url(#rpsFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {scale && (
          <div className="info-note">
            <Gauge size={16} />
            <span>
              {scale.policy} Projected 30-day simulated compute cost: <b>{money(scale.summary?.monthlyProjectedCost)}</b>/month
              ({money(scale.summary?.dailyCost)}/day).
            </span>
          </div>
        )}
      </section>
    </>
  );
}
