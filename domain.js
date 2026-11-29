// Prices are stored as whole paise so receipt totals remain exact.
function sell(state, cart, date) {
  const lines = Object.entries(cart).map(([id, quantity]) => {
    const item = state.items.find(item => item.id === id);
    if (!item || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > item.units)
      throw Error('Stock changed. Check the quantities on your bill.');
    return {id, title: item.title, price: item.price, quantity};
  });
  if (!lines.length) throw Error('Add an item to the bill first.');
  for (const line of lines) state.items.find(item => item.id === line.id).units -= line.quantity;
  const sale = {number: state.sales.length + 1, date, lines,
    total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0)};
  state.sales.unshift(sale);
  return sale.number;
}
if (typeof module !== 'undefined') module.exports = sell;
