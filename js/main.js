// Brain Explorer: wires the side panel and toolbar to the 3D viewer.
import { GROUPS, REGIONS, REGION_BY_ID, PROCESSES, PROCESS_BY_ID, TOUR, isDeep, isOverlay } from './data.js';
import { BrainViewer } from './viewer.js';

const $ = (sel) => document.querySelector(sel);
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP_MS = 5600;
const TABS = ['regions', 'processes', 'quiz'];

const state = { tab: 'regions', region: null, proc: null, step: 0, playing: false, tour: null, quiz: null };
let viewer = null;
let playTimer = 0;

// ------------------------------------------------------------------ helpers

function announce(msg) {
  const node = $('#status');
  node.textContent = '';
  setTimeout(() => { node.textContent = msg; }, 30);
}

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const kid of kids) if (kid) n.append(kid);
  return n;
}

const swatch = (color, shape = 'dot') => el('span', { class: `swatch swatch--${shape}`, style: `--c:${color}`, 'aria-hidden': 'true' });
const withViewer = (fn) => { if (viewer && viewer.ok) fn(viewer); };
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const labelsWanted = () => $('#btn-labels').getAttribute('aria-pressed') === 'true';
const processesFor = (id) => PROCESSES.filter((p) => p.steps.some((s) => s.regions.includes(id)));

function writeHash() {
  let h = '';
  if (state.proc) h = `#p=${state.proc}&s=${state.step + 1}`;
  else if (state.region) h = `#r=${state.region}`;
  try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) { /* ignore */ }
}

// ------------------------------------------------------------------ regions

function buildRegionList() {
  const host = $('#region-list');
  host.textContent = '';
  for (const g of GROUPS) {
    const items = REGIONS.filter((r) => r.group === g.id);
    const list = el('div', { class: 'chips', role: 'group', 'aria-label': g.title });
    for (const r of items) {
      list.append(el('button', {
        type: 'button', class: 'chip', 'data-region': r.id, 'aria-pressed': 'false',
        style: `--c:${r.color}`, onclick: () => selectRegion(r.id),
      }, swatch(r.color), r.name));
    }
    host.append(el('div', { class: 'group', 'data-group': g.id }, el('h2', { class: 'group-title', text: g.title }), list));
  }
  host.append(el('p', { class: 'muted', id: 'no-match', hidden: true, text: 'No region matches your search.' }));
}

function filterRegions(q) {
  q = q.trim().toLowerCase();
  let any = false;
  for (const group of document.querySelectorAll('#region-list .group')) {
    let visible = 0;
    for (const b of group.querySelectorAll('.chip')) {
      const r = REGION_BY_ID[b.dataset.region];
      const hit = !q || (r.name + ' ' + r.location + ' ' + r.functions.join(' ')).toLowerCase().includes(q);
      b.hidden = !hit;
      if (hit) visible++;
    }
    group.hidden = visible === 0;
    if (visible) any = true;
  }
  $('#no-match').hidden = any;
}

