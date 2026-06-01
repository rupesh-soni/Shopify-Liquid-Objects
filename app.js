/* app.js — Shopify Liquid Objects Reference */

let DATA = [];       // full objects array from JSON
let SCOPES = [];     // scope definitions from JSON

let activeScope = 'all';
let openCardName = null;

// ── Bootstrap ──────────────────────────────────────────────
async function init() {
  try {
    const res = await fetch('objects.json');
    const json = await res.json();
    DATA = json.objects;
    SCOPES = json.scopes;
  } catch (err) {
    console.error('Failed to load objects.json:', err);
    document.getElementById('cards-col').innerHTML =
      '<p class="no-results">⚠ Could not load objects.json</p>';
    return;
  }

  buildNavSidebar();
  renderCards();
  renderDetail();
}

// ── Nav sidebar ────────────────────────────────────────────
function buildNavSidebar() {
  const nav = document.getElementById('nav-sidebar');

  const allBtn = makeNavBtn('All objects', 'all', true);
  nav.appendChild(labelEl('Filter by template'));
  nav.appendChild(allBtn);

  SCOPES.forEach(s => {
    nav.appendChild(makeNavBtn(s.label, s.id, false));
  });
}

function makeNavBtn(label, id, isActive) {
  const btn = document.createElement('button');
  btn.className = 'sidebar-btn' + (isActive ? ' active' : '');
  btn.innerHTML = `<span class="sidebar-dot"></span>${label}`;
  btn.addEventListener('click', () => setScope(id, btn));
  return btn;
}

function labelEl(text) {
  const d = document.createElement('div');
  d.className = 'sidebar-label';
  d.textContent = text;
  return d;
}

function setScope(id, btn) {
  activeScope = id;
  openCardName = null;
  document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderCards();
  renderDetail();
}

// ── Cards ──────────────────────────────────────────────────
function getFiltered() {
  const q = document.getElementById('search').value.toLowerCase().trim();
  return DATA.filter(obj => {
    const scopeMatch = activeScope === 'all' || obj.scope.includes(activeScope);
    if (!scopeMatch) return false;
    if (!q) return true;
    if (obj.name.includes(q) || obj.desc.toLowerCase().includes(q)) return true;
    return obj.props.some(p => p[0].toLowerCase().includes(q) || p[1].toLowerCase().includes(q));
  });
}

function renderCards() {
  const col = document.getElementById('cards-col');
  const filtered = getFiltered();

  document.getElementById('stats-badge').textContent =
    `${filtered.length} object${filtered.length !== 1 ? 's' : ''}`;

  if (!filtered.length) {
    col.innerHTML = '<p class="no-results">No objects match your search.</p>';
    return;
  }

  const templates = filtered.filter(o => o.tag === 'template');
  const globals   = filtered.filter(o => o.tag === 'global');

  col.innerHTML = '';
  if (templates.length) col.appendChild(buildSection('Template-specific objects', templates));
  if (globals.length)   col.appendChild(buildSection('Global / generic objects', globals));
}

function buildSection(title, objs) {
  const wrap = document.createElement('div');

  const heading = document.createElement('div');
  heading.className = 'section-heading';
  heading.innerHTML = `
    <h2>${title}</h2>
    <div class="section-line"></div>
    <span class="section-count">${objs.length}</span>`;
  wrap.appendChild(heading);

  const grid = document.createElement('div');
  grid.className = 'obj-grid';

  objs.forEach(obj => {
    const card = document.createElement('div');
    card.className = 'obj-card' + (openCardName === obj.name ? ' is-open' : '');
    card.id = 'card-' + obj.name;
    card.innerHTML = `
      <div class="obj-card-name">
        <span class="braces">{{ </span><span class="name">${obj.name}</span><span class="braces"> }}</span>
      </div>
      <div class="obj-card-desc">${obj.desc}</div>
      <span class="obj-card-tag ${obj.tag === 'global' ? 'tag-global' : 'tag-template'}">
        ${obj.tag === 'global' ? 'global' : obj.scope.join(', ')}
      </span>`;
    card.addEventListener('click', () => toggleDetail(obj.name));
    grid.appendChild(card);
  });

  wrap.appendChild(grid);
  return wrap;
}

// ── Detail panel ───────────────────────────────────────────
function renderDetail() {
  const col = document.getElementById('detail-col');

  if (!openCardName) {
    col.innerHTML = `
      <div class="detail-empty">
        <div class="detail-empty-icon">{ }</div>
        <p>Click any object card to inspect its properties</p>
      </div>`;
    return;
  }

  const obj = DATA.find(o => o.name === openCardName);
  if (!obj) return;

  const rows = obj.props
    .map(p => `<tr><td>${p[0]}</td><td>${p[1]}</td></tr>`)
    .join('');

  col.innerHTML = `
    <div class="detail-content">
      <div class="detail-header">
        <div>
          <div class="detail-name">{{ ${obj.name} }}</div>
          <div class="detail-desc">${obj.desc}</div>
          <div class="detail-meta">
            <span class="obj-card-tag ${obj.tag === 'global' ? 'tag-global' : 'tag-template'}">
              ${obj.tag === 'global' ? 'global' : obj.scope.join(', ')}
            </span>
            <span class="detail-prop-count">${obj.props.length} properties</span>
          </div>
        </div>
        <button class="detail-close" id="detail-close-btn" title="Close">✕</button>
      </div>
      <table class="prop-table">
        <thead><tr><th>Property</th><th>Description</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;

  document.getElementById('detail-close-btn')
    .addEventListener('click', e => {
      e.stopPropagation();
      openCardName = null;
      renderCards();
      renderDetail();
    });

  col.scrollTop = 0;
}

function toggleDetail(name) {
  openCardName = openCardName === name ? null : name;
  renderCards();
  renderDetail();
}

// ── Search (debounced) ─────────────────────────────────────
let searchTimer = null;
document.getElementById('search').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    openCardName = null;
    renderCards();
    renderDetail();
  }, 120);
});

// ── Start ──────────────────────────────────────────────────
init();
