// ----------------------------------------
// Theme
// ----------------------------------------
(function () {
  const t = localStorage.getItem('theme');
  if (t) document.documentElement.setAttribute('data-theme', t);
})();

function getCurrentTheme() {
  const s = localStorage.getItem('theme');
  if (s) return s;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀' : '☾';
}

function initThemeToggle() {
  applyTheme(getCurrentTheme());
  const btn = document.getElementById('themeToggle');
  if (btn) btn.onclick = () => applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark');
}

// ----------------------------------------
// Toast
// ----------------------------------------
const toastEl = document.getElementById('toast');

function toast(msg, ok = true) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.className = ok ? 'toast ok' : 'toast bad';
  toastEl.hidden = false;
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => { toastEl.hidden = true; }, 3000);
}

// ----------------------------------------
// API
// ----------------------------------------
async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const detail = data?.detail ?? res.statusText;
    throw new Error(Array.isArray(detail) ? detail.map(e => e.msg).join('; ') : String(detail));
  }
  return data;
}

// ----------------------------------------
// Formatters
// ----------------------------------------
function fmt(x) {
  if (x === null || x === undefined) return '—';
  if (typeof x === 'number') return Number.isInteger(x) ? String(x) : x.toFixed(2);
  return String(x);
}

function fmtCurrency(x) {
  if (x === null || x === undefined) return '—';
  return '$' + Number(x).toFixed(2);
}

function fmtPct(x) {
  if (x === null || x === undefined) return '—';
  return (Number(x) * 100).toFixed(1) + '%';
}

function fmtPctDirect(x) {
  if (x === null || x === undefined) return '—';
  return Number(x).toFixed(1) + '%';
}

// ----------------------------------------
// Pills
// ----------------------------------------
const STATUS_PILL = {
  breeder:   'pill pill-breeder',
  growout:   'pill pill-growout',
  sold:      'pill pill-sold',
  harvested: 'pill pill-harvested',
  deceased:  'pill pill-deceased',
  pending:   'pill pill-pending',
  successful:'pill pill-success',
  missed:    'pill pill-missed',
};

function pillHtml(value) {
  if (!value) return '—';
  const cls = STATUS_PILL[value] || 'pill pill-ink';
  return `<span class="${cls}">${value}</span>`;
}

// ----------------------------------------
// Modal
// ----------------------------------------
const modalBackdrop = document.getElementById('editModal');

function openModal() { if (modalBackdrop) modalBackdrop.classList.add('open'); }
function closeModal() { if (modalBackdrop) modalBackdrop.classList.remove('open'); }

if (modalBackdrop) {
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
}
document.getElementById('modalClose')?.addEventListener('click', closeModal);
document.getElementById('modalCancel')?.addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ----------------------------------------
// Paginator
// ----------------------------------------
function makePaginator(containerEl, rows, pageSize, renderFn) {
  let page = 0;
  let perPage = pageSize || 25;
  let currentRows = rows;

  function totalPages() { return Math.max(1, Math.ceil(currentRows.length / perPage)); }

  function render() {
    const start = page * perPage;
    const slice = currentRows.slice(start, start + perPage);
    renderFn(slice, start, currentRows.length);
    renderControls();
  }

  function renderControls() {
    let el = containerEl.querySelector('.paginator');
    if (!el) {
      el = document.createElement('div');
      el.className = 'paginator';
      containerEl.appendChild(el);
    }
    el.innerHTML = '';

    const total = totalPages();
    if (total <= 1 && currentRows.length <= 25) { el.style.display = 'none'; return; }
    el.style.display = 'flex';

    const prev = document.createElement('button');
    prev.className = 'paginator-btn';
    prev.textContent = '‹';
    prev.disabled = page === 0;
    prev.onclick = () => { page--; render(); };
    el.appendChild(prev);

    const range = pageRange(page, total);
    for (const p of range) {
      if (p === '…') {
        const sp = document.createElement('span');
        sp.className = 'paginator-info';
        sp.textContent = '…';
        el.appendChild(sp);
      } else {
        const btn = document.createElement('button');
        btn.className = 'paginator-btn' + (p === page ? ' active' : '');
        btn.textContent = String(p + 1);
        btn.onclick = () => { page = p; render(); };
        el.appendChild(btn);
      }
    }

    const next = document.createElement('button');
    next.className = 'paginator-btn';
    next.textContent = '›';
    next.disabled = page >= total - 1;
    next.onclick = () => { page++; render(); };
    el.appendChild(next);

    const info = document.createElement('span');
    info.className = 'paginator-info';
    const start = page * perPage + 1;
    const end = Math.min((page + 1) * perPage, currentRows.length);
    info.textContent = `${start}–${end} of ${currentRows.length}`;
    el.appendChild(info);

    const ppSel = document.createElement('select');
    ppSel.className = 'perpage-select';
    for (const n of [25, 50, 100]) {
      const opt = document.createElement('option');
      opt.value = n;
      opt.textContent = `${n}/page`;
      if (n === perPage) opt.selected = true;
      ppSel.appendChild(opt);
    }
    ppSel.onchange = () => { perPage = Number(ppSel.value); page = 0; render(); };
    el.appendChild(ppSel);
  }

  function pageRange(cur, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i);
    const pages = [];
    if (cur < 4) {
      for (let i = 0; i < Math.min(5, total); i++) pages.push(i);
      if (total > 6) pages.push('…');
      pages.push(total - 1);
    } else if (cur >= total - 4) {
      pages.push(0);
      if (total > 6) pages.push('…');
      for (let i = Math.max(total - 5, 1); i < total; i++) pages.push(i);
    } else {
      pages.push(0, '…', cur - 1, cur, cur + 1, '…', total - 1);
    }
    return pages;
  }

  return {
    update(newRows) {
      currentRows = newRows;
      page = 0;
      render();
    },
    render,
    getPage: () => page,
  };
}

// ----------------------------------------
// Shared helpers
// ----------------------------------------
function filterRows(rows, q, cols) {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return rows;
  return rows.filter(r => cols.some(c => String(r[c] ?? '').toLowerCase().includes(s)));
}

function populateSelect(selectEl, options, placeholder) {
  if (!selectEl) return;
  const current = selectEl.value;
  selectEl.innerHTML = '';
  const ph = document.createElement('option');
  ph.value = ''; ph.textContent = placeholder;
  selectEl.appendChild(ph);
  for (const o of options) {
    const opt = document.createElement('option');
    opt.value = o.id; opt.textContent = o.label;
    selectEl.appendChild(opt);
  }
  if (current && [...selectEl.options].some(o => o.value === current)) selectEl.value = current;
}

function populateSelectBySex(selectEl, animals, sex, placeholder) {
  if (!selectEl) return;
  const current = selectEl.value;
  selectEl.innerHTML = '';
  const ph = document.createElement('option');
  ph.value = ''; ph.textContent = placeholder;
  selectEl.appendChild(ph);
  const filtered = animals.filter(a => a.sex === sex).sort((a, b) => String(a.tattoo).localeCompare(String(b.tattoo)));
  for (const a of filtered) {
    const opt = document.createElement('option');
    opt.value = a.animal_id; opt.textContent = a.tattoo;
    selectEl.appendChild(opt);
  }
  if (current && [...selectEl.options].some(o => o.value === current)) selectEl.value = current;
}