function renderRegion() {
  const card = $('#region-detail');
  for (const b of document.querySelectorAll('#region-list .chip')) {
    b.setAttribute('aria-pressed', String(b.dataset.region === state.region));
  }
  card.textContent = '';
  const r = REGION_BY_ID[state.region];
  if (!r) {
    card.style.removeProperty('--c');
    card.append(
      el('h2', { text: 'Choose a region' }),
      el('p', { text: 'Click a labelled part of the brain, or pick one from the list above, to see where it is and what it does.' }),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn btn--primary', onclick: startTour }, 'Start guided tour'),
        el('button', { type: 'button', class: 'btn', onclick: () => { const c = $('#chk-areas'); c.checked = true; c.dispatchEvent(new Event('change')); announce('Functional areas shown on the cortex.'); } }, 'Show cortex areas'),
        el('button', { type: 'button', class: 'btn', onclick: () => { const c = $('#chk-gyri'); c.checked = true; c.dispatchEvent(new Event('change')); announce('Major gyri shown on the cortex.'); } }, 'Show major gyri'),
      ),
      el('p', { class: 'muted small', text: 'Tip: “Processes” shows how regions work together, and “Quiz” tests what you have learned.' }),
    );
    return;
  }
  card.style.setProperty('--c', r.color);
  if (state.tour != null) {
    card.append(el('div', { class: 'tourbar' },
      el('span', { class: 'muted', text: `Tour ${state.tour + 1} of ${TOUR.length}` }),
      el('span', { class: 'spacer' }),
      el('button', { type: 'button', class: 'btn btn--small', disabled: state.tour === 0, onclick: () => tourGo(-1) }, 'Back'),
      el('button', { type: 'button', class: 'btn btn--small btn--primary', onclick: () => tourGo(1) }, state.tour === TOUR.length - 1 ? 'Finish' : 'Next'),
      el('button', { type: 'button', class: 'btn btn--small', onclick: endTour }, 'End'),
    ));
  }
  card.append(
    el('h2', { class: 'card__title' }, swatch(r.color), r.name),
    el('h3', { text: 'Where it is' }),
    el('p', { text: r.location }),
    el('h3', { text: 'What it does' }),
    el('ul', {}, ...r.functions.map((f) => el('li', { text: f }))),
  );
  if (r.fact) card.append(el('p', { class: 'fact' }, el('strong', { text: 'Did you know? ' }), r.fact));
  if (isDeep(r)) card.append(el('p', { class: 'muted small', text: 'This structure sits inside the brain, so the outer cortex is made see-through while it is selected.' }));
  if (r.group === 'gyrus' && !r.deep) card.append(el('p', { class: 'muted small', text: 'A gyrus is a ridge of the folded cortex (the grooves between ridges are sulci). Gyri are drawn on top of the lobes and are shown on both sides. Boundaries are approximate.' }));
  if (r.group === 'area') card.append(el('p', { class: 'muted small', text: r.sides ? 'Shown on the left side, where this area is usually found. Cortex areas are drawn on top of the lobes.' : 'Cortex areas are drawn on top of the lobes. Boundaries are approximate.' }));
  const related = processesFor(r.id);
  if (related.length) {
    card.append(
      el('h3', { text: 'Involved in' }),
      el('div', { class: 'chips' }, ...related.map((p) => el('button', {
        type: 'button', class: 'chip chip--small', style: `--c:${p.color}`, onclick: () => startProcess(p.id),
      }, swatch(p.color, 'bar'), p.name))),
    );
  }
}

function selectRegion(id, { keepTour = false } = {}) {
  if (state.tab === 'quiz') return;
  stopPlay();
  if (!keepTour) state.tour = null;
  state.proc = null;
  state.region = id;
  if (state.tab !== 'regions') setTab('regions', { silent: true });
  withViewer((v) => { v.setProcess(null); v.setSelection(id, { focus: !!id }); });
  renderRegion();
  renderProcessChips();
  writeHash();
  if (id) announce(`${REGION_BY_ID[id].name}. ${REGION_BY_ID[id].location}`);
  else announce('Selection cleared.');
}

// ------------------------------------------------------------------ guided tour

function startTour() { state.tour = 0; selectRegion(TOUR[0], { keepTour: true }); }
function tourGo(d) {
  const n = state.tour + d;
  if (n >= TOUR.length) { wholeBrain(); return; }
  state.tour = Math.max(0, n);
  selectRegion(TOUR[state.tour], { keepTour: true });
}
function endTour() { state.tour = null; renderRegion(); }

// ------------------------------------------------------------------ processes

function buildProcessList() {
  const host = $('#process-list');
  host.textContent = '';
  for (const p of PROCESSES) {
    host.append(el('button', {
      type: 'button', class: 'chip chip--process', 'data-process': p.id, 'aria-pressed': 'false',
      style: `--c:${p.color}`, onclick: () => startProcess(p.id),
    }, swatch(p.color, 'bar'), p.name));
  }
}

function renderProcessChips() {
  for (const b of document.querySelectorAll('#process-list .chip')) {
    b.setAttribute('aria-pressed', String(b.dataset.process === state.proc));
  }
}

