import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(`${process.cwd()}\\package.json`);
const typescript = require('typescript');
const source = await readFile(new URL('../src/modules/moduleConfig.ts', import.meta.url), 'utf8');
const compiled = typescript.transpileModule(source, {
  compilerOptions: { module: typescript.ModuleKind.ESNext, target: typescript.ScriptTarget.ES2022 },
}).outputText;
const modules = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

 test('configuração legada recebe defaults compatíveis com os canais já existentes', () => {
  const result = modules.normalizeModuleConfiguration(undefined);
  assert.deepEqual(result.modes, { dine_in: true, counter: true, delivery: true, pickup: true });
  assert.equal(result.features.pos, true);
  assert.equal(result.features.delivery, true);
  assert.equal(result.features.tables, false);
});

test('preferências explícitas false sobrevivem à normalização', () => {
  const result = modules.normalizeModuleConfiguration({ modes: { delivery: false }, features: { delivery: false, pos: false } });
  assert.equal(result.modes.delivery, false);
  assert.equal(result.features.delivery, false);
  assert.equal(result.features.pos, false);
  assert.equal(result.modes.dine_in, true);
});

test('PDV oferece somente modalidades habilitadas e suportadas', () => {
  const config = modules.normalizeModuleConfiguration(undefined);
  config.modes.delivery = false;
  config.features.delivery = false;
  assert.deepEqual(modules.getAvailableFulfillments(config), ['dine_in', 'counter', 'pickup']);
  assert.equal(modules.isFulfillmentAvailable('delivery', config), false);
  assert.equal(modules.isFulfillmentAvailable('counter', config), true);
});

test('dependências entre salão, comandas e canais inválidos são identificadas', () => {
  const config = modules.normalizeModuleConfiguration(undefined);
  config.features.tabs = true;
  config.features.tables = false;
  config.modes.delivery = false;
  assert.ok(modules.getModuleValidationIssues(config).some((issue) => issue.includes('Comandas')));
  assert.ok(modules.getModuleValidationIssues(config).some((issue) => issue.includes('Delivery')));
});

test('navegação preserva módulos fundamentais e oculta o PDV sem modalidades disponíveis', () => {
  const config = modules.normalizeModuleConfiguration(undefined);
  config.modes = { dine_in: false, counter: false, delivery: false, pickup: false };
  config.features = { ...config.features, pos: false, delivery: false, pickup: false };
  const visible = modules.getVisibleNavigation(config);
  assert.deepEqual(visible.map((item) => item.id), ['overview', 'orders', 'menu', 'customers', 'finance', 'settings']);
});
