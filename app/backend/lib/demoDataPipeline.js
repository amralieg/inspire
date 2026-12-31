const fs = require('fs');
const path = require('path');
const { APP_DIR } = require('./appPaths');
const { inspireJobName } = require('./jobNames');
const { buildDemoSchemaName } = require('./demoDataService');
const { grantJobViewer, rememberViewer } = require('./jobViewer');
const { apiRefusalText, logApiBody } = require('./apiRefusal');
const { grantsAreHeld } = require('./requestPerson');
const {
  buildDemoInspireDiscoveryParams,
  inspireJobEnvironments,
  inspireJobTags,
  inspireTaskCompute,
  AGENT_NOTEBOOKS,
} = require('./inspireJobParams');

const { DEMO_GENERATED_TABLES, DEMO_KIND_SIGNAL_TABLES, demoSchemaError, demoTablesPlanned } = require('../../frontend/src/lib/demoData.js');
const { DISCOVERY_TYPE_DEFAULT, discoveryTypeOf } = require('../../frontend/src/lib/discoveryType.js');

const JC = require('./jobCurrency');

const GENERATE_NOTEBOOK_NAME = 'dbx_generate_demo_data';

function generateNotebookDest(inspireNotebookPath) {
  const folder = String(inspireNotebookPath || '').replace(/\/[^/]*$/, '');
  if (!folder.startsWith('/')) throw new Error(`go/inspire cannot tell which folder holds the agent notebook (${inspireNotebookPath || 'no path'})`);
  return `${folder}/${GENERATE_NOTEBOOK_NAME}`;
}

/** Paths where dbx_generate_demo_data.py may exist (App cwd varies). */
function demoNotebookLocalCandidates() {
  const cwd = process.cwd();
  return [
    path.join(APP_DIR, 'dbx_generate_demo_data.py'),
    path.join(cwd, 'dbx_generate_demo_data.py'),
  ];
}

function readDemoNotebookBase64FromDisk() {
  for (const p of demoNotebookLocalCandidates()) {
    if (fs.existsSync(p)) {
      return { base64: fs.readFileSync(p).toString('base64'), source: p };
    }
  }
  return null;
}

function loadDemoNotebookBase64() {
  return readDemoNotebookBase64FromDisk();
}