function populateBreedingDropdowns(animals) {
  populateSelectBySex(document.getElementById('doeSelect'), animals, 'F', 'Select a doe…');
  populateSelectBySex(document.getElementById('buckSelect'), animals, 'M', 'Select a buck…');
}

// ----------------------------------------
// Simple table render (no paginator)
// ----------------------------------------
function renderSimpleTable(tableId, rows, cols, limit = null) {
  const tbody = document.querySelector(`#${tableId} tbody`);
  if (!tbody) return;
  tbody.innerHTML = '';
  const slice = limit ? rows.slice(0, limit) : rows;
  for (const r of slice) {
    const tr = document.createElement('tr');
    for (const c of cols) {
      const td = document.createElement('td');
      const v = r[c];
      td.textContent = (v === null || v === undefined) ? '—' : v;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

function setMetrics(m) {
  const el = (id) => document.getElementById(id);
  if (!el('m_total_litters')) return;
  el('m_total_litters').textContent = fmt(m.total_litters);
  el('m_avg_litter_size').textContent = m.average_litter_size == null ? '—' : Number(m.average_litter_size).toFixed(1);
  el('m_survival').textContent = m.kit_survival_rate == null ? '—' : fmtPct(m.kit_survival_rate);
  el('m_days_to_harvest').textContent = m.average_days_to_harvest == null ? '—' : Number(m.average_days_to_harvest).toFixed(0) + 'd';
  el('m_harvested').textContent = fmt(m.harvested_rabbits);
}

// ----------------------------------------
// Todo list renderer
// ----------------------------------------
function renderTodoList(listEl, items, emptyText) {
  if (!listEl) return;
  listEl.innerHTML = '';
  if (!items || !items.length) {
    const li = document.createElement('li');
    li.className = 'todo-empty';
    li.textContent = emptyText;
    listEl.appendChild(li);
    return;
  }
  for (const it of items) {
    const li = document.createElement('li');
    li.className = 'todo-item';
    const a = document.createElement('a');
    a.href = it.link || '#';
    a.textContent = it.label || JSON.stringify(it);
    li.appendChild(a);
    listEl.appendChild(li);
  }
}

// ----------------------------------------
// Dashboard
// ----------------------------------------
async function initDashboardTodo() {
  const kindSel  = document.getElementById('todo_kindling_window');
  const weanSel  = document.getElementById('todo_wean_age');
  const harvSel  = document.getElementById('todo_harvest_age');
  const applyBtn = document.getElementById('todoApplyBtn');

  const fetchAndRender = async () => {
    const kind = kindSel ? Number(kindSel.value) : 7;
    const wean = weanSel ? Number(weanSel.value) : 42;
    const harv = harvSel ? Number(harvSel.value) : 84;
    const todo = await api(`/dashboard/todo?kindling_window_days=${kind}&wean_age_days=${wean}&harvest_age_days=${harv}`);
    const k = todo.kindlings_due || [], w = todo.weanings_due || [], h = todo.harvest_ready || [];
    const kC = document.getElementById('todo_kindlings_count');
    const wC = document.getElementById('todo_weanings_count');
    const hC = document.getElementById('todo_harvest_count');
    if (kC) kC.textContent = k.length;
    if (wC) wC.textContent = w.length;
    if (hC) hC.textContent = h.length;
    renderTodoList(document.getElementById('todo_kindlings'), k, 'No kindlings due.');
    renderTodoList(document.getElementById('todo_weanings'), w, 'No weanings due.');
    renderTodoList(document.getElementById('todo_harvest'),  h, 'No harvest-ready growouts.');
    const asof = document.getElementById('todo_asof');
    if (asof) {
      const p = todo.params || {};
      asof.textContent = `As of ${todo.as_of} · kindling window ${p.kindling_window_days}d · wean at ${p.wean_age_days}d · harvest at ${p.harvest_age_days}d`;
    }
  };

  if (applyBtn) applyBtn.onclick = () => fetchAndRender().catch(e => toast(e.message, false));
  await fetchAndRender();
}

async function initDashboard() {
  const [m, animals, breedings, litters, harvests] = await Promise.all([
    api('/metrics'),
    api('/animals/'),
    api('/breedings/'),
    api('/litters/'),
    api('/harvests/'),
  ]);

  setMetrics(m);

  const tattooById = Object.fromEntries(animals.map(a => [a.animal_id, a.tattoo]));

  // Recent breedings table with tattoos
  {
    const tbody = document.querySelector('#breedingsTable tbody');
    if (tbody) {
      tbody.innerHTML = '';
      for (const b of breedings.slice(0, 8)) {
        const tr = document.createElement('tr');
        [b.breeding_id, tattooById[b.doe_id] ?? b.doe_id, tattooById[b.buck_id] ?? b.buck_id, b.bred_date, b.expected_kindling].forEach(v => {
          const td = document.createElement('td'); td.textContent = v ?? '—'; tr.appendChild(td);
        });
        const tdR = document.createElement('td');
        tdR.innerHTML = pillHtml(b.result);
        tr.appendChild(tdR);
        tbody.appendChild(tr);
      }
    }
  }

  // Recent litters
  renderSimpleTable('littersTable', litters, ['litter_id', 'breeding_id', 'kindling_date', 'born_alive', 'born_dead', 'weaned_count'], 8);

  // Recent harvests
  {
    const tbody = document.querySelector('#harvestsTable tbody');
    if (tbody) {
      tbody.innerHTML = '';
      for (const h of harvests.slice(0, 8)) {
        const tr = document.createElement('tr');
        const a = animals.find(x => x.animal_id === h.animal_id);
        [h.harvest_id, a ? a.tattoo : h.animal_id, h.harvest_date, fmt(h.live_weight_grams), fmt(h.carcass_weight_grams)].forEach(v => {
          const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
        });
        tbody.appendChild(tr);
      }
    }
  }

  // Recent animals (newest first)
  {
    const tbody = document.querySelector('#animalsTable tbody');
    if (tbody) {
      tbody.innerHTML = '';
      const slice = [...animals].reverse().slice(0, 8);
      for (const a of slice) {
        const tr = document.createElement('tr');
        [a.animal_id, a.tattoo, a.sex, a.birth_date ?? '—', a.breed ?? '—'].forEach(v => {
          const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
        });
        const tdS = document.createElement('td');
        tdS.innerHTML = pillHtml(a.status);
        tr.appendChild(tdS);
        tbody.appendChild(tr);
      }
    }
  }

  await initDashboardTodo();
}

// ----------------------------------------
// Animals — cage grid + table view
// ----------------------------------------
async function initAnimals() {
  let animals = await api('/animals/');
  let activeStatus = '';
  let viewMode = 'grid';

  const filterEl = document.getElementById('animalFilter');
  const countsEl = document.getElementById('animalCounts');
  const cageGridEl = document.getElementById('cageGrid');
  const tableWrapEl = document.getElementById('tableWrap');

  const today = new Date();

  // Breeding data for "DAY N" badges
  let breedings = [];
  try { breedings = await api('/breedings/'); } catch {}

  const breedingByDoe = {};
  for (const b of breedings) {
    if (b.result === 'pending') {
      breedingByDoe[b.doe_id] = b;
    }
  }

  const statusPriority = { breeder: 0, growout: 1, sold: 2, harvested: 3, deceased: 4 };

  const computeCounts = () => {
    const by = (st) => animals.filter(a => a.status === st).length;
    return { total: animals.length, breeder: by('breeder'), growout: by('growout'), sold: by('sold'), harvested: by('harvested'), deceased: by('deceased') };
  };

  function daysSince(dateStr) {
    if (!dateStr) return null;
    return Math.floor((today - new Date(dateStr)) / 86400000);
  }

  function renderCageCard(a) {
    const div = document.createElement('div');
    const statusClass = `cage-${a.status}`;
    div.className = `cage-card ${statusClass}`;

    const tattoo = document.createElement('div');
    tattoo.className = 'cage-tattoo';
    tattoo.textContent = a.tattoo;

    const meta = document.createElement('div');
    meta.className = 'cage-meta';
    const parts = [a.sex, a.breed, a.color].filter(Boolean);
    meta.textContent = parts.join(' · ') || '—';

    const badges = document.createElement('div');
    badges.className = 'cage-badges';
    badges.innerHTML = pillHtml(a.status);

    // DAY N badge for bred does
    if (a.sex === 'F' && breedingByDoe[a.animal_id]) {
      const b = breedingByDoe[a.animal_id];
      const days = daysSince(b.bred_date);
      if (days !== null) {
        const span = document.createElement('span');
        span.className = 'pill pill-warn';
        span.textContent = `DAY ${days}`;
        badges.appendChild(span);
      }
    }

    // HARVEST badge for growouts ≥ 77 days old
    if (a.status === 'growout' && a.birth_date) {
      const age = daysSince(a.birth_date);
      if (age !== null && age >= 77) {
        const span = document.createElement('span');
        span.className = 'pill pill-harvest-ready';
        span.textContent = 'HARVEST';
        badges.appendChild(span);
      }
    }

    div.appendChild(tattoo);
    div.appendChild(meta);
    div.appendChild(badges);
    return div;
  }

  function applyFilters() {
    let rows = activeStatus ? animals.filter(a => a.status === activeStatus) : animals;
    const q = filterEl ? filterEl.value : '';
    rows = filterRows(rows, q, ['tattoo', 'sex', 'status', 'breed', 'color', 'birth_date', 'litter_id']);
    rows.sort((a, b) => (statusPriority[a.status] ?? 9) - (statusPriority[b.status] ?? 9) || a.tattoo.localeCompare(b.tattoo));

    const c = computeCounts();
    if (countsEl) {
      countsEl.textContent = `${rows.length} shown · total ${c.total} · breeders ${c.breeder} · growouts ${c.growout} · sold ${c.sold} · harvested ${c.harvested} · deceased ${c.deceased}`;
    }

    if (viewMode === 'grid' && cageGridEl) {
      cageGridEl.innerHTML = '';
      for (const a of rows) cageGridEl.appendChild(renderCageCard(a));
    } else if (tableWrapEl) {
      const tbody = tableWrapEl.querySelector('#animalsTable tbody');
      if (tbody) {
        tbody.innerHTML = '';
        for (const a of rows) {
          const tr = document.createElement('tr');
          [a.animal_id, a.tattoo, a.sex, a.birth_date ?? '—', a.breed ?? '—', a.color ?? '—', a.litter_id ?? '—'].forEach(v => {
            const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
          });
          const tdS = document.createElement('td');
          tdS.innerHTML = pillHtml(a.status);
          tr.appendChild(tdS);
          tbody.appendChild(tr);
        }
      }
    }
  }

  // Status tabs
  const tabs = document.getElementById('animalStatusTabs');
  if (tabs) {
    tabs.onclick = (e) => {
      const btn = e.target.closest('button[data-status]');
      if (!btn) return;
      activeStatus = btn.getAttribute('data-status') || '';
      for (const b of tabs.querySelectorAll('button[data-status]')) b.classList.toggle('active', b === btn);
      applyFilters();
    };
  }

  // View toggle
  const viewToggle = document.getElementById('viewToggle');
  if (viewToggle) {
    viewToggle.onclick = (e) => {
      const btn = e.target.closest('button[data-view]');
      if (!btn) return;
      viewMode = btn.getAttribute('data-view');
      for (const b of viewToggle.querySelectorAll('button[data-view]')) b.classList.toggle('active', b === btn);
      if (cageGridEl) cageGridEl.style.display = viewMode === 'grid' ? '' : 'none';
      if (tableWrapEl) tableWrapEl.style.display = viewMode === 'table' ? '' : 'none';
      applyFilters();
    };
  }

  if (filterEl) filterEl.oninput = applyFilters;
  applyFilters();

  // Mortality dropdown
  const mortalitySelect = document.getElementById('mortalityAnimal');
  if (mortalitySelect) {
    const eligible = animals
      .filter(a => a.status !== 'harvested' && a.status !== 'deceased')
      .sort((a, b) => a.tattoo.localeCompare(b.tattoo))
      .map(a => ({ id: a.animal_id, label: `${a.tattoo} (${a.sex}, ${a.status})` }));
    populateSelect(mortalitySelect, eligible, 'Select animal…');
  }

  // Mortality form
  const mortalityForm = document.getElementById('mortalityForm');
  if (mortalityForm) {
    mortalityForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!f.animal_id.value) { toast('Select an animal', false); return; }
      try {
        await api(`/animals/${Number(f.animal_id.value)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'deceased', death_date: f.death_date.value || null, death_reason: f.death_reason.value || null }),
        });
        toast('Animal marked deceased');
        f.reset();
        animals = await api('/animals/');
        applyFilters();
      } catch (err) { toast(err.message, false); }
    };
  }

  // Create animal form
  const animalForm = document.getElementById('animalForm');
  if (animalForm) {
    animalForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        const a = await api('/animals/', {
          method: 'POST',
          body: JSON.stringify({
            tattoo: f.tattoo.value, sex: f.sex.value, status: f.status.value,
            breed: f.breed.value || null, color: f.color.value || null,
            birth_date: f.birth_date.value || null, source: f.source.value || null, notes: f.notes?.value || null,
          }),
        });
        toast(`Animal saved — ${a.tattoo}`);
        f.reset();
        animals = await api('/animals/');
        applyFilters();
      } catch (err) { toast(err.message, false); }
    };
  }
}

// ----------------------------------------
// Breedings
// ----------------------------------------
async function initBreedings() {
  const [animals, breedings] = await Promise.all([api('/animals/'), api('/breedings/')]);
  let currentBreedings = [...breedings];

  populateBreedingDropdowns(animals);

  const tattooById = Object.fromEntries(animals.map(a => [a.animal_id, a.tattoo]));
  const breedingOpts = breedings.map(b => ({
    id: b.breeding_id,
    label: `#${b.breeding_id} ${tattooById[b.doe_id] ?? b.doe_id} × ${tattooById[b.buck_id] ?? b.buck_id} (${b.bred_date}) — ${b.result}`,
  }));
  populateSelect(document.getElementById('breedingSelect'), breedingOpts, 'Select breeding…');

  const filterEl = document.getElementById('breedingFilter');
  const wrapEl   = document.getElementById('breedingsTableWrap');

  function renderBreedingsTable(rows) {
    const tbody = document.querySelector('#breedingsTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    for (const b of rows) {
      const tr = document.createElement('tr');
      [b.breeding_id, tattooById[b.doe_id] ?? b.doe_id, tattooById[b.buck_id] ?? b.buck_id, b.bred_date, b.expected_kindling].forEach(v => {
        const td = document.createElement('td'); td.textContent = v ?? '—'; tr.appendChild(td);
      });
      const tdR = document.createElement('td');
      tdR.innerHTML = pillHtml(b.result);
      tr.appendChild(tdR);
      const tdN = document.createElement('td'); tdN.textContent = b.notes ?? '—'; tr.appendChild(tdN);
      tbody.appendChild(tr);
    }
  }

  const applyFilter = () => {
    const q = filterEl ? filterEl.value : '';
    const filtered = filterRows(currentBreedings, q, ['breeding_id', 'doe_id', 'buck_id', 'bred_date', 'result', 'notes']);
    renderBreedingsTable(filtered);
  };

  if (filterEl) filterEl.oninput = applyFilter;
  applyFilter();

  // Create breeding
  const breedingForm = document.getElementById('breedingForm');
  if (breedingForm) {
    breedingForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!f.doe_id.value || !f.buck_id.value) { toast('Select both doe and buck', false); return; }
      try {
        const b = await api('/breedings/', {
          method: 'POST',
          body: JSON.stringify({ doe_id: Number(f.doe_id.value), buck_id: Number(f.buck_id.value), bred_date: f.bred_date.value }),
        });
        toast(`Breeding #${b.breeding_id} saved`);
        f.reset();
        currentBreedings = await api('/breedings/');
        applyFilter();
      } catch (err) { toast(err.message, false); }
    };
  }

  // Update breeding result
  const breedingUpdateForm = document.getElementById('breedingUpdateForm');
  if (breedingUpdateForm) {
    breedingUpdateForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!f.breeding_id.value) { toast('Select a breeding', false); return; }
      if (!f.result.value)      { toast('Select a result',   false); return; }
      try {
        const b = await api(`/breedings/${Number(f.breeding_id.value)}`, {
          method: 'PATCH',
          body: JSON.stringify({ result: f.result.value, notes: f.notes.value || null }),
        });
        toast(`Breeding #${b.breeding_id} → ${b.result}`);
        f.reset();
        currentBreedings = await api('/breedings/');
        applyFilter();
      } catch (err) { toast(err.message, false); }
    };
  }
}

