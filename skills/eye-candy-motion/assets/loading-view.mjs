import { loadingDays, pickupPlans } from './loading-days.mjs';

const plan = document.querySelector('#pickup-plan');
const day = document.querySelector('#pickup-day');
const stage = document.querySelector('#loading-rack');
const period = document.querySelector('#rack-period');
const selected = document.querySelector('#rack-day');
const ns = 'http://www.w3.org/2000/svg';

function drawRack(occupied, capacity) {
  const slots = document.createDocumentFragment();
  const columns = Math.min(8, capacity);
  const tiers = Math.ceil(capacity / columns);
  const top = 150 - (tiers - 1) * 26 - 5;
  function path(d, style) {
    const shape = document.createElementNS(ns, 'path');
    shape.setAttribute('d', d);
    shape.setAttribute('class', style);
    slots.append(shape);
  }
  for (let tier = 0; tier < tiers; tier++) {
    const y = 173 - tier * 26;
    path(`M7 ${y}H284`, 'shelf');
  }
  path(`M7 ${top + 1}V174M284 ${top + 1}V174`, 'upright');
  for (let n = 0; n < capacity; n++) {
    const crate = document.createElementNS(ns, 'rect');
    const x = 12 + n % columns * 34;
    const y = 150 - Math.floor(n / columns) * 26;
    for (const [key, value] of Object.entries({x, y, width:30, height:21, rx:2})) {
      crate.setAttribute(key, value);
    }
    crate.setAttribute('class', n < occupied ? 'occupied' : 'empty');
    slots.append(crate);
    if (n < occupied) {
      path(`M${x} ${y+4}l4 -4h26l-4 4z`, 'lid');
      path(`M${x+26} ${y+4}l4 -4v17l-4 4z`, 'side');
      path(`M${x+11} ${y+4}l4 -4h5l-4 4v5h-5z`, 'tape');
    }
  }
  stage.setAttribute('viewBox', `0 ${top} 290 ${175 - top}`);
  stage.replaceChildren(slots);
}

function render() {
  const current = pickupPlans[plan.value];
  const rows = loadingDays(current);
  const row = rows[Number(day.value) - 1];
  const end = rows.at(-1);
  drawRack(row.stock, current.rackCapacity);
  stage.setAttribute('aria-label', `Closing rack stock: ${row.stock} of ${current.rackCapacity} crate positions occupied.`);
  day.setAttribute('aria-valuetext', `Day ${row.day} of 14`);
  document.querySelector('#rack-date').textContent = `Day ${row.day} of 14`;
  document.querySelector('#rack-count').textContent = `${row.stock} / ${current.rackCapacity}`;
  selected.textContent = `Opened with ${row.opening}. Four crates arrived. ${row.stored} fit, ${row.outside} needed other storage, and the truck collected ${row.shipped}.`;
  period.textContent = `14 days · 56 produced · ${end.totalShipped} shipped · ${end.stock} in rack · ${end.totalOutside} needed other storage.`;
}
plan.addEventListener('change', render);
day.addEventListener('input', render);
const panel = document.querySelector('#transfer-stock');
if (location.hash === '#transfer-stock') panel.open = true;
window.addEventListener('hashchange', () => {
  if (location.hash === '#transfer-stock') panel.open = true;
});
render();