async function publishPipelineNotebookContent(dbFetch, host, token, base64Content, destPath) {
  try {
    await dbFetch(host, token, '/api/2.0/workspace/mkdirs', {
      method: 'POST',
      body: JSON.stringify({ path: path.posix.dirname(destPath) }),
    });
  } catch (_) {
    /* ignore */
  }
  const resp = await dbFetch(host, token, '/api/2.0/workspace/import', {
    method: 'POST',
    body: JSON.stringify({
      path: destPath,
      format: 'SOURCE',
      content: base64Content,
      language: 'PYTHON',
      overwrite: true,
    }),
  });
  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Publish ${destPath} failed: ${err}`);
  }
  return destPath;
}

async function publishPipelineNotebook(dbFetch, host, token, localPath, destPath) {
  if (!fs.existsSync(localPath)) {
    throw new Error(`Pipeline notebook not found: ${localPath}`);
  }
  const content = fs.readFileSync(localPath).toString('base64');
  return publishPipelineNotebookContent(dbFetch, host, token, content, destPath);
}

/**
 * Resolve demo generator notebook for Jobs API.
 * Databricks Apps often omit repo-root .py files; prefer workspace copy from installer,
 * then publish from disk or embedded bundle.
 */
async function ensureDemoPipelineNotebookPublished(
  dbFetch,
  host,
  token,
  resolveWorkspaceNotebookObjectPath,
  destPath,
) {
  if (resolveWorkspaceNotebookObjectPath) {
    const verified = await resolveWorkspaceNotebookObjectPath(host, token, destPath);
    if (verified) {
      console.log(`📓 Demo pipeline notebook already in workspace: ${verified}`);
      return verified;
    }
  } else {
    try {
      const check = await dbFetch(
        host,
        token,
        `/api/2.0/workspace/get-status?path=${encodeURIComponent(destPath)}`,
      );
      if (check.ok) {
        const data = await check.json();
        if (data.object_type === 'NOTEBOOK') {
          console.log(`📓 Demo pipeline notebook already in workspace: ${destPath}`);
          return destPath;
        }
      }
    } catch (_) {
      /* publish below */
    }
  }

  const loaded = loadDemoNotebookBase64();
  if (!loaded) {
    throw new Error(
      `Demo pipeline notebook not found at ${destPath} and no local/bundled copy. ` +
        'Run inspire_installer.py again; it publishes the notebook next to the agent notebook.',
    );
  }

  console.log(`📦 Publishing demo pipeline notebook from ${loaded.source} → ${destPath}`);
  await publishPipelineNotebookContent(dbFetch, host, token, loaded.base64, destPath);
  return destPath;
}

async function resolveInspireNotebookPath(host, token, { ensureInspireNotebookPublished, resolveWorkspaceNotebookObjectPath }) {
  let notebookPath = (process.env.NOTEBOOK_PATH || `/Shared/inspire-ai/${AGENT_NOTEBOOKS.discover}`).trim();
  if (ensureInspireNotebookPublished) {
    const pub = await ensureInspireNotebookPublished(host, token);
    if (pub?.path) notebookPath = pub.path;
  }
  if (resolveWorkspaceNotebookObjectPath) {
    const verified = await resolveWorkspaceNotebookObjectPath(host, token, notebookPath);
    if (verified) return verified;
  }
  throw new Error(
    `go/inspire agent notebook not found at ${notebookPath}. Open Workspace setup or run a normal go/inspire job once to auto-publish.`,
  );
}

async function resolvePipelineClusterId(dbFetch, host, token, clusterId) {
  const explicit = String(clusterId || '').trim();
  if (explicit) return explicit;
  const fromEnv = String(
    process.env.INSPIRE_CLUSTER_ID || process.env.INSPIRE_DEPLOY_CLUSTER_ID || '',
  ).trim();
  if (fromEnv) return fromEnv;
  try {
    const resp = await dbFetch(host, token, '/api/2.0/clusters/list');
    if (resp.ok) {
      const { clusters = [] } = await resp.json();
      const running = clusters.find((c) => c.state === 'RUNNING');
      if (running?.cluster_id) {
        console.log(`📋 Demo pipeline: using running cluster ${running.cluster_id}`);
        return running.cluster_id;
      }
    }
  } catch (e) {
    console.warn('Could not list clusters for demo pipeline:', e.message || e);
  }
  return null;
}

/**
 * Two-task job: generate demo UC tables → run Inspire agent directly (no nested notebook.run).
 */
/** The two notebook tasks of the demo pipeline, for the per-run job the App's service principal creates (REQ-418). */
function demoPipelineSpec(values, { generateNotebookPath, inspireNotebookPath, clusterSpec }) {
  const inspireParams = buildDemoInspireDiscoveryParams({
    inspireDatabase: values.inspireDb,
    sessionId: values.sid,
    discoveryType: values.discovery,
    generationPath: values.generationPath,
    currencyParams: values.currencyParams,
  });
  const tasks = [
    {
      task_key: 'generate_demo_data',
      notebook_task: {
        notebook_path: generateNotebookPath,
        source: 'WORKSPACE',
        base_parameters: {
          user_description: values.description,
          inspire_catalog: values.catalog,
          inspire_database: values.inspireDb,
          session_id: values.sid,
          business_name: values.business,
          demo_schema: values.demoSchema,
          warehouse_id: values.warehouse,
          app_sp_application_id: values.appSp,
          plant_kind_signals: values.plantKindSignals,
          chat_model: values.chatModel,
          no_person_grants: values.noPersonGrants,
        },
      },
      ...clusterSpec,
    },
    {
      task_key: 'inspire_discovery',
      depends_on: [{ task_key: 'generate_demo_data' }],
      notebook_task: {
        notebook_path: inspireNotebookPath,
        source: 'WORKSPACE',
        base_parameters: inspireParams,
      },
      ...clusterSpec,
    },
  ];
  return { tasks, inspireParams };
}

/** REQ-617: the demo generate task sends the description as a job parameter; Databricks refuses a run whose parameters pass 10,000 characters together. */
const DEMO_DESCRIPTION_MAX = 6000;

async function triggerDemoDataPipeline(
  dbFetch,
  databricksJobRunUrl,
  host,
  token,
  {
    description,
    businessName,
    inspireDatabase,
    sessionId,
    cluster_id,
    warehouse_id,
    app_sp_application_id,
    plantKindSignals = true,
    chatModel = '',
    discoveryType = '',
    demoSchema: askedSchema = '',
    generationPath = '',
    ensureInspireNotebookPublished,
    resolveWorkspaceNotebookObjectPath,
    launchedBy = '',
    recordRun = null,
  },
) {
  const desc = String(description || '').trim();
  const business = String(businessName || '').trim();
  const inspireDb = String(inspireDatabase || '').trim();
  const sid =
    String(sessionId || '').trim() || `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

  if (!desc) throw new Error('description is required');
  if (desc.length > DEMO_DESCRIPTION_MAX) throw Object.assign(new Error(`The demo description is ${desc.length.toLocaleString('en-US')} characters; shorten it to ${DEMO_DESCRIPTION_MAX.toLocaleString('en-US')} characters or fewer so the run can start.`), { statusCode: 400 });
  if (!business) throw new Error('business_name is required');
  if (!inspireDb || !inspireDb.includes('.')) {
    throw new Error('inspire_database must be catalog._inspire');
  }

  const discovery = String(discoveryType || '').trim() ? discoveryTypeOf(discoveryType) : DISCOVERY_TYPE_DEFAULT;
  if (!discovery) throw Object.assign(new Error(`discovery_type must be one of Standard Discovery or AI Enhanced Discovery, not ${discoveryType}`), { statusCode: 400 });
  const schemaError = demoSchemaError(askedSchema);
  if (schemaError) throw Object.assign(new Error(schemaError), { statusCode: 400 });
  const [catalog] = inspireDb.split('.');
  const demoSchema = String(askedSchema || '').trim() || buildDemoSchemaName(business, sid);

  const inspireNotebookPath = await resolveInspireNotebookPath(host, token, {
    ensureInspireNotebookPublished,
    resolveWorkspaceNotebookObjectPath,
  });

  const generateNotebookPath = await ensureDemoPipelineNotebookPublished(
    dbFetch,
    host,
    token,
    resolveWorkspaceNotebookObjectPath,
    generateNotebookDest(inspireNotebookPath),
  );

  const resolvedClusterId = await resolvePipelineClusterId(dbFetch, host, token, cluster_id);
  const clusterSpec = inspireTaskCompute(resolvedClusterId);

  const currencyParams = await JC.discoverCurrencyParams({});
  const { tasks, inspireParams } = demoPipelineSpec(
    {
      description: desc,
      business,
      catalog,
      inspireDb,
      sid,
      demoSchema,
      warehouse: String(warehouse_id || '').trim(),
      appSp: String(app_sp_application_id || '').trim(),
      plantKindSignals: plantKindSignals ? 'yes' : 'no',
      chatModel: String(chatModel || '').trim(),
      noPersonGrants: grantsAreHeld() ? 'yes' : 'no',
      discovery,
      generationPath,
      currencyParams,
    },
    { generateNotebookPath, inspireNotebookPath, clusterSpec },
  );

  const createPayload = {
    name: inspireJobName('Demo Pipeline', business, new Date().toISOString().slice(0, 19)),
    tags: inspireJobTags({
      runType: 'demo_pipeline',
      params: inspireParams,
      businessName: business,
      notebookFilename: String(inspireNotebookPath || '').split('/').pop(),
    }),
    tasks,
    ...inspireJobEnvironments(resolvedClusterId),
    max_concurrent_runs: 1,
  };

  console.log(
    `📋 Demo pipeline: ${generateNotebookPath} → ${inspireNotebookPath} (cluster=${resolvedClusterId || 'serverless'}, session=${sid})`,
  );

  const createResp = await dbFetch(host, token, '/api/2.1/jobs/create', {
    method: 'POST',
    body: JSON.stringify(createPayload),
  });
  if (!createResp.ok) {
    const refusalBody = await createResp.text();
    logApiBody('Demo job create', createResp.status, refusalBody);
    throw Object.assign(new Error(apiRefusalText('create the demo job', createResp.status, refusalBody)), createResp.status === 403 ? { statusCode: 403 } : {});
  }
  const { job_id: jobId } = await createResp.json();
  const viewer = await grantJobViewer(dbFetch, host, token, jobId, launchedBy);
  if (viewer.note) console.warn(`⚠️ ${viewer.note}`);

  const runResp = await dbFetch(host, token, '/api/2.1/jobs/run-now', {
    method: 'POST',
    body: JSON.stringify({ job_id: jobId }),
  });
  if (!runResp.ok) {
    const refusalBody = await runResp.text();
    logApiBody('Demo run', runResp.status, refusalBody);
    throw new Error(apiRefusalText('start the demo run', runResp.status, refusalBody));
  }
  const { run_id: runId } = await runResp.json();
  rememberViewer(runId, viewer);
  const launch = recordRun ? await recordRun({ runId, jobId, inspireDatabase: inspireDb, sessionId: sid, launchedBy, currency: currencyParams.currency }) : {};

  return {
    session_id: sid,
    job_id: jobId,
    run_id: runId,
    job_run_url: databricksJobRunUrl(host, jobId, runId),
    viewer_granted: viewer.granted,
    ...(viewer.note ? { viewer_note: viewer.note } : {}),
    ...(launch.warning ? { launch_warning: launch.warning } : {}),
    launcher_recorded: Boolean(launch.recorded),
    pipeline: {
      step1_notebook: generateNotebookPath,
      step2_notebook: inspireNotebookPath,
      inspire_agent_notebook: inspireNotebookPath,
      inspire_database: inspireDb,
      demo_schema_planned: `${catalog}.${demoSchema}`,
      demo_tables: demoTablesPlanned(plantKindSignals),
      discovery_type: discovery,
      catalog,
      cluster_id: resolvedClusterId || null,
    },
  };
}

module.exports = {
  GENERATE_NOTEBOOK_NAME,
  demoPipelineSpec,
  resolveInspireNotebookPath,
  generateNotebookDest,
  DEMO_GENERATED_TABLES,
  DEMO_KIND_SIGNAL_TABLES,
  triggerDemoDataPipeline,
  publishPipelineNotebook,
  ensureDemoPipelineNotebookPublished,
  loadDemoNotebookBase64,
};