// ----------------------------------------
// Kindlings — with edit modal
// ----------------------------------------
async function initKindlings() {
  const breedingOpts = await api('/options/breedings');
  populateSelect(document.getElementById('breedingForLitter'), breedingOpts, 'Select breeding…');

  let litters = await api('/litters/');
  const filterEl = document.getElementById('litterFilter');
  const wrapEl   = document.getElementById('littersTableWrap');
  const cols = ['litter_id', 'breeding_id', 'kindling_date', 'born_alive', 'born_dead', 'weaned_count'];

  function renderLittersTable(rows) {
    const tbody = document.querySelector('#littersTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    for (const r of rows) {
      const tr = document.createElement('tr');
      for (const c of cols) {
        const td = document.createElement('td');
        td.textContent = (r[c] === null || r[c] === undefined) ? '—' : r[c];
        tr.appendChild(td);
      }
      const tdE = document.createElement('td');
      const btn = document.createElement('button');
      btn.className = 'btn-edit';
      btn.textContent = 'Edit';
      btn.onclick = () => openLitterModal(r);
      tdE.appendChild(btn);
      tr.appendChild(tdE);
      tbody.appendChild(tr);
    }
  }

  const applyFilter = () => {
    const q = filterEl ? filterEl.value : '';
    renderLittersTable(filterRows(litters, q, cols));
  };
  if (filterEl) filterEl.oninput = applyFilter;
  applyFilter();

  // Create litter
  const litterForm = document.getElementById('litterForm');
  if (litterForm) {
    litterForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const payload = {
        breeding_id:  Number(f.breeding_id.value),
        kindling_date: f.kindling_date.value,
        born_alive:   Number(f.born_alive.value),
        born_dead:    Number(f.born_dead.value || 0),
        weaned_count: f.weaned_count.value ? Number(f.weaned_count.value) : null,
        notes:        f.notes.value || null,
      };
      try {
        const l = await api('/litters/', { method: 'POST', body: JSON.stringify(payload) });
        toast(`Litter L${l.litter_id} saved`);
        f.reset();
        litters = await api('/litters/');
        applyFilter();
      } catch (err) { toast(err.message, false); }
    };
  }

  // Edit modal
  function openLitterModal(litter) {
    document.getElementById('modalLitterId').value    = litter.litter_id;
    document.getElementById('modalKindlingDate').value = litter.kindling_date || '';
    document.getElementById('modalBornAlive').value    = litter.born_alive ?? '';
    document.getElementById('modalBornDead').value     = litter.born_dead ?? '';
    document.getElementById('modalWeanedCount').value  = litter.weaned_count ?? '';
    document.getElementById('modalNotes').value        = litter.notes ?? '';
    openModal();
  }

  const saveBtn = document.getElementById('modalSave');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      const id = Number(document.getElementById('modalLitterId').value);
      const payload = {};
      const kd = document.getElementById('modalKindlingDate').value;
      const ba = document.getElementById('modalBornAlive').value;
      const bd = document.getElementById('modalBornDead').value;
      const wc = document.getElementById('modalWeanedCount').value;
      const nt = document.getElementById('modalNotes').value;
      if (kd)   payload.kindling_date = kd;
      if (ba !== '') payload.born_alive   = Number(ba);
      if (bd !== '') payload.born_dead    = Number(bd);
      if (wc !== '') payload.weaned_count = Number(wc);
      payload.notes = nt || null;
      try {
        await api(`/litters/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        toast('Litter updated');
        closeModal();
        litters = await api('/litters/');
        applyFilter();
      } catch (err) { toast(err.message, false); }
    };
  }
}

// ----------------------------------------
// Weanings
// ----------------------------------------
async function initWeanings() {
  const litterOpts = await api('/options/litters?only_not_weaned=false');
  populateSelect(document.getElementById('litterForWeaning'), litterOpts, 'Select litter…');

  let animals = await api('/animals/');
  const growouts = animals.filter(a => a.status === 'growout');
  const filterEl = document.getElementById('growoutFilter');
  const cols = ['animal_id', 'tattoo', 'sex', 'birth_date', 'litter_id'];

  function renderGrowoutsTable(rows) {
    const tbody = document.querySelector('#growoutsTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    for (const a of rows) {
      const tr = document.createElement('tr');
      [a.animal_id, a.tattoo, a.sex, a.birth_date ?? '—', a.litter_id ?? '—'].forEach(v => {
        const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
      });
      const tdS = document.createElement('td');
      tdS.innerHTML = pillHtml(a.status);
      tr.appendChild(tdS);
      tbody.appendChild(tr);
    }
  }

  const applyFilter = () => {
    const q = filterEl ? filterEl.value : '';
    renderGrowoutsTable(filterRows(growouts, q, ['tattoo', 'sex', 'birth_date', 'litter_id']));
  };
  if (filterEl) filterEl.oninput = applyFilter;
  applyFilter();

  // Generate kits form
  const generateForm = document.getElementById('generateKitsForm');
  if (generateForm) {
    generateForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!f.litter_id.value) { toast('Select a litter', false); return; }
      const litterId = Number(f.litter_id.value);
      const payload = {
        weaned_count:  Number(f.weaned_count.value),
        male_count:    f.male_count.value === '' ? null : Number(f.male_count.value),
        female_count:  f.female_count.value === '' ? null : Number(f.female_count.value),
        tattoo_prefix: f.tattoo_prefix.value || null,
      };
      try {
        const r = await api(`/litters/${litterId}/generate-kits`, { method: 'POST', body: JSON.stringify(payload) });
        toast(`Generated ${r.created} kits for L${litterId}`);
        f.reset();
        await initWeanings();
      } catch (err) { toast(err.message, false); }
    };
  }
}

// ----------------------------------------
// Harvests — with edit modal
// ----------------------------------------
async function initHarvests() {
  const animalOpts = await api('/options/animals?status=growout');
  populateSelect(document.getElementById('animalForHarvest'), animalOpts, 'Select growout…');

  let harvests = await api('/harvests/');
  let animals  = await api('/animals/');
  const animalById = Object.fromEntries(animals.map(a => [a.animal_id, a]));

  const filterEl = document.getElementById('harvestFilter');

  function renderHarvestsTable(rows) {
    const tbody = document.querySelector('#harvestsTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    for (const h of rows) {
      const a = animalById[h.animal_id];
      const yld = (h.live_weight_grams && h.carcass_weight_grams)
        ? ((h.carcass_weight_grams / h.live_weight_grams) * 100).toFixed(1) + '%'
        : '—';
      const tr = document.createElement('tr');
      [h.harvest_id, a ? a.tattoo : h.animal_id, h.harvest_date, fmt(h.live_weight_grams), fmt(h.carcass_weight_grams), yld].forEach(v => {
        const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
      });
      const tdE = document.createElement('td');
      const btn = document.createElement('button');
      btn.className = 'btn-edit'; btn.textContent = 'Edit';
      btn.onclick = () => openHarvestModal(h);
      tdE.appendChild(btn);
      tr.appendChild(tdE);
      tbody.appendChild(tr);
    }
  }

  const applyFilter = () => {
    const q = filterEl ? filterEl.value : '';
    renderHarvestsTable(filterRows(harvests, q, ['harvest_id', 'animal_id', 'harvest_date']));
  };
  if (filterEl) filterEl.oninput = applyFilter;
  applyFilter();

  // Record harvest form
  const harvestForm = document.getElementById('harvestForm');
  if (harvestForm) {
    harvestForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!f.animal_id.value) { toast('Select an animal', false); return; }
      const payload = {
        animal_id:            Number(f.animal_id.value),
        harvest_date:         f.harvest_date.value,
        live_weight_grams:    f.live_weight_grams.value    ? Number(f.live_weight_grams.value)    : null,
        carcass_weight_grams: f.carcass_weight_grams.value ? Number(f.carcass_weight_grams.value) : null,
        notes:                f.notes.value || null,
      };
      try {
        const h = await api('/harvests/', { method: 'POST', body: JSON.stringify(payload) });
        toast(`Harvest #${h.harvest_id} saved`);
        f.reset();
        harvests = await api('/harvests/');
        applyFilter();
      } catch (err) { toast(err.message, false); }
    };
  }

  // Harvest edit modal
  function openHarvestModal(harvest) {
    document.getElementById('modalHarvestId').value     = harvest.harvest_id;
    document.getElementById('modalHarvestDate').value   = harvest.harvest_date || '';
    document.getElementById('modalLiveWeight').value    = harvest.live_weight_grams ?? '';
    document.getElementById('modalCarcassWeight').value = harvest.carcass_weight_grams ?? '';
    document.getElementById('modalNotes').value         = harvest.notes ?? '';
    openModal();
  }

  const saveBtn = document.getElementById('modalSave');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      const id = Number(document.getElementById('modalHarvestId').value);
      const payload = {};
      const hd = document.getElementById('modalHarvestDate').value;
      const lw = document.getElementById('modalLiveWeight').value;
      const cw = document.getElementById('modalCarcassWeight').value;
      const nt = document.getElementById('modalNotes').value;
      if (hd) payload.harvest_date = hd;
      if (lw !== '') payload.live_weight_grams    = Number(lw);
      if (cw !== '') payload.carcass_weight_grams = Number(cw);
      payload.notes = nt || null;
      try {
        await api(`/harvests/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        toast('Harvest updated');
        closeModal();
        harvests = await api('/harvests/');
        applyFilter();
      } catch (err) { toast(err.message, false); }
    };
  }
}

// ----------------------------------------
// Feed Costs
// ----------------------------------------
async function initFeedCosts() {
  let feedCosts = await api('/feed-costs/');
  const filterEl = document.getElementById('feedCostFilter');
  const countEl  = document.getElementById('feedCostCount');
  const totalEl  = document.getElementById('fc_total');

  function renderFeedTable(rows) {
    const tbody = document.querySelector('#feedCostsTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    for (const r of rows) {
      const tr = document.createElement('tr');
      [r.feed_cost_id, r.date, r.description ?? '—', r.cost_per_unit != null ? fmtCurrency(r.cost_per_unit) : '—', fmtCurrency(r.total_cost)].forEach(v => {
        const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
      });
      const tdD = document.createElement('td');
      const btn = document.createElement('button');
      btn.className = 'btn-del'; btn.textContent = '✕'; btn.title = 'Delete';
      btn.onclick = async () => {
        if (!confirm(`Delete entry #${r.feed_cost_id}?`)) return;
        try {
          await fetch(`/feed-costs/${r.feed_cost_id}`, { method: 'DELETE' });
          toast('Entry deleted');
          feedCosts = feedCosts.filter(x => x.feed_cost_id !== r.feed_cost_id);
          applyFeedFilters();
        } catch { toast('Delete failed', false); }
      };
      tdD.appendChild(btn);
      tr.appendChild(tdD);
      tbody.appendChild(tr);
    }
  }

  const applyFeedFilters = () => {
    const q = filterEl ? filterEl.value : '';
    const filtered = filterRows(feedCosts, q, ['date', 'description', 'total_cost']);
    renderFeedTable(filtered);
    const grand = feedCosts.reduce((s, r) => s + (r.total_cost || 0), 0);
    if (totalEl)  totalEl.textContent  = fmtCurrency(grand);
    if (countEl)  countEl.textContent  = `${filtered.length} of ${feedCosts.length} entries`;
  };

  if (filterEl) filterEl.oninput = applyFeedFilters;
  applyFeedFilters();

  const feedCostForm = document.getElementById('feedCostForm');
  if (feedCostForm) {
    feedCostForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const payload = {
        date: f.date.value,
        description: f.description.value || null,
        cost_per_unit: f.cost_per_unit.value ? Number(f.cost_per_unit.value) : null,
        total_cost: Number(f.total_cost.value),
      };
      try {
        const fc = await api('/feed-costs/', { method: 'POST', body: JSON.stringify(payload) });
        toast(`Feed cost #${fc.feed_cost_id} saved`);
        f.reset();
        feedCosts = await api('/feed-costs/');
        applyFeedFilters();
      } catch (err) { toast(err.message, false); }
    };
  }
}

