import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(`${process.cwd()}\\package.json`);
const typescript = require('typescript');
const source = await readFile(new URL('../src/utils/orderCustomers.ts', import.meta.url), 'utf8');
const compiled = typescript.transpileModule(source, {
  compilerOptions: { module: typescript.ModuleKind.ESNext, target: typescript.ScriptTarget.ES2022 },
}).outputText;
const customers = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

const order = (id, customerId) => ({
  id,
  customerId,
  customerName: 'Ana Ribeiro',
  phone: '11999990000',
  address: 'Rua das Flores, 10',
  neighborhood: 'Centro',
  items: [{ productId: 'p1', name: 'Prato', quantity: 2 }],
  history: [{ status: 'completed', at: '2026-12-07T12:00:00.000Z' }],
});

test('limpa somente vínculos órfãos de backup e preserva o snapshot do pedido', () => {
  const orphan = order('o1', 'missing');
  const valid = order('o2', 'c1');
  const unlinked = order('o3', undefined);
  const result = customers.detachMissingCustomerReferences([orphan, valid, unlinked], new Set(['c1']));

  assert.equal('customerId' in result[0], false);
  assert.deepEqual({ ...result[0], customerId: 'missing' }, orphan);
  assert.equal(result[1], valid);
  assert.equal(result[2], unlinked);
  assert.equal(orphan.customerId, 'missing');
});
