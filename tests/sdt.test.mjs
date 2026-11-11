import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import YAML from 'yaml';

const script = new URL('../scripts/sdt.mjs', import.meta.url);

async function withWorkspace(run) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'aqh-test-'));
  try {
    await run(directory);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function cli(cwd, ...args) {
  return spawnSync(process.execPath, [script.pathname, ...args], {
    cwd,
    encoding: 'utf8',
  });
}

test('init creates base directories and is repeatable', async () => {
  await withWorkspace(async (cwd) => {
    assert.equal(cli(cwd, 'init').status, 0);
    assert.equal(cli(cwd, 'init').status, 0);
  });
});

test('feature, cycle, and run creation preserve inherited context and run history', async () => {
  await withWorkspace(async (cwd) => {
    assert.equal(cli(cwd, 'init').status, 0);
    assert.equal(cli(cwd, 'feature', 'create', 'checkout',
      '--name', 'Checkout',
      '--description', 'Order flow',
      '--apps', 'web,orders-api').status, 0);

    const featureFile = path.join(cwd, '.specs/features/checkout/feature.yaml');
    const feature = YAML.parse(await readFile(featureFile, 'utf8'));
    feature.findings_history.push({ id: 'SUSPEITA-01', status: 'aberto' });
    await writeFile(featureFile, YAML.stringify(feature));

    const cycleResult = cli(cwd, 'cycle', 'create', 'checkout', '--goal', 'Validar o fluxo de pedidos');
    assert.equal(cycleResult.status, 0, cycleResult.stderr);
    const cycleId = 'cycle-001-checkout';
    const cyclePath = path.join(cwd, '.specs/features/checkout/cycles', cycleId);
    const state = YAML.parse(await readFile(path.join(cyclePath, 'state.yaml'), 'utf8'));
    assert.deepEqual(state.hypercontext.inherited_open_findings, ['SUSPEITA-01']);
    assert.ok(await readFile(path.join(cyclePath, 'plan/scenarios.yaml'), 'utf8'));
    assert.ok(await readFile(path.join(cyclePath, 'report/qa-metrics.yaml'), 'utf8'));

    assert.equal(cli(cwd, 'run', 'create', cycleId, '--scope', 'baseline').status, 0);
    assert.equal(cli(cwd, 'run', 'create', cycleId, '--scope', 'correcao').status, 0);
    const cycleAfterRuns = YAML.parse(await readFile(path.join(cyclePath, 'state.yaml'), 'utf8'));
    assert.deepEqual(cycleAfterRuns.runs.map((run) => run.id), ['run-001', 'run-002']);
    assert.equal(cycleAfterRuns.status, 'in_progress');
    assert.equal(cycleAfterRuns.goal, 'Validar o fluxo de pedidos');
    cycleAfterRuns.status = 'completed';
    await writeFile(path.join(cyclePath, 'state.yaml'), YAML.stringify(cycleAfterRuns));
    assert.equal(cli(cwd, 'cycle', 'create', 'checkout', '--goal', 'Outro objetivo').status, 0);
    assert.ok(await readFile(path.join(cwd, '.specs/features/checkout/cycles/cycle-002-checkout/state.yaml'), 'utf8'));
  });
});

test('creation rejects invalid input and does not overwrite existing feature', async () => {
  await withWorkspace(async (cwd) => {
    assert.equal(cli(cwd, 'init').status, 0);
    assert.notEqual(cli(cwd, 'feature', 'create', '../outside',
      '--name', 'Invalid',
      '--description', 'Invalid slug',
      '--apps', 'web').status, 0);
    assert.equal(cli(cwd, 'feature', 'create', 'checkout',
      '--name', 'Checkout',
      '--description', 'Order flow',
      '--apps', 'web').status, 0);
    assert.notEqual(cli(cwd, 'feature', 'create', 'checkout',
      '--name', 'Replacement',
      '--description', 'Must not overwrite',
      '--apps', 'web').status, 0);
    const feature = YAML.parse(await readFile(path.join(cwd, '.specs/features/checkout/feature.yaml'), 'utf8'));
    assert.equal(feature.name, 'Checkout');
  });
});

test('cycle creation requires an objective and refuses a second active cycle', async () => {
  await withWorkspace(async (cwd) => {
    assert.equal(cli(cwd, 'init').status, 0);
    assert.equal(cli(cwd, 'feature', 'create', 'checkout',
      '--name', 'Checkout',
      '--description', 'Order flow',
      '--apps', 'web').status, 0);
    assert.notEqual(cli(cwd, 'cycle', 'create', 'checkout').status, 0);
    assert.equal(cli(cwd, 'cycle', 'create', 'checkout', '--goal', 'Validar compra').status, 0);
    assert.notEqual(cli(cwd, 'cycle', 'create', 'checkout', '--goal', 'Outra validação').status, 0);
  });
});

test('validate rejects malformed execution policy', async () => {
  await withWorkspace(async (cwd) => {
    const configDir = path.join(cwd, '.harness');
    await mkdir(configDir, { recursive: true });
    await writeFile(path.join(configDir, 'policy.yaml'), [
      'execution:',
      '  allowed_targets: {}',
      '  allowed_commands: []',
      '  timeout_seconds: 0',
      '  max_retries: -1',
      '',
    ].join('\n'));

    const result = cli(cwd, 'validate');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /allowed_targets deve ser uma lista/);
    assert.match(result.stderr, /timeout_seconds deve ser um inteiro positivo/);
  });
});