function renderProcess() {
  renderProcessChips();
  const card = $('#process-detail');
  card.textContent = '';
  const p = PROCESS_BY_ID[state.proc];
  if (!p) {
    card.style.removeProperty('--c');
    card.append(el('h2', { text: 'Choose a process' }), el('p', { text: 'Pick a process to see which regions take part and how signals flow between them.' }));
    return;
  }
  const s = p.steps[state.step];
  const last = state.step === p.steps.length - 1;
  card.style.setProperty('--c', p.color);

  const dots = el('div', { class: 'steps', role: 'group', 'aria-label': 'Steps' });
  p.steps.forEach((st, i) => {
    dots.append(el('button', {
      type: 'button', class: 'step-dot', 'aria-label': `Step ${i + 1}: ${st.title}`,
      'aria-current': i === state.step ? 'step' : 'false', onclick: () => goStep(i),
    }, String(i + 1)));
  });

  const playLabel = state.playing ? 'Pause' : last ? 'Replay' : 'Play';
  card.append(
    el('h2', { class: 'card__title' }, swatch(p.color, 'bar'), p.name),
    el('p', { class: 'muted', text: p.summary }),
    dots,
    el('div', { class: 'step' },
      el('p', { class: 'step__count', text: `Step ${state.step + 1} of ${p.steps.length}` }),
      el('h3', { text: s.title }),
      el('p', { text: s.text }),
      el('p', { class: 'step__regions' }, el('span', { class: 'muted', text: 'Active: ' }),
        ...s.regions.map((id) => el('span', { class: 'tag', style: `--c:${REGION_BY_ID[id].color}` }, swatch(REGION_BY_ID[id].color), REGION_BY_ID[id].name))),
    ),
    el('div', { class: 'player' },
      el('button', { type: 'button', class: 'btn', id: 'btn-prev', disabled: state.step === 0, onclick: () => goStep(state.step - 1) }, 'Back'),
      el('button', { type: 'button', class: 'btn btn--primary', id: 'btn-play', onclick: togglePlay }, playLabel),
      el('button', { type: 'button', class: 'btn', id: 'btn-next', disabled: last, onclick: () => goStep(state.step + 1) }, 'Next'),
    ),
    el('p', { class: 'muted small', text: 'Moving dots and arrows show the direction of signal flow. The brain is made see-through so you can follow the pathways. Pathways are simplified.' }),
  );
}

function startProcess(id, { play = !REDUCED, step = 0 } = {}) {
  stopPlay();
  state.tour = null;
  state.proc = id;
  state.step = step;
  state.region = null;
  if (state.tab !== 'processes') setTab('processes', { silent: true });
  withViewer((v) => { v.setSelection(null, { focus: false }); v.setProcess(id, step, { home: true }); });
  renderRegion();
  renderProcess();
  writeHash();
  announceStep();
  if (play) startPlay();
}

function announceStep() {
  const p = PROCESS_BY_ID[state.proc];
  if (!p) return;
  const s = p.steps[state.step];
  announce(`${p.name}, step ${state.step + 1} of ${p.steps.length}: ${s.title}. ${s.text}`);
}

function goStep(i, { keepPlaying = false } = {}) {
  const p = PROCESS_BY_ID[state.proc];
  if (!p) return;
  const n = Math.max(0, Math.min(p.steps.length - 1, i));
  if (!keepPlaying) stopPlay();
  state.step = n;
  withViewer((v) => v.setProcess(state.proc, n));
  renderProcess();
  writeHash();
  announceStep();
  if (!keepPlaying) {
    const id = document.activeElement && document.activeElement.id;
    if (id) { const again = document.getElementById(id); if (again && !again.disabled) again.focus(); }
  }
}

function startPlay() {
  const p = PROCESS_BY_ID[state.proc];
  if (!p) return;
  clearTimeout(playTimer);
  state.playing = true;
  const tick = () => {
    if (!state.playing) return;
    if (state.step >= p.steps.length - 1) { stopPlay(); renderProcess(); return; }
    goStep(state.step + 1, { keepPlaying: true });
    playTimer = setTimeout(tick, STEP_MS);
  };
  playTimer = setTimeout(tick, STEP_MS);
  renderProcess();
}

function stopPlay() { clearTimeout(playTimer); state.playing = false; }

function togglePlay() {
  const p = PROCESS_BY_ID[state.proc];
  if (!p) return;
  if (state.playing) { stopPlay(); renderProcess(); }
  else {
    if (state.step >= p.steps.length - 1) { state.step = 0; withViewer((v) => v.setProcess(state.proc, 0)); announceStep(); }
    startPlay();
  }
  const b = $('#btn-play'); if (b) b.focus();
}

// ------------------------------------------------------------------ quiz

