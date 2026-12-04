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
  for (const s of document.querySelectorAll('main section')) {
    const entering = s.hidden && s.id === id;
    s.hidden = s.id !== id;
    s.classList.toggle('section-enter', entering);
  }
  for (const b of document.querySelectorAll('[data-page]')) b.setAttribute('aria-pressed', b.dataset.page === id);
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let messageTimer;
function announce(text, error = false) {
  clearTimeout(messageTimer);
  $('message').dataset.kind = error ? 'error' : 'info';
  $('message').textContent = text;
  if (text && !error) messageTimer = setTimeout(() => { $('message').textContent = ''; }, 3600);
}
function empty(id, message) {
  const p = document.createElement('p');
  p.className = 'empty-state'; p.textContent = message; $(id).append(p);
}
function markStock(container, units) {
  if (units > 5) return;
  const flag = document.createElement('span');
  flag.className = 'stock-flag';
  flag.textContent = units ? 'Low stock' : 'Sold out';
  $(container).lastElementChild.querySelector('small').append(flag);
}
function cartButton(action, symbol, item, callback, disabled = false) {
  const b = button(symbol, callback, disabled);
  b.dataset.cartAction = action;
  b.dataset.item = item.id;
  b.setAttribute('aria-label', action === 'add' ? 'Add ' + item.title :
    action === 'more' ? 'Add one ' + item.title : 'Remove one ' + item.title);
  if (action !== 'add') b.classList.add('qty');
  return b;
}
// Capture before the cart redraws, so the tap effect survives replacement of the button.
document.addEventListener('click', event => {
  const b = event.target.closest('button:not(:disabled)');
  if (!b || !event.detail || reducedMotion.matches) return;
  const ring = document.createElement('span');
  ring.className = 'tap-ring'; ring.setAttribute('aria-hidden', 'true');
  ring.style.left = event.clientX + 'px'; ring.style.top = event.clientY + 'px';
  document.body.append(ring);
  setTimeout(() => ring.remove(), 480);
}, true);
function render() {
  const active = document.activeElement;
  let unitsInCart = 0, productsShown = 0;
  const query = $('search').value.trim().toLowerCase();
  for (const id of ['shelf','cart','inventory','sales','receipt']) $(id).replaceChildren();
  let total = 0;
  for (const item of state.items) {
    const {id,title,price,units} = item, count = cart[id] || 0;
    const stock = units + ' in stock';
    const add = () => { if (count >= units) return; cart[id] = count + 1; render(); };
    if (title.toLowerCase().includes(query)) {
      row('shelf', title, money(price) + ' · ' + stock, cartButton('add', 'Add', item, add, count >= units));
      markStock('shelf', units);
      productsShown++;
    }
    if (count) {
      unitsInCart += count;
      total += price * count;
      row('cart',title,money(price * count),cartButton('less','−',item,() => {
        if (--cart[id] === 0) delete cart[id];
        render();
      }),document.createTextNode(String(count)),cartButton('more','+',item,add,count >= units));
    }
    row('inventory',title,stock + ' · ' + money(price),button('Edit',() => {
      editing = {...item}; const f = $('product').elements;
      f.title.value = title; f.price.value = price / 100; f.units.value = units;
      $('formTitle').textContent = 'Edit item'; f.title.focus();
    }));
    markStock('inventory', units);
  }
  if (!productsShown) empty('shelf', 'No matching items.');
  if (!unitsInCart) empty('cart', 'Add something from the shelf to start a bill.');
  $('shelf-count').textContent = productsShown + (productsShown === 1 ? ' product' : ' products');
  $('cart-count').textContent = unitsInCart + (unitsInCart === 1 ? ' item' : ' items');
  const low = state.items.filter(item => item.units <= 5).length;
  $('stock-count').textContent = low ? low + ' need restocking' : 'Stock levels look good';
  $('sales-count').textContent = state.sales.length + (state.sales.length === 1 ? ' sale' : ' sales');
  const totalText = money(total);
  const totalEl = $('total');
  if (totalEl.textContent !== totalText) {
    if (totalEl.textContent && !reducedMotion.matches) {
      totalEl.classList.remove('total-pulse');
      void totalEl.offsetWidth;
      totalEl.classList.add('total-pulse');
    }
    totalEl.textContent = totalText;
  }
  $('checkout').disabled = !unitsInCart || busy || !db;
  const activeReceipt = state.sales.some(s => s.number === selected) ? selected : state.sales[0]?.number;
  for (const sale of state.sales) {
    const view = button('View', () => { selected = sale.number; render(); });
    view.setAttribute('aria-label', 'View receipt #' + sale.number);
    view.setAttribute('aria-pressed', String(sale.number === activeReceipt));
    view.dataset.receipt = sale.number;
    view.classList.toggle('active-receipt', sale.number === activeReceipt);
    row('sales','Receipt #' + sale.number,new Date(sale.date).toLocaleString() + ' · ' + money(sale.total),view);
  }
  if (!state.sales.length) empty('sales', 'Completed sales appear here.');
  const sale = state.sales.find(s => s.number === selected) || state.sales[0];
  if (sale) {
    row('receipt','Campus Counter · #' + sale.number,new Date(sale.date).toLocaleString());
    for (const l of sale.lines) row('receipt',l.title,l.quantity + ' × ' + money(l.price),document.createTextNode(money(l.quantity*l.price)));
    row('receipt','Total',money(sale.total),button('Print',() => window.print()));
  } else empty('receipt', 'No receipt selected.');
  if (active?.dataset.cartAction) {
    const controls = Array.from(document.querySelectorAll('button[data-cart-action]:not(:disabled)'))
      .filter(b => b.dataset.item === active.dataset.item && !b.closest('[hidden]'));
    const next = controls.find(b => b.dataset.cartAction === active.dataset.cartAction) || controls[0];
    if (next) next.focus({preventScroll: true});
  } else if (active?.dataset.receipt) {
    Array.from($('sales').querySelectorAll('button'))
      .find(b => b.dataset.receipt === active.dataset.receipt)?.focus({preventScroll: true});
  }
}
// Read the latest stock and write the entire sale within one transaction.
function change(update, done) {
  if (busy || !db) return;
  busy = true; announce('');
  const tx = db.transaction('shop','readwrite'), store = tx.objectStore('shop'), read = store.get('state');
  let next, failure;
  read.onsuccess = () => {
    next = read.result || structuredClone(initial);
    try { update(next); store.put(next,'state'); }
    catch (error) { failure = error.message; tx.abort(); }
  };
  tx.oncomplete = () => { state = next; busy = false; done(); render(); };
  tx.onabort = () => {
    busy = false;
    if (read.readyState === 'done' && !read.error && read.result) state = read.result;
    announce(failure || 'Could not save this change.', true); render();
  };
}
function clearForm() { editing = null; $('product').reset(); $('formTitle').textContent = 'Add an item'; }
$('cancel').onclick = clearForm;
$('product').onsubmit = event => {
  event.preventDefault();
  const f = event.target.elements, title = f.title.value.trim();
  if (!title) { announce('Enter an item name.', true); return; }
  const values = {title, price:Math.round(Number(f.price.value)*100), units:Number(f.units.value)};
  change(next => {
    if (next.items.some(i => i.id !== editing?.id && i.title.toLowerCase() === title.toLowerCase())) throw Error('That item already exists.');
    if (editing) {
      const item = next.items.find(i => i.id === editing.id);
      if (JSON.stringify(item) !== JSON.stringify(editing)) throw Error('Item changed. Select Edit again to use the latest stock.');
      Object.assign(item,values);
    } else next.items.push({id:crypto.randomUUID(), ...values});
  },() => { clearForm(); announce('Inventory saved.'); });
};
$('checkout').onclick = () => change(next => { selected = sell(next,cart,new Date().toISOString()); },
  () => {
    cart = {}; page('history');
    announce('Sale complete. Receipt #' + selected + ' is ready.');
    $('history-title').setAttribute('tabindex', '-1');
    $('history-title').focus();
  });
$('search').oninput = render;
document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => { announce(''); page(b.dataset.page); });
page('counter');
render();
const request = indexedDB.open('campus-counter',1);
request.onupgradeneeded = () => request.result.createObjectStore('shop');
request.onsuccess = () => { db = request.result; change(() => {},() => {}); };
request.onerror = () => { announce('Browser storage is unavailable. Enable site storage and reload.', true); };
