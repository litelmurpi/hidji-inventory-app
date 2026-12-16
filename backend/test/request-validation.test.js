import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { schemas, validationError, variantUpdate } from '../src/request-validation.js';

test('checkout validates nested quantities without coercing JSON numbers', () => {
  const item = { menu_id: 'M09', variant: 'R', qty: 1 };
  const order = { client_request_id: randomUUID(), payment_method: 'qr', items: [item] };
  assert.equal(validationError(schemas.checkout, order), undefined);
  assert.ok(validationError(schemas.checkout, { ...order, items: [{ ...item, qty: '1' }] }));
  assert.ok(validationError(schemas.checkout, { ...order, items: [null] }));
});

test('recipe updates require quantities, unique materials, and a recipe to verify', () => {
  const line = { material_id: 'KOP03', quantity: 0.125 };
  assert.equal(validationError(variantUpdate, { recipe: [line], recipe_verified: true }), undefined);
  assert.ok(validationError(variantUpdate, { recipe_verified: true }));
  assert.ok(validationError(variantUpdate, { recipe: [], recipe_verified: true }));
  assert.ok(validationError(variantUpdate, { recipe: [line, line] }));
  assert.ok(validationError(variantUpdate, { recipe: [{ ...line, quantity: 0.00001 }] }));
});

test('registration limits passwords in UTF-8 bytes and controls assigned role', () => {
  const account = { username: ' barista-demo ', password: 'long-enough-password' };
  assert.equal(validationError(schemas.register, account), undefined);
  assert.equal(validationError(schemas.register, { ...account, full_name: ' Éka Putri ' }), undefined);
  assert.ok(validationError(schemas.register, { ...account, full_name: '  ' }));
  assert.ok(validationError(schemas.register, { ...account, full_name: 'a'.repeat(101) }));
  assert.ok(validationError(schemas.register, { ...account, role: 'gm' }));
  assert.ok(validationError(schemas.register, { ...account, password: 'é'.repeat(37) }));
});

test('stock mutation schemas reject unknown fields where the contract is strict', () => {
  const adjustment = {
    client_request_id: randomUUID(), material_id: 'KOP03',
    expected_stock: 2.125, counted_stock: 2, reason: 'Hitung ulang',
  };
  assert.equal(validationError(schemas.adjustment, adjustment), undefined);
  assert.ok(validationError(schemas.adjustment, { ...adjustment, unit: 'ml' }));
});