function renderQuiz() {
  const card = $('#quiz-detail');
  card.textContent = '';
  const q = state.quiz;
  if (!q) {
    card.append(
      el('h2', { text: 'Test yourself' }),
      el('p', { text: 'Ten questions. Some highlight a region in the 3D model and ask you to name it; others describe a function and ask which region does it.' }),
      el('button', { type: 'button', class: 'btn btn--primary', id: 'btn-quiz-start', onclick: startQuiz }, 'Start quiz'),
    );
    return;
  }
  if (q.i >= q.qs.length) {
    const pct = Math.round((q.score / q.qs.length) * 100);
    card.append(
      el('h2', { text: `You scored ${q.score} out of ${q.qs.length}` }),
      el('p', { text: pct >= 80 ? 'Excellent. You know your way around the brain.' : pct >= 50 ? 'Good start. Review the regions you missed and try again.' : 'Keep exploring the Regions tab, then try again.' }),
      el('button', { type: 'button', class: 'btn btn--primary', id: 'btn-quiz-start', onclick: startQuiz }, 'Try again'),
    );
    announce(`Quiz finished. You scored ${q.score} out of ${q.qs.length}.`);
    return;
  }
  const cur = q.qs[q.i];
  const target = REGION_BY_ID[cur.id];
  card.append(
    el('p', { class: 'step__count', text: `Question ${q.i + 1} of ${q.qs.length} · Score ${q.score}` }),
    el('h2', { id: 'quiz-q', tabindex: '-1', text: cur.type === 'locate' ? 'Which region is highlighted in the model?' : 'Which region does this?' }),
    cur.type === 'function' ? el('p', { class: 'quote', text: `“${cur.fn}”` }) : null,
  );
  const opts = el('div', { class: 'options', role: 'group', 'aria-labelledby': 'quiz-q' });
  for (const id of cur.options) {
    const r = REGION_BY_ID[id];
    const cls = q.answered ? (id === cur.id ? ' is-correct' : id === q.answered ? ' is-wrong' : '') : '';
    opts.append(el('button', { type: 'button', class: 'option' + cls, disabled: !!q.answered, onclick: () => answerQuiz(id) }, swatch(r.color), r.name));
  }
  card.append(opts);
  if (q.answered) {
    const ok = q.answered === cur.id;
    card.append(
      el('p', { class: 'feedback ' + (ok ? 'ok' : 'bad') }, el('strong', { text: ok ? 'Correct. ' : `Not quite. It is the ${target.name}. ` }), target.functions[0] + '.'),
      el('button', { type: 'button', class: 'btn btn--primary', id: 'btn-quiz-next', onclick: nextQuiz }, q.i === q.qs.length - 1 ? 'See score' : 'Next question'),
    );
    const nb = $('#btn-quiz-next'); if (nb) nb.focus();
  }
}

function startQuiz() {
  const pool = REGIONS.filter((r) => !isOverlay(r) && !r.noQuiz);
  const qs = shuffle(pool).slice(0, 10).map((r, i) => ({
    type: i % 2 === 0 ? 'locate' : 'function',
    id: r.id,
    fn: r.functions[Math.floor(Math.random() * r.functions.length)],
    options: shuffle([r, ...shuffle(pool.filter((x) => x.id !== r.id)).slice(0, 3)]).map((x) => x.id),
  }));
  state.quiz = { qs, i: 0, score: 0, answered: null };
  applyQuizView();
  renderQuiz();
  const h = $('#quiz-q'); if (h) h.focus();
}

function applyQuizView() {
  const q = state.quiz;
  const cur = q && q.qs[q.i];
  withViewer((v) => {
    v.setLabelsVisible(false);
    v.setProcess(null);
    if (cur && cur.type === 'locate') v.setSelection(cur.id, { focus: true });
    else { v.setSelection(null, { focus: false }); v.resetCamera(true); }
  });
}

function answerQuiz(id) {
  const q = state.quiz;
  if (!q || q.answered) return;
  q.answered = id;
  if (id === q.qs[q.i].id) q.score++;
  withViewer((v) => { v.setLabelsVisible(labelsWanted()); v.setSelection(q.qs[q.i].id, { focus: true }); });
  renderQuiz();
  announce(id === q.qs[q.i].id ? 'Correct.' : `Not quite. It is the ${REGION_BY_ID[q.qs[q.i].id].name}.`);
}

