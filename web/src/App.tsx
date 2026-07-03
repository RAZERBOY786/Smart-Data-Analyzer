import { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { getDatasets, uploadDataset, diagnoseDataset, cleanDataset, predict, getStats, deleteDataset } from './api';
import type { Dataset, Stats, PredictionResult, DiagnosisResult, CleanResult, Problem } from './api';
import './index.css';

function Badge({ type, children }: { type: string; children?: React.ReactNode }) {
  const map: Record<string, string> = { high: 'badge-r', medium: 'badge-y', low: 'badge-g', info: 'badge-b', success: 'badge-g', default: 'badge-d', danger: 'badge-r', purple: 'badge-p' };
  return <span className={`badge ${map[type] || 'badge-d'}`}>{children || type}</span>;
}

function AnimatedCard({ children, delay = 0, className = '', style }: { children: React.ReactNode; delay?: number; className?: string; style?: React.CSSProperties }) {
  return <div className={`card animate-in animate-in-delay-${delay} ${className}`} style={style}>{children}</div>;
}

function Tooltip({ x, y, text }: { x: number; y: number; text: string }) {
  return <div className="tooltip" style={{ left: x, top: y }}>{text}</div>;
}

function Home() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  useEffect(() => { getStats().then(setStats).catch(() => {}); getDatasets().then(setDatasets).catch(() => {}); }, []);
  return (
    <div>
      <AnimatedCard delay={1}>
        <Badge type="info">Powered by scikit-learn & XGBoost</Badge>
        <h1 style={{ fontSize: 32, fontWeight: 700, marginTop: 16, marginBottom: 8, lineHeight: 1.2 }}>
          Turn Data into<br /><span style={{ color: '#3B82F6' }}>Decisions.</span>
        </h1>
        <p style={{ color: '#64748B', marginBottom: 24, maxWidth: 400, lineHeight: 1.6 }}>Deep neural networks synthesize your datasets into actionable visual insights in real-time.</p>
        <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
          <NavLink to="/upload" className="btn" style={{ textDecoration: 'none' }}>Get Started</NavLink>
          <NavLink to="/dashboard" className="btn btn-secondary" style={{ textDecoration: 'none' }}>View Dashboard</NavLink>
        </div>
      </AnimatedCard>

      <div className="grid4 mb">
        {[
          { label: 'Datasets', value: stats?.total_datasets ?? 0, color: '#3B82F6' },
          { label: 'Total Rows', value: stats?.total_rows ? `${(stats.total_rows / 1000).toFixed(1)}k` : '0', color: '#22C55E' },
          { label: 'Columns', value: stats?.total_columns ?? 0, color: '#6366F1' },
          { label: 'Models', value: stats?.models_trained ?? 0, color: '#8B5CF6' },
        ].map((s, i) => (
          <AnimatedCard key={i} delay={i + 1}>
            <p style={{ color: '#64748B', fontSize: 13 }}>{s.label}</p>
            <h2 style={{ fontSize: 24, marginTop: 4, color: s.color }}>{s.value}</h2>
          </AnimatedCard>
        ))}
      </div>

      <div className="grid3 mb">
        {[
          { icon: '📊', title: 'Auto-Visualizations', desc: 'AI generates charts instantly', color: '#3B82F6' },
          { icon: '💡', title: 'AI Insights', desc: 'Diagnose and fix data issues', color: '#22C55E' },
          { icon: '📈', title: 'Predictive Analytics', desc: 'ML models with 10-fold CV', color: '#8B5CF6' },
        ].map((f, i) => (
          <AnimatedCard key={i} delay={i + 2}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 28 }}>{f.icon}</span>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 600 }}>{f.title}</h3>
                <p style={{ fontSize: 13, color: '#64748B' }}>{f.desc}</p>
              </div>
            </div>
          </AnimatedCard>
        ))}
      </div>

      <AnimatedCard delay={5}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Recent Datasets</h2>
        {datasets.length === 0 ? (
          <p style={{ color: '#94A3B8', textAlign: 'center', padding: 32 }}>No datasets yet. Upload a file to get started.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {datasets.slice(0, 5).map(d => (
              <div key={d.id} style={{ background: '#F8FAFC', borderRadius: 8, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #E2E8F0', transition: 'all 0.15s', cursor: 'pointer' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#3B82F6'; e.currentTarget.style.transform = 'translateX(4px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.transform = 'translateX(0)'; }}>
                <div>
                  <p style={{ fontWeight: 600, fontSize: 14 }}>{d.name}</p>
                  <p style={{ fontSize: 12, color: '#94A3B8' }}>{d.rows} rows x {d.columns} cols</p>
                </div>
                <Badge type={d.status === 'complete' ? 'success' : 'info'}>{d.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </AnimatedCard>
    </div>
  );
}

function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = () => { getStats().then(setStats).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const onRefresh = async () => { setRefreshing(true); load(); setTimeout(() => setRefreshing(false), 800); };
  return (
    <div>
      <AnimatedCard delay={1}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Welcome back, Analyst</h1>
            <p style={{ color: '#64748B', fontSize: 14 }}>
              {stats && stats.total_datasets > 0 ? `${stats.total_datasets} datasets loaded. Neural engine ready.` : 'Upload your first dataset to get started.'}
            </p>
          </div>
          <Badge type={stats && stats.total_datasets > 0 ? 'success' : 'default'}>
            {stats && stats.total_datasets > 0 ? 'ACTIVE' : 'IDLE'}
          </Badge>
        </div>
      </AnimatedCard>

      <div className="grid4 mb">
        {[
          { label: 'Datasets', value: stats?.total_datasets ?? 0, icon: '📁' },
          { label: 'Total Rows', value: stats?.total_rows ? `${(stats.total_rows / 1000).toFixed(1)}k` : '0', icon: '📄' },
          { label: 'Columns', value: stats?.total_columns ?? 0, icon: '📊' },
          { label: 'Models Trained', value: stats?.models_trained ?? 0, icon: '🤖' },
        ].map((s, i) => (
          <AnimatedCard key={i} delay={i + 1}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <p style={{ color: '#64748B', fontSize: 13 }}>{s.label}</p>
              <span style={{ fontSize: 18 }}>{s.icon}</span>
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 700 }}>{s.value}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
              <span style={{ color: '#22C55E', fontSize: 12 }}>✓</span>
              <span style={{ fontSize: 12, color: '#22C55E', fontWeight: 500 }}>Ready</span>
            </div>
          </AnimatedCard>
        ))}
      </div>

      <AnimatedCard delay={3}>
        <button className="btn btn-secondary" onClick={onRefresh} disabled={refreshing} style={{ marginBottom: 16 }}>
          {refreshing ? 'Refreshing...' : '↻ Refresh'}
        </button>
        <div className="grid2">
          <div>
            <p style={{ fontSize: 12, color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>System Status</p>
            <h2 style={{ fontSize: 28, fontWeight: 700, color: '#22C55E', marginBottom: 4 }}>Online</h2>
            <p style={{ fontSize: 12, color: '#94A3B8', marginBottom: 8 }}>Backend API</p>
            <div style={{ height: 4, background: '#E2E8F0', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: '100%', background: '#22C55E', borderRadius: 2 }} />
            </div>
            <p style={{ fontSize: 12, color: '#22C55E', marginTop: 6, fontWeight: 500 }}>All Systems Operational</p>
          </div>
          <div>
            <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Quick Actions</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <NavLink to="/upload" className="btn" style={{ textDecoration: 'none' }}>Upload Data</NavLink>
              <NavLink to="/insights" className="btn btn-secondary" style={{ textDecoration: 'none' }}>AI Insights</NavLink>
              <NavLink to="/predict" className="btn" style={{ textDecoration: 'none', background: '#6366F1' }}>Predict</NavLink>
            </div>
          </div>
        </div>
      </AnimatedCard>

      <div className="grid2 mt">
        {[
          { icon: '📁', title: 'Upload & Analyze', desc: 'Upload CSV/JSON datasets for automatic analysis' },
          { icon: '📊', title: 'Visualizations', desc: 'Interactive bar, line, and pie charts' },
          { icon: '💡', title: 'AI Insights', desc: 'Automatic discoveries, anomalies, and correlations' },
          { icon: '📈', title: 'Predictions', desc: 'ML models: Random Forest, Linear Regression, XGBoost' },
        ].map((f, i) => (
          <AnimatedCard key={i} delay={i + 1}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 24, width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(59,130,246,0.08)', borderRadius: 12 }}>{f.icon}</span>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 2 }}>{f.title}</h3>
                <p style={{ fontSize: 13, color: '#64748B' }}>{f.desc}</p>
              </div>
            </div>
          </AnimatedCard>
        ))}
      </div>
    </div>
  );
}

function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [msg, setMsg] = useState('');
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const load = () => getDatasets().then(setDatasets).catch(() => {});
  useEffect(() => { load(); }, []);
  const handleDrop = (e: React.DragEvent) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); };
  const doUpload = async () => {
    if (!file) return;
    setUploading(true); setMsg(''); setProgress(0);
    const iv = setInterval(() => setProgress(p => Math.min(p + Math.random() * 10, 90)), 200);
    try {
      const d = await uploadDataset(file);
      clearInterval(iv); setProgress(100);
      setMsg(`Uploaded ${d.name} — ${d.rows} rows, ${d.columns} columns`);
      setFile(null);
      load();
    } catch { clearInterval(iv); setMsg('Upload failed. Is the backend running?'); }
    setUploading(false); setTimeout(() => setProgress(0), 1000);
  };
  const doDelete = async (id: string) => {
    if (!confirm('Delete this dataset?')) return;
    try { await deleteDataset(id); load(); } catch {}
  };
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Upload Dataset</h1>
      <p style={{ color: '#64748B', marginBottom: 24 }}>Inject data into the neural engine</p>

      <AnimatedCard delay={1} className="mb">
        <div className={`drop-zone ${dragOver ? 'active' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}>
          <input ref={inputRef} type="file" accept=".csv,.json,.tsv,.xlsx,.xls" hidden onChange={e => { if (e.target.files?.[0]) setFile(e.target.files[0]); }} />
          {file ? (
            <div>
              <p style={{ fontSize: 18, fontWeight: 600 }}>📄 {file.name}</p>
              <p style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>{(file.size / 1024).toFixed(1)} KB</p>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: 18, fontWeight: 600 }}>Drop your files here</p>
              <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 4 }}>or tap to browse local files</p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12 }}>
                {['CSV', 'JSON', 'XLSX'].map(f => <Badge key={f} type="default">{f}</Badge>)}
              </div>
            </div>
          )}
        </div>
        {file && (
          <div style={{ marginTop: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
            <button className="btn" onClick={doUpload} disabled={uploading}>
              {uploading ? 'Processing...' : 'Analyze'}
            </button>
            <button className="btn btn-secondary" onClick={() => setFile(null)}>Cancel</button>
            {uploading && <span style={{ fontSize: 13, color: '#3B82F6', fontWeight: 600 }}>{Math.round(progress)}%</span>}
          </div>
        )}
        {uploading && (
          <div className="progress" style={{ marginTop: 12 }}>
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        )}
        {msg && <p style={{ marginTop: 12, fontSize: 14, color: msg.includes('fail') ? '#EF4444' : '#22C55E', fontWeight: 500 }}>{msg}</p>}
      </AnimatedCard>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>Datasets</h2>
        <Badge type="info">{datasets.length} LOADED</Badge>
      </div>

      {datasets.length === 0 ? (
        <AnimatedCard><p style={{ color: '#94A3B8', textAlign: 'center', padding: 32 }}>No datasets uploaded yet</p></AnimatedCard>
      ) : (
        datasets.map((d, i) => (
          <AnimatedCard key={d.id} delay={i + 1} className="mb">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 8, height: 8, borderRadius: 4, background: d.status === 'complete' ? '#22C55E' : '#3B82F6' }} />
                <div>
                  <p style={{ fontWeight: 600, fontSize: 14 }}>{d.name}</p>
                  <p style={{ fontSize: 12, color: '#94A3B8' }}>{d.rows.toLocaleString()} rows x {d.columns} cols</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Badge type={d.status === 'complete' ? 'success' : 'info'}>{d.status}</Badge>
                <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => doDelete(d.id)}>Delete</button>
              </div>
            </div>
            {d.column_names && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                {d.column_names.slice(0, 6).map((col, j) => <Badge key={j} type="default">{col}</Badge>)}
                {d.column_names.length > 6 && <Badge type="default">+{d.column_names.length - 6}</Badge>}
              </div>
            )}
          </AnimatedCard>
        ))
      )}
    </div>
  );
}

function InsightsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selected, setSelected] = useState<Dataset | null>(null);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [cleanResult, setCleanResult] = useState<CleanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const load = () => getDatasets().then(setDatasets).catch(() => {});
  useEffect(() => { load(); }, []);

  const doDiagnose = async (ds: Dataset) => {
    setSelected(ds); setCleanResult(null); setLoading(true);
    try { const r = await diagnoseDataset(ds.id); setDiagnosis(r); }
    catch { alert('Failed to diagnose. Is the backend running?'); }
    setLoading(false);
  };

  const doClean = async () => {
    if (!selected) return;
    if (!confirm(`Fix all ${diagnosis?.total_problems || 0} problems in "${selected.name}"?`)) return;
    setCleaning(true);
    try {
      const r = await cleanDataset(selected.id);
      setCleanResult(r); setDiagnosis(null); load();
    } catch { alert('Failed to clean dataset.'); }
    setCleaning(false);
  };

  const severityColor = (s: string) => s === 'high' ? '#EF4444' : s === 'medium' ? '#F59E0B' : '#22C55E';
  const problemIcon = (t: string) => {
    const m: Record<string, string> = { missing_values: '💧', duplicates: '📋', outliers: '⚠️', useless_columns: '🗑️', high_cardinality: '📚' };
    return m[t] || '❓';
  };

  const grouped = diagnosis?.problems.reduce<Record<string, Problem[]>>((a, p) => { if (!a[p.type]) a[p.type] = []; a[p.type].push(p); return a; }, {}) || {};

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>AI Insights</h1>
      <p style={{ color: '#64748B', marginBottom: 24 }}>Diagnose and fix dataset problems</p>

      <AnimatedCard delay={1} className="mb">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 32, width: 56, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(99,102,241,0.1)', borderRadius: 16 }}>🩺</span>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Data Health Check</h2>
            <p style={{ fontSize: 13, color: '#64748B' }}>Select a dataset to scan for problems, then fix them all in one click.</p>
          </div>
        </div>
      </AnimatedCard>

      {datasets.length === 0 ? (
        <AnimatedCard delay={2}><p style={{ color: '#94A3B8', textAlign: 'center', padding: 32 }}>No datasets available. Upload one first.</p></AnimatedCard>
      ) : (
        <>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Select Dataset</h2>
          {datasets.map((ds, i) => (
            <AnimatedCard key={ds.id} delay={i + 1} className="mb">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontWeight: 600, fontSize: 14 }}>{ds.name}</p>
                  <p style={{ fontSize: 12, color: '#94A3B8' }}>{ds.rows.toLocaleString()} rows x {ds.columns} cols</p>
                </div>
                <button className="btn" onClick={() => doDiagnose(ds)} disabled={loading || cleaning}>
                  {loading && selected?.id === ds.id ? 'Scanning...' : 'Diagnose'}
                </button>
              </div>
            </AnimatedCard>
          ))}
        </>
      )}

      {diagnosis && (
        <>
          <AnimatedCard delay={1} className="mb">
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Scan Results</h2>
            <div className="grid4">
              {[
                { label: 'Problems', value: diagnosis.total_problems, color: diagnosis.total_problems > 0 ? '#EF4444' : '#22C55E', icon: '🚨' },
                { label: 'Missing', value: diagnosis.summary.missing_total, color: '#F59E0B', icon: '💧' },
                { label: 'Duplicates', value: diagnosis.summary.duplicate_rows, color: '#6366F1', icon: '📋' },
                { label: 'Outliers', value: diagnosis.summary.outlier_columns, color: '#3B82F6', icon: '⚠️' },
              ].map((s, i) => (
                <div key={i} style={{ textAlign: 'center' }}>
                  <span style={{ fontSize: 18 }}>{s.icon}</span>
                  <p style={{ fontSize: 24, fontWeight: 700, color: s.color, marginTop: 4 }}>{s.value}</p>
                  <p style={{ fontSize: 12, color: '#94A3B8' }}>{s.label}</p>
                </div>
              ))}
            </div>
          </AnimatedCard>

          {Object.entries(grouped).map(([type, problems]) => (
            <div key={type} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, marginTop: 16 }}>
                <span>{problemIcon(type)}</span>
                <h3 style={{ fontSize: 15, fontWeight: 600, flex: 1 }}>{type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</h3>
                <Badge type="default">{problems.length}</Badge>
              </div>
              {problems.map((p, pi) => (
                <AnimatedCard key={p.id} delay={pi + 1} className="problem-card" style={{ borderLeftColor: severityColor(p.severity) } as any}>
                  <div className="problem-header">
                    <div style={{ width: 8, height: 8, borderRadius: 4, background: severityColor(p.severity), flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <span className="problem-title">{p.title}</span>
                      {p.column !== '_all_' && <span className="problem-column"> — {p.column}</span>}
                    </div>
                    <Badge type={p.severity === 'high' ? 'danger' : 'default'}>{p.severity}</Badge>
                  </div>
                  <p className="problem-desc">{p.description}</p>
                </AnimatedCard>
              ))}
            </div>
          ))}

          <button className="btn btn-success" style={{ width: '100%', marginTop: 16, padding: '14px 20px', fontSize: 16 }} onClick={doClean} disabled={cleaning || diagnosis.total_problems === 0}>
            {cleaning ? 'Fixing All Problems...' : `Fix All ${diagnosis.total_problems} Problems`}
          </button>
        </>
      )}

      {cleanResult && (
        <AnimatedCard delay={1} className="mt" style={{ borderLeft: '3px solid #22C55E' } as any}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <span style={{ fontSize: 48 }}>✅</span>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#22C55E', marginTop: 8 }}>Dataset Fixed!</h2>
            <p style={{ color: '#64748B', marginTop: 4 }}>{cleanResult.total_changes} changes applied successfully</p>
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: 8, padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ color: '#64748B', fontSize: 13 }}>Rows</span>
              <span style={{ fontWeight: 600, fontSize: 13 }}>{cleanResult.rows_before} → {cleanResult.rows_after}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B', fontSize: 13 }}>Columns</span>
              <span style={{ fontWeight: 600, fontSize: 13 }}>{cleanResult.columns_before} → {cleanResult.columns_after}</span>
            </div>
          </div>

          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Changes Applied</h3>
          {cleanResult.changes.map((c, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'flex-start' }}>
              <span style={{ color: '#22C55E', fontSize: 14 }}>✓</span>
              <span style={{ fontSize: 13, color: '#64748B', lineHeight: 1.5 }}>{c}</span>
            </div>
          ))}
        </AnimatedCard>
      )}
    </div>
  );
}

function PredictionPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selected, setSelected] = useState('');
  const [target, setTarget] = useState('');
  const [model, setModel] = useState('random_forest');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);
  useEffect(() => { getDatasets().then(setDatasets).catch(() => {}); }, []);

  const doPredict = async () => {
    if (!selected || !target) return;
    setRunning(true); setResult(null);
    try { const r = await predict({ dataset_id: selected, target_column: target, model }); setResult(r); }
    catch { alert('Prediction failed. Is the backend running?'); }
    setRunning(false);
  };

  const isClassification = result?.problem_type === 'classification';
  const accuracyPct = result ? Math.round(result.accuracy * 100) : 0;
  const topFeatures = result ? Object.entries(result.feature_importance).sort((a, b) => b[1] - a[1]).slice(0, 8) : [];
  const maxImp = topFeatures.length > 0 ? topFeatures[0][1] : 1;
  const selectedDs = datasets.find(d => d.id === selected);
  const numericCols = selectedDs ? Object.entries(selectedDs.column_types).filter(([_, t]) => t === 'int64' || t === 'float64').map(([n]) => n) : [];
  const predVsActual = result?.pred_vs_actual || [];
  const residualDist = result?.residual_distribution || [];
  const trainingHistory = result?.training_history || [];
  const modelComparison = result?.model_comparison || {};
  const maxPredVal = predVsActual.length > 0 ? Math.max(...predVsActual.map(p => Math.max(p.predicted, p.actual)), 1) : 1;
  const maxResCount = residualDist.length > 0 ? Math.max(...residualDist.map((r: any) => isClassification ? (r.correct || 0) + (r.incorrect || 0) : r.count || 0), 1) : 1;

  const showTip = (x: number, y: number, text: string) => { setTooltip({ x, y, text }); setTimeout(() => setTooltip(null), 2000); };

  return (
    <div>
      {tooltip && <Tooltip x={tooltip.x} y={tooltip.y} text={tooltip.text} />}
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Prediction</h1>
      <p style={{ color: '#22C55E', marginBottom: 24, fontWeight: 500 }}>10-Fold Cross-Validated ML Training</p>

      <AnimatedCard delay={1} className="mb">
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Configure & Train</h2>
        <div className="grid3 mb">
          <div>
            <label style={{ display: 'block', fontSize: 13, color: '#64748B', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Dataset</label>
            <select value={selected} onChange={e => { setSelected(e.target.value); setResult(null); setTarget(''); }} style={{ width: '100%', padding: 10, borderRadius: 8, background: '#FFFFFF', color: '#0F172A', border: '1px solid #E2E8F0', fontSize: 14 }}>
              <option value="">Select dataset...</option>
              {datasets.map(d => <option key={d.id} value={d.id}>{d.name} ({d.rows} rows)</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, color: '#64748B', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Model</label>
            <select value={model} onChange={e => setModel(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 8, background: '#FFFFFF', color: '#0F172A', border: '1px solid #E2E8F0', fontSize: 14 }}>
              <option value="random_forest">Random Forest</option>
              <option value="linear_regression">Linear Regression</option>
              <option value="xgboost">XGBoost</option>
            </select>
          </div>
          {selected && (
            <div>
              <label style={{ display: 'block', fontSize: 13, color: '#64748B', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Target Column</label>
              <select value={target} onChange={e => setTarget(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 8, background: '#FFFFFF', color: '#0F172A', border: '1px solid #E2E8F0', fontSize: 14 }}>
                <option value="">Select target...</option>
                {numericCols.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}
        </div>
        <button className="btn" onClick={doPredict} disabled={!selected || !target || running} style={{ padding: '14px 28px', fontSize: 15 }}>
          {running ? '⏳ Training (10-Fold CV)...' : '▶ Train & Predict'}
        </button>
      </AnimatedCard>

      {result && (
        <>
          <AnimatedCard delay={1} className="mb">
            <h2 className="section-title" style={{ marginTop: 0 }}>{isClassification ? 'Classification Results' : 'Model Metrics'}</h2>
            <div className="grid3" style={{ gridTemplateColumns: isClassification ? '1fr 1fr' : '1fr 1fr 1fr' }}>
              <div className="metric-card" style={{ background: 'rgba(34,197,94,0.06)', borderRadius: 8 }}>
                <p className="metric-value" style={{ color: accuracyPct > 70 ? '#22C55E' : accuracyPct > 40 ? '#F59E0B' : '#EF4444' }}>{accuracyPct}%</p>
                <p className="metric-label">{isClassification ? 'Accuracy' : 'R2 Score'}</p>
              </div>
              {!isClassification && (
                <>
                  <div className="metric-card" style={{ background: 'rgba(59,130,246,0.06)', borderRadius: 8 }}>
                    <p className="metric-value" style={{ color: '#3B82F6' }}>{result.rmse.toFixed(2)}</p>
                    <p className="metric-label">RMSE</p>
                  </div>
                  <div className="metric-card" style={{ background: 'rgba(99,102,241,0.06)', borderRadius: 8 }}>
                    <p className="metric-value" style={{ color: '#6366F1' }}>{result.mae.toFixed(2)}</p>
                    <p className="metric-label">MAE</p>
                  </div>
                </>
              )}
              {isClassification && (
                <div className="metric-card" style={{ background: 'rgba(99,102,241,0.06)', borderRadius: 8 }}>
                  <p className="metric-value" style={{ color: '#6366F1' }}>{result.f1 ? (result.f1 * 100).toFixed(1) : '—'}%</p>
                  <p className="metric-label">F1 Score</p>
                </div>
              )}
            </div>

            <div style={{ marginTop: 16, background: '#F8FAFC', borderRadius: 8, padding: 16 }}>
              <div className="info-row"><span className="info-label">Problem Type</span><span className="info-value">{isClassification ? 'Classification' : 'Regression'}</span></div>
              <div className="info-row"><span className="info-label">Best Model</span><span className="info-value">{result.model}</span></div>
              <div className="info-row"><span className="info-label">Train / Test</span><span className="info-value">{result.train_size} / {result.test_size} rows</span></div>
              <div className="info-row"><span className="info-label">10-Fold CV Mean</span><span className="info-value" style={{ color: '#22C55E' }}>{(result.cv_10_mean * 100).toFixed(1)}%</span></div>
              <div className="info-row"><span className="info-label">CV Std Dev</span><span className="info-value">{(result.cv_10_std * 100).toFixed(1)}%</span></div>
            </div>
          </AnimatedCard>

          <AnimatedCard delay={2} className="mb">
            <h2 className="section-title" style={{ marginTop: 0 }}>Predicted vs Actual</h2>
            <div style={{ height: 180, display: 'flex', alignItems: 'flex-end', gap: 2 }}>
              {predVsActual.slice(0, 60).map((p, i) => {
                const ph = Math.min(100, (p.predicted / maxPredVal) * 100);
                const ah = Math.min(100, (p.actual / maxPredVal) * 100);
                return (
                  <div key={i} style={{ flex: 1, display: 'flex', gap: 1, alignItems: 'flex-end', height: 180, cursor: 'pointer' }}
                    onMouseEnter={e => { const r = e.currentTarget.getBoundingClientRect(); showTip(r.left, r.top - 40, `Pred: ${p.predicted.toFixed(2)} | Actual: ${p.actual.toFixed(2)}`); }}>
                    <div style={{ flex: 1, height: `${ph}%`, background: '#3B82F6', borderRadius: 2, transition: 'height 0.3s' }} />
                    <div style={{ flex: 1, height: `${ah}%`, background: '#94A3B8', borderRadius: 2, opacity: 0.4, transition: 'height 0.3s' }} />
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 8, justifyContent: 'center' }}>
              <span style={{ fontSize: 12, color: '#64748B' }}><span style={{ color: '#3B82F6' }}>■</span> Predicted</span>
              <span style={{ fontSize: 12, color: '#64748B' }}><span style={{ color: '#94A3B8' }}>■</span> Actual</span>
            </div>
          </AnimatedCard>

          {topFeatures.length > 0 && (
            <AnimatedCard delay={3} className="mb">
              <h2 className="section-title" style={{ marginTop: 0 }}>Feature Importance</h2>
              {topFeatures.map(([name, val], i) => (
                <div key={i} className="feature-bar" onClick={() => showTip(200, 400, `${name}: ${((val) * 100).toFixed(1)}%`)}>
                  <span className="feature-bar-name">{name}</span>
                  <div className="feature-bar-bg">
                    <div className="feature-bar-fill" style={{ width: `${(val / maxImp) * 100}%`, background: i === 0 ? '#3B82F6' : i === 1 ? '#6366F1' : '#8B5CF6' }} />
                  </div>
                  <span className="feature-bar-val">{((val) * 100).toFixed(1)}%</span>
                </div>
              ))}
            </AnimatedCard>
          )}

          {residualDist.length > 0 && (
            <AnimatedCard delay={4} className="mb">
              <h2 className="section-title" style={{ marginTop: 0 }}>{isClassification ? 'Classification by Class' : 'Residual Distribution'}</h2>
              {isClassification ? (
                <>
                  {residualDist.map((r: any, i: number) => {
                    const total = (r.correct || 0) + (r.incorrect || 0);
                    const pct = total > 0 ? (r.correct / total) * 100 : 0;
                    return (
                      <div key={i} className="class-bar" onClick={() => showTip(200, 500, `Class ${r.class}: ${r.correct} correct, ${r.incorrect} incorrect`)}>
                        <span className="class-bar-label">{r.class}</span>
                        <div className="class-bar-bg">
                          <div className="class-bar-correct" style={{ width: `${pct}%` }} />
                          <div className="class-bar-incorrect" style={{ width: `${100 - pct}%` }} />
                        </div>
                        <span className="class-bar-count">{r.correct} OK / {r.incorrect} X</span>
                      </div>
                    );
                  })}
                  <div style={{ display: 'flex', gap: 16, marginTop: 8, justifyContent: 'center' }}>
                    <span style={{ fontSize: 12, color: '#64748B' }}><span style={{ color: '#22C55E' }}>■</span> Correct</span>
                    <span style={{ fontSize: 12, color: '#64748B' }}><span style={{ color: '#EF4444' }}>■</span> Incorrect</span>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ height: 140, display: 'flex', alignItems: 'flex-end', gap: 2 }}>
                    {residualDist.map((r: any, i: number) => {
                      const h = maxResCount > 0 ? (r.count / maxResCount) * 100 : 0;
                      return (
                        <div key={i} style={{ flex: 1, height: `${h}%`, background: '#8B5CF6', borderRadius: 2, transition: 'height 0.3s', cursor: 'pointer' }}
                          onMouseEnter={e => { const rect = e.currentTarget.getBoundingClientRect(); showTip(rect.left, rect.top - 40, `Bin ${r.bin_start.toFixed(2)}-${r.bin_end.toFixed(2)}: ${r.count}`); }} />
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: 16, marginTop: 8, justifyContent: 'center' }}>
                    <span style={{ fontSize: 12, color: '#64748B' }}><span style={{ color: '#8B5CF6' }}>■</span> Residuals</span>
                  </div>
                </>
              )}
            </AnimatedCard>
          )}

          {trainingHistory.length > 0 && (
            <AnimatedCard delay={5} className="mb">
              <h2 className="section-title" style={{ marginTop: 0 }}>10-Fold Cross-Validation</h2>
              <div style={{ height: 140, display: 'flex', alignItems: 'flex-end', gap: 4, marginBottom: 8 }}>
                {trainingHistory.map((h, i) => {
                  const val = Math.max(0, isClassification ? h.accuracy : h.r2);
                  const pct = val * 100;
                  return (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}
                      onMouseEnter={e => { const r = e.currentTarget.getBoundingClientRect(); showTip(r.left, r.top - 40, `Fold ${h.fold}: ${(val * 100).toFixed(1)}%`); }}>
                      <div style={{ width: '100%', height: `${pct}%`, background: '#22C55E', borderRadius: 2, transition: 'height 0.3s' }} />
                      <span style={{ fontSize: 10, color: '#94A3B8', marginTop: 2 }}>{h.fold}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
                <span style={{ fontSize: 12, color: '#64748B' }}><span style={{ color: '#22C55E' }}>■</span> {isClassification ? 'Accuracy' : 'R2'} per fold</span>
              </div>
            </AnimatedCard>
          )}

          {Object.keys(modelComparison).length > 1 && (
            <AnimatedCard delay={6}>
              <h2 className="section-title" style={{ marginTop: 0 }}>Model Comparison</h2>
              {Object.entries(modelComparison).map(([name, m]: [string, any]) => (
                <div key={name} style={{ marginBottom: 12, cursor: 'pointer' }} onClick={() => showTip(200, 600, `${name}: ${isClassification ? `${(m.accuracy * 100).toFixed(1)}% acc` : `R2: ${(m.r2 * 100).toFixed(1)}%`}`)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: name === result.model ? 700 : 500, color: name === result.model ? '#22C55E' : '#0F172A' }}>{name}</span>
                    <span style={{ fontSize: 13, color: '#64748B' }}>
                      {isClassification ? `Acc: ${(m.accuracy * 100).toFixed(1)}%` : `R2: ${(m.r2 * 100).toFixed(1)}%`}
                      {!isClassification && ` | RMSE: ${m.rmse.toFixed(3)}`}
                      {isClassification && m.f1 !== undefined && ` | F1: ${(m.f1 * 100).toFixed(1)}%`}
                    </span>
                  </div>
                  <div style={{ height: 4, background: '#E2E8F0', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.max(0, isClassification ? m.accuracy : m.r2) * 100}%`, background: name === result.model ? '#22C55E' : '#3B82F6', borderRadius: 2, transition: 'width 0.6s' }} />
                  </div>
                </div>
              ))}
            </AnimatedCard>
          )}
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-logo">📊 Smart Data Analyzer</div>
          <nav>
            <NavLink to="/" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')} end>🏠 Home</NavLink>
            <NavLink to="/dashboard" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>📈 Dashboard</NavLink>
            <NavLink to="/upload" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>📁 Upload</NavLink>
            <NavLink to="/insights" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>💡 AI Insights</NavLink>
            <NavLink to="/predict" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>🎯 Prediction</NavLink>
          </nav>
        </aside>
        <main className="main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/predict" element={<PredictionPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
