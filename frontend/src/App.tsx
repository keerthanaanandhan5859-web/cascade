import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Activity, AlertTriangle, ArrowDownRight, CheckCircle2,
  Clock3, Database, Droplets, Hospital,
  Layers3, Network, Play, RefreshCw, ShieldCheck, Sparkles, Zap,
} from 'lucide-react';
import InfrastructureMap from './components/InfrastructureMap';
import { getGraph, getHealth, getRankings, runOptimization, runSimulation } from './api';
import type { Asset, AssetRanking, CityGraph, OptimizationResult, SimulationResult } from './types';

const typeLabels: Record<string, string> = {
  substation: 'Power substation',
  water_pump: 'Water pump',
  water_zone: 'Water service zone',
  hospital: 'Hospital',
};

const typeIcons: Record<string, typeof Zap> = {
  substation: Zap,
  water_pump: Droplets,
  water_zone: Droplets,
  hospital: Hospital,
};

const typeColors: Record<string, string> = {
  substation: 'gold',
  water_pump: 'cyan',
  water_zone: 'blue',
  hospital: 'pink',
};

function number(value: number) {
  return new Intl.NumberFormat('en-IN').format(value);
}

function App() {
  const [graph, setGraph] = useState<CityGraph | null>(null);
  const [rankings, setRankings] = useState<AssetRanking[]>([]);
  const [selectedId, setSelectedId] = useState<string>('S01');
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [optimization, setOptimization] = useState<OptimizationResult | null>(null);
  const [budget, setBudget] = useState(10);
  const [apiOnline, setApiOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    Promise.all([getGraph(), getRankings(), getHealth()])
      .then(([graphData, rankingData]) => {
        if (!mounted) return;
        setGraph(graphData);
        setRankings(rankingData);
        setApiOnline(true);
        setError('');
      })
      .catch(() => {
        if (mounted) {
          setApiOnline(false);
          setError('Could not connect to the API. Start the backend at http://127.0.0.1:8000 and refresh this page.');
        }
      })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  const selectedAsset = useMemo(
    () => graph?.nodes.find((node) => node.id === selectedId) || null,
    [graph, selectedId],
  );

  const failedNames = useMemo(() => {
    if (!simulation || !graph) return [];
    return simulation.failed_nodes.map((id) => graph.nodes.find((node) => node.id === id)?.name || id);
  }, [simulation, graph]);

  async function handleSimulate() {
    if (!selectedId) return;
    setSimulating(true);
    setError('');
    setOptimization(null);
    try {
      const result = await runSimulation(selectedId);
      setSimulation(result);
    } catch {
      setError('Simulation failed. Check that the backend is running and try again.');
    } finally {
      setSimulating(false);
    }
  }

  async function handleOptimize() {
    setOptimizing(true);
    setError('');
    try {
      const result = await runOptimization(budget);
      setOptimization(result);
    } catch {
      setError('Optimization failed. Check the backend logs and try again.');
    } finally {
      setOptimizing(false);
    }
  }

  function resetSimulation() {
    setSimulation(null);
    setOptimization(null);
  }

  const statuses = simulation?.statuses || {};
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-mark"><Network size={22} /></div>
          <div>
            <div className="brand-name">CASCADE<span>™</span></div>
            <div className="brand-subtitle">CITY RESILIENCE INTELLIGENCE</div>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="nav-menu">
          <a className="nav-item active" href="#overview"><Layers3 size={17} /> Overview <span className="nav-dot" /></a>
          <a className="nav-item" href="#network"><Network size={17} /> Infrastructure graph</a>
          <a className="nav-item" href="#simulation"><Activity size={17} /> Failure simulation</a>
          <a className="nav-item" href="#optimizer"><ShieldCheck size={17} /> Resilience optimizer</a>
        </nav>

        <div className="sidebar-label sidebar-label-spaced">NETWORK LAYERS</div>
        <div className="layer-list">
          <div className="layer-item"><span className="layer-dot power" />Power network<span className="layer-count">{graph?.nodes.filter(n => n.type === 'substation').length ?? '—'}</span></div>
          <div className="layer-item"><span className="layer-dot water" />Water network<span className="layer-count">{graph?.nodes.filter(n => n.type.startsWith('water')).length ?? '—'}</span></div>
          <div className="layer-item"><span className="layer-dot health" />Healthcare<span className="layer-count">{graph?.nodes.filter(n => n.type === 'hospital').length ?? '—'}</span></div>
        </div>

        <div className="sidebar-bottom">
          <div className="system-card">
            <div className="system-card-top"><span className={`status-indicator ${apiOnline ? 'online' : 'offline'}`} />{apiOnline ? 'Simulation engine online' : 'Waiting for API'}</div>
            <p>Scenario-based analysis</p>
            <div className="system-version">CASCADE MVP · v1.0.0</div>
          </div>
          <div className="sidebar-footnote">Built for resilient, connected cities.</div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>City overview</strong></div>
          <div className="topbar-right">
            <div className="live-status"><span className={`status-indicator ${apiOnline ? 'online' : 'offline'}`} />{apiOnline ? 'API CONNECTED' : 'API DISCONNECTED'}</div>
            <div className="avatar">CS</div>
          </div>
        </header>

        <section className="page-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> INFRASTRUCTURE RESILIENCE PLATFORM</div>
            <h1>City intelligence <span>overview</span></h1>
            <p>Understand how critical infrastructure connects, fails and recovers.</p>
          </div>
          <div className="heading-actions">
            <button className="button button-quiet" onClick={resetSimulation}><RefreshCw size={15} /> Reset scenario</button>
            <button className="button button-primary" onClick={handleSimulate} disabled={!apiOnline || simulating || !selectedAsset}>
              {simulating ? <span className="spinner" /> : <Play size={15} fill="currentColor" />} Run simulation
            </button>
          </div>
        </section>

        {error && <div className="error-banner"><AlertTriangle size={17} />{error}</div>}

        <div className="data-notice"><AlertTriangle size={16} /><span><strong>Demo data notice:</strong> This is a synthetic Chennai-inspired network. Locations, utility connections, population estimates and intervention costs are illustrative, not verified municipal records.</span></div>

        <section className="stat-grid">
          <StatCard icon={<Network size={18} />} label="Infrastructure assets" value={graph ? number(graph.nodes.length) : '—'} detail="Across 3 service layers" tone="blue" />
          <StatCard icon={<Activity size={18} />} label="Dependency connections" value={graph ? number(graph.edges.length) : '—'} detail="Provider → dependent" tone="violet" />
          <StatCard icon={<AlertTriangle size={18} />} label="Estimated population affected" value={simulation ? number(simulation.affected_population_estimate) : '—'} detail={simulation ? 'In selected scenario' : 'Run a failure scenario'} tone="orange" />
          <StatCard icon={<Hospital size={18} />} label="Hospitals affected" value={simulation ? number(simulation.affected_hospitals) : '—'} detail={simulation ? 'Modelled service disruption' : 'No active scenario'} tone="pink" />
        </section>

        <section className="work-grid" id="network">
          <div className="panel map-panel">
            <div className="panel-heading">
              <div><div className="panel-kicker">GEOSPATIAL NETWORK</div><h2>Infrastructure map</h2></div>
              <div className="map-tools"><span className="map-chip"><span className="map-chip-dot" /> Chennai demo area</span><span className="map-chip muted-chip">{graph?.nodes.length ?? 0} assets mapped</span></div>
            </div>
            <div className="map-wrap">
              {loading ? <div className="map-loading">Loading city network…</div> : graph ? (
                <InfrastructureMap nodes={graph.nodes} edges={graph.edges} statuses={statuses} selectedId={selectedId} onSelect={setSelectedId} />
              ) : <div className="map-loading">Map unavailable</div>}
              <div className="map-legend">
                <span><i className="legend-dot power" /> Power</span>
                <span><i className="legend-dot water" /> Water</span>
                <span><i className="legend-dot health" /> Hospital</span>
                <span><i className="legend-dot failed" /> Failed</span>
              </div>
            </div>
            <div className="map-footer"><span><Database size={14} /> OpenStreetMap basemap</span><span>Illustrative asset coordinates</span></div>
          </div>

          <div className="panel inspector-panel">
            <div className="panel-heading"><div><div className="panel-kicker">ASSET INSPECTOR</div><h2>Selected infrastructure</h2></div><span className="inspector-pulse" /></div>
            {selectedAsset ? <>
              <div className={`asset-icon ${typeColors[selectedAsset.type]}`}>{(() => { const Icon = typeIcons[selectedAsset.type]; return <Icon size={23} />; })()}</div>
              <div className="asset-title">{selectedAsset.name}</div>
              <div className="asset-id">{selectedAsset.id} <span>·</span> {typeLabels[selectedAsset.type]}</div>
              <div className="asset-status-row"><span className={`status-pill ${statuses[selectedAsset.id] === 'failed' ? 'status-failed' : 'status-operational'}`}><i />{statuses[selectedAsset.id] || 'operational'}</span><span className={`criticality ${selectedAsset.criticality}`}>{selectedAsset.criticality} criticality</span></div>
              <div className="asset-divider" />
              <div className="asset-detail-row"><span>Estimated service population</span><strong>{selectedAsset.population_served ? number(selectedAsset.population_served) : '—'}</strong></div>
              <div className="asset-detail-row"><span>Modelled hardening cost</span><strong>₹{selectedAsset.hardening_cost_lakh.toFixed(1)}L</strong></div>
              <div className="asset-detail-row"><span>Data source</span><strong>Demo dataset</strong></div>
              <div className="asset-divider" />
              <button className="button button-primary full-button" onClick={handleSimulate} disabled={!apiOnline || simulating}>
                {simulating ? <span className="spinner" /> : <Activity size={16} />} Simulate asset failure
              </button>
              <div className="inspector-hint">Select any node on the map to inspect or simulate its failure.</div>
            </> : <div className="empty-state">Choose an asset on the map.</div>}
          </div>
        </section>

        <section className="lower-grid" id="simulation">
          <div className="panel simulation-panel">
            <div className="panel-heading"><div><div className="panel-kicker">SCENARIO ANALYSIS</div><h2>Failure propagation</h2></div><span className="small-live"><span className="status-indicator online" /> SIMULATION</span></div>
            {!simulation ? (
              <div className="empty-simulation"><div className="empty-icon"><Activity size={22} /></div><strong>No active failure scenario</strong><p>Select an infrastructure asset and run a simulation to see how failures propagate through dependent services.</p><button className="button button-outline" onClick={handleSimulate} disabled={!apiOnline || !selectedAsset}><Play size={14} /> Simulate {selectedAsset?.id || 'asset'}</button></div>
            ) : (
              <div className="simulation-results">
                <div className="result-summary"><div><span className="result-label">INITIATING FAILURE</span><strong>{simulation.initiating_failures.join(', ') || 'Protected asset'}</strong></div><div className="result-metric"><strong>{simulation.failed_count}</strong><span>assets impacted</span></div></div>
                <div className="cascade-timeline">
                  {simulation.rounds.length === 0 ? <div className="no-cascade"><CheckCircle2 size={17} /> No cascading failures in this scenario.</div> : simulation.rounds.map((round) => (
                    <div className="timeline-row" key={round.round}><div className="timeline-marker">{round.round === 0 ? '0' : round.round}</div><div className="timeline-content"><strong>{round.label}</strong><span>{round.failed_nodes.join(' · ')}</span></div><span className="timeline-count">{round.failed_nodes.length} failed</span></div>
                  ))}
                </div>
                <div className="failed-list"><span>IMPACTED ASSETS</span><p>{failedNames.length ? failedNames.join(' · ') : 'None'}</p></div>
                <div className="impact-note">{simulation.impact_score_note}</div>
              </div>
            )}
          </div>

          <div className="panel ranking-panel">
            <div className="panel-heading"><div><div className="panel-kicker">SINGLE-ASSET FAILURE TESTS</div><h2>Critical asset ranking</h2></div><span className="ranking-badge">TOP 5</span></div>
            <p className="panel-description">Assets ranked by modelled impact when each one fails individually.</p>
            <div className="ranking-table">
              <div className="ranking-head"><span>ASSET</span><span>IMPACT INDEX</span><span>FAILED</span></div>
              {rankings.slice(0, 5).map((item, index) => (
                <button className={`ranking-row ${selectedId === item.asset_id ? 'selected-ranking' : ''}`} key={item.asset_id} onClick={() => setSelectedId(item.asset_id)}>
                  <span className="rank-name"><i>{String(index + 1).padStart(2, '0')}</i><span><strong>{item.asset_id}</strong><small>{item.name}</small></span></span>
                  <span className="rank-score">{number(item.impact_score)}</span>
                  <span className="rank-failed">{item.failed_count}</span>
                </button>
              ))}
            </div>
            <div className="ranking-foot"><span>Impact index is a demo weighting</span><span>Computed from single failures</span></div>
          </div>
        </section>

        <section className="panel optimizer-panel" id="optimizer">
          <div className="optimizer-intro">
            <div className="optimizer-icon"><ShieldCheck size={22} /></div>
            <div><div className="panel-kicker">RESILIENCE PLANNING</div><h2>Budget-aware optimizer</h2><p>Test which asset-protection actions reduce the modelled worst-case impact within your budget.</p></div>
          </div>
          <div className="optimizer-controls">
            <label htmlFor="budget">Available budget <span>(₹ lakh)</span></label>
            <div className="budget-input-wrap"><span>₹</span><input id="budget" type="number" min="0" max="100000" step="0.5" value={budget} onChange={(event) => setBudget(Math.max(0, Number(event.target.value)))} /><span className="budget-unit">LAKH</span></div>
            <button className="button button-primary" onClick={handleOptimize} disabled={!apiOnline || optimizing}>{optimizing ? <span className="spinner" /> : <Sparkles size={16} />} Optimize budget</button>
          </div>
          {optimization && <div className="optimization-output">
            <div className="optimization-metrics">
              <div><span>BASELINE WORST-CASE INDEX</span><strong>{number(optimization.baseline_worst_case_impact)}</strong></div>
              <ArrowDownRight className="reduction-arrow" size={23} />
              <div><span>OPTIMIZED WORST-CASE INDEX</span><strong>{number(optimization.optimized_worst_case_impact)}</strong></div>
              <div className="reduction-pill"><strong>{optimization.worst_case_reduction_percent}%</strong><span>modelled reduction</span></div>
            </div>
            <div className="optimization-plan">
              <div className="plan-header"><strong>Recommended protection plan</strong><span>₹{optimization.spent_lakh.toFixed(1)}L / ₹{optimization.budget_lakh.toFixed(1)}L used</span></div>
              {optimization.selected_interventions.length ? optimization.selected_interventions.map((item) => <div className="plan-row" key={item.asset_id}><span><CheckCircle2 size={15} />{item.name}</span><strong>₹{item.cost_lakh.toFixed(1)}L</strong></div>) : <div className="no-plan">No intervention improves the worst-case score within this budget under the current model.</div>}
              <p className="optimizer-method">{optimization.optimization_method}</p>
            </div>
          </div>}
        </section>

        <footer className="page-footer"><span>CASCADE · Critical Infrastructure Cascade & Resilience Simulator</span><span><Clock3 size={13} /> Scenario-based prototype · Not a live municipal control system</span></footer>
      </main>
    </div>
  );
}

function StatCard({ icon, label, value, detail, tone }: { icon: ReactNode; label: string; value: string; detail: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div></div>;
}

export default App;
