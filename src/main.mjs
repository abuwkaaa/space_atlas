import { bodies, planets, sun, blackHole } from './data.mjs';
import { Observatory } from './scene.mjs';

const $ = (id) => document.getElementById(id);
const nav = $('object-nav');
const labels = $('labels');
const canvas = $('space');
const sidebar = $('sidebar');
const navButtons = new Map();
const labelElements = new Map();
let selected = 'overview';
let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let showLabels = true;
let view;

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#i-' + name);
  svg.append(use);
  return svg;
}

function addSection(title, count) {
  const section = document.createElement('div');
  section.className = 'nav-section';
  const name = document.createElement('span');
  const number = document.createElement('span');
  name.textContent = title;
  number.textContent = count;
  section.append(name, number);
  nav.append(section);
}

function addNav(id, name) {
  const button = document.createElement('button');
  button.className = 'object-button';
  button.type = 'button';
  const thumb = document.createElement('span');
  thumb.className = 'object-thumb ' + id;
  thumb.setAttribute('aria-hidden', 'true');
  if (id === 'overview') thumb.append(icon('orbit'));
  const title = document.createElement('span');
  title.textContent = name;
  button.append(thumb, title);
  button.addEventListener('click', () => selectBody(id));
  nav.append(button);
  navButtons.set(id, button);
}

addNav('overview', 'System overview');
addSection('Solar system', '09');
addNav(sun.id, sun.name);
for (const planet of planets) addNav(planet.id, planet.name);
addSection('Deep space', '01');
addNav(blackHole.id, blackHole.name);

for (const body of [sun, ...planets]) {
  const label = document.createElement('span');
  label.className = 'body-label';
  label.style.setProperty('--body-color', body.color);
  label.textContent = body.name;
  labels.append(label);
  labelElements.set(body.id, label);
}

function setBrowserOpen(open) {
  sidebar.classList.toggle('open', open);
  $('browse-toggle').setAttribute('aria-expanded', String(open));
}

function formatOrbit(days) {
  if (days < 1000) return Number(days.toFixed(1)).toLocaleString('en-US') + ' days';
  return (days / 365.2).toFixed(1) + ' years';
}

function statsFor(id) {
  if (id === 'overview') return [['Planets', '8'], ['Scale', 'Illustrative']];
  if (id === 'black-hole') return [['Model mass', '10 M☉'], ['Placement', 'Fictional']];
  const body = bodies.find((item) => item.id === id);
  if (id === 'sun') return [['Type', 'G-type star'], ['Diameter', '1.39M km']];
  return [['From Sun', body.au.toFixed(2) + ' AU'], ['Orbit', formatOrbit(body.days)], ['Diameter', body.diameter.toLocaleString('en-US') + ' km']];
}

function selectBody(id) {
  if (!navButtons.has(id)) return;
  selected = id;
  if (view) view.focus(id);
  for (const [key, button] of navButtons) {
    if (key === id) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  const body = bodies.find((item) => item.id === id);
  const number = id === 'overview' ? '01' : String(bodies.findIndex((item) => item.id === id) + 1).padStart(2, '0');
  $('view-kicker').textContent = id === 'overview' ? '01 / ORBITAL MAP' : id === 'black-hole' ? '10 / DEEP SPACE' : number + ' / OBJECT VIEW';
  $('view-title').textContent = body ? body.name : 'Solar System';
  $('view-subtitle').textContent = body ? body.kind : 'A live view of our planetary neighborhood';
  $('inspector-kicker').textContent = id === 'overview' ? 'MISSION BRIEF' : 'FIELD NOTES';
  $('inspector-mark').textContent = number;
  $('inspector-title').textContent = body ? body.name : 'System overview';
  $('inspector-description').textContent = body ? body.description : 'Follow eight planets around the Sun. Select any object to fly in for a closer look.';
  $('action-text').textContent = id === 'overview' ? 'Visit black hole' : 'Return to overview';
  const stats = $('inspector-stats');
  stats.replaceChildren();
  for (const [key, value] of statsFor(id)) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = key;
    detail.textContent = value;
    row.append(term, detail);
    stats.append(row);
  }
  setBrowserOpen(false);
}

function updatePlaying() {
  $('play-icon').setAttribute('href', playing ? '#i-pause' : '#i-play');
  $('play-toggle').setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
  $('live-text').textContent = playing ? 'Simulation live' : 'Simulation paused';
  $('live-badge').classList.toggle('paused', !playing);
}