// ----------------------------------------
// Sales
// ----------------------------------------
async function initSales() {
  const [animals, litters, sales] = await Promise.all([api('/animals/'), api('/litters/'), api('/sales/')]);
  const animalById = Object.fromEntries(animals.map(a => [a.animal_id, a]));
  let currentSales = [...sales];

  const saleAnimalSelect = document.getElementById('saleAnimalSelect');
  const saleLitterSelect = document.getElementById('saleLitterSelect');

  if (saleAnimalSelect) {
    saleAnimalSelect.innerHTML = '<option value="">Select animal…</option>';
    animals.filter(a => !['harvested', 'deceased'].includes(a.status))
      .sort((a, b) => a.tattoo.localeCompare(b.tattoo))
      .forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.animal_id;
        opt.textContent = `${a.tattoo} (${a.sex}, ${a.status})`;
        saleAnimalSelect.appendChild(opt);
      });
  }

  if (saleLitterSelect) {
    saleLitterSelect.innerHTML = '<option value="">Select litter…</option>';
    litters.sort((a, b) => b.litter_id - a.litter_id).forEach(l => {
      const opt = document.createElement('option');
      opt.value = l.litter_id;
      opt.textContent = `L${l.litter_id} (kindled ${l.kindling_date}, alive ${l.born_alive})`;
      saleLitterSelect.appendChild(opt);
    });
  }

  let saleMode = 'animal';
  const modeToggle = document.getElementById('saleModeToggle');
  const animalWrap = document.getElementById('animalSelectWrap');
  const litterWrap = document.getElementById('litterSelectWrap');
  const modeHint   = document.getElementById('saleModeHint');

  if (modeToggle) {
    modeToggle.onclick = (e) => {
      const btn = e.target.closest('button[data-mode]');
      if (!btn) return;
      saleMode = btn.getAttribute('data-mode');
      for (const b of modeToggle.querySelectorAll('button[data-mode]')) b.classList.toggle('active', b === btn);
      if (animalWrap) animalWrap.style.display = saleMode === 'animal' ? '' : 'none';
      if (litterWrap) litterWrap.style.display = saleMode === 'litter' ? '' : 'none';
      if (modeHint) modeHint.textContent = saleMode === 'animal'
        ? 'Selling an individual animal marks it sold.'
        : 'Selling a whole litter marks all kits in that litter sold.';
    };
  }

  const saleSubject = (s) => {
    if (s.animal_id != null) { const a = animalById[s.animal_id]; return a ? `${a.tattoo} (${a.sex})` : `Animal #${s.animal_id}`; }
    if (s.litter_id != null) return `Litter L${s.litter_id}`;
    return '—';
  };

  const filterEl = document.getElementById('saleFilter');
  const countEl  = document.getElementById('saleCount');

  function renderSalesTable(rows) {
    const tbody = document.querySelector('#salesTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    for (const s of rows) {
      const tr = document.createElement('tr');
      [s.sale_id, s.sale_date, saleSubject(s), fmtCurrency(s.sale_price), s.buyer_name ?? '—', s.buyer_contact ?? '—', s.notes ?? '—'].forEach(v => {
        const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
      });
      const tdD = document.createElement('td');
      const btn = document.createElement('button');
      btn.className = 'btn-del'; btn.textContent = '✕'; btn.title = 'Delete sale';
      btn.onclick = async () => {
        if (!confirm(`Delete sale #${s.sale_id}? This reverts animal status.`)) return;
        try {
          await fetch(`/sales/${s.sale_id}`, { method: 'DELETE' });
          toast('Sale deleted');
          currentSales = currentSales.filter(x => x.sale_id !== s.sale_id);
          applyFilters();
          renderKPIs(currentSales);
          renderBuyerSummary(currentSales);
        } catch { toast('Delete failed', false); }
      };
      tdD.appendChild(btn);
      tr.appendChild(tdD);
      tbody.appendChild(tr);
    }
  }

  const applyFilters = () => {
    const q = filterEl ? filterEl.value.toLowerCase() : '';
    const filtered = q
      ? currentSales.filter(s =>
          (s.buyer_name ?? '').toLowerCase().includes(q) ||
          (s.buyer_contact ?? '').toLowerCase().includes(q) ||
          (s.sale_date ?? '').includes(q) ||
          saleSubject(s).toLowerCase().includes(q)
        )
      : currentSales;
    renderSalesTable(filtered);
    if (countEl) countEl.textContent = `${filtered.length} of ${currentSales.length} sales`;
  };

  if (filterEl) filterEl.oninput = applyFilters;

  function renderKPIs(rows) {
    const total = rows.reduce((s, r) => s + (r.sale_price || 0), 0);
    const avg   = rows.length ? total / rows.length : null;
    const c2 = document.getElementById('s_count');
    const re = document.getElementById('s_revenue');
    const av = document.getElementById('s_avg');
    if (c2) c2.textContent = fmt(rows.length);
    if (re) re.textContent = fmtCurrency(total);
    if (av) av.textContent = avg == null ? '—' : fmtCurrency(avg);
  }

  function renderBuyerSummary(rows) {
    const byBuyer = {};
    for (const s of rows) {
      const key = s.buyer_name || '(anonymous)';
      if (!byBuyer[key]) byBuyer[key] = { count: 0, revenue: 0 };
      byBuyer[key].count++;
      byBuyer[key].revenue += s.sale_price || 0;
    }
    const tbody = document.querySelector('#buyerSummaryTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const sorted = Object.entries(byBuyer).sort((a, b) => b[1].revenue - a[1].revenue);
    if (!sorted.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td'); td.colSpan = 3; td.textContent = 'No sales yet.'; td.style.color = 'var(--text-muted)';
      tr.appendChild(td); tbody.appendChild(tr);
      return;
    }
    for (const [buyer, d] of sorted) {
      const tr = document.createElement('tr');
      [buyer, d.count, fmtCurrency(d.revenue)].forEach(v => {
        const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
  }

  renderKPIs(currentSales);
  renderBuyerSummary(currentSales);
  applyFilters();

  const saleForm = document.getElementById('saleForm');
  if (saleForm) {
    saleForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const payload = {
        sale_date:     f.sale_date.value,
        sale_price:    Number(f.sale_price.value),
        buyer_name:    f.buyer_name.value    || null,
        buyer_contact: f.buyer_contact.value || null,
        notes:         f.notes.value         || null,
      };
      if (saleMode === 'animal') {
        if (!saleAnimalSelect?.value) { toast('Select an animal', false); return; }
        payload.animal_id = Number(saleAnimalSelect.value);
      } else {
        if (!saleLitterSelect?.value) { toast('Select a litter', false); return; }
        payload.litter_id = Number(saleLitterSelect.value);
      }
      try {
        const s = await api('/sales/', { method: 'POST', body: JSON.stringify(payload) });
        toast(`Sale #${s.sale_id} recorded`);
        f.reset();
        currentSales = await api('/sales/');
        renderKPIs(currentSales);
        renderBuyerSummary(currentSales);
        applyFilters();
        await initSales();
      } catch (err) { toast(err.message, false); }
    };
  }
}

// ----------------------------------------
// SVG Charts
// ----------------------------------------
function svgBarChart(containerId, series, opts = {}) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const points = series?.points ?? [];
  const maxBars = opts.maxBars || 24;
  const slice = points.length > maxBars ? points.slice(points.length - maxBars) : points;
  const w = 720, h = 160, padL = 40, padR = 12, padT = 12, padB = 28;
  const vals = slice.map(p => Number(p.value || 0));
  const maxV = Math.max(1, ...vals);
  const innerW = w - padL - padR, innerH = h - padT - padB;
  const n = slice.length || 1, gap = 4;
  const barW = Math.max(2, (innerW - gap * (n - 1)) / n);
  const y  = (v) => padT + (innerH - (v / maxV) * innerH);
  const bh = (v) => (v / maxV) * innerH;
  let grid = '';
  for (let i = 0; i <= 3; i++) {
    const gy = padT + (innerH / 3) * i;
    const val = maxV * (1 - i / 3);
    grid += `<line class="gridline" x1="${padL}" y1="${gy}" x2="${w - padR}" y2="${gy}" />`;
    grid += `<text class="axis" x="${padL - 4}" y="${gy + 4}" text-anchor="end">${val >= 1 ? Math.round(val) : val.toFixed(1)}</text>`;
  }
  let bars = '';
  for (let i = 0; i < slice.length; i++) {
    const p = slice[i], v = Number(p.value || 0), x = padL + i * (barW + gap);
    bars += `<rect class="bar" x="${x}" y="${y(v)}" width="${barW}" height="${bh(v)}"><title>${p.month}: ${v}</title></rect>`;
  }
  const step = Math.max(1, Math.floor(slice.length / 6));
  let xlabels = '';
  for (let i = 0; i < slice.length; i += step) {
    const x = padL + i * (barW + gap) + barW / 2;
    xlabels += `<text class="axis" x="${x}" y="${h - 8}" text-anchor="middle">${slice[i].month.slice(5)}</text>`;
  }
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${series.name}">${grid}${bars}${xlabels}</svg>`;
}

function svgLineChart(containerId, series, opts = {}) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const points = series?.points ?? [];
  const maxPts = opts.maxBars || 24;
  const slice = points.length > maxPts ? points.slice(points.length - maxPts) : points;
  const w = 720, h = 160, padL = 40, padR = 12, padT = 12, padB = 28;
  const vals = slice.map(p => Number(p.value || 0));
  const maxV = Math.max(1e-9, ...vals);
  const innerW = w - padL - padR, innerH = h - padT - padB;
  const n = slice.length || 1;
  const x = (i) => padL + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v) => padT + (innerH - (v / maxV) * innerH);
  let grid = '';
  for (let i = 0; i <= 3; i++) {
    const gy = padT + (innerH / 3) * i;
    const val = maxV * (1 - i / 3);
    grid += `<line class="gridline" x1="${padL}" y1="${gy}" x2="${w - padR}" y2="${gy}" />`;
    grid += `<text class="axis" x="${padL - 4}" y="${gy + 4}" text-anchor="end">${val >= 1 ? Math.round(val) : val.toFixed(2)}</text>`;
  }
  let d = '';
  let dots = '';
  for (let i = 0; i < slice.length; i++) {
    const v = Number(slice[i].value || 0);
    d += (i === 0 ? `M ${x(i)} ${y(v)}` : ` L ${x(i)} ${y(v)}`);
    dots += `<circle class="dot" cx="${x(i)}" cy="${y(v)}" r="3"><title>${slice[i].month}: ${v.toFixed(2)}</title></circle>`;
  }
  const step = Math.max(1, Math.floor(slice.length / 6));
  let xlabels = '';
  for (let i = 0; i < slice.length; i += step) {
    xlabels += `<text class="axis" x="${x(i)}" y="${h - 8}" text-anchor="middle">${slice[i].month.slice(5)}</text>`;
  }
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${series.name}">${grid}<path class="line-path" d="${d}" />${dots}${xlabels}</svg>`;
}