function nextQuiz() {
  const q = state.quiz;
  q.i++;
  q.answered = null;
  if (q.i < q.qs.length) applyQuizView();
  else withViewer((v) => { v.setLabelsVisible(labelsWanted()); v.setSelection(null, { focus: false }); v.resetCamera(true); });
  renderQuiz();
  const h = $('#quiz-q'); if (h) h.focus();
}

function exitQuiz() {
  state.quiz = null;
  withViewer((v) => { v.setLabelsVisible(labelsWanted()); v.setSelection(null, { focus: false }); });
  renderQuiz();
}

// ------------------------------------------------------------------ tabs

function setTab(name, { silent = false, focus = false } = {}) {
  const prev = state.tab;
  state.tab = name;
  for (const t of TABS) {
    const tab = $(`#tab-${t}`), pane = $(`#pane-${t}`);
    tab.setAttribute('aria-selected', String(t === name));
    tab.tabIndex = t === name ? 0 : -1;
    pane.hidden = t !== name;
  }
  if (focus) $(`#tab-${name}`).focus();
  if (prev === 'quiz' && name !== 'quiz') exitQuiz();
  if (silent) return;
  if (name === 'processes' && !state.proc) startProcess(PROCESSES[0].id);
  else if (name === 'regions' && state.proc) {
    stopPlay();
    state.proc = null;
    withViewer((v) => { v.setProcess(null); v.setSelection(state.region, { focus: false }); });
    renderProcess();
    writeHash();
  } else if (name === 'quiz') {
    stopPlay();
    state.proc = null; state.region = null; state.tour = null;
    withViewer((v) => { v.setProcess(null); v.setSelection(null, { focus: false }); });
    renderRegion(); renderProcess(); writeHash();
    renderQuiz();
  }
}

function bindTabs() {
  for (const name of TABS) $(`#tab-${name}`).addEventListener('click', () => setTab(name));
  $('.tabs').addEventListener('keydown', (e) => {
    const i = TABS.indexOf(state.tab);
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') n = (i + TABS.length - 1) % TABS.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = TABS.length - 1;
    if (n == null) return;
    e.preventDefault();
    setTab(TABS[n], { focus: true });
  });
}

// ------------------------------------------------------------------ toolbar, view options, theme

function toggleButton(btn, initial, onChange) {
  const set = (v) => { btn.setAttribute('aria-pressed', String(v)); onChange(v); };
  set(initial);
  btn.addEventListener('click', () => set(btn.getAttribute('aria-pressed') !== 'true'));
}

function wholeBrain() {
  stopPlay();
  state.region = null; state.proc = null; state.step = 0; state.tour = null;
  setTab('regions', { silent: true });
  withViewer((v) => { v.setProcess(null); v.setSelection(null, { focus: false }); v.resetCamera(true); });
  renderRegion(); renderProcess(); writeHash();
  announce('Whole brain view.');
}

function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  const b = $('#btn-theme');
  b.textContent = t === 'light' ? 'Dark mode' : 'Light mode';
  b.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = t === 'light' ? '#eef2fb' : '#0a1020';
  try { localStorage.setItem('brain-theme', t); } catch (e) { /* ignore */ }
}

function bindToolbar() {
  toggleButton($('#btn-labels'), true, (v) => { if (state.tab !== 'quiz') withViewer((vw) => vw.setLabelsVisible(v)); });
  toggleButton($('#btn-inside'), false, (v) => withViewer((vw) => vw.setInside(v)));
  toggleButton($('#btn-rotate'), false, (v) => withViewer((vw) => vw.setAutoRotate(v)));
  $('#btn-reset').addEventListener('click', () => { withViewer((v) => v.resetCamera(true)); announce('Camera reset.'); });
  $('#btn-whole').addEventListener('click', wholeBrain);
  $('#btn-shot').addEventListener('click', async () => {
    if (!viewer || !viewer.ok) return;
    const blob = await viewer.screenshot();
    if (!blob) return;
    const a = el('a', { href: URL.createObjectURL(blob), download: 'brain-explorer.png' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    announce('Image saved.');
  });
  $('#btn-theme').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));

  for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => { withViewer((v) => v.setView(b.dataset.view)); announce(`${b.textContent} view.`); });
  $('#chk-areas').addEventListener('change', (e) => withViewer((v) => v.setAreas(e.target.checked)));
  $('#chk-gyri').addEventListener('change', (e) => withViewer((v) => v.setGyri(e.target.checked)));
  $('#chk-right').addEventListener('change', (e) => withViewer((v) => v.setHemisphere(1, e.target.checked)));
  $('#chk-left').addEventListener('change', (e) => withViewer((v) => v.setHemisphere(-1, e.target.checked)));
  const range = $('#rng-cortex');
  range.addEventListener('input', () => {
    $('#rng-cortex-out').textContent = `${range.value}%`;
    withViewer((v) => v.setCortexOpacity(Number(range.value) / 100));
  });
  $('#search').addEventListener('input', (e) => filterRegions(e.target.value));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (state.region || state.proc) && state.tab !== 'quiz') wholeBrain();
  });
}