$('play-toggle').addEventListener('click', () => { playing = !playing; updatePlaying(); });
$('orbits-toggle').addEventListener('click', () => {
  const next = $('orbits-toggle').getAttribute('aria-pressed') !== 'true';
  $('orbits-toggle').setAttribute('aria-pressed', String(next));
  if (view) view.setOrbits(next);
});
$('labels-toggle').addEventListener('click', () => {
  showLabels = !showLabels;
  $('labels-toggle').setAttribute('aria-pressed', String(showLabels));
});
$('home-view').addEventListener('click', () => selectBody('overview'));
$('inspector-action').addEventListener('click', () => selectBody(selected === 'overview' ? 'black-hole' : 'overview'));
$('browse-toggle').addEventListener('click', () => setBrowserOpen(!sidebar.classList.contains('open')));
$('browse-close').addEventListener('click', () => setBrowserOpen(false));
$('help-open').addEventListener('click', () => $('help-dialog').showModal());
$('help-close').addEventListener('click', () => $('help-dialog').close());
$('help-dialog').addEventListener('click', (event) => {
  if (event.target === $('help-dialog')) {
    const r = $('help-dialog').getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) $('help-dialog').close();
  }
});
$('search').addEventListener('input', () => {
  const query = $('search').value.trim().toLowerCase();
  let matches = 0;
  for (const [id, button] of navButtons) {
    const match = button.textContent.toLowerCase().includes(query);
    button.hidden = !match;
    if (match) matches++;
  }
  for (const section of nav.querySelectorAll('.nav-section')) section.hidden = Boolean(query);
  $('no-results').hidden = matches !== 0;
});

selectBody('overview');
updatePlaying();
try {
  view = new Observatory(canvas);
  view.focus('overview');
} catch (error) {
  console.error(error);
  $('error-panel').hidden = false;
}

window.addEventListener('resize', () => { if (view) view.resize(); });
window.addEventListener('keydown', (event) => {
  if ($('help-dialog').open || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Escape') setBrowserOpen(false);
  if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(document.activeElement.tagName)) return;
  if (event.key === '/') {
    event.preventDefault();
    if (window.innerWidth <= 860) setBrowserOpen(true);
    $('search').focus();
  } else if (event.code === 'Space') {
    event.preventDefault(); playing = !playing; updatePlaying();
  } else if (event.key === 'Home') {
    event.preventDefault(); selectBody('overview');
  } else if (view && (event.key === '+' || event.key === '=')) {
    event.preventDefault(); view.zoom(0.8);
  } else if (view && event.key === '-') {
    event.preventDefault(); view.zoom(1.25);
  }
});

const pointers = new Map();
let moved = false;
let pinchDistance = 0;
canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 && event.pointerType === 'mouse') return;
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  moved = pointers.size > 1;
  canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove', (event) => {
  const previous = pointers.get(event.pointerId);
  if (!previous || !view) return;
  const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
  if (Math.abs(dx) + Math.abs(dy) > 1) moved = true;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDistance && distance) view.zoom(pinchDistance / distance);
    pinchDistance = distance;
  } else if (pointers.size === 1) view.orbit(dx, dy);
});
function releasePointer(event) {
  if (!pointers.has(event.pointerId)) return;
  const wasClick = !moved && pointers.size === 1 && event.type === 'pointerup';
  pointers.delete(event.pointerId);
  pinchDistance = 0;
  if (!pointers.size) canvas.classList.remove('dragging');
  if (wasClick && view) {
    const id = view.pick(event.clientX, event.clientY);
    if (id) selectBody(id);
  }
}
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (view) view.zoom(Math.exp(Math.max(-120, Math.min(120, event.deltaY)) * .0025));
}, { passive: false });

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function updateLabels() {
  const visible = Boolean(view && showLabels && selected === 'overview');
  if (!visible) {
    for (const element of labelElements.values()) element.style.visibility = 'hidden';
    return;
  }
  const occupied = ['.topbar', '.sidebar', '.view-heading', '.inspector', '.dock'].map((selector) => {
    const el = document.querySelector(selector);
    return el.getBoundingClientRect();
  }).filter((rect) => rect.width && rect.height);
  const focal = view.height / (2 * Math.tan(43 * Math.PI / 360));
  for (const body of [sun, ...planets]) {
    const label = labelElements.get(body.id);
    const point = view.project(body.id);
    label.style.visibility = 'hidden';
    if (!point) continue;
    const radius = body.radius / view.distance * focal;
    const width = label.offsetWidth, height = label.offsetHeight;
    const gap = Math.max(7, radius + 5);
    const candidates = [
      [point.x + gap, point.y - height / 2],
      [point.x - gap - width, point.y - height / 2],
      [point.x - width / 2, point.y - gap - height],
      [point.x - width / 2, point.y + gap]
    ];
    for (const [left, top] of candidates) {
      const rect = { left, top, right: left + width, bottom: top + height };
      if (left < 5 || top < 70 || rect.right > view.width - 5 || rect.bottom > view.height - 5) continue;
      if (occupied.some((item) => overlaps(rect, item))) continue;
      label.style.transform = 'translate(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px)';
      label.style.visibility = 'visible';
      occupied.push(rect);
      break;
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (view) {
    view.render(dt, playing, Number($('speed').value));
    updateLabels();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