// ----------------------------------------
// Reports — narrative + charts
// ----------------------------------------
function generateNarrative(k, range) {
  const cards = [];
  const rangeStr = (range.start_date || range.end_date)
    ? `from ${range.start_date || 'the beginning'} to ${range.end_date || 'today'}`
    : 'all time';

  // Production card
  if (k.total_litters > 0) {
    const survival = k.survival_to_wean != null ? `<span class="hl">${fmtPct(k.survival_to_wean)}</span> survival to wean` : 'wean survival data not yet recorded';
    cards.push({
      type: 'accent',
      head: 'Production',
      body: `<span class="hl">${k.total_litters}</span> litter${k.total_litters !== 1 ? 's' : ''} kindled (${rangeStr}), averaging <span class="hl">${k.avg_litter_size != null ? Number(k.avg_litter_size).toFixed(1) : '—'} kits</span> born alive per litter, with ${survival}.`,
    });
  } else {
    cards.push({ type: '', head: 'Production', body: `No litters recorded ${rangeStr}. Add a kindling on the <a href="/ranch/kindlings">Kindlings</a> page once a doe gives birth.` });
  }

  // Harvest card
  if (k.harvested_count > 0) {
    const days = k.avg_days_to_harvest != null ? `<span class="hl">${Number(k.avg_days_to_harvest).toFixed(0)} days</span> average time to harvest` : 'days-to-harvest not calculable (check birth dates)';
    const yld  = k.avg_yield != null ? ` with <span class="hl">${fmtPct(k.avg_yield)}</span> average dressed yield` : '';
    cards.push({
      type: 'ok',
      head: 'Harvest',
      body: `<span class="hl">${k.harvested_count}</span> rabbit${k.harvested_count !== 1 ? 's' : ''} harvested — ${days}${yld}.`,
    });
  }

  // Feed cost card
  if (k.total_feed_cost > 0) {
    const perMonth  = k.avg_feed_cost_per_month != null ? ` (<span class="hl">${fmtCurrency(k.avg_feed_cost_per_month)}/month</span> average)` : '';
    const perRabbit = k.cost_per_harvested_rabbit != null ? ` · <span class="hl">${fmtCurrency(k.cost_per_harvested_rabbit)}</span> per harvested rabbit` : '';
    cards.push({
      type: '',
      head: 'Feed Costs',
      body: `<span class="hl">${fmtCurrency(k.total_feed_cost)}</span> total feed spend${perMonth}${perRabbit}.`,
    });
  }

  // Mortality card
  if (k.mortality_count > 0) {
    cards.push({
      type: 'warn',
      head: 'Mortality',
      body: `<span class="hl">${k.mortality_count}</span> animal${k.mortality_count !== 1 ? 's' : ''} recorded as deceased in this period. Check the <a href="/ranch/animals">Animals</a> page for details.`,
    });
  }

  // No-data fallback
  if (cards.length === 0) {
    cards.push({ type: '', head: 'No data', body: 'No records found for this date range. Try expanding the range or seeding the database.' });
  }

  return cards;
}

