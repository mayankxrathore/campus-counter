const test = require('node:test');
const assert = require('node:assert/strict');
const sell = require('./domain');
function shop() {
  return {items:[{id:'a',title:'Notebook',price:6500,units:18},{id:'b',title:'Pen',price:1000,units:32}], sales:[]};
}
test('multi-item bill updates stock and preserves the original price', () => {
  const state = shop();
  assert.equal(sell(state,{a:1,b:2},'2026-11-29'),1);
  assert.deepEqual(state.items.map(i => i.units),[17,30]);
  state.items[0].price = 9000;
  assert.equal(state.sales[0].lines[0].price,6500);
  assert.equal(state.sales[0].total,8500);
});
test('invalid bills leave inventory and receipts intact', () => {
  for (const cart of [{},{a:1,b:33},{a:-1},{a:1.5},{missing:1}]) {
    const state = shop();
    assert.throws(() => sell(state,cart,'2026-11-29'));
    assert.deepEqual(state,shop());
  }
});
