import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  FileDown,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Field, NumberField, TextField } from '../components/UiPrimitives.jsx';
import { money } from '../utils/format.js';

export default function AdvisorPage({
  input,
  setInput,
  presets,
  onApplyPreset,
  advice,
  loading,
  onRecommend,
  onOpenSave,
  onExportPdf,
}) {
  const update = (key, val) => setInput((prev) => ({ ...prev, [key]: val }));

  const peakInvalid = input.peakRps !== '' && input.avgRps !== '' && Number(input.peakRps) < Number(input.avgRps);

  return (
    <div className="stack-gap">
      {presets?.length > 0 && (
        <section className="panel preset-bar">
          <div className="panel-head">
            <div>
              <h3>Quick-fill example workloads</h3>
              <p>Load realistic startup and campus scenarios with matching 24-hour curves</p>
            </div>
          </div>
          <div className="preset-grid">
            {presets.map((p) => (
              <button
                type="button"
                key={p.id}
                className={`preset-card ${input.workloadPreset === p.id ? 'active' : ''}`}
                onClick={() => onApplyPreset(p)}
              >
                <b>{p.name}</b>
                <small>{p.description}</small>
                <div className="preset-meta">
                  <span>{p.users.toLocaleString('en-IN')} users</span>
                  <span>{p.avgRps}/{p.peakRps} req/s</span>
                  <span>{money(p.budgetMonthly)}/mo</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="tool-layout">
        <section className="panel form-panel">
          <div className="panel-head">
            <div>
              <h3>Workload details</h3>
              <p>Describe your application so our rule engine can score service & deployment models.</p>
            </div>
            <div className="panel-icon">
              <Sparkles size={18} />
            </div>
          </div>

          <TextField
            label="Workload name"
            value={input.workloadName}
            onChange={(v) => update('workloadName', v)}
            placeholder="e.g., Campus Portal or Food Delivery App"
          />

          <div className="two-fields">
            <Field
              label="Application type"
              value={input.appType}
              onChange={(v) => update('appType', v)}
              options={[
                ['erp', 'College / Enterprise ERP'],
                ['food-delivery', 'Food Delivery Application'],
                ['ecommerce', 'E-commerce Website'],
                ['lms', 'Learning Management System'],
                ['web-app', 'Web Application'],
                ['api-service', 'REST / Microservices API'],
                ['ready-software', 'Ready-to-use Business Software'],
                ['custom-infra', 'Custom Servers / Legacy Infra'],
                ['data-analytics', 'Data & Analytics Pipeline'],
              ]}
            />
            <NumberField
              label="Expected users"
              value={input.users}
              min={1}
              step={1}
              onChange={(v) => update('users', v)}
            />
          </div>

          <div className="two-fields">
            <NumberField
              label="Average requests / sec"
              value={input.avgRps}
              min={0}
              onChange={(v) => update('avgRps', v)}
            />
            <NumberField
              label="Peak requests / sec"
              value={input.peakRps}
              min={0}
              onChange={(v) => update('peakRps', v)}
              error={peakInvalid ? 'Must be ≥ average RPS' : undefined}
            />
          </div>

          <div className="two-fields">
            <NumberField
              label="Storage requirement (GB)"
              value={input.storageGb}
              min={0}
              onChange={(v) => update('storageGb', v)}
            />
            <NumberField
              label="Monthly outbound data (GB)"
              value={input.transferGb}
              min={0}
              onChange={(v) => update('transferGb', v)}
            />
          </div>

          <div className="two-fields">
            <NumberField
              label="Monthly budget (INR)"
              value={input.budgetMonthly}
              min={0}
              onChange={(v) => update('budgetMonthly', v)}
            />
            <Field
              label="Sensitivity & security"
              value={input.sensitivity}
              onChange={(v) => update('sensitivity', v)}
              options={[
                ['low', 'Low — Public / marketing'],
                ['medium', 'Medium — Standard business data'],
                ['high', 'High — Regulated / exam / financial'],
              ]}
            />
          </div>

          <div className="two-fields">
            <Field
              label="Traffic pattern"
              value={input.trafficPattern}
              onChange={(v) => update('trafficPattern', v)}
              options={[
                ['steady', 'Steady — 24×7 flat load'],
                ['business-hours', 'Business hours — predictable peaks'],
                ['spiky', 'Spiky — sharp bursts'],
                ['seasonal', 'Seasonal — campaign / exam surges'],
              ]}
            />
            <Field
              label="Infrastructure control needed"
              value={input.controlNeed}
              onChange={(v) => update('controlNeed', v)}
              options={[
                ['low', 'Low — turnkey software'],
                ['medium', 'Medium — manage app & config'],
                ['high', 'High — full OS & network'],
              ]}
            />
          </div>

          <div className="two-fields">
            <Field
              label="Engineering / ops team size"
              value={input.teamSize}
              onChange={(v) => update('teamSize', v)}
              options={[
                ['small', 'Small / limited DevOps'],
                ['medium', 'Medium engineering team'],
                ['large', 'Large / dedicated SRE team'],
              ]}
            />
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={Boolean(input.multiOrgShared)}
                onChange={(e) => update('multiOrgShared', e.target.checked)}
              />
              <span>
                <b>Shared multi-org / consortium</b>
                <small>Enables Community Cloud fit</small>
              </span>
            </label>
          </div>

          <button
            type="button"
            className="primary-btn full-btn"
            onClick={onRecommend}
            disabled={loading || peakInvalid}
          >
            <Sparkles size={16} /> {loading ? 'Analyzing workload…' : 'Generate recommendation'}
          </button>
        </section>

        <section className="panel result-panel">
          <div className="result-top">
            <div className="result-symbol">
              <Cloud size={24} />
            </div>
            <div className="flex-1">
              <span className="result-label">ADVISOR RECOMMENDATION</span>
              {advice?.suitability && (
                <div className="suitability-line">
                  <span className={`mini-badge ${advice.suitability.withinBudget ? 'green' : 'orange'}`}>
                    {advice.suitability.withinBudget ? 'Within budget' : 'Over budget'}
                  </span>
                  <span className="suitability-score">Suitability: {advice.suitability.score}/100</span>
                </div>
              )}
            </div>
            {advice && (
              <div className="result-actions">
                <button type="button" className="icon-chip-btn" onClick={onOpenSave} title="Save scenario">
                  <Save size={14} /> Save
                </button>
                <button type="button" className="icon-chip-btn" onClick={onExportPdf} title="Export PDF report">
                  <FileDown size={14} /> PDF
                </button>
              </div>
            )}
          </div>

          {advice ? (
            <>
              <div className="rec-hero-grid">
                <div className="recommend-box primary">
                  <span>SERVICE MODEL</span>
                  <b>{advice.serviceModel}</b>
                  <small>Runner-up: {advice.serviceRunnerUp}</small>
                </div>
                <div className="recommend-box green">
                  <span>DEPLOYMENT MODEL</span>
                  <b>{advice.deploymentModel}</b>
                  <small>Runner-up: {advice.deploymentRunnerUp}</small>
                </div>
              </div>

              <div className="rec-cost-row">
                <div>
                  <small>Matching option ({advice.suitability?.recommendedOptionName})</small>
                  <b>{money(advice.suitability?.estimatedMonthlyCost)}/mo</b>
                </div>
                <div>
                  <small>Lowest overall ({advice.suitability?.cheapestOptionName})</small>
                  <b className="text-green">{money(advice.suitability?.cheapestMonthlyCost)}/mo</b>
                </div>
              </div>

              <p className="reason">{advice.reason}</p>
              <p className="reason subtle">{advice.deploymentRationale}</p>

              <div className="score-section">
                <h4>Weighted model scores</h4>
                <div className="score-bars">
                  {Object.entries(advice.serviceScores || {}).map(([k, v]) => (
                    <div className="score-bar-item" key={k}>
                      <span>{k}</span>
                      <div className="bar-track">
                        <div className={`bar-fill ${k === advice.serviceModel ? 'best' : ''}`} style={{ width: `${Math.min(100, v * 8)}%` }} />
                      </div>
                      <b>{v}</b>
                    </div>
                  ))}
                </div>
                <div className="score-bars mt-sm">
                  {Object.entries(advice.deployScores || {}).map(([k, v]) => (
                    <div className="score-bar-item" key={k}>
                      <span>{k.replace(' Cloud', '')}</span>
                      <div className="bar-track">
                        <div className={`bar-fill green ${k === advice.deploymentModel ? 'best' : ''}`} style={{ width: `${Math.min(100, v * 8)}%` }} />
                      </div>
                      <b>{v}</b>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pros-cons-grid">
                <div>
                  <h4>
                    <CheckCircle2 size={14} className="text-green" /> Advantages
                  </h4>
                  <ul className="compact-list">
                    {(advice.advantages || []).map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>
                    <AlertTriangle size={14} className="text-orange" /> Limitations
                  </h4>
                  <ul className="compact-list">
                    {(advice.limitations || []).map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <details className="trace-details">
                <summary>View transparent decision rules ({(advice.decisionTrace?.serviceRules?.length || 0) + (advice.decisionTrace?.deployRules?.length || 0)} triggered)</summary>
                <div className="trace-body">
                  <b>Service model rules</b>
                  <ul>
                    {(advice.decisionTrace?.serviceRules || []).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                  <b>Deployment model rules</b>
                  <ul>
                    {(advice.decisionTrace?.deployRules || []).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </details>

              <div className="info-note">
                <ShieldCheck size={16} />
                <span>{advice.note}</span>
              </div>
            </>
          ) : (
            <div className="empty-result">
              <div className="empty-icon">
                <Sparkles size={25} />
              </div>
              <h3>Your recommendation will appear here</h3>
              <p>Choose a workload preset or enter your metrics and click Generate recommendation.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
