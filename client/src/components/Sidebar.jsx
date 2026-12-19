import React from 'react';
import {
  Activity,
  BookmarkCheck,
  Calculator,
  Cloud,
  Layers3,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  ['Overview', LayoutDashboard],
  ['Cloud Advisor', Sparkles],
  ['Cost Calculator', Calculator],
  ['Auto-scaling', Activity],
  ['Saved Scenarios', BookmarkCheck],
  ['Rate Card', Layers3],
];

export default function Sidebar({ page, setPage, mobileOpen, setMobileOpen, scenarioCount = 0, storageMode }) {
  return (
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand">
        <div className="brand-icon">
          <Cloud size={22} />
        </div>
        <div>
          <b>CloudZen</b>
          <small>Simplifying Intelligent Cloud Decisions</small>
        </div>
        <button type="button" className="close-nav" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
          <X size={18} />
        </button>
      </div>

      <div className="nav-label">WORKSPACE</div>
      {NAV_ITEMS.map(([name, Icon]) => (
        <button
          type="button"
          key={name}
          className={`nav-item ${page === name ? 'active' : ''}`}
          onClick={() => {
            setPage(name);
            setMobileOpen(false);
          }}
        >
          <Icon size={18} />
          <span>{name}</span>
          {name === 'Cloud Advisor' && <span className="new-pill">RULES</span>}
          {name === 'Saved Scenarios' && <span className="count-pill">{scenarioCount}</span>}
        </button>
      ))}

      <div className="sidebar-bottom">
        <div className="help-card">
          <div className="help-icon">
            <ShieldCheck size={18} />
          </div>
          <b>Hackathon 2026 Edition</b>
          <p>
            Official ABES Cloud rate card, 5-option cost comparison, 1-hr delay auto-scaling, and{' '}
            {storageMode === 'mongodb' ? 'MongoDB' : 'persistent JSON'} storage.
          </p>
        </div>
        <div className="profile">
          <div className="avatar">CZ</div>
          <div>
            <b>ABES Engineering</b>
            <small>Problem 2 · CloudZen</small>
          </div>
          <Settings2 size={17} />
        </div>
      </div>
    </aside>
  );
}
