import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import YAML from 'yaml';

const script = fileURLToPath(new URL('../scripts/sdt.mjs', import.meta.url));

async function workspace(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'lume-audit-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  function cli(...args) {
    const { error, status, stderr, stdout } = spawnSync(process.execPath, [script, ...args], {
      cwd, encoding: 'utf8', timeout: 10_000,
    });
    if (error) throw error;
    assert.notEqual(status, null, 'A CLI foi interrompida antes de emitir um resultado.');
    return { status, stderr, stdout };
  }

  function success(...args) {
    const result = cli(...args);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    return result;
  }

  function feature(slug) {
    return join(cwd, '.specs', 'features', slug);
  }

  function createFeature(slug) {
    success('feature', 'create', slug, '--name', slug, '--description', 'Fixture da auditoria', '--apps', 'web');
  }

  function cycle(slug, id) {
    return join(feature(slug), 'cycles', id);
  }

  success('init');
  return { cwd, cli, success, feature, createFeature, cycle };
}

async function runDirectories(path) {
  const entries = await readdir(path, { withFileTypes: true });
  return entries.filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
}

async function load(path) {
  return YAML.parse(await readFile(path, 'utf8'));
}

async function save(path, data) {
  await writeFile(path, YAML.stringify(data));
}

async function checkout(t) {
  const f = await workspace(t);
  f.createFeature('checkout');
  f.success('cycle', 'create', 'checkout', '--goal', 'Validar checkout');
  const id = 'cycle-001-checkout';
  const path = f.cycle('checkout', id);
  return { ...f, id, path, state: join(path, 'state.yaml'), runs: join(path, 'execution', 'runs') };
}

test('CONTROLE-01: init preserva um insumo existente em uma segunda execução', async t => {
  const f = await checkout(t);
  const input = join(f.path, 'inputs', 'historias', 'checkout.md');
  await writeFile(input, 'Critério sintético: o pedido deve aparecer uma única vez.\n');
  const before = await readFile(input);
  f.success('init');
  assert.deepEqual(await readFile(input), before);
  f.success('validate');
});

test('CONTROLE-02: uma segunda run conserva os bytes da evidência e do estado da primeira', async t => {
  const f = await checkout(t);
  f.success('run', 'create', f.id, '--scope', 'baseline');
  const first = join(f.runs, 'run-001');
  const proof = join(first, 'evidence', 'checkout.txt');
  await writeFile(proof, 'Evidência sintética da execução baseline.\n');
  const [stateBefore, proofBefore] = await Promise.all([
    readFile(join(first, 'state.yaml')), readFile(proof),
  ]);

  f.success('run', 'create', f.id, '--scope', 'regressao');
  const state = await load(f.state);
  assert.deepEqual(state.runs.map(run => run.id), ['run-001', 'run-002']);
  assert.deepEqual(await readFile(join(first, 'state.yaml')), stateBefore);
  assert.deepEqual(await readFile(proof), proofBefore);
  f.success('validate');
});

test('CONTROLE-03: ciclo encerrado rejeita nova run sem alterar o histórico', async t => {
  const f = await checkout(t);
  f.success('run', 'create', f.id, '--scope', 'baseline');
  const state = await load(f.state);
  await save(f.state, { ...state, status: 'completed' });
  const before = await readFile(f.state);
  const result = f.cli('run', 'create', f.id, '--scope', 'regressao');
  assert.notEqual(result.status, 0);
  assert.deepEqual(await readFile(f.state), before);
  assert.deepEqual(await runDirectories(f.runs), ['run-001']);
});

test('LUME-01a: validate detecta uma run indexada ausente no disco', async t => {
  const f = await checkout(t);
  f.success('run', 'create', f.id, '--scope', 'baseline');
  f.success('validate');
  await rename(join(f.runs, 'run-001'), join(f.cwd, 'run-001-preservada'));
  const result = f.cli('validate');
  assert.notEqual(result.status, 0, 'Uma run referenciada está ausente, mas validate retornou ' + result.stdout.trim());
});

test('LUME-01b: uma run já registrada nunca tem seu ID reutilizado', async t => {
  const f = await checkout(t);
  f.success('run', 'create', f.id, '--scope', 'baseline');
  await rename(join(f.runs, 'run-001'), join(f.cwd, 'run-001-preservada'));
  const before = await readFile(f.state);
  const result = f.cli('run', 'create', f.id, '--scope', 'regressao');
  if (result.status !== 0) {
    assert.deepEqual(await readFile(f.state), before);
    assert.deepEqual(await runDirectories(f.runs), []);
    return;
  }

  const state = await load(f.state);
  const ids = state.runs.map(run => run.id);
  assert.equal(ids.filter(id => id === 'run-001').length, 1, 'IDs registrados: ' + ids.join(', '));
  assert.ok(!(await runDirectories(f.runs)).includes('run-001'), 'O diretório de uma execução antiga foi recriado.');
  assert.ok(ids.includes('run-002'), 'Uma nova run deve receber o próximo ID.');
});

