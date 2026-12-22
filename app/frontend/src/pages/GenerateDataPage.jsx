import { useState, useCallback } from 'react';
import UcIcon from '../components/UcIcon';
import {
  ArrowLeft,
  ArrowRight,
  Database,
  Loader2,
  Sparkles,
  Building2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import UcIcon from '../components/UcIcon';
import { responseError } from '../lib/apiClient';
import { plural } from '../lib/plural';
import { DEMO_GENERATED_TABLES, DEMO_KIND_SIGNAL_TABLES, demoSchemaError, demoTablesTotal } from '../lib/demoData';
import { DISCOVERY_AI_ENHANCED, DISCOVERY_MODE_TEXT, DISCOVERY_TYPE_DEFAULT, DISCOVERY_STANDARD, DISCOVERY_TYPE_VALID } from '../lib/discoveryType';
import { WIZARD } from '../lib/layout';
import TechnicalDetails from '../components/TechnicalDetails';
import { PlainMessage } from '../components/TechnicalDetails';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import { withStartDeadline } from '../lib/startDeadline';

const MODE_ICON = { [DISCOVERY_STANDARD]: Database, [DISCOVERY_AI_ENHANCED]: Sparkles };

function demoTablesLine(tables) {
  if (!tables) return 'Write the demo Delta tables with UC table and column comments';
  const signal = tables.kind_signal ? ` and ${plural(tables.kind_signal, 'table')} that carry the data of every use-case kind` : '';
  return `Write ${plural(tables.generated, 'Delta table')} from your description${signal}, all with UC table and column comments`;
}

export default function GenerateDataPage({ settings, onBack, onLaunched }) {
  const { databricksHost, token, inspireDatabase, serverEnvHasPat } = settings;
  const canCallApi = !!(databricksHost && (token || serverEnvHasPat));

  const [description, setDescription] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [discoveryType, setDiscoveryType] = useState(DISCOVERY_TYPE_DEFAULT);
  const [demoSchema, setDemoSchema] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lastResult, setLastResult] = useState(null);

  const apiFetch = useCallback(
    async (url, opts = {}) => {
      const headers = { 'Content-Type': 'application/json', ...opts.headers };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
        headers['X-DB-PAT-Token'] = token;
      }
      if (databricksHost) headers['X-Databricks-Host'] = databricksHost;
      const resp = await fetch(url, { ...opts, headers });
      if (!resp.ok) throw await responseError(resp);
      return resp.json();
    },
    [token, databricksHost],
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!businessName.trim()) return setError('Business name is required.');
    if (!description.trim()) return setError('Describe the data you want to create.');
    if (!inspireDatabase) return setError('The go/inspire database is not set yet. Set it in Workspace setup.');
    if (demoSchemaError(demoSchema)) return setError(demoSchemaError(demoSchema));

    setSubmitting(true);
    setError('');
    setLastResult(null);

    try {
      const data = await withStartDeadline((signal) => apiFetch('/api/demo-data/start', {
        method: 'POST',
        follow: true, // C67-START-SYNC-ROUTES: the start answers 202 while the workspace is slow; the page follows it
        signal,
        body: JSON.stringify({
          description: description.trim(),
          business_name: businessName.trim(),
          inspire_database: inspireDatabase,
          discovery_type: discoveryType,
          demo_schema: demoSchema.trim(),
        }),
      }), { label: 'The run' });
      setLastResult(data);
      onLaunched?.(data.session_id, data.inspire_run_id);
    } catch (err) {
      setError(err.message || 'Failed to generate data and start go/inspire');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`${WIZARD} py-10`}>
      <button data-variant="secondary"
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary mb-6 transition-smooth"
      >
        <ArrowLeft size={16} />
        Back
      </button>

      <PageHeader className="mb-8" icon={Sparkles} title="I don't have data"
        subtitle={<>
          go/inspire builds <strong>{plural(demoTablesTotal(), 'table')}</strong> of made-up data
          {inspireDatabase ? <> in <code className="font-mono text-xs">{inspireDatabase.split('.')[0]}</code></> : ''} and finds use cases in them.
        </>} />

      <form onSubmit={handleSubmit} className="space-y-6 bg-surface border border-border rounded-xl p-6 shadow-sm">
        <div>
          <label className="flex items-center gap-2 text-xs font-bold text-text-primary mb-2">
            <Building2 size={14} className="text-text-tertiary" />
            Business name
            <span className="text-db-red-fg">*</span>
          </label>
          <input dir="auto"
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="e.g. Regional Airline"
            className="w-full px-4 py-2.5 text-sm border border-border rounded-lg bg-surface text-text-primary glow-focus transition-smooth"
            required
          />
        </div>

        <div>
          <label className="flex items-center gap-2 text-xs font-bold text-text-primary mb-2">
            <Sparkles size={14} className="text-text-tertiary" />
            Describe your data
            <span className="text-db-red-fg">*</span>
          </label>
          <textarea dir="auto"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="e.g. I want to build a demo for an airline: bookings, routes and daily operational KPIs."
            className="w-full px-4 py-3 text-sm border border-border rounded-lg bg-surface text-text-primary placeholder:text-text-tertiary glow-focus transition-smooth resize-y min-h-[120px]"
            required
          />
          <TechnicalDetails className="mt-1" items={[
            `${plural(DEMO_GENERATED_TABLES, 'table')} from your description, plus ${DEMO_KIND_SIGNAL_TABLES} for every use-case kind`,
            `Tables: ${inspireDatabase?.split('.')[0] || 'catalog'}.${demoSchema.trim() || 'inspire_demo_*'}`,
            `Run tracking: ${inspireDatabase || 'catalog._inspire'}`,
            'Schema name left blank: go/inspire picks a name',
          ]} />
        </div>

        <div>
          <label htmlFor="demo-schema" className="flex items-center gap-2 text-xs font-bold text-text-primary mb-2">
            <UcIcon kind="schema" size={14} className="text-text-tertiary" />
            Schema name
          </label>
          <input dir="auto" id="demo-schema"
            type="text"
            value={demoSchema}
            onChange={(e) => setDemoSchema(e.target.value)}
            placeholder="inspire_demo_<business>_<run>"
            aria-invalid={Boolean(demoSchemaError(demoSchema))}
            className="w-full px-4 py-2.5 text-sm font-mono border border-border rounded-lg bg-surface text-text-primary glow-focus transition-smooth"
          />
          {demoSchemaError(demoSchema) && <p className="text-xs mt-1.5 text-error-fg">{demoSchemaError(demoSchema)}</p>}
        </div>

        <fieldset>
          <legend className="text-xs font-bold text-text-primary mb-2">Discovery Type</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DISCOVERY_TYPE_VALID.map((mode) => (
              <label key={mode} data-demo-discovery={mode}
                className={`p-3 rounded-xl border cursor-pointer transition-smooth ${discoveryType === mode ? 'border-db-red/30 bg-db-red-50' : 'border-border hover:border-border-strong'}`}>
                <span className="flex items-center gap-2 text-xs font-semibold text-text-primary">
                  {(() => { const Icon = MODE_ICON[mode]; return Icon && <Icon size={16} aria-hidden className="text-db-red-fg" />; })()}
                  <input type="radio" name="demo-discovery" value={mode} checked={discoveryType === mode} onChange={() => setDiscoveryType(mode)} />
                  {mode}
                </span>
                <span className="block text-xs text-text-tertiary leading-snug mt-1">{DISCOVERY_MODE_TEXT[mode]}</span>
              </label>
            ))}
          </div>
        </fieldset>


        {error && (
          <div className="p-3 rounded-lg border border-error/30 bg-error-bg text-sm text-error-fg flex gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <PlainMessage text={error} as="span" />
          </div>
        )}

        {lastResult?.ok && (
          <div className="p-3 rounded-lg border border-success/30 bg-success-bg text-sm text-success-fg">
            <div className="flex items-center gap-2 font-medium mb-1">
              <CheckCircle2 size={16} />
              go/inspire started
            </div>
            <ol className="text-xs list-decimal list-inside space-y-0.5 mt-1">
              <li>{demoTablesLine(lastResult.pipeline?.demo_tables)}</li>
              <li>
                go/inspire finds use cases in them with {lastResult.pipeline?.discovery_type || discoveryType}
              </li>
            </ol>
            <TechnicalDetails className="mt-2" items={`Notebook: ${lastResult.pipeline?.inspire_agent_notebook || '/Shared/inspire-ai/inspire_discover'}`} />
            {(lastResult.warnings || []).map((w) => <p key={w} className="text-xs mt-1">{w}</p>)}
            {lastResult.job_run_url && (
              <a
                href={lastResult.job_run_url}
                target="_blank"
                rel="noreferrer"
                className="text-xs underline mt-2 inline-block"
              >
                Open job run in Databricks
              </a>
            )}
          </div>
        )}

        <div className="flex flex-col items-end gap-2">
          <Button type="submit" data-variant="primary" disabled={submitting || !canCallApi} aria-describedby={canCallApi ? undefined : 'demo-connect-note'} className="w-full sm:w-auto sm:min-w-[16rem] py-3">
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Starting the run…
              </>
            ) : (
              <>
                Generate data &amp; run go/inspire
                <ArrowRight size={16} />
              </>
            )}
          </Button>
          {!canCallApi && (
            <p id="demo-connect-note" className="flex items-center gap-2 text-xs text-warning-fg">
              <AlertCircle size={14} aria-hidden className="shrink-0" />
              Connect your workspace first in Workspace setup.
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
