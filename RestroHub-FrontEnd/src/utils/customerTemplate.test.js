import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TABLESIDE_TEMPLATE_KEY,
  resolveCustomerTemplate,
  menuSections,
  formatRupees,
} from './customerTemplate.js';

test('menuSections reads the items map by category name', () => {
  const menu = {
    categories: ['Starters', 'Breads'],
    items: { Starters: [{ id: 1, name: 'Paneer Tikka' }] },
  };
  assert.deepEqual(menuSections(menu), [
    { name: 'Starters', items: [{ id: 1, name: 'Paneer Tikka' }] },
    { name: 'Breads', items: [] },
  ]);
});

test('menuSections falls back to category objects with foods', () => {
  const menu = {
    categories: [
      {
        categoryId: 7,
        name: 'Mains',
        foods: [{ foodId: 9, name: 'Dal', imageUrl: 'x.jpg', price: 260, isVeg: true }],
      },
    ],
  };
  const [s] = menuSections(menu);
  assert.equal(s.name, 'Mains');
  assert.deepEqual(s.items[0], {
    id: 9,
    foodId: 9,
    name: 'Dal',
    description: undefined,
    image: 'x.jpg',
    price: 260,
    isVeg: true,
    isAvailable: undefined,
  });
  assert.deepEqual(menuSections(undefined), []);
});

test('formatRupees drops .00 and keeps paise', () => {
  assert.equal(formatRupees(280), '₹280');
  assert.equal(formatRupees('99.5'), '₹99.50');
  assert.equal(formatRupees('varies'), 'varies');
});

test('tableside key selects the tableside layout', () => {
  assert.equal(TABLESIDE_TEMPLATE_KEY, 'tableside_v1');
  assert.equal(resolveCustomerTemplate('tableside_v1'), 'tableside');
});

test('every other key keeps the classic layout', () => {
  for (const key of [
    'modern_v2',
    'luxury_v1',
    'classic_v1',
    'vibrant_v1',
    'TABLESIDE_V1',
    '',
    null,
    undefined,
  ]) {
    assert.equal(resolveCustomerTemplate(key), 'classic', String(key));
  }
});
