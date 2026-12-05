// The engine, grown from Skolappar's starter: store on the device, play data, sound made in the
// browser, recorded lines – plus what these games need: dragging (or tapping) things to a place,
// a hint and a wiggle after a wrong try, Kotten showing the way after two.
import { APP, THINGS, BINS, FOREST, SORT, SOIL, REUSE, GAMES, PRAISE } from './tasks.js';

const $ = (id) => document.getElementById(id);
const show = (name) => ['start', 'play', 'done'].forEach((s) => { $(s).hidden = s !== name; });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pic = (id) => `bilder/${id}.svg`;
const el = (tag, cls, attrs = {}) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, attrs);

// ---- progress, on this device only ----
const store = {
  read() { try { return JSON.parse(localStorage.getItem(APP.storageKey)) || {}; } catch { return {}; } },
  write(patch) { try { localStorage.setItem(APP.storageKey, JSON.stringify({ ...this.read(), ...patch })); } catch { /* private mode */ } },
};
const report = (name, value) => window.skolappar?.event(name, value);

(() => {
  const meta = (name) => document.querySelector(`meta[name="skolappar:${name}"]`)?.content?.trim();
  if (meta('version')) $('version').textContent = `Version ${meta('version')}${meta('updated') ? ` · uppdaterad ${meta('updated')}` : ''}`;
})();

// ---- sound effects, made in the browser ----
let soundOn = store.read().sound !== false;
let ctx;
function tone(notes) {
  if (!soundOn) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    let at = ctx.currentTime;
    for (const [hz, s] of notes) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = hz; g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + s);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + s); at += s * 0.8;
    }
  } catch { /* no sound here */ }
}
const sounds = {
  right: () => tone([[660, 0.12], [880, 0.2]]),
  wrong: () => tone([[300, 0.18], [260, 0.22]]),
  plop: () => tone([[520, 0.08], [390, 0.12]]),
  done: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
};

// ---- recorded lines: ljud/<id>.mp3. say() resolves when the line has ended (or at once without sound).
// No browser speech: without a file the line is simply not heard. ----
let playing = null;
let finishPlaying = null;
function stopVoice() {
  if (playing) { playing.pause(); playing = null; }
  if (finishPlaying) { const f = finishPlaying; finishPlaying = null; f(false); }
}
// resolves true when the line was heard to its end (or there is no sound), false when another line cut in
function say(id) {
  stopVoice();
  if (!soundOn || !id) return Promise.resolve(true);
  return new Promise((resolve) => {
    const a = new Audio(`ljud/${id}.mp3`);
    playing = a; finishPlaying = resolve;
    const end = () => { if (playing === a) { playing = null; finishPlaying = null; resolve(true); } };
    a.addEventListener('ended', end); a.addEventListener('error', end);
    a.play().catch(end);
  });
}
async function sayAll(ids) { for (const id of ids) if (!(await say(id))) return false; return true; }

function paintSound() {
  for (const b of [$('sound'), $('sound2')]) {
    b.textContent = soundOn ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', String(soundOn));
    b.setAttribute('aria-label', soundOn ? 'Ljud på' : 'Ljud av');
  }
}
function toggleSound() {
  soundOn = !soundOn;
  store.write({ sound: soundOn });
  if (!soundOn) { stopVoice(); report('sound_off'); }
  paintSound();
}

// ---- Kotten's face ----
// load every mood once, so a change of face is instant
for (const m of ['vantar', 'godkand', 'forsok', 'granskar', 'gillar', 'jublar']) Object.assign(new Image(), { src: `kotten/${m}.svg` });
function kotten(mood) { $('kotten').src = `kotten/${mood}.svg`; }

