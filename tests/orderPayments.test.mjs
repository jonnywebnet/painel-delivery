import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(`${process.cwd()}\\package.json`);
const typescript = require('typescript');
const source = await readFile(new URL('../src/utils/orderPayments.ts', import.meta.url), 'utf8');
const compiled = typescript.transpileModule(source, {
  compilerOptions: { module: typescript.ModuleKind.ESNext, target: typescript.ScriptTarget.ES2022 },
}).outputText;
const payments = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

const receipt = (id, amountCents, method = 'pix') => ({ id, method, amountCents, recordedAt: '2026-12-07T12:00:00.000Z' });

test('soma pagamentos divididos e calcula apenas o saldo ainda aberto', () => {
  const order = { totalCents: 10000, paymentStatus: 'partially_paid', payments: [receipt('p1', 3500), receipt('p2', 1500, 'cash')] };
  assert.equal(payments.getPaidCents(order), 5000);
  assert.equal(payments.getPaymentBalance(order), 5000);
});

test('deriva pendente, parcial e pago sem depender do estado operacional do pedido', () => {
  assert.equal(payments.derivePaymentStatus(10000, []), 'pending');
  assert.equal(payments.derivePaymentStatus(10000, [receipt('p1', 1)]), 'partially_paid');
  assert.equal(payments.derivePaymentStatus(10000, [receipt('p1', 10000)]), 'paid');
  assert.equal(payments.derivePaymentStatus(0, []), 'paid');
  assert.equal(payments.derivePaymentStatus(10000, [receipt('p1', 10001)]), 'unverified');
  assert.equal(payments.derivePaymentStatus(-1, []), 'unverified');
});

test('não presume como pago ou pendente um pedido legado sem trilha de recebimentos', () => {
  const legacy = { totalCents: 10000, paymentStatus: 'unverified', payments: [] };
  assert.equal(payments.getOrderPaymentStatus(legacy), 'unverified');
  assert.equal(payments.getPaymentBalance(legacy), 10000);
});

test('estado pago sem recebimento registrado é tratado como não conciliado', () => {
  const inconsistent = { totalCents: 10000, paymentStatus: 'paid', payments: [] };
  assert.equal(payments.getOrderPaymentStatus(inconsistent), 'unverified');
});

test('aceita recebimento parcial ou integral dentro do saldo e rejeita zero, frações ou excedentes', () => {
  assert.equal(payments.isPaymentAmountWithinBalance(2500, 5000), true);
  assert.equal(payments.isPaymentAmountWithinBalance(5000, 5000), true);
  assert.equal(payments.isPaymentAmountWithinBalance(5001, 5000), false);
  assert.equal(payments.isPaymentAmountWithinBalance(0, 5000), false);
  assert.equal(payments.isPaymentAmountWithinBalance(1.5, 5000), false);
  assert.equal(payments.isPaymentAmountWithinBalance(1, 0), false);
});
