import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildQrMatrix,
  computePrintMargin,
  computeQuotationTotals,
  toggleProofingSelection,
} from './studioMath.ts';

test('computeQuotationTotals calculates subtotal, discount, GST, and balance due', () => {
  const totals = computeQuotationTotals({
    items: [
      { id: '1', description: 'Coverage', qty: 1, unitPriceInr: 100000 },
      { id: '2', description: 'Album', qty: 2, unitPriceInr: 10000 },
    ],
    discountInr: 10000,
    taxPercent: 18,
    paidInr: 50000,
  });

  assert.equal(totals.subtotal, 120000);
  assert.equal(totals.discount, 10000);
  assert.equal(totals.taxableAmount, 110000);
  assert.equal(totals.taxAmount, 19800);
  assert.equal(totals.grandTotal, 129800);
  assert.equal(totals.balanceDue, 79800);
});

test('computePrintMargin computes profit and margin percentage', () => {
  const margin = computePrintMargin(650, 2200);
  assert.equal(margin.profitInr, 1550);
  assert.equal(margin.marginPercent, 70);
});

test('toggleProofingSelection enforces selection limit and allows deselection', () => {
  const added = toggleProofingSelection(['a', 'b'], 'c', 3);
  assert.deepEqual(added.nextSelected, ['a', 'b', 'c']);
  assert.equal(added.limitReached, false);

  const blocked = toggleProofingSelection(['a', 'b', 'c'], 'd', 3);
  assert.deepEqual(blocked.nextSelected, ['a', 'b', 'c']);
  assert.equal(blocked.limitReached, true);

  const removed = toggleProofingSelection(['a', 'b', 'c'], 'b', 3);
  assert.deepEqual(removed.nextSelected, ['a', 'c']);
  assert.equal(removed.limitReached, false);
});

test('buildQrMatrix generates a deterministic 21x21 grid with finder corners', () => {
  const m1 = buildQrMatrix('stillroom.studio/g/test');
  const m2 = buildQrMatrix('stillroom.studio/g/test');
  assert.equal(m1.length, 21);
  assert.equal(m1[0].length, 21);
  assert.deepEqual(m1, m2);
  assert.equal(m1[0][0], true);
  assert.equal(m1[0][20], true);
  assert.equal(m1[20][0], true);
});

test('proof selections stay unique, bounded and reversible for every short action trace', () => {
  for (let limit = 1; limit <= 3; limit++) {
    for (let code = 0; code < 3 ** 6; code++) {
      let selected: string[] = [];
      for (let step = 0; step < 6; step++) {
        const id = String(Math.floor(code / 3 ** step) % 3);
        const before = selected.slice();
        const { nextSelected, limitReached } = toggleProofingSelection(selected, id, limit);
        assert.deepEqual(selected, before);
        assert.equal(limitReached, before.length === limit && !before.includes(id));
        assert.ok(nextSelected.length <= limit);
        assert.equal(new Set(nextSelected).size, nextSelected.length);
        assert.equal(nextSelected.includes(id), !before.includes(id) && !limitReached);
        selected = nextSelected;
      }
    }
  }
});

test('discounts and payments cannot produce a negative quote or balance', () => {
  const amounts = [-1, 0, 1, 100, 999];
  for (const qty of amounts) for (const unitPriceInr of amounts) for (const discountInr of amounts)
    for (const paidInr of amounts) for (const taxPercent of [0, 5, 18]) {
      const x = computeQuotationTotals({ items: [{ id: 'a', description: '', qty, unitPriceInr }],
        discountInr, paidInr, taxPercent });
      assert.ok(x.discount >= 0 && x.discount <= x.subtotal);
      assert.equal(x.grandTotal, x.subtotal - x.discount + x.taxAmount);
      assert.ok(x.balanceDue >= 0 && x.balanceDue <= x.grandTotal);
    }
});