// ---- dragging or tapping: a thing can be dragged onto a place ([data-drop]) or tapped ----
let busy = false;
function draggable(node, { onDrop, onTap }) {
  node.classList.add('draggable');
  node.addEventListener('pointerdown', (e) => {
    if (busy || node.dataset.gone) return;
    e.preventDefault();
    try { node.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const sx = e.clientX; const sy = e.clientY; let moved = false; let over = null;
    node.classList.add('dragging');
    const target = (x, y) => document.elementsFromPoint(x, y).map((t) => t.closest('[data-drop]')).find((t) => t && t !== node && !node.contains(t));
    const move = (ev) => {
      const dx = ev.clientX - sx; const dy = ev.clientY - sy;
      if (Math.hypot(dx, dy) > 10) moved = true;
      if (!moved) return;
      node.style.transform = `translate(${dx}px, ${dy}px) scale(1.1)`;
      const t = target(ev.clientX, ev.clientY);
      if (t !== over) { over?.classList.remove('over'); t?.classList.add('over'); over = t; }
    };
    const up = (ev) => {
      node.removeEventListener('pointermove', move); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up);
      node.classList.remove('dragging'); over?.classList.remove('over');
      if (!moved || ev.type === 'pointercancel') { node.style.transform = ''; if (!moved) onTap?.(); return; }
      const t = target(ev.clientX, ev.clientY);
      if (t) onDrop(t); else back(node);
    };
    node.addEventListener('pointermove', move); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  });
}
function back(node) {
  node.classList.add('returning'); node.style.transform = '';
  setTimeout(() => node.classList.remove('returning'), 350);
}
function wiggle(node) {
  if (!node) return;
  node.classList.remove('wiggle'); void node.offsetWidth; node.classList.add('wiggle');
  setTimeout(() => node.classList.remove('wiggle'), 700);
}
// move a thing into a place and let it vanish there
async function flyInto(node, place, { keep = false } = {}) {
  const a = node.getBoundingClientRect(); const b = place.getBoundingClientRect();
  const cur = new DOMMatrixReadOnly(getComputedStyle(node).transform);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2) + cur.m41; const dy = b.top + b.height / 2 - (a.top + a.height / 2) + cur.m42;
  node.classList.add('flying');
  node.style.transform = `translate(${dx}px, ${dy}px) scale(${keep ? 0.8 : 0.25})`;
  if (!keep) node.style.opacity = '0';
  await wait(450);
  node.classList.remove('flying');
}

// ---- a round ----
let game; let round;
const say1 = (ids) => { round.line = ids; return sayAll([].concat(ids)); };

function progress() {
  const p = $('progress'); p.replaceChildren();
  for (let i = 0; i < round.total; i++) p.append(el('span', i < round.done ? 'leaf full' : 'leaf', { textContent: i < round.done ? '✓' : '' }));
  p.setAttribute('aria-valuemax', String(round.total)); p.setAttribute('aria-valuenow', String(round.done));
}
function caption(text) { $('caption').textContent = text; }

function startGame(g) {
  game = GAMES.find((x) => x.id === g);
  const total = g === 'skog' ? FOREST.glades.length : APP.roundLength;
  round = { game: g, total, done: 0, firstTry: 0, wrong: 0, collected: [], tasks: plan(g), line: null };
  show('play');
  $('stage').className = `stage stage-${g}`;
  report('round_start');
  report('level', GAMES.indexOf(game) + 1);
  progress();
  next(true);
}

function plan(g) {
  if (g === 'skog') {
    return FOREST.glades.map(([l, n]) => ({ litter: shuffle(FOREST.litter).slice(0, l), nature: shuffle(FOREST.nature).slice(0, n) }));
  }
  if (g === 'sortera') {
    // one of each bin first, so every bin is used, then the bonus
    const by = (bin) => shuffle(SORT.items.filter((i) => THINGS[i].bin === bin))[0];
    return [...shuffle(SORT.bins.map(by)).map((item) => ({ item, bins: SORT.bins, ask: SORT.ask(item) })), shuffle(SORT.bonus)[0]];
  }
  if (g === 'jord') {
    const yes = shuffle(SOIL.yes); const no = shuffle(SOIL.no);
    return shuffle([...yes.slice(0, 3), ...no.slice(0, 2)]).map((item) => ({ item }));
  }
  return shuffle(REUSE).map((r) => ({ ...r }));
}

