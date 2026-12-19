import React, { useCallback, useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { api } from './services/api.js';
import Sidebar from './components/Sidebar.jsx';
import { AlertBanner, SaveScenarioModal } from './components/UiPrimitives.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import AdvisorPage from './pages/AdvisorPage.jsx';
import CostCalculatorPage from './pages/CostCalculatorPage.jsx';
import AutoscalePage from './pages/AutoscalePage.jsx';
import ScenariosPage from './pages/ScenariosPage.jsx';
import RateCardPage from './pages/RateCardPage.jsx';
import { exportScenarioPdf } from './utils/pdfExport.js';

const DEFAULT_HOURLY_RPS = [
  18, 14, 12, 10, 12, 24,
  65, 140, 260, 390, 440, 460,
  360, 420, 410, 340, 250, 175,
  130, 110, 95, 72, 46, 26,
];

const DEFAULT_ADVISOR = {
  workloadPreset: 'college-erp',
  workloadName: 'College ERP System',
  appType: 'erp',
  users: 2500,
  avgRps: 185,
  peakRps: 460,
  storageGb: 800,
  transferGb: 450,
  budgetMonthly: 25000,
  sensitivity: 'high',
  trafficPattern: 'business-hours',
  controlNeed: 'medium',
  teamSize: 'small',
  multiOrgShared: true,
};

const DEFAULT_COST = {
  vmSize: 'medium',
  sizingBasis: 'average',
  avgRps: 185,
  peakRps: 460,
  users: 2500,
  storageGb: 800,
  transferGb: 450,
  targetUtilization: 70,
  hours: 720,
  budgetMonthly: 25000,
};

const DEFAULT_SCALE = {
  workloadPreset: 'college-erp',
  instanceType: 'vm-medium',
  minInstances: 1,
  maxInstances: 8,
  targetUtilization: 70,
  scaleUpDelayHours: 1,
  hourlyRps: DEFAULT_HOURLY_RPS,
};

const PAGE_DESCRIPTIONS = {
  Overview: 'Understand, estimate, simulate, and optimize your cloud infrastructure.',
  'Cloud Advisor': 'Rule-based service model and deployment model recommendations with transparent scoring.',
  'Cost Calculator': 'Compare On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise monthly costs.',
  'Auto-scaling': '24-hour workload simulation with 70% target utilization and 1-hour scale-up delay.',
  'Saved Scenarios': 'Persist, compare side-by-side, restore, delete, and export workload scenarios.',
  'Rate Card': 'Official ABES Cloud Hackathon 2026 Problem 2 fictional pricing table.',
};

export default function App() {
  const [page, setPage] = useState('Overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [health, setHealth] = useState('checking');
  const [storageMode, setStorageMode] = useState('json-file');
  const [rateCard, setRateCard] = useState(null);
  const [presets, setPresets] = useState([]);
  const [scenarios, setScenarios] = useState([]);

  const [advisorInput, setAdvisorInput] = useState(DEFAULT_ADVISOR);
  const [costInput, setCostInput] = useState(DEFAULT_COST);
  const [scaleInput, setScaleInput] = useState(DEFAULT_SCALE);

  const [advice, setAdvice] = useState(null);
  const [cost, setCost] = useState(null);
  const [scale, setScale] = useState(null);

  const [loadingMap, setLoadingMap] = useState({ advisor: false, cost: false, scale: false, save: false });
  const [banner, setBanner] = useState(null); // { type, message }
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  const setLoading = (key, val) => setLoadingMap((prev) => ({ ...prev, [key]: val }));
  const showBanner = useCallback((type, message) => setBanner({ type, message }), []);

  const refreshScenarios = useCallback(async () => {
    try {
      const res = await api.getScenarios();
      setScenarios(res.scenarios || []);
    } catch (err) {
      showBanner('error', err.message);
    }
  }, [showBanner]);

  const runAdvisor = useCallback(async (payload = advisorInput) => {
    setLoading('advisor', true);
    setBanner(null);
    try {
      const res = await api.recommend(payload);
      setAdvice(res);
      return res;
    } catch (err) {
      showBanner('error', err.message);
      return null;
    } finally {
      setLoading('advisor', false);
    }
  }, [advisorInput, showBanner]);

  const runCost = useCallback(async (payload = costInput) => {
    setLoading('cost', true);
    setBanner(null);
    try {
      const res = await api.estimateCost(payload);
      setCost(res);
      return res;
    } catch (err) {
      showBanner('error', err.message);
      return null;
    } finally {
      setLoading('cost', false);
    }
  }, [costInput, showBanner]);

  const runScale = useCallback(async (payload = scaleInput) => {
    if (Number(payload.minInstances) > Number(payload.maxInstances)) {
      showBanner('error', `Minimum instances (${payload.minInstances}) cannot be greater than maximum instances (${payload.maxInstances}).`);
      return null;
    }
    setLoading('scale', true);
    setBanner(null);
    try {
      const res = await api.simulateAutoscale(payload);
      setScale(res);
      return res;
    } catch (err) {
      showBanner('error', err.message);
      return null;
    } finally {
      setLoading('scale', false);
    }
  }, [scaleInput, showBanner]);

  // Initial load from backend API (no fake health or hardcoded pricing)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const h = await api.checkHealth();
        if (!active) return;
        setHealth('connected');
        if (h?.storage) setStorageMode(h.storage);
      } catch {
        if (!active) return;
        setHealth('offline');
        showBanner('error', 'Cannot reach the CloudZen backend API. Start the server on port 5000 or check VITE_API_URL.');
        return;
      }

      try {
        const [rc, pr, sc, adv, cst, scl] = await Promise.all([
          api.getRateCard(),
          api.getPresets(),
          api.getScenarios(),
          api.recommend(DEFAULT_ADVISOR),
          api.estimateCost(DEFAULT_COST),
          api.simulateAutoscale(DEFAULT_SCALE),
        ]);
        if (!active) return;
        setRateCard(rc);
        setPresets(pr.presets || []);
        setScenarios(sc.scenarios || []);
        setAdvice(adv);
        setCost(cst);
        setScale(scl);
      } catch (err) {
        if (!active) return;
        showBanner('error', err.message);
      }
    })();
    return () => { active = false; };
  }, [showBanner]);

  const handleApplyPreset = async (preset) => {
    const nextAdvisor = {
      workloadPreset: preset.id,
      workloadName: preset.name,
      appType: preset.appType,
      users: preset.users,
      avgRps: preset.avgRps,
      peakRps: preset.peakRps,
      storageGb: preset.storageGb,
      transferGb: preset.transferGb,
      budgetMonthly: preset.budgetMonthly,
      sensitivity: preset.sensitivity,
      trafficPattern: preset.trafficPattern,
      controlNeed: preset.controlNeed,
      teamSize: preset.teamSize,
      multiOrgShared: Boolean(preset.multiOrgShared),
    };
    const nextCost = {
      vmSize: preset.vmSize,
      sizingBasis: 'average',
      avgRps: preset.avgRps,
      peakRps: preset.peakRps,
      users: preset.users,
      storageGb: preset.storageGb,
      transferGb: preset.transferGb,
      targetUtilization: preset.targetUtilization,
      hours: 720,
      budgetMonthly: preset.budgetMonthly,
    };
    const nextScale = {
      workloadPreset: preset.id,
      instanceType: `vm-${preset.vmSize}`,
      minInstances: preset.minInstances,
      maxInstances: preset.maxInstances,
      targetUtilization: preset.targetUtilization,
      scaleUpDelayHours: 1,
      hourlyRps: [...preset.hourlyRps],
    };

    setAdvisorInput(nextAdvisor);
    setCostInput(nextCost);
    setScaleInput(nextScale);
    await Promise.all([runAdvisor(nextAdvisor), runCost(nextCost), runScale(nextScale)]);
    showBanner('info', `Loaded "${preset.name}" across Advisor, Cost Calculator, and Auto-scaling Simulator.`);
  };

  const handleScalePreset = async (preset) => {
    const nextScale = {
      ...scaleInput,
      workloadPreset: preset.id,
      instanceType: `vm-${preset.vmSize}`,
      minInstances: preset.minInstances,
      maxInstances: preset.maxInstances,
      targetUtilization: preset.targetUtilization,
      hourlyRps: [...preset.hourlyRps],
    };
    setScaleInput(nextScale);
    await runScale(nextScale);
  };

  const handleSaveScenario = async (name) => {
    setLoading('save', true);
    try {
      const combinedWorkload = {
        ...advisorInput,
        workloadName: name,
        vmSize: costInput.vmSize,
        sizingBasis: costInput.sizingBasis,
        hours: costInput.hours,
        targetUtilization: scaleInput.targetUtilization,
        instanceType: scaleInput.instanceType,
        minInstances: scaleInput.minInstances,
        maxInstances: scaleInput.maxInstances,
        scaleUpDelayHours: scaleInput.scaleUpDelayHours,
        hourlyRps: scaleInput.hourlyRps,
      };
      await api.createScenario({
        name,
        workload: combinedWorkload,
        serviceModel: advice?.serviceModel,
        deploymentModel: advice?.deploymentModel,
        recommendation: advice,
        costComparison: cost,
        autoscaleSimulation: scale,
      });
      await refreshScenarios();
      setSaveModalOpen(false);
      showBanner('success', `Saved scenario "${name}".`);
    } catch (err) {
      showBanner('error', err.message);
    } finally {
      setLoading('save', false);
    }
  };

  const handleRestoreScenario = (scenario) => {
    const w = scenario.workload || {};
    setAdvisorInput((prev) => ({
      ...prev,
      workloadPreset: w.workloadPreset || 'custom',
      workloadName: w.workloadName || scenario.name,
      appType: w.appType || prev.appType,
      users: w.users ?? prev.users,
      avgRps: w.avgRps ?? prev.avgRps,
      peakRps: w.peakRps ?? prev.peakRps,
      storageGb: w.storageGb ?? prev.storageGb,
      transferGb: w.transferGb ?? prev.transferGb,
      budgetMonthly: w.budgetMonthly ?? prev.budgetMonthly,
      sensitivity: w.sensitivity || prev.sensitivity,
      trafficPattern: w.trafficPattern || prev.trafficPattern,
      controlNeed: w.controlNeed || prev.controlNeed,
      teamSize: w.teamSize || prev.teamSize,
      multiOrgShared: Boolean(w.multiOrgShared),
    }));
    setCostInput((prev) => ({
      ...prev,
      vmSize: w.vmSize || prev.vmSize,
      sizingBasis: w.sizingBasis || 'average',
      avgRps: w.avgRps ?? prev.avgRps,
      peakRps: w.peakRps ?? prev.peakRps,
      users: w.users ?? prev.users,
      storageGb: w.storageGb ?? prev.storageGb,
      transferGb: w.transferGb ?? prev.transferGb,
      targetUtilization: w.targetUtilization ?? 70,
      hours: w.hours ?? 720,
      budgetMonthly: w.budgetMonthly ?? prev.budgetMonthly,
    }));
    setScaleInput((prev) => ({
      ...prev,
      workloadPreset: w.workloadPreset || 'custom',
      instanceType: w.instanceType || (w.vmSize ? `vm-${w.vmSize}` : prev.instanceType),
      minInstances: w.minInstances ?? 1,
      maxInstances: w.maxInstances ?? 8,
      targetUtilization: w.targetUtilization ?? 70,
      scaleUpDelayHours: w.scaleUpDelayHours ?? 1,
      hourlyRps: Array.isArray(w.hourlyRps) && w.hourlyRps.length === 24 ? w.hourlyRps : prev.hourlyRps,
    }));
    if (scenario.recommendation) setAdvice(scenario.recommendation);
    if (scenario.costComparison) setCost(scenario.costComparison);
    if (scenario.autoscaleSimulation) setScale(scenario.autoscaleSimulation);
    setPage('Overview');
    showBanner('success', `Restored scenario "${scenario.name}" into workspace.`);
  };

  const handleDeleteScenario = async (id) => {
    try {
      await api.deleteScenario(id);
      await refreshScenarios();
      showBanner('info', 'Scenario deleted.');
    } catch (err) {
      showBanner('error', err.message);
    }
  };

  const handleExportCurrentPdf = () => {
    try {
      exportScenarioPdf({
        scenarioName: advisorInput.workloadName,
        workload: { ...advisorInput, ...costInput },
        recommendation: advice,
        costComparison: cost,
        autoscaleSimulation: scale,
        createdAt: new Date().toISOString(),
      });
      showBanner('success', `Exported PDF report for "${advisorInput.workloadName}".`);
    } catch (err) {
      showBanner('error', `PDF export failed: ${err.message}`);
    }
  };

  const handleExportScenarioPdf = (scenario) => {
    try {
      exportScenarioPdf({
        scenarioName: scenario.name,
        workload: scenario.workload,
        recommendation: scenario.recommendation,
        costComparison: scenario.costComparison,
        autoscaleSimulation: scenario.autoscaleSimulation,
        createdAt: scenario.createdAt,
      });
      showBanner('success', `Exported PDF report for "${scenario.name}".`);
    } catch (err) {
      showBanner('error', `PDF export failed: ${err.message}`);
    }
  };

  const title = page === 'Overview' ? 'Cloud overview' : page;

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        setPage={setPage}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        scenarioCount={scenarios.length}
        storageMode={storageMode}
      />
      {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)} />}

      <main className="main">
        <header className="topbar">
          <button type="button" className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu />
          </button>
          <div className="crumb">
            Workspace <span>/</span> <b>{title}</b>
          </div>
          <div className="top-right">
            <span className={`status-dot ${health}`} />
            <span className="status-text">
              API {health === 'connected' ? `Connected (${storageMode === 'mongodb' ? 'MongoDB' : 'Persistent JSON'})` : health === 'offline' ? 'Offline' : 'Checking'}
            </span>
            <div className="top-avatar">CZ</div>
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">CLOUD HACKATHON 2026 • PROBLEM 2</div>
              <h1>{title}</h1>
              <p>{PAGE_DESCRIPTIONS[page]}</p>
            </div>
            <div className="date-chip">
              <span className={`live-dot ${health === 'offline' ? 'offline' : ''}`} />
              {health === 'connected' ? 'Live backend engine' : health === 'offline' ? 'Backend offline' : 'Connecting…'}
            </div>
          </div>

          {banner && (
            <div className="banner-wrap">
              <AlertBanner
                type={banner.type}
                message={banner.message}
                onClose={() => setBanner(null)}
              />
            </div>
          )}

          {page === 'Overview' && (
            <OverviewPage
              workload={advisorInput}
              advice={advice}
              cost={cost}
              scale={scale}
              scenariosCount={scenarios.length}
              onNavigate={setPage}
              onOpenSave={() => setSaveModalOpen(true)}
              onExportPdf={handleExportCurrentPdf}
            />
          )}

          {page === 'Cloud Advisor' && (
            <AdvisorPage
              input={advisorInput}
              setInput={setAdvisorInput}
              presets={presets}
              onApplyPreset={handleApplyPreset}
              advice={advice}
              loading={loadingMap.advisor}
              onRecommend={() => runAdvisor(advisorInput)}
              onOpenSave={() => setSaveModalOpen(true)}
              onExportPdf={handleExportCurrentPdf}
            />
          )}

          {page === 'Cost Calculator' && (
            <CostCalculatorPage
              input={costInput}
              setInput={setCostInput}
              cost={cost}
              loading={loadingMap.cost}
              onCalculate={() => runCost(costInput)}
              onOpenSave={() => setSaveModalOpen(true)}
              onExportPdf={handleExportCurrentPdf}
            />
          )}

          {page === 'Auto-scaling' && (
            <AutoscalePage
              input={scaleInput}
              setInput={setScaleInput}
              presets={presets}
              onSelectPreset={handleScalePreset}
              scale={scale}
              loading={loadingMap.scale}
              onSimulate={() => runScale(scaleInput)}
              onOpenSave={() => setSaveModalOpen(true)}
              onExportPdf={handleExportCurrentPdf}
            />
          )}

          {page === 'Saved Scenarios' && (
            <ScenariosPage
              scenarios={scenarios}
              storageMode={storageMode}
              onOpenSave={() => setSaveModalOpen(true)}
              onRestore={handleRestoreScenario}
              onDelete={handleDeleteScenario}
              onExportScenarioPdf={handleExportScenarioPdf}
            />
          )}

          {page === 'Rate Card' && <RateCardPage rateCard={rateCard} />}

          <footer>
            CloudZen <span>·</span> Simplifying Intelligent Cloud Decisions <span>·</span> Fictional ABES Cloud rate card for academic use
          </footer>
        </div>
      </main>

      <SaveScenarioModal
        open={saveModalOpen}
        defaultName={advisorInput.workloadName}
        saving={loadingMap.save}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSaveScenario}
      />
    </div>
  );
}