test('LUME-02: run create não escolhe silenciosamente entre duas features', async t => {
  const f = await workspace(t);
  f.createFeature('a-checkout');
  f.createFeature('z-faturamento');
  f.success('cycle', 'create', 'a-checkout', '--goal', 'Validar checkout', '--slug', 'smoke');
  const second = f.cli('cycle', 'create', 'z-faturamento', '--goal', 'Validar faturamento', '--slug', 'smoke');

  // O contrato permite resolver a ambiguidade na criação da segunda identidade.
  const id = 'cycle-001-smoke';
  const states = ['a-checkout', 'z-faturamento'].map(slug => join(f.cycle(slug, id), 'state.yaml'));
  if (second.status !== 0) {
    await assert.rejects(readFile(states[1]), { code: 'ENOENT' });
    return;
  }

  const before = await Promise.all(states.map(path => readFile(path)));
  const result = f.cli('run', 'create', id, '--scope', 'baseline');
  const after = await Promise.all(states.map(path => load(path)));
  const counts = after.map(state => state.runs.length);
  assert.notEqual(result.status, 0, 'Destino ambíguo aceito; contagem de runs em a-checkout e z-faturamento: ' + counts.join(', '));
  assert.deepEqual(await Promise.all(states.map(path => readFile(path))), before);
});

test('LUME-03: ciclo 1001 herda o ciclo 1000 como predecessor', async t => {
  const f = await checkout(t);
  const featurePath = join(f.feature('checkout'), 'feature.yaml');
  const feature = await load(featurePath);
  const seedState = await load(f.state);

  // Posiciona a fixture na fronteira sem executar centenas de comandos.
  const seeds = [998, 999].map(sequence => ({ sequence, id: 'cycle-' + sequence + '-checkout' }));
  for (const [index, seed] of seeds.entries()) {
    const target = f.cycle('checkout', seed.id);
    await cp(f.path, target, { recursive: true });
    await save(join(target, 'state.yaml'), {
      ...seedState, ...seed, status: 'completed',
      predecessor: seeds[index - 1]?.id ?? null,
    });
  }
  await rm(f.path, { recursive: true });
  await save(featurePath, {
    ...feature,
    active_cycle: seeds[1].id,
    cycles: seeds.map(({ id }) => ({ id, status: 'completed' })),
  });
  f.success('validate');

  f.success('cycle', 'create', 'checkout', '--goal', 'Atingir o ciclo 1000');
  const thousand = join(f.cycle('checkout', 'cycle-1000-checkout'), 'state.yaml');
  const state = await load(thousand);
  assert.equal(state.predecessor, 'cycle-999-checkout');
  await save(thousand, { ...state, status: 'completed' });

  f.success('cycle', 'create', 'checkout', '--goal', 'Verificar o predecessor depois de 999');
  const next = await load(join(f.cycle('checkout', 'cycle-1001-checkout'), 'state.yaml'));
  assert.equal(next.sequence, 1001);
  assert.equal(next.predecessor, 'cycle-1000-checkout');
});

test('LUME-01c: ao restaurar a run ausente, o ciclo volta a aceitar o próximo ID', async t => {
  const f = await checkout(t);
  f.success('run', 'create', f.id, '--scope', 'baseline');
  const run = join(f.runs, 'run-001');
  const saved = join(f.cwd, 'run-001-preservada');
  const before = await readFile(join(run, 'state.yaml'));
  await rename(run, saved);
  const blocked = f.cli('run', 'create', f.id, '--scope', 'regressao');
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /run-001\/state\.yaml/);

  await rename(saved, run);
  f.success('validate');
  f.success('run', 'create', f.id, '--scope', 'regressao');
  assert.deepEqual(await runDirectories(f.runs), ['run-001', 'run-002']);
  assert.deepEqual(await readFile(join(run, 'state.yaml')), before);
  f.success('validate');
});

test('LUME-01d: validate identifica um ID repetido e um estado de outra run', async t => {
  const f = await checkout(t);
  f.success('run', 'create', f.id, '--scope', 'baseline');
  f.success('run', 'create', f.id, '--scope', 'regressao');
  const cycleState = await load(f.state);
  await save(f.state, { ...cycleState, runs: [...cycleState.runs, cycleState.runs[0]] });
  const runStatePath = join(f.runs, 'run-002', 'state.yaml');
  const runState = await load(runStatePath);
  await save(runStatePath, { ...runState, id: 'run-999' });

  const check = f.cli('validate');
  assert.notEqual(check.status, 0);
  assert.match(check.stderr, /duplicado: run-001/);
  assert.match(check.stderr, /run-002\/state\.yaml/);
  const blocked = f.cli('run', 'create', f.id, '--scope', 'regressao');
  assert.notEqual(blocked.status, 0);
  assert.deepEqual(await runDirectories(f.runs), ['run-001', 'run-002']);
});

test('LUME-02b: --feature restringe a criação ao destino explícito', async t => {
  const f = await workspace(t);
  for (const feature of ['a-checkout', 'z-faturamento']) {
    f.createFeature(feature);
    f.success('cycle', 'create', feature, '--goal', 'Executar smoke', '--slug', 'smoke');
  }
  const id = 'cycle-001-smoke';
  const first = join(f.cycle('a-checkout', id), 'state.yaml');
  const second = join(f.cycle('z-faturamento', id), 'state.yaml');
  const before = await readFile(first);
  const missing = f.cli('run', 'create', id, '--scope', 'baseline', '--feature', 'outra');
  assert.notEqual(missing.status, 0);
  assert.deepEqual((await load(second)).runs, []);

  f.success('run', 'create', id, '--scope', 'baseline', '--feature', 'z-faturamento');
  assert.deepEqual(await readFile(first), before);
  assert.deepEqual((await load(second)).runs.map(run => run.id), ['run-001']);
  f.success('validate');
});
