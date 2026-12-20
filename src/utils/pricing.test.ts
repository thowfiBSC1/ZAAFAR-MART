import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppOrderMessage,
  calcItemPrice,
  calculateCartSummary,
  convertWeightMode,
  filterProducts,
} from './pricing';
import { Product } from '../types/store';

const sampleProducts: Product[] = [
  {
    id: 'carrot',
    cat: 'vegetables',
    unit: 'kg',
    price: 70,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_carrots.jpg',
    names: { en: 'Carrot', ta: 'கேரட்', hi: 'गाजर' },
  },
  {
    id: 'milk',
    cat: 'dairy',
    unit: 'piece',
    price: 30,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_milk.jpg',
    names: { en: 'Fresh Milk', ta: 'பசும்பால்', hi: 'ताजा दूध' },
  },
  {
    id: 'hidden_item',
    cat: 'vegetables',
    unit: 'kg',
    price: 50,
    stock: true,
    hidden: true,
    img: '/assets/stitch/images/prod_onion.jpg',
    names: { en: 'Secret Onion', ta: 'வெங்காயம்', hi: 'प्याज' },
  },
];

test('calcItemPrice handles grams, kg, pieces, and invalid inputs', () => {
  assert.equal(calcItemPrice({ price: 70, unit: 'kg' }, 500, 'g'), 35);
  assert.equal(calcItemPrice({ price: 70, unit: 'kg' }, 250, 'g'), 18);
  assert.equal(calcItemPrice({ price: 70, unit: 'kg' }, 1.5, 'kg'), 105);
  assert.equal(calcItemPrice({ price: 30, unit: 'piece' }, 3, 'piece'), 90);
  assert.equal(calcItemPrice({ price: 70, unit: 'kg' }, 0, 'g'), 0);
  assert.equal(calcItemPrice({ price: 70, unit: 'kg' }, -10, 'g'), 0);
});

test('convertWeightMode converts accurately between g and kg', () => {
  assert.deepEqual(convertWeightMode({ val: 500, mode: 'g' }, 'kg'), { val: 0.5, mode: 'kg' });
  assert.deepEqual(convertWeightMode({ val: 1.25, mode: 'kg' }, 'g'), { val: 1250, mode: 'g' });
  assert.deepEqual(convertWeightMode({ val: 500, mode: 'g' }, 'g'), { val: 500, mode: 'g' });
});

test('calculateCartSummary applies ₹40 fee below ₹1,000 and FREE at ₹1,000+', () => {
  const below = calculateCartSummary(
    [
      { id: 'carrot', qty: 10, mode: 'kg' }, // ₹700
      { id: 'milk', qty: 2, mode: 'piece' }, // ₹60
    ],
    sampleProducts
  );
  assert.equal(below.subtotal, 760);
  assert.equal(below.delivery, 40);
  assert.equal(below.total, 800);
  assert.equal(below.remainingForFree, 240);
  assert.equal(below.progressPct, 76);
  assert.equal(below.isFreeDeliveryUnlocked, false);

  const free = calculateCartSummary(
    [{ id: 'carrot', qty: 15, mode: 'kg' }], // ₹1050
    sampleProducts
  );
  assert.equal(free.subtotal, 1050);
  assert.equal(free.delivery, 0);
  assert.equal(free.total, 1050);
  assert.equal(free.remainingForFree, 0);
  assert.equal(free.progressPct, 100);
  assert.equal(free.isFreeDeliveryUnlocked, true);

  const empty = calculateCartSummary([], sampleProducts);
  assert.equal(empty.delivery, 0);
  assert.equal(empty.total, 0);
});

test('filterProducts excludes hidden items and matches trilingual queries', () => {
  assert.equal(filterProducts(sampleProducts, 'all', '').length, 2);
  assert.equal(filterProducts(sampleProducts, 'vegetables', '').length, 1);
  assert.equal(filterProducts(sampleProducts, 'all', 'கேரட்')[0]?.id, 'carrot');
  assert.equal(filterProducts(sampleProducts, 'all', 'दूध')[0]?.id, 'milk');
});

test('buildWhatsAppOrderMessage formats itemized COD order cleanly', () => {
  const msg = buildWhatsAppOrderMessage(
    [{ id: 'carrot', qty: 500, mode: 'g' }],
    sampleProducts,
    { name: 'Karthik Raja', address: '8/361 Shrinagar', gps: '', note: 'Fresh please' }
  );
  assert.match(msg, /\*ZAAFAR MART Order\*/);
  assert.match(msg, /Karthik Raja/);
  assert.match(msg, /Carrot \(500g\) - ₹35/);
  assert.match(msg, /Delivery: ₹40/);
  assert.match(msg, /Total \(COD\): ₹75/);
  assert.match(msg, /Note: Fresh please/);
});

test('calculateCartSummary honors custom Firestore storeConfig fees', () => {
  const custom = calculateCartSummary(
    [{ id: 'carrot', qty: 5, mode: 'kg' }], // ₹350
    sampleProducts,
    { deliveryFee: 50, freeDeliveryThreshold: 500 }
  );
  assert.equal(custom.delivery, 50);
  assert.equal(custom.total, 400);
  assert.equal(custom.remainingForFree, 150);

  const unlocked = calculateCartSummary(
    [{ id: 'carrot', qty: 10, mode: 'kg' }], // ₹700
    sampleProducts,
    { deliveryFee: 50, freeDeliveryThreshold: 500 }
  );
  assert.equal(unlocked.delivery, 0);
  assert.equal(unlocked.isFreeDeliveryUnlocked, true);
});

test('filterProducts matches case-insensitive apple query', () => {
  const list: Product[] = [
    ...sampleProducts,
    {
      id: 'apple',
      cat: 'fruits',
      unit: 'kg',
      price: 180,
      stock: true,
      hidden: false,
      img: '/assets/stitch/images/prod_apples.jpg',
      names: { en: 'Apple', ta: 'ஆப்பிள்', hi: 'सेब' },
    },
  ];
  assert.deepEqual(
    filterProducts(list, 'all', 'apple').map((p) => p.id),
    ['apple']
  );
  assert.deepEqual(
    filterProducts(list, 'all', 'APPLE').map((p) => p.id),
    ['apple']
  );
});