async function initReports() {
  const startEl    = document.getElementById('vr_start');
  const endEl      = document.getElementById('vr_end');
  const form       = document.getElementById('visualReportsForm');
  const narrativeEl = document.getElementById('narrativeCards');
  const chartViewEl = document.getElementById('chartView');
  const viewToggleEl = document.getElementById('reportViewToggle');

  let reportView = 'narrative';

  if (viewToggleEl) {
    viewToggleEl.onclick = (e) => {
      const btn = e.target.closest('button[data-view]');
      if (!btn) return;
      reportView = btn.getAttribute('data-view');
      for (const b of viewToggleEl.querySelectorAll('button[data-view]')) b.classList.toggle('active', b === btn);
      if (narrativeEl) narrativeEl.style.display = reportView === 'narrative' ? '' : 'none';
      if (chartViewEl) chartViewEl.style.display = reportView === 'charts' ? '' : 'none';
    };
  }

  // Preset date range buttons
  document.querySelectorAll('button[data-preset]').forEach(btn => {
    btn.onclick = () => {
      const preset = btn.getAttribute('data-preset');
      const today = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
      if (preset === '30d' && startEl) { const d = new Date(today); d.setDate(d.getDate() - 30); startEl.value = fmtDate(d); if (endEl) endEl.value = fmtDate(today); }
      if (preset === '90d' && startEl) { const d = new Date(today); d.setDate(d.getDate() - 90); startEl.value = fmtDate(d); if (endEl) endEl.value = fmtDate(today); }
      if (preset === '1y'  && startEl) { const d = new Date(today); d.setFullYear(d.getFullYear() - 1); startEl.value = fmtDate(d); if (endEl) endEl.value = fmtDate(today); }
      if (preset === 'all') { if (startEl) startEl.value = ''; if (endEl) endEl.value = ''; }
      load();
    };
  });

  const load = async () => {
    const qs = new URLSearchParams();
    if (startEl?.value) qs.set('start_date', startEl.value);
    if (endEl?.value)   qs.set('end_date', endEl.value);
    const data = await api(`/reports/summary${qs.toString() ? `?${qs}` : ''}`);
    const r = data.range || {}, k = data.kpis || {}, sers = data.series || {};

    const rangeEl = document.getElementById('vr_range');
    if (rangeEl) rangeEl.textContent = `Range: ${r.start_date || 'all time'} → ${r.end_date || 'present'}`;

    // Narrative cards
    if (narrativeEl) {
      const cards = generateNarrative(k, r);
      narrativeEl.innerHTML = '';
      for (const c of cards) {
        const div = document.createElement('div');
        div.className = `quarter-card ${c.type}`.trim();
        div.innerHTML = `<div class="quarter-head">${c.head}</div><div class="quarter-body">${c.body}</div>`;
        narrativeEl.appendChild(div);
      }
    }

    // KPI tiles
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('k_litters',         fmt(k.total_litters));
    set('k_avg_litter',      k.avg_litter_size == null ? '—' : Number(k.avg_litter_size).toFixed(1));
    set('k_survival',        k.survival_to_wean == null ? '—' : fmtPct(k.survival_to_wean));
    set('k_harvests',        fmt(k.harvested_count));
    set('k_days',            k.avg_days_to_harvest == null ? '—' : Number(k.avg_days_to_harvest).toFixed(0) + 'd');
    set('k_yield',           k.avg_yield == null ? '—' : fmtPct(k.avg_yield));
    set('k_mortality',       fmt(k.mortality_count));
    set('k_feed_total',      fmtCurrency(k.total_feed_cost));
    set('k_feed_per_month',  k.avg_feed_cost_per_month == null ? '—' : fmtCurrency(k.avg_feed_cost_per_month));
    set('k_feed_per_rabbit', k.cost_per_harvested_rabbit == null ? '—' : fmtCurrency(k.cost_per_harvested_rabbit));

    svgBarChart('chart_litters',   sers.litters    || { name: 'Litters',       points: [] });
    svgBarChart('chart_weaned',    sers.weaned     || { name: 'Weaned',        points: [] });
    svgBarChart('chart_harvests',  sers.harvests   || { name: 'Harvests',      points: [] });
    svgLineChart('chart_yield',    sers.avg_yield  || { name: 'Avg Yield',     points: [] });
    svgBarChart('chart_feed_cost', sers.feed_cost  || { name: 'Feed Cost ($)', points: [] });
  };

  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      try { await load(); toast('Reports updated'); } catch (err) { toast(err.message, false); }
    };
  }

  await load();
}

// ----------------------------------------
// Common init
// ----------------------------------------
async function loadCommon() {
  initThemeToggle();
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.onclick = () => initPage().then(() => toast('Refreshed')).catch(e => toast(e.message, false));
  }
}

// ----------------------------------------
// Router
// ----------------------------------------
async function initPage() {
  const page = document.body.getAttribute('data-page');
  await loadCommon();
  if (page === 'dashboard')  return initDashboard();
  if (page === 'animals')    return initAnimals();
  if (page === 'breedings')  return initBreedings();
  if (page === 'kindlings')  return initKindlings();
  if (page === 'weanings')   return initWeanings();
  if (page === 'harvests')   return initHarvests();
  if (page === 'feed-costs') return initFeedCosts();
  if (page === 'sales')      return initSales();
  if (page === 'reports')    return initReports();
}

initPage().catch(e => { console.error(e); if (typeof toast === 'function') toast(e.message, false); });
