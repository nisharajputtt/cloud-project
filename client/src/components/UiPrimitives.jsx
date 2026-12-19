import React, { useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Info, Save, X } from 'lucide-react';

export function Stat({ icon: Icon, label, value, change, tone = 'blue', badge }) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <div className={`stat-icon ${tone}`}>
          <Icon size={19} />
        </div>
        {badge && <span className={`mini-badge ${badge.tone || 'blue'}`}>{badge.text}</span>}
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-change">{change}</div>
    </div>
  );
}

export function QuickAction({ icon: Icon, title, desc, onClick }) {
  return (
    <button type="button" className="quick-action" onClick={onClick}>
      <div className="quick-icon">
        <Icon size={18} />
      </div>
      <div>
        <b>{title}</b>
        <small>{desc}</small>
      </div>
      <ArrowUpRight size={17} />
    </button>
  );
}

export function Field({ label, value, onChange, options, helper }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
      {helper && <small className="field-helper">{helper}</small>}
    </label>
  );
}

export function TextField({ label, value, onChange, placeholder, helper }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {helper && <small className="field-helper">{helper}</small>}
    </label>
  );
}

export function NumberField({ label, value, onChange, disabled = false, min = 0, max, step = 'any', error, helper }) {
  return (
    <label className={`field ${disabled ? 'disabled' : ''} ${error ? 'has-error' : ''}`}>
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === '' ? '' : Number(raw));
        }}
      />
      {error ? (
        <small className="field-error">{error}</small>
      ) : helper ? (
        <small className="field-helper">{helper}</small>
      ) : null}
    </label>
  );
}

export function AlertBanner({ type = 'error', message, onClose }) {
  if (!message) return null;
  const Icon = type === 'success' ? CheckCircle2 : type === 'info' ? Info : AlertTriangle;
  return (
    <div className={`alert-banner ${type}`}>
      <Icon size={16} />
      <span>{message}</span>
      {onClose && (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Dismiss">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export function SaveScenarioModal({ open, defaultName, onClose, onSave, saving }) {
  const [name, setName] = useState(defaultName || '');

  React.useEffect(() => {
    if (open) setName(defaultName || '');
  }, [open, defaultName]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim());
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Save scenario">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h3>Save scenario</h3>
            <p>Persist this workload, recommendations, cost comparison, and simulation results.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit}>
          <TextField
            label="Scenario name"
            value={name}
            onChange={setName}
            placeholder="e.g., College ERP Peak Exam Load"
            helper="Stored persistently so it remains available after refresh and server restart."
          />
          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={saving || !name.trim()}>
              <Save size={15} /> {saving ? 'Saving…' : 'Save scenario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
