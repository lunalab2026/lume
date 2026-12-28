#!/usr/bin/env node
import { access, mkdir, open, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const ROOT = process.cwd();
const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FEATURES_DIR = path.join(ROOT, '.specs', 'features');
const RUN_SCOPES = new Set(['baseline', 'correcao', 'expansao', 'ajuste', 'regressao']);
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RUN_ID_PATTERN = /^run-(\d{3,})$/;

function fail(message) {
  console.error(`Erro: ${message}`);
  process.exitCode = 1;
}

function parseOptions(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const token = args[index];
    if (!token.startsWith('--')) throw new Error(`Argumento inesperado: ${token}`);
    const key = token.slice(2);
    if (!key || Object.hasOwn(options, key)) throw new Error(`Opção inválida ou repetida: ${token}`);
    const value = args[index + 1];
    if (!value || value.startsWith('--')) throw new Error(`Informe um valor para ${token}`);
    options[key] = value;
    index += 1;
  }
  return options;
}

function requireSlug(slug, label = 'slug') {
  if (!SLUG_PATTERN.test(slug ?? '')) {
    throw new Error(`${label} deve usar letras minúsculas, números e hífens (ex.: checkout-v2).`);
  }
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function readYaml(filePath) {
  const content = await readFile(filePath, 'utf8');
  return YAML.parse(content, { uniqueKeys: true });
}

async function writeYaml(filePath, value, { exclusive = false } = {}) {
  const serialized = YAML.stringify(value, { lineWidth: 100 });
  if (exclusive) {
    const handle = await open(filePath, 'wx');
    try {
      await handle.writeFile(serialized, 'utf8');
    } finally {
      await handle.close();
    }
    return;
  }
  await writeFile(filePath, serialized, 'utf8');
}

async function ensureDir(relativePath) {
  const fullPath = path.join(ROOT, relativePath);
  await mkdir(fullPath, { recursive: true });
  return fullPath;
}

async function touch(filePath) {
  if (!(await exists(filePath))) await writeFile(filePath, '', { flag: 'wx' });
}

async function installTemplate(templateName, destination) {
  const templatePath = path.join(PROJECT_ROOT, 'templates', templateName);
  const content = await readFile(templatePath, 'utf8');
  await writeFile(destination, content, { flag: 'wx' });
}

async function initialize() {
  const directories = [
    '.specs/features',
    '.specs/test-cycles',
    'automation/api',
    'automation/messaging',
    'automation/e2e',
    'automation/contract',
    'automation/accessibility',
    'automation/performance',
  ];
  for (const directory of directories) {
    const fullPath = await ensureDir(directory);
    await touch(path.join(fullPath, '.gitkeep'));
  }
  console.log('Estrutura inicial pronta; nenhum arquivo existente foi sobrescrito.');
}

async function featureDirectories() {
  if (!(await exists(FEATURES_DIR))) return [];
  const entries = await readdir(FEATURES_DIR, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
}

async function createFeature(slug, options) {
  requireSlug(slug, 'slug da feature');
  const { name, description, apps } = options;
  if (!name?.trim() || !description?.trim() || !apps?.trim()) {
    throw new Error('Use --name, --description e --apps com valores não vazios.');
  }
  const appList = apps.split(',').map((app) => app.trim()).filter(Boolean);
  if (appList.length === 0) throw new Error('--apps deve conter ao menos um app.');

  const featureDir = path.join(FEATURES_DIR, slug);
  if (await exists(featureDir)) throw new Error(`A feature "${slug}" já existe; nada foi alterado.`);

  const feature = {
    slug,
    name: name.trim(),
    description: description.trim(),
    apps: appList,
    created_at: new Date().toISOString(),
    active_cycle: null,
    cycles: [],
    metrics_evolution: [],
    findings_history: [],
    canonical_contracts: [],
    canonical_masses: [],
    permanent_learnings: [],
  };

  await mkdir(featureDir, { recursive: false });
  try {
    await writeYaml(path.join(featureDir, 'feature.yaml'), feature, { exclusive: true });
    await writeFile(path.join(featureDir, 'CHANGELOG.md'), `# ${name.trim()}\n\nHistórico de evolução da feature.\n`, { flag: 'wx' });
    for (const directory of [
      'shared/contracts/api',
      'shared/contracts/messaging',
      'shared/masses',
      'shared/reference',
      'cycles',
    ]) {
      const fullPath = path.join(featureDir, directory);
      await mkdir(fullPath, { recursive: true });
      await touch(path.join(fullPath, '.gitkeep'));
    }
  } catch (error) {
    throw new Error(`Falha ao criar "${slug}": ${error.message}. Confira os arquivos parciais antes de tentar novamente.`);
  }
  console.log(`Feature criada: .specs/features/${slug}`);
}

async function getFeature(slug) {
  requireSlug(slug, 'slug da feature');
  const dir = path.join(FEATURES_DIR, slug);
  const file = path.join(dir, 'feature.yaml');
  if (!(await exists(file))) throw new Error(`Feature não encontrada: ${slug}`);
  const feature = await readYaml(file);
  if (feature.slug !== slug) throw new Error(`O slug em ${path.relative(ROOT, file)} não corresponde à pasta.`);
  return { dir, file, feature };
}

async function cycleDirectories(featureDir) {
  const cyclesDir = path.join(featureDir, 'cycles');
  if (!(await exists(cyclesDir))) return [];
  const entries = await readdir(cyclesDir, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
}

async function createCycle(featureSlug, options) {
  if (!options.goal?.trim()) throw new Error('Informe um objetivo verificável com --goal.');
  const { dir, file, feature } = await getFeature(featureSlug);
  const cycles = await cycleDirectories(dir);
  if (feature.active_cycle) {
    const activeStatePath = path.join(dir, 'cycles', feature.active_cycle, 'state.yaml');
    if (await exists(activeStatePath)) {
      const activeState = await readYaml(activeStatePath);
      if (!['completed', 'cancelled'].includes(activeState.status)) {
        throw new Error(`Já existe ciclo ativo (${feature.active_cycle}); conclua ou cancele antes de criar outro.`);
      }
    } else {
      throw new Error(`Referência de ciclo ativo inválida em feature.yaml: ${feature.active_cycle}`);
    }
  }

  const latestCycle = cycles.reduce((latest, id) => {
    const match = id.match(/^cycle-(\d+)-/);
    const sequence = match ? Number(match[1]) : 0;
    return sequence > latest.sequence ? { id, sequence } : latest;
  }, { id: null, sequence: 0 });
  const sequence = latestCycle.sequence + 1;
  const cycleSlug = options.slug ?? featureSlug;
  requireSlug(cycleSlug, 'slug do ciclo');
  const cycleId = `cycle-${String(sequence).padStart(3, '0')}-${cycleSlug}`;
  const cycleDir = path.join(dir, 'cycles', cycleId);
  if (await exists(cycleDir)) throw new Error(`O ciclo "${cycleId}" já existe; nada foi alterado.`);

  const openFindings = (feature.findings_history ?? [])
    .filter((finding) => !['resolvido', 'closed'].includes(finding.status))
    .map((finding) => finding.id);
  const state = {
    id: cycleId,
    feature: featureSlug,
    sequence,
    goal: options.goal.trim(),
    status: 'created',
    created_at: new Date().toISOString(),
    predecessor: latestCycle.id,
    scope: { declared_apps: [...(feature.apps ?? [])], effective_apps: [] },
    hypercontext: {
      inherited_open_findings: openFindings,
      canonical_contracts: feature.canonical_contracts ?? [],
      canonical_masses: feature.canonical_masses ?? [],
      permanent_learnings: feature.permanent_learnings ?? [],
    },
    inputs: { stories: [], known_defects: [], contracts: [], masses: [] },
    plan: { status: 'not_started', expansions: [] },
    runs: [],
    report: { regeneration: 0 },
  };

  await mkdir(cycleDir, { recursive: false });
  try {
    await writeYaml(path.join(cycleDir, 'state.yaml'), state, { exclusive: true });
    for (const directory of [
      'inputs/historias',
      'inputs/defeitos',
      'inputs/contratos/api',
      'inputs/contratos/mensageria',
      'inputs/massas',
      'plan',
      'execution/runs',
      'report',
    ]) {
      const fullPath = path.join(cycleDir, directory);
      await mkdir(fullPath, { recursive: true });
      await touch(path.join(fullPath, '.gitkeep'));
    }
    for (const template of ['scenarios.yaml', 'strategy.yaml', 'tasks.md', 'execution.md', 'graph.yaml']) {
      await installTemplate(template, path.join(cycleDir, 'plan', template));
    }
    await installTemplate('report.md', path.join(cycleDir, 'report', 'report.md'));
    await installTemplate('summary.yaml', path.join(cycleDir, 'report', 'summary.yaml'));
    await installTemplate('qa-metrics.yaml', path.join(cycleDir, 'report', 'qa-metrics.yaml'));
    feature.active_cycle = cycleId;
    feature.cycles = [...(feature.cycles ?? []), { id: cycleId, status: 'created' }];
    await writeYaml(file, feature);
  } catch (error) {
    throw new Error(`Falha ao criar "${cycleId}": ${error.message}. Confira os arquivos parciais antes de tentar novamente.`);
  }
  console.log(`Ciclo criado: .specs/features/${featureSlug}/cycles/${cycleId}`);
  console.log(`Hipercontexto carregado: ${openFindings.length} achado(s) aberto(s).`);
}

async function findCycle(cycleId, featureSlug) {
  requireSlug(cycleId, 'ID do ciclo');
  if (featureSlug !== undefined) requireSlug(featureSlug, 'slug da feature');
  const slugs = featureSlug === undefined ? await featureDirectories() : [featureSlug];
  const matches = [];
  for (const slug of slugs) {
    const featureDir = path.join(FEATURES_DIR, slug);
    const cycleDir = path.join(featureDir, 'cycles', cycleId);
    if (await exists(cycleDir)) matches.push({ featureSlug: slug, featureDir, cycleDir });
  }
  if (matches.length === 0) {
    const context = featureSlug === undefined ? '' : ` na feature "${featureSlug}"`;
    throw new Error(`Ciclo não encontrado${context}: ${cycleId}`);
  }
  if (matches.length > 1) {
    const candidates = matches.map((match) => match.featureSlug).join(', ');
    throw new Error(`Ciclo "${cycleId}" ambíguo (${candidates}). Informe --feature <slug>.`);
  }
  const [match] = matches;
  const statePath = path.join(match.cycleDir, 'state.yaml');
  const state = await readYaml(statePath);
  if (state?.id !== cycleId || state?.feature !== match.featureSlug) {
    throw new Error(`${path.relative(ROOT, statePath)}: estado não corresponde ao ciclo ${cycleId} da feature ${match.featureSlug}.`);
  }
  return { ...match, statePath, state };
}

async function runHistoryProblems(cycleDir, cycleId, runs) {
  if (!Array.isArray(runs)) {
    return [`${path.relative(ROOT, path.join(cycleDir, 'state.yaml'))}: runs deve ser uma lista.`];
  }
  const problems = [];
  const seen = new Set();
  for (const [index, run] of runs.entries()) {
    const id = run?.id;
    const entry = `${path.relative(ROOT, path.join(cycleDir, 'state.yaml'))}: runs[${index}]`;
    if (typeof id !== 'string' || !RUN_ID_PATTERN.test(id)) {
      problems.push(`${entry}: ID de run inválido.`);
      continue;
    }
    if (seen.has(id)) {
      problems.push(`${entry}: ID de run duplicado: ${id}.`);
      continue;
    }
    seen.add(id);
    const statePath = path.join(cycleDir, 'execution', 'runs', id, 'state.yaml');
    const relativeState = path.relative(ROOT, statePath);
    try {
      const state = await readYaml(statePath);
      if (state?.id !== id || state?.cycle !== cycleId) {
        problems.push(`${relativeState}: estado não corresponde à run ${id} do ciclo ${cycleId}.`);
      }
    } catch (error) {
      const detail = error.code === 'ENOENT' ? 'estado da run registrada ausente.' : error.message;
      problems.push(`${relativeState}: ${detail}`);
    }
  }
  return problems;
}

async function createRun(cycleId, options) {
  const scope = options.scope;
  if (!RUN_SCOPES.has(scope)) throw new Error(`--scope deve ser um de: ${[...RUN_SCOPES].join(', ')}`);
  const cycle = await findCycle(cycleId, options.feature);
  if (['completed', 'cancelled'].includes(cycle.state.status)) {
    throw new Error(`Não é possível adicionar run ao ciclo ${cycle.state.status}.`);
  }
  const problems = await runHistoryProblems(cycle.cycleDir, cycleId, cycle.state.runs);
  if (problems.length) {
    throw new Error(`Histórico de runs inconsistente. Restaure o histórico antes de criar outra run.\n${problems.join('\n')}`);
  }
  const runsDir = path.join(cycle.cycleDir, 'execution', 'runs');
  await mkdir(runsDir, { recursive: true });
  const diskEntries = await readdir(runsDir);
  const indexedIds = cycle.state.runs.map((run) => run.id);
  const highestNumber = [...diskEntries, ...indexedIds].reduce((max, id) => {
    const match = id.match(RUN_ID_PATTERN);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const number = highestNumber + 1;
  const runId = `run-${String(number).padStart(3, '0')}`;
  const runDir = path.join(runsDir, runId);
  await mkdir(runDir, { recursive: false });
  try {
    const runState = {
      id: runId,
      cycle: cycleId,
      scope,
      status: 'created',
      created_at: new Date().toISOString(),
      scenarios: [],
      environment: null,
      runner: null,
    };
    await writeYaml(path.join(runDir, 'state.yaml'), runState, { exclusive: true });
    for (const directory of ['evidence', 'defects']) {
      const fullPath = path.join(runDir, directory);
      await mkdir(fullPath, { recursive: true });
      await touch(path.join(fullPath, '.gitkeep'));
    }
    const summaryTemplate = await readFile(path.join(PROJECT_ROOT, 'templates', 'run-summary.md'), 'utf8');
    await writeFile(
      path.join(runDir, 'summary.md'),
      summaryTemplate.replaceAll('{{RUN_ID}}', runId).replaceAll('{{SCOPE}}', scope),
      { flag: 'wx' },
    );
    cycle.state.runs.push({ id: runId, scope, status: 'created' });
    cycle.state.status = 'in_progress';
    await writeYaml(cycle.statePath, cycle.state);
    const featureFile = path.join(cycle.featureDir, 'feature.yaml');
    const feature = await readYaml(featureFile);
    const entry = (feature.cycles ?? []).find((item) => item.id === cycleId);
    if (entry) entry.status = 'in_progress';
    await writeYaml(featureFile, feature);
  } catch (error) {
    throw new Error(`Falha ao criar ${runId}: ${error.message}. Confira os arquivos parciais antes de tentar novamente.`);
  }
  console.log(`Run criada: .specs/features/${cycle.featureSlug}/cycles/${cycleId}/execution/runs/${runId}`);
}

async function featureList() {
  const slugs = await featureDirectories();
  if (slugs.length === 0) {
    console.log('Nenhuma feature registrada.');
    return;
  }
  for (const slug of slugs) {
    const { feature } = await getFeature(slug);
    const cycleCount = feature.cycles?.length ?? 0;
    const openFindings = (feature.findings_history ?? []).filter((item) => !['resolvido', 'closed'].includes(item.status)).length;
    console.log(`${slug} | ${cycleCount} ciclo(s) | ${openFindings} achado(s) aberto(s)${feature.active_cycle ? ` | ativo: ${feature.active_cycle}` : ''}`);
  }
}

async function featureStatus(slug) {
  const { feature, dir } = await getFeature(slug);
  console.log(`Feature: ${feature.slug} — ${feature.name}`);
  console.log(`Apps: ${(feature.apps ?? []).join(', ') || 'não definidos'}`);
  console.log(`Ciclos: ${(feature.cycles ?? []).length}`);
  console.log(`Ciclo ativo: ${feature.active_cycle ?? 'nenhum'}`);
  const openFindings = (feature.findings_history ?? []).filter((item) => !['resolvido', 'closed'].includes(item.status));
  console.log(`Achados abertos herdáveis: ${openFindings.length}`);
  if (feature.active_cycle) {
    const statePath = path.join(dir, 'cycles', feature.active_cycle, 'state.yaml');
    if (!(await exists(statePath))) throw new Error(`Ciclo ativo não encontrado: ${feature.active_cycle}`);
    const state = await readYaml(statePath);
    console.log(`Status do ciclo: ${state.status}`);
    console.log(`Runs: ${(state.runs ?? []).length}`);
  }
}

async function validateWorkspace() {
  const problems = [];
  const policyFile = path.join(ROOT, '.harness', 'policy.yaml');
  if (await exists(policyFile)) {
    try {
      const policy = await readYaml(policyFile);
      if (!Array.isArray(policy.execution?.allowed_targets)) {
        problems.push(`${path.relative(ROOT, policyFile)}: execution.allowed_targets deve ser uma lista.`);
      }
      if (!Array.isArray(policy.execution?.allowed_commands)) {
        problems.push(`${path.relative(ROOT, policyFile)}: execution.allowed_commands deve ser uma lista.`);
      }
      if (!Number.isInteger(policy.execution?.timeout_seconds) || policy.execution.timeout_seconds < 1) {
        problems.push(`${path.relative(ROOT, policyFile)}: timeout_seconds deve ser um inteiro positivo.`);
      }
      if (!Number.isInteger(policy.execution?.max_retries) || policy.execution.max_retries < 0) {
        problems.push(`${path.relative(ROOT, policyFile)}: max_retries deve ser um inteiro não negativo.`);
      }
    } catch (error) {
      problems.push(`${path.relative(ROOT, policyFile)}: ${error.message}`);
    }
  }
  const squadFile = path.join(ROOT, '.harness', 'squad.yaml');
  if (await exists(squadFile)) {
    try {
      const squad = await readYaml(squadFile);
      const roleIds = (squad.roles ?? []).map((role) => role.id);
      if (!Array.isArray(squad.roles) || roleIds.some((id) => !id)) {
        problems.push(`${path.relative(ROOT, squadFile)}: roles deve ser uma lista com id em cada papel.`);
      } else {
        if (new Set(roleIds).size !== roleIds.length) {
          problems.push(`${path.relative(ROOT, squadFile)}: ids de papel devem ser únicos.`);
        }
        for (const requiredRole of ['coordinator', 'independent_reviewer']) {
          if (!roleIds.includes(requiredRole)) {
            problems.push(`${path.relative(ROOT, squadFile)}: papel obrigatório ausente: ${requiredRole}.`);
          }
        }
      }
    } catch (error) {
      problems.push(`${path.relative(ROOT, squadFile)}: ${error.message}`);
    }
  }
  for (const slug of await featureDirectories()) {
    const featurePath = path.join(FEATURES_DIR, slug);
    const featureFile = path.join(featurePath, 'feature.yaml');
    try {
      const feature = await readYaml(featureFile);
      requireSlug(slug, 'slug da feature');
      if (feature.slug !== slug) problems.push(`${path.relative(ROOT, featureFile)}: slug não corresponde à pasta.`);
      if (!Array.isArray(feature.cycles)) problems.push(`${path.relative(ROOT, featureFile)}: cycles deve ser uma lista.`);
      for (const cycleId of await cycleDirectories(featurePath)) {
        const statePath = path.join(featurePath, 'cycles', cycleId, 'state.yaml');
        const state = await readYaml(statePath);
        if (state.id !== cycleId) problems.push(`${path.relative(ROOT, statePath)}: id não corresponde à pasta.`);
        if (state.feature !== slug) problems.push(`${path.relative(ROOT, statePath)}: feature não corresponde à pasta pai.`);
        problems.push(...await runHistoryProblems(path.dirname(statePath), cycleId, state.runs));
      }
      if (feature.active_cycle && !(await exists(path.join(featurePath, 'cycles', feature.active_cycle, 'state.yaml')))) {
        problems.push(`${path.relative(ROOT, featureFile)}: active_cycle aponta para um ciclo inexistente.`);
      }
    } catch (error) {
      problems.push(`${path.relative(ROOT, featureFile)}: ${error.message}`);
    }
  }
  if (problems.length) {
    console.error('Workspace inválido:');
    for (const problem of problems) console.error(`- ${problem}`);
    process.exitCode = 1;
    return;
  }
  console.log('Workspace válido.');
}

function showHelp() {
  console.log(`Agnostic Quality Harness — CLI local

Comandos:
  init
  feature create <slug> --name <nome> --description <texto> --apps <lista,separada,por,virgula>
  feature list
  feature status --feature <slug>
  cycle create <feature> --goal <objetivo> [--slug <slug>]
  run create <cycle-id> --scope <baseline|correcao|expansao|ajuste|regressao> [--feature <slug>]
  status --feature <slug>
  validate
  help

Esta CLI cria/valida arquivos locais. Não executa testes nem acessa a rede.`);
}

async function main() {
  const [command, subcommand, positional, ...rest] = process.argv.slice(2);
  if (!command || command === 'help' || command === '--help') return showHelp();
  if (command === 'init') return initialize();
  if (command === 'validate') return validateWorkspace();
  if (command === 'feature' && subcommand === 'create') return createFeature(positional, parseOptions(rest));
  if (command === 'feature' && subcommand === 'list') return featureList();
  if (command === 'feature' && subcommand === 'status') {
    const options = parseOptions([positional, ...rest].filter(Boolean));
    if (!options.feature) throw new Error('Use --feature <slug>.');
    return featureStatus(options.feature);
  }
  if (command === 'cycle' && subcommand === 'create') return createCycle(positional, parseOptions(rest));
  if (command === 'run' && subcommand === 'create') return createRun(positional, parseOptions(rest));
  if (command === 'status') {
    const options = parseOptions([subcommand, positional, ...rest].filter(Boolean));
    if (!options.feature) throw new Error('Use --feature <slug>.');
    return featureStatus(options.feature);
  }
  showHelp();
  throw new Error(`Comando desconhecido: ${[command, subcommand].filter(Boolean).join(' ')}`);
}

main().catch((error) => fail(error.message));