function next(first = false) {
  const task = round.tasks[round.done];
  round.task = task; round.wrong = 0;
  busy = false;
  kotten('vantar'); caption('');
  const stage = $('stage'); stage.replaceChildren();
  ({ skog: forest, sortera: sorting, jord: soil, aterbruk: reuse })[round.game](stage, task, first);
}

async function taskDone(line) {
  busy = true;
  round.done += 1;
  if (round.wrong === 0) round.firstTry += 1;
  progress();
  kotten('godkand'); sounds.right();
  const r = round;
  await Promise.all([say1(line), wait(1300)]);
  if (r !== round || $('play').hidden) return;
  if (round.done >= round.total) finish(); else next();
}

// a wrong try: a kind spoken hint, the thing wiggles; after two, Kotten shows the answer
function wrongTry(node, hintLine, showNode, text) {
  round.wrong += 1;
  report('hint');
  sounds.wrong(); wiggle(node);
  kotten('forsok');
  caption(text);
  if (round.wrong >= 2 && showNode) {
    kotten('granskar');
    showAnswer(showNode);
    say1([hintLine, 'visa']);
  } else say1(hintLine);
}
function showAnswer(nodes) {
  for (const n of [].concat(nodes)) n.classList.add('show-me');
}

// ---- game 1: the forest ----
function forest(stage, task, first) {
  stage.append(el('img', 'backdrop', { src: pic('skog'), alt: '' }));
  const bag = el('div', 'bag', { ariaLabel: 'Soppåsen' }); bag.dataset.drop = 'bag';
  bag.innerHTML = '<svg viewBox="0 0 100 110" aria-hidden="true"><path d="M30 20 q-6 -14 8 -16 q8 6 12 14 q4 -8 12 -14 q14 2 8 16 z" fill="#4a5a52" stroke="#1d2621" stroke-width="4" stroke-linejoin="round"/><path d="M18 24 h64 q10 0 10 14 l-4 54 q-2 14 -16 14 h-44 q-14 0 -16 -14 l-4 -54 q0 -14 10 -14z" fill="#5b6e63" stroke="#1d2621" stroke-width="4" stroke-linejoin="round"/><path d="M32 46 q4 30 0 50 M68 46 q-4 30 0 50" stroke="#475850" stroke-width="3" fill="none"/></svg>';
  stage.append(bag);
  // places on the ground (percent of the stage), shuffled
  const spots = shuffle([[12, 48], [36, 62], [60, 46], [14, 74], [44, 82], [70, 70], [28, 40]]);
  const things = shuffle([...task.litter.map((id) => ({ id, litter: true })), ...task.nature.map((id) => ({ id, litter: false }))]);
  let left = task.litter.length;
  const litterNodes = [];
  things.forEach((t, i) => {
    const [x, y] = spots[i];
    const node = el('button', `thing ${t.litter ? 'litter' : 'nature'}`, { type: 'button', ariaLabel: THINGS[t.id].name });
    node.style.left = `${x}%`; node.style.top = `${y}%`;
    node.append(el('img', '', { src: pic(t.id), alt: '' }));
    stage.append(node);
    if (t.litter) litterNodes.push(node);
    const collect = async () => {
      busy = true;
      node.classList.remove('show-me');
      await flyInto(node, bag);
      node.dataset.gone = '1'; node.hidden = true;
      sounds.plop(); wiggle(bag);
      round.collected.push(t.id);
      left -= 1;
      if (left === 0) { await wait(250); taskDone('skog-rent'); return; }
      kotten('gillar'); caption('Ja! Det är skräp.');
      busy = false;
      say1(PRAISE[(task.litter.length - left - 1) % PRAISE.length]);
    };
    const keep = () => {
      back(node);
      wrongTry(node, FOREST.keep[t.id], litterNodes.filter((n) => !n.dataset.gone), `${cap(THINGS[t.id].a)} hör till skogen. Låt ${t.id === 'lov' ? 'det' : 'den'} ligga.`);
    };
    draggable(node, {
      onTap: () => (t.litter ? collect() : keep()),
      onDrop: (place) => (place === bag ? (t.litter ? collect() : keep()) : back(node)),
    });
  });
  caption('Dra skräpet till påsen.');
  say1(game.intro);
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---- the bins (drawn here: colour + the picture of what goes in + the word) ----
function binNode(key) {
  const b = BINS[key];
  const node = el('button', `bin bin-${b.kind || 'bin'}`, { type: 'button', ariaLabel: b.name });
  node.dataset.drop = key;
  node.style.setProperty('--c', b.color);
  const shape = b.kind === 'machine'
    ? '<rect x="8" y="6" width="84" height="108" rx="10" fill="var(--c)" stroke="#1d2233" stroke-width="4"/><rect x="30" y="16" width="40" height="8" rx="4" fill="#1d2233"/><rect x="22" y="96" width="56" height="8" rx="4" fill="#e8e8e8"/>'
    : b.kind === 'box'
      ? '<rect x="12" y="20" width="76" height="94" rx="10" fill="var(--c)" stroke="#1d2233" stroke-width="4"/><rect x="34" y="28" width="32" height="7" rx="3.5" fill="#1d2233"/>'
      : '<rect x="6" y="10" width="88" height="14" rx="6" fill="var(--c)" stroke="#1d2233" stroke-width="4" class="lid"/><path d="M12 28 h76 l-7 80 q-1 8 -9 8 h-44 q-8 0 -9 -8z" fill="var(--c)" stroke="#1d2233" stroke-width="4" stroke-linejoin="round"/>';
  node.innerHTML = `<svg viewBox="0 0 100 120" aria-hidden="true">${shape}<circle cx="50" cy="66" r="29" fill="#fff" stroke="#1d2233" stroke-width="3"/></svg><img src="${pic(b.pic)}" alt=""><span class="bin-name">${b.name}</span>`;
  return node;
}

// ---- game 2: sorting ----
function sorting(stage, task, first) {
  const item = el('div', 'item-spot');
  const node = el('button', 'thing big', { type: 'button', ariaLabel: THINGS[task.item].name });
  node.append(el('img', '', { src: pic(task.item), alt: '' }));
  item.append(node);
  const bins = el('div', `bins n${task.bins.length}`);
  const right = THINGS[task.item].bin;
  const nodes = task.bins.map(binNode);
  bins.append(...nodes);
  stage.append(item, bins);
  const choose = async (place) => {
    if (busy) return;
    if (place.dataset.drop === right) {
      busy = true;
      nodes.forEach((n) => n.classList.remove('show-me'));
      await flyInto(node, place);
      wiggle(place);
      round.collected.push(task.item);
      caption(`Ja! ${BINS[right].name}.`);
      taskDone(BINS[right].right);
    } else {
      back(node);
      wiggle(node);
      wrongTry(place, task.bins.length === 4 ? BINS[right].hint : task.ask, nodes.find((n) => n.dataset.drop === right), `Nästan! Den ska till ${BINS[right].to}.`);
    }
  };
  nodes.forEach((n) => n.addEventListener('click', () => choose(n)));
  draggable(node, { onDrop: choose, onTap: () => say1(task.ask) });
  caption(`Vart ska ${THINGS[task.item].def}?`);
  if (first) say1([game.intro, task.ask]); else say1(task.ask);
}

// ---- game 3: what becomes soil ----
function soil(stage, task, first) {
  const item = el('div', 'item-spot');
  const node = el('button', 'thing big', { type: 'button', ariaLabel: THINGS[task.item].name });
  node.append(el('img', '', { src: pic(task.item), alt: '' }));
  item.append(node);
  const places = el('div', 'bins n2');
  const heap = el('button', 'place compost', { type: 'button', ariaLabel: 'Komposten' }); heap.dataset.drop = 'compost';
  heap.innerHTML = `<img src="${pic('kompost')}" alt=""><span class="bin-name">Kompost</span><svg class="sprout" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 58 v-26" stroke="#2f7d4f" stroke-width="5" stroke-linecap="round"/><path d="M30 36 q-22 -2 -22 -22 q20 0 22 22z" fill="#5cb85c" stroke="#1d2621" stroke-width="3"/><path d="M30 30 q20 -2 22 -22 q-22 0 -22 22z" fill="#7ccc63" stroke="#1d2621" stroke-width="3"/></svg>`;
  const bin = el('button', 'place trash', { type: 'button', ariaLabel: 'Soptunnan' }); bin.dataset.drop = 'trash';
  bin.innerHTML = '<svg viewBox="0 0 100 120" aria-hidden="true"><rect x="6" y="10" width="88" height="14" rx="6" fill="#7d8791" stroke="#1d2233" stroke-width="4"/><path d="M12 28 h76 l-7 80 q-1 8 -9 8 h-44 q-8 0 -9 -8z" fill="#8f99a3" stroke="#1d2233" stroke-width="4" stroke-linejoin="round"/><path d="M34 46 v52 M50 46 v52 M66 46 v52" stroke="#6c757e" stroke-width="5" stroke-linecap="round"/></svg><span class="bin-name">Soptunna</span>';
  places.append(heap, bin);
  stage.append(item, places);
  const yes = THINGS[task.item].soil === true;
  const right = yes ? heap : bin;
  const choose = async (place) => {
    if (busy) return;
    if (place === right) {
      busy = true;
      [heap, bin].forEach((n) => n.classList.remove('show-me'));
      await flyInto(node, place);
      round.collected.push(task.item);
      if (yes) { heap.classList.add('grow'); caption('Ja! Den blir till ny jord.'); } else caption('Ja! Den blir aldrig jord.');
      taskDone(yes ? 'kompost-ja' : 'kompost-inte');
    } else {
      busy = true;
      if (!yes) {
        // it lies there in the compost, the same as before – and comes back
        await flyInto(node, heap, { keep: true });
        wiggle(node);
        await wait(500);
      }
      back(node);
      busy = false;
      wrongTry(node, yes ? 'kompost-hint-ja' : 'kompost-hint-inte', right, yes ? 'Den kan bli jord. Prova komposten.' : 'Den blir inte jord. Den ligger kvar, år efter år.');
    }
  };
  [heap, bin].forEach((n) => n.addEventListener('click', () => choose(n)));
  draggable(node, { onDrop: (p) => choose(p), onTap: () => say1('kompost-fraga') });
  caption('Blir den här jord?');
  if (first) say1([game.intro, 'kompost-fraga']); else say1('kompost-fraga');
}

// ---- game 4: återbruk ----
function reuse(stage, task, first) {
  const item = el('div', 'item-spot');
  const node = el('button', 'thing big', { type: 'button', ariaLabel: THINGS[task.from].name });
  node.append(el('img', '', { src: pic(task.from), alt: '' }));
  item.append(node);
  const others = shuffle(REUSE.filter((r) => r.to !== task.to)).slice(0, 2).map((r) => r.to);
  const opts = el('div', 'bins n3');
  const nodes = shuffle([task.to, ...others]).map((id) => {
    const o = el('button', 'place option', { type: 'button', ariaLabel: THINGS[id].name });
    o.dataset.drop = id;
    o.append(el('img', '', { src: pic(id), alt: '' }));
    return o;
  });
  opts.append(...nodes);
  stage.append(item, opts);
  const right = nodes.find((n) => n.dataset.drop === task.to);
  const choose = async (place) => {
    if (busy) return;
    if (place === right) {
      busy = true;
      nodes.forEach((n) => n.classList.remove('show-me'));
      back(node);
      // the old thing turns into the new one
      node.classList.add('magic');
      await wait(350);
      node.querySelector('img').src = pic(task.to);
      node.setAttribute('aria-label', THINGS[task.to].name);
      right.classList.add('chosen');
      round.collected.push(task.to);
      caption(`Ja! ${cap(THINGS[task.from].def)} blev ${THINGS[task.to].a}.`);
      taskDone(task.done);
    } else {
      back(node);
      wrongTry(place, 'aterbruk-hint', right, 'Nästan! Titta noga.');
    }
  };
  nodes.forEach((n) => n.addEventListener('click', () => choose(n)));
  draggable(node, { onDrop: choose, onTap: () => say1(task.ask) });
  caption(`Vad kan ${THINGS[task.from].def} bli?`);
  if (first) say1([game.intro, task.ask]); else say1(task.ask);
}

// ---- the end of a round ----
function finish() {
  const played = store.read().played || {};
  played[round.game] = (played[round.game] || 0) + 1;
  store.write({ played });
  report('round_done', Math.round((round.firstTry / round.total) * 100));
  const col = $('collection'); col.replaceChildren();
  for (const id of round.collected.slice(-8)) col.append(el('img', '', { src: pic(id), alt: THINGS[id].name }));
  const party = $('party'); party.replaceChildren();
  ['🍃', '⭐', '🍂', '✨', '🌱', '⭐', '🍃', '✨', '🌼', '🍂'].forEach((s, i, all) => {
    const span = el('span', '', { textContent: s });
    const a = (i / all.length) * Math.PI * 2;
    span.style.setProperty('--dx', `${Math.cos(a) * 40}vmin`); span.style.setProperty('--dy', `${Math.sin(a) * 34}vmin`);
    party.append(span);
  });
  show('done');
  sounds.done();
  setTimeout(() => { if (!$('done').hidden) say('klar'); }, 500);
  paintGames();
}

function goHome() { stopVoice(); busy = false; game = null; show('start'); $('start').scrollTop = 0; paintGames(); }

// ---- the start screen: four pictures ----
const TILE = {
  skog: ['skog'],
  sortera: ['bins'],
  jord: ['appelskrutt', 'kompost'],
  aterbruk: ['glasburk', 'pennburk'],
};
function paintGames() {
  const played = store.read().played || {};
  const box = $('games'); box.replaceChildren();
  for (const g of GAMES) {
    const b = el('button', `game game-${g.id}`, { type: 'button', ariaLabel: g.name });
    const art = el('div', 'game-art');
    if (g.id === 'sortera') {
      for (const k of SORT.bins) { const d = el('span', 'mini-bin'); d.style.setProperty('--c', BINS[k].color); d.append(el('img', '', { src: pic(BINS[k].pic), alt: '' })); art.append(d); }
    } else if (g.id === 'skog') {
      art.append(el('img', 'cover', { src: pic('skog'), alt: '' }), el('img', 'on-cover', { src: pic('plastflaska'), alt: '' }));
    } else {
      const [a, z] = TILE[g.id];
      art.append(el('img', '', { src: pic(a), alt: '' }), el('span', 'arrow', { textContent: '→' }), el('img', '', { src: pic(z), alt: '' }));
    }
    b.append(art, el('span', 'game-name', { textContent: g.name }));
    if (played[g.id]) b.append(el('span', 'badge', { textContent: '★', ariaLabel: 'spelad' }));
    b.addEventListener('click', () => startGame(g.id));
    box.append(b);
  }
}

// ---- wiring ----
paintSound();
paintGames();
$('hello').addEventListener('click', () => { wiggle($('hello')); say('hej'); });
$('sound').addEventListener('click', toggleSound);
$('sound2').addEventListener('click', toggleSound);
$('speak').addEventListener('click', () => { if (round?.line) sayAll([].concat(round.line)); });
$('home').addEventListener('click', goHome);
$('home2').addEventListener('click', goHome);
$('again').addEventListener('click', () => startGame(round.game));
$('kotten-btn').addEventListener('click', () => { if (round?.line) sayAll([].concat(round.line)); });
