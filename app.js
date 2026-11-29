'use strict';
const $ = id => document.getElementById(id);
const money = paise => (paise / 100).toLocaleString('en-IN', {style:'currency', currency:'INR'});
const initial = {sales:[], items:[
  ['Practical notebook',6500,18], ['Blue gel pen',1000,32], ['Graph paper pack',2000,4],
  ['Lab file',4500,12], ['Pencil set',3000,7], ['A4 project sheets',2500,5]
].map(([title,price,units], i) => ({id:String(i+1), title, price, units}))};
let state = initial, cart = {}, selected = null, editing = null, db, busy = false;
function button(label, action, disabled = false) {
  const b = document.createElement('button');
  b.textContent = label; b.onclick = action; b.disabled = disabled; return b;
}
function row(parent, title, note, ...controls) {
  const r = document.createElement('div'), info = document.createElement('div');
  const name = document.createElement('strong'), small = document.createElement('small');
  r.className = 'row'; name.textContent = title; small.textContent = note;
  info.append(name, small); r.append(info, ...controls); $(parent).append(r);
}
function page(id) {
  for (const s of document.querySelectorAll('main section')) s.hidden = s.id !== id;
  for (const b of document.querySelectorAll('[data-page]')) b.setAttribute('aria-pressed', b.dataset.page === id);
}
function render() {
  for (const id of ['shelf','cart','inventory','sales','receipt']) $(id).replaceChildren();
  let total = 0;
  for (const item of state.items) {
    const {id,title,price,units} = item, count = cart[id] || 0;
    const stock = units === 0 ? 'Sold out' : units <= 5 ? units + ' left · Low stock' : units + ' in stock';
    const add = () => { cart[id] = count + 1; render(); };
    if (title.toLowerCase().includes($('search').value.trim().toLowerCase()))
      row('shelf', title, money(price) + ' · ' + stock, button('Add',add,count >= units));
    if (count) {
      total += price * count;
      row('cart',title,money(price * count),button('−',() => { if (--cart[id] === 0) delete cart[id]; render(); }),
        document.createTextNode(String(count)),button('+',add,count >= units));
    }
    row('inventory',title,stock + ' · ' + money(price),button('Edit',() => {
      editing = {...item}; const f = $('product').elements;
      f.title.value = title; f.price.value = price / 100; f.units.value = units;
      $('formTitle').textContent = 'Edit item'; f.title.focus();
    }));
  }
  if (!$('shelf').children.length) $('shelf').textContent = 'No matching items.';
  if (!total) $('cart').textContent = 'Choose an item from the shelf.';
  $('total').textContent = money(total); $('checkout').disabled = !total || busy;
  for (const sale of state.sales) row('sales','Receipt #' + sale.number,new Date(sale.date).toLocaleString() + ' · ' + money(sale.total),
    button('View',() => { selected = sale.number; render(); }));
  if (!state.sales.length) $('sales').textContent = 'Completed sales appear here.';
  const sale = state.sales.find(s => s.number === selected) || state.sales[0];
  if (sale) {
    row('receipt','Campus Counter · #' + sale.number,new Date(sale.date).toLocaleString());
    for (const l of sale.lines) row('receipt',l.title,l.quantity + ' × ' + money(l.price),document.createTextNode(money(l.quantity*l.price)));
    row('receipt','Total',money(sale.total),button('Print',() => window.print()));
  } else $('receipt').textContent = 'No receipt selected.';
}
// Read the latest stock and write the entire sale within one transaction.
function change(update, done) {
  if (busy || !db) return;
  busy = true; $('message').textContent = '';
  const tx = db.transaction('shop','readwrite'), store = tx.objectStore('shop'), read = store.get('state');
  let next, failure;
  read.onsuccess = () => {
    next = read.result || structuredClone(initial);
    try { update(next); store.put(next,'state'); }
    catch (error) { failure = error.message; tx.abort(); }
  };
  tx.oncomplete = () => { state = next; busy = false; done(); render(); };
  tx.onabort = () => { busy = false; if (read.result) state = read.result;
    $('message').textContent = failure || 'Could not save this change.'; render(); };
}
function clearForm() { editing = null; $('product').reset(); $('formTitle').textContent = 'Add an item'; }
$('cancel').onclick = clearForm;
$('product').onsubmit = event => {
  event.preventDefault();
  const f = event.target.elements, title = f.title.value.trim();
  if (!title) { $('message').textContent = 'Enter an item name.'; return; }
  const values = {title, price:Math.round(Number(f.price.value)*100), units:Number(f.units.value)};
  change(next => {
    if (next.items.some(i => i.id !== editing?.id && i.title.toLowerCase() === title.toLowerCase())) throw Error('That item already exists.');
    if (editing) {
      const item = next.items.find(i => i.id === editing.id);
      if (JSON.stringify(item) !== JSON.stringify(editing)) throw Error('Item changed. Select Edit again to use the latest stock.');
      Object.assign(item,values);
    } else next.items.push({id:crypto.randomUUID(), ...values});
  },() => { clearForm(); $('message').textContent = 'Inventory saved.'; });
};
$('checkout').onclick = () => change(next => { selected = sell(next,cart,new Date().toISOString()); },
  () => { cart = {}; page('history'); });
$('search').oninput = render;
document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => { $('message').textContent = ''; page(b.dataset.page); });
page('counter');
const request = indexedDB.open('campus-counter',1);
request.onupgradeneeded = () => request.result.createObjectStore('shop');
request.onsuccess = () => { db = request.result; change(() => {},() => {}); };
request.onerror = () => { $('message').textContent = 'Browser storage is unavailable. Enable site storage and reload.'; };
