import { useState, useEffect, useCallback } from 'react';
import { normalizeDatabricksHost } from '../lib/normalizeDatabricksHost';
import { responseError } from '../lib/apiClient';
import { PlainMessage } from '../components/TechnicalDetails';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import { consultantPrefs, setConsultantPrefs, CONSULTANT_COPY } from '../lib/consultantSaved';
import { ConsultantHours } from '../components/ConsultantHours';
import { REPORT_ISSUE_URL } from '../lib/brand';
import {
  Settings,
  Key,
  Server,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Package,
  XCircle,
  Globe,
} from 'lucide-react';

/** Matches server auto-publish (`NOTEBOOK_DEST`) — avoids non-existent `/Users/.../inspire_ai` folders. */
const DEFAULT_WORKSPACE_NOTEBOOK_PATH = '/Shared/inspire-ai/inspire_discover';

export default function ConfigPage({ settings, update, onConfigured }) {
  const { databricksHost, token, notebookPath, warehouseId } = settings;

  const [tokenStatus, setTokenStatus] = useState(null); // null | 'loading' | 'valid' | 'invalid'
  const [username, setUsername] = useState('');
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseLoading, setWarehouseLoading] = useState(false);
  const [publishStatus, setPublishStatus] = useState(null); // null | 'loading' | 'done' | 'error'
  const [publishMessage, setPublishMessage] = useState('');
  const [dbcInfo, setDbcInfo] = useState(null);
  const [consultantOn, setConsultantOn] = useState(() => consultantPrefs().enabled);
  const saveConsultantOn = (enabled) => { setConsultantOn(enabled); setConsultantPrefs({ enabled }); };

  const apiFetch = useCallback(
    async (url, opts = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        ...opts.headers,
      };
      if (token) { headers['Authorization'] = `Bearer ${token}`; headers['X-DB-PAT-Token'] = token; }
      if (databricksHost) headers['X-Databricks-Host'] = databricksHost;
      const resp = await fetch(url, { ...opts, headers });
      if (!resp.ok) throw await responseError(resp);
      return resp.json();
    },
    [token, databricksHost]
  );

  const [authError, setAuthError] = useState('');

  // Test connection
  const testConnection = async () => {
    if (!token || !databricksHost) return;
    setTokenStatus('loading');
    setAuthError('');
    try {
      const data = await apiFetch('/api/me');
      setUsername(data.person?.username || data.person?.displayName || '');
      setTokenStatus('valid');
    } catch (e) {
      setTokenStatus('invalid');
      setUsername('');
      // Extract meaningful error message
      const msg = e.message || '';
      if (msg.includes('not configured') || msg.includes('DATABRICKS_HOST')) {
        setAuthError('Databricks Host URL is missing. Please set it above.');
      } else if (e.status === 401) {
        setAuthError('Invalid token. Please check your PAT.');
      } else if (msg.includes('Network error') || msg.includes('fetch')) {
        setAuthError('Cannot reach Databricks. Verify the Host URL.');
      } else {
        setAuthError(msg || 'Authentication failed.');
      }
    }
  };

  // Auto-test on mount if token + host exist
  useEffect(() => {
    if (token && databricksHost && !tokenStatus) testConnection();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load warehouses once validated
  useEffect(() => {
    if (tokenStatus !== 'valid') return;
    setWarehouseLoading(true);
    apiFetch('/api/warehouses')
      .then((d) => {
        setWarehouses(d.warehouses || []);
        if (d.warehouses?.length > 0) update('warehouseId', (chosen) => chosen || d.warehouses[0].id);
      })
      .catch(() => {})
      .finally(() => setWarehouseLoading(false));

    fetch('/api/dbc/info')
      .then((r) => r.json())
      .then(setDbcInfo)
      .catch(() => {});
  }, [tokenStatus, apiFetch]);

  // Publish path (editable)
  const [publishPath, setPublishPath] = useState('');

  // Publish DBC
  const publish = async () => {
    const destPath = publishPath || DEFAULT_WORKSPACE_NOTEBOOK_PATH;
    if (!destPath) return;
    setPublishStatus('loading');
    setPublishMessage('');
    try {
      const data = await apiFetch('/api/publish', {
        method: 'POST',
        body: JSON.stringify({ destination_path: destPath }),
      });
      update('notebookPath', data.path || destPath);
      update('publishedFolder', data.folder_path || destPath);
      setPublishStatus('done');
      setPublishMessage(`Published to ${data.path || destPath}`);
    } catch (e) {
      setPublishStatus('error');
      setPublishMessage(e.message);
    }
  };

  const isReady = tokenStatus === 'valid' && warehouseId && notebookPath;

  // Step status
  const step0Done = Boolean(databricksHost);
  const step1Done = step0Done && tokenStatus === 'valid';
  const step2Done = step1Done && Boolean(warehouseId);
  const step3Done = step2Done && Boolean(notebookPath);

  return (
    <div className="w-full px-6">
      {/* Page header */}
      <PageHeader className="mb-8" icon={Settings} title="Configure"
        subtitle="Connect to your Databricks workspace and set up the go/inspire notebook." />

      {/* Steps */}
      <div className="space-y-6">
      {/* Step 1: Databricks Host */}
        <section className="bg-surface border border-border rounded-lg overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-3 border-b border-border bg-panel">
            <StepBadge step={1} done={step0Done} />
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Databricks Workspace</h2>
              <p className="text-xs text-text-secondary">Your workspace URL</p>
            </div>
          </div>
          <div className="px-5 py-4">
            <div className="relative">
              <Globe size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
              <input dir="auto"
                type="text"
                value={databricksHost}
                onChange={(e) => {
                  update('databricksHost', normalizeDatabricksHost(e.target.value));
                  setTokenStatus(null);
                }}
                placeholder="https://adb-xxxxxxxxxxxx.xx.azuredatabricks.net"
                autoComplete="off"
                className="w-full ps-9 pe-3 py-2 text-sm border border-border rounded-md bg-surface text-text-primary placeholder:text-text-tertiary glow-focus transition-smooth font-mono"
              />
            </div>
            {step0Done && (
              <div className="flex items-center gap-2 mt-3 p-2.5 bg-success-bg rounded-md">
                <CheckCircle2 size={14} className="text-success-fg" />
                <span className="text-sm text-success-fg">Host configured</span>
              </div>
            )}
          </div>
        </section>

      {/* Step 2: Token */}
        <section className={`bg-surface border border-border rounded-lg overflow-hidden transition-smooth ${!step0Done ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="flex items-center gap-3 px-5 py-3 border-b border-border bg-panel">
            <StepBadge step={2} done={step1Done} />
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Authentication</h2>
              <p className="text-xs text-text-secondary">Databricks Personal Access Token</p>
            </div>
          </div>
          <div className="px-5 py-4">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Key size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
          <input dir="auto"
            type="password"
                  value={token}
                  onChange={(e) => {
                    update('token', e.target.value);
                    setTokenStatus(null);
                  }}
            placeholder="dapi..."
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                  className="w-full ps-9 pe-3 py-2 text-sm border border-border rounded-md bg-surface text-text-primary placeholder:text-text-tertiary glow-focus transition-smooth"
                />
        </div>
          <button data-variant="secondary"
                onClick={testConnection}
                disabled={!token || !databricksHost || tokenStatus === 'loading'}
                className="px-4 py-2 text-sm font-medium rounded-md border border-border text-text-primary hover:bg-bg-subtle disabled:opacity-50 disabled:cursor-not-allowed transition-smooth flex items-center gap-2"
              >
                {tokenStatus === 'loading' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Key size={14} />
                )}
                Test Connection
              </button>
            </div>

            {/* Status */}
            {tokenStatus === 'valid' && (
              <div className="flex items-center gap-2 mt-3 p-2.5 bg-success-bg rounded-md">
                <CheckCircle2 size={14} className="text-success-fg" />
                <span className="text-sm text-success-fg">
                  Connected as <span className="font-medium">{username}</span>
              </span>
            </div>
            )}
            {tokenStatus === 'invalid' && (
              <div className="flex items-center gap-2 mt-3 p-2.5 bg-error-bg rounded-md">
                <XCircle size={14} className="text-error-fg" />
                <PlainMessage as="span" text={authError || 'Authentication failed.'} role="alert" className="min-w-0 flex-1 text-sm text-error-fg" />
        </div>
      )}
    </div>
        </section>

        {/* Step 3: SQL Warehouse */}
        <section className={`bg-surface border border-border rounded-lg overflow-hidden transition-smooth ${!step1Done ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="flex items-center gap-3 px-5 py-3 border-b border-border bg-panel">
            <StepBadge step={3} done={step2Done} />
            <div>
              <h2 className="text-sm font-semibold text-text-primary">SQL Warehouse</h2>
              <p className="text-xs text-text-secondary">Select a warehouse for query execution</p>
    </div>
          </div>
          <div className="px-5 py-4">
            {warehouseLoading ? (
              <div className="flex items-center gap-2 text-sm text-text-secondary py-4">
                <Loader2 size={14} className="animate-spin" />
                Loading warehouses...
        </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {warehouses.map((w) => {
                  const selected = warehouseId === w.id;
                  const running = w.state === 'RUNNING';
                  return (
        <button data-variant="secondary"
                      key={w.id}
                      onClick={() => update('warehouseId', w.id)}
                      className={`
                        flex items-start gap-3 p-3 rounded-lg border text-start transition-smooth
                        ${selected
                          ? 'border-db-red/30 bg-db-red-50 glow-active'
                          : 'border-border hover:border-border-strong glow-hover'
                        }
                      `}
                    >
                      <Server
                        size={16}
                        className={`mt-0.5 ${selected ? 'text-db-red-fg' : 'text-text-tertiary'}`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-text-primary truncate">
                          {w.name}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={`inline-flex items-center gap-1 text-xs ${running ? 'text-success-fg' : 'text-text-tertiary'}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${running ? 'bg-success' : 'bg-text-tertiary'}`} />
                            {w.state}
                          </span>
                          <span className="text-xs text-text-tertiary">{w.cluster_size}</span>
      </div>
      </div>
                      {selected && <CheckCircle2 size={16} className="text-db-red-fg mt-0.5" />}
                    </button>
                  );
                })}
        </div>
            )}
          </div>
        </section>

        {/* Step 4: Publish */}
        <section className={`bg-surface border border-border rounded-lg overflow-hidden transition-smooth ${!step2Done ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="flex items-center gap-3 px-5 py-3 border-b border-border bg-panel">
            <StepBadge step={4} done={step3Done} />
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Publish Notebook</h2>
              <p className="text-xs text-text-secondary">Deploy the go/inspire notebook to your workspace</p>
            </div>
          </div>
          <div className="px-5 py-4">
            {/* DBC info */}
            {dbcInfo && (
              <div className="flex items-center gap-2 p-2.5 bg-bg rounded-md mb-4 text-xs text-text-secondary">
                <Package size={14} className="text-db-red-fg" />
                <span>{dbcInfo.file}</span>
                <span className="text-text-tertiary">
                  ({(dbcInfo.size / 1024).toFixed(0)} KB, {dbcInfo.notebooks?.length || 0} notebook{dbcInfo.notebooks?.length !== 1 ? 's' : ''})
                </span>
          </div>
        )}

            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Upload size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
                <input dir="auto"
                  type="text"
                  value={publishPath || notebookPath || DEFAULT_WORKSPACE_NOTEBOOK_PATH}
                  onChange={(e) => setPublishPath(e.target.value)}
                  className="w-full ps-9 pe-3 py-2 text-sm border border-border rounded-md bg-surface text-text-primary placeholder:text-text-tertiary glow-focus transition-smooth"
                  placeholder={DEFAULT_WORKSPACE_NOTEBOOK_PATH}
                />
      </div>
      <Button
                onClick={publish}
                disabled={publishStatus === 'loading' || !username}
              >
                {publishStatus === 'loading' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Upload size={14} />
                )}
                Publish
      </Button>
    </div>

            {/* Publish status */}
            {publishStatus === 'done' && (
              <div className="flex items-center gap-2 mt-3 p-2.5 bg-success-bg rounded-md">
                <CheckCircle2 size={14} className="text-success-fg" />
                <span className="text-sm text-success-fg">{publishMessage}</span>
              </div>
            )}
            {publishStatus === 'error' && (
              <div className="flex items-start gap-2 mt-3 p-2.5 bg-error-bg rounded-md">
                <AlertCircle size={14} className="text-error-fg mt-0.5 shrink-0" />
                <PlainMessage as="span" text={`go/inspire could not publish the notebook: ${publishMessage}`} securable="workspace" copy role="alert" data-publish-error=""
                  className="min-w-0 flex-1 text-sm text-error-fg" />
              </div>
            )}
          </div>
        </section>
        {/* REQ-594k (530 W6): the consultant-cost figure shown with each run */}
        <section className="bg-surface border border-border rounded-lg px-5 py-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <input type="checkbox" data-setting="inspire_value_enabled" checked={consultantOn} onChange={(e) => saveConsultantOn(e.target.checked)} />
            Show discovery effort saved
          </label>
          <p className="mt-1 mb-3 text-caption text-text-secondary">{CONSULTANT_COPY}</p>
          <ConsultantHours />
        </section>
        <section data-settings-feedback="" className="bg-surface border border-border rounded-lg px-5 py-4">
          <h2 className="text-sm font-semibold text-text-primary">Feedback</h2>
          <p className="mt-1 text-caption text-text-secondary">Tell us what to improve, or report a problem you hit.</p>
          <a data-report-issue="" href={REPORT_ISSUE_URL} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-primary underline">Report an issue</a>
        </section>
        </div>

      {/* Continue button */}
      <div className="mt-8 flex justify-end">
        <Button size="md" onClick={onConfigured} disabled={!isReady} className="px-5 py-2.5">
          Get Started
          <ArrowRight size={16} />
        </Button>
      </div>
      </div>
    );
  }

// Step badge component
function StepBadge({ step, done }) {
  if (done) {
    return (
      <div className="w-7 h-7 rounded-full bg-success flex items-center justify-center">
        <CheckCircle2 size={14} className="text-white" />
      </div>
    );
  }
  return (
    <div className="w-7 h-7 rounded-full border-2 border-border flex items-center justify-center">
      <span className="text-xs font-semibold text-text-secondary">{step}</span>
    </div>
  );
}