function buildLegend() {
  const body = $('#legend-body');
  const list = (rs, shape) => el('ul', { class: 'legend__list' }, ...rs.map((r) => el('li', {}, swatch(r.color, shape), r.name)));
  for (const g of GROUPS) body.append(el('h3', { text: g.title }), list(REGIONS.filter((r) => r.group === g.id)));
  body.append(
    el('h3', { text: 'Signal pathways' }),
    list(PROCESSES.map((p) => ({ color: p.color, name: p.name })), 'bar'),
    el('p', { class: 'muted small', text: 'Solid colour = region. Glowing line with arrow = pathway. Dimmed regions are not involved in the current step. Gyri and functional areas appear on the cortex when switched on in View options.' }),
  );
  if (window.matchMedia('(min-width: 900px)').matches) $('#legend').open = true;
}

// ------------------------------------------------------------------ hover tooltip

function bindTooltip() {
  const tip = $('#tooltip');
  viewer.onHover = (id, x, y) => {
    if (!id) { tip.hidden = true; return; }
    const r = REGION_BY_ID[id];
    tip.textContent = r.name;
    tip.style.setProperty('--c', r.color);
    tip.style.left = `${x + 14}px`;
    tip.style.top = `${y + 16}px`;
    tip.hidden = false;
  };
}

// ------------------------------------------------------------------ startup

function applyHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  const r = params.get('r'), p = params.get('p');
  if (r && REGION_BY_ID[r]) selectRegion(r);
  else if (p && PROCESS_BY_ID[p]) {
    const n = Math.max(1, Number(params.get('s')) || 1);
    startProcess(p, { play: false, step: Math.min(n, PROCESS_BY_ID[p].steps.length) - 1 });
  }
}

async function start() {
  let theme = 'dark';
  try { theme = localStorage.getItem('brain-theme') || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); } catch (e) { /* ignore */ }
  buildRegionList();
  buildProcessList();
  buildLegend();
  bindTabs();
  bindToolbar();
  applyTheme(theme);
  renderRegion();
  renderProcess();
  renderQuiz();

  viewer = new BrainViewer({
    wrap: $('#stage'),
    canvas: $('#canvas'),
    labelLayer: $('#labels'),
    onPick: (id) => {
      if (state.tab === 'quiz') return;
      if (id) selectRegion(id); else if (state.region) selectRegion(null);
    },
  });
  viewer.onContextLost = () => {
    $('#fallback-reason').textContent = 'The graphics context was lost. Reload the page to restore the 3D view.';
    $('#fallback').hidden = false;
  };
  viewer.onContextRestored = () => { $('#fallback').hidden = true; };

  const res = await viewer.init();
  $('#loading').hidden = true;
  if (!res.ok) {
    $('#fallback').hidden = false;
    if (res.reason) $('#fallback-reason').textContent = `The 3D view couldn’t start (${res.reason}).`;
    $('#hint').hidden = true;
    for (const id of ['btn-labels', 'btn-inside', 'btn-rotate', 'btn-reset', 'btn-shot']) $('#' + id).disabled = true;
    for (const b of document.querySelectorAll('[data-view], #chk-areas, #chk-gyri, #chk-left, #chk-right, #rng-cortex')) b.disabled = true;
    $('#canvas').hidden = true;
  } else bindTooltip();
  document.body.dataset.ready = res.ok ? 'true' : 'fallback';
  window.__brain = { viewer, state }; // handy for debugging in the console
  applyHash();
  window.addEventListener('hashchange', applyHash);
}

start().catch((err) => {
  console.error(err);
  $('#loading').hidden = true;
  $('#fallback').hidden = false;
  $('#fallback-reason').textContent = `Something went wrong while starting (${err.message}).`;
  document.body.dataset.ready = 'error';
});
