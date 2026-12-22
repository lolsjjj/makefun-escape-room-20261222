// main.js — THE TIDE BELL wiring: state, clicks, panels, timer, endings.
// Author: lolsjjj. Puzzle rules live in puzzles.js; this file only presents.

import { HOTSPOTS, TOTAL_HOTSPOTS, hotspotById } from './hotspots.js';
import { renderScene } from './scene.js';
import { renderInventoryBar, describeSelected } from './inventory.js';
import { nextHint } from './hints.js';
import {
  ITEMS, createInitialState, deriveStage, objectiveFor, tryDrawerCode, trySafeCode,
  gainItem, hasItem, useItemOn, ringBellNote, turnLampFull, markProgress,
  noteFruitlessClick, hintUnlocked, secondsUntilHint, computeScore, formatClock,
  lampRestored, BELL_PATTERN,
} from './puzzles.js';
import * as sfx from './audio.js';

const SAVE_KEY = 'tide-bell-save-v1';
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

let state = createInitialState();
let selectedItem = null;
let dialDigits = [0, 0, 0];
let keypadEntry = '';
let panelKind = null;
let toastTimer = null;

const $ = (id) => document.getElementById(id);
const roomWrap = $('roomWrap'), panel = $('panel'), overlay = $('overlay');

// ---------- shot presets (real game states, for screenshots) ----------
function applyShotPreset(name) {
  state.started = true;
  if (name === 'cover' || name === 'keypad') {
    state.flags.drawerOpen = true;
    state.flags.readChart = true; state.flags.readLogbook = true;
    state.flags.paintingMoved = true; state.flags.rugLifted = true; state.flags.ventOpen = true;
    ['screwdriver', 'tornPage', 'oilCan', 'matches', 'flare'].forEach((i) => gainItem(state, i));
    state.secondsLeft = 527; state.secondsSinceProgress = 20;
    state.foundHotspots = HOTSPOTS.slice(0, 24).map((h) => h.id);
    if (name === 'keypad') keypadEntry = '87';
  } else if (name === 'logbook') {
    gainItem(state, 'oilCan'); gainItem(state, 'whistle');
    state.flags.readLogbook = true;
    state.secondsLeft = 663; state.secondsSinceProgress = 12;
    state.foundHotspots = HOTSPOTS.slice(0, 9).map((h) => h.id);
    dialDigits = [7, 0, 0];
  } else if (name === 'ending') {
    Object.assign(state.flags, {
      drawerOpen: true, safeOpen: true, paintingMoved: true, rugLifted: true, ventOpen: true,
      panelOpen: true, fuseIn: true, crankIn: true, wickLit: true, padlockOpen: true,
      lanternLit: true, flareFired: true, readLogbook: true, readChart: true,
    });
    ['screwdriver', 'tornPage', 'brassKey', 'oilCan', 'whistle'].forEach((i) => gainItem(state, i));
    state.ending = 'bell';
    state.secondsLeft = 254; state.hintsUsed = 1;
    state.foundHotspots = HOTSPOTS.slice(0, 38).map((h) => h.id);
  }
}

// ---------- rendering ----------
function renderAll() {
  roomWrap.innerHTML = renderScene(state);
  drawHotspotLayer();
  $('inventoryBar').innerHTML = renderInventoryBar(state, selectedItem);
  $('objective').textContent = state.ending ? '' : `Objective: ${objectiveFor(state)}`;
  renderHud();
  document.querySelectorAll('.invSlot').forEach((el) => {
    el.addEventListener('click', () => onInventoryClick(el.dataset.item));
  });
}

function renderHud() {
  $('timer').textContent = formatClock(state.secondsLeft);
  $('timerBox').classList.toggle('urgent', state.secondsLeft <= 120 && !state.ending);
  const btn = $('hintBtn');
  if (state.ending) { btn.disabled = true; btn.textContent = 'Hint'; btn.classList.remove('ready'); return; }
  if (hintUnlocked(state)) {
    btn.disabled = false; btn.textContent = '💡 Hint (H)'; btn.classList.add('ready');
  } else {
    btn.disabled = true; btn.classList.remove('ready');
    btn.textContent = `Hint in ${secondsUntilHint(state)}s`;
  }
}

function drawHotspotLayer() {
  const layer = document.getElementById('hotspotLayer');
  if (!layer) return;
  const NS = 'http://www.w3.org/2000/svg';
  for (const h of HOTSPOTS) {
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', h.x); rect.setAttribute('y', h.y);
    rect.setAttribute('width', h.w); rect.setAttribute('height', h.h);
    rect.setAttribute('rx', '8');
    rect.classList.add('hotspot');
    rect.dataset.id = h.id;
    rect.addEventListener('click', () => onHotspotClick(h.id));
    rect.addEventListener('mouseenter', (e) => showHoverLabel(h.label, e));
    rect.addEventListener('mousemove', (e) => moveHoverLabel(e));
    rect.addEventListener('mouseleave', hideHoverLabel);
    layer.appendChild(rect);
    if (!state.foundHotspots.includes(h.id)) {
      const glint = document.createElementNS(NS, 'circle');
      glint.setAttribute('cx', h.x + h.w - 7); glint.setAttribute('cy', h.y + 7);
      glint.setAttribute('r', '4'); glint.classList.add('hotspotGlint');
      layer.appendChild(glint);
    }
  }
}

function showHoverLabel(text, event) {
  const label = $('hoverLabel');
  label.textContent = selectedItem ? `${ITEMS[selectedItem].name} → ${text}` : text;
  label.hidden = false;
  moveHoverLabel(event);
}
function moveHoverLabel(event) {
  const stage = $('stage').getBoundingClientRect();
  const label = $('hoverLabel');
  label.style.left = `${Math.min(event.clientX - stage.left + 14, stage.width - 220)}px`;
  label.style.top = `${event.clientY - stage.top - 38}px`;
}
function hideHoverLabel() { $('hoverLabel').hidden = true; }

function examine(text) {
  $('examineBar').textContent = text;
  $('srStatus').textContent = text;
}
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3400);
}
function saveGame() {
  if (shotMode) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* private mode */ }
}
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || saved.ending || !saved.started) return false;
    state = Object.assign(createInitialState(), saved);
    return true;
  } catch { return false; }
}

// ---------- inventory ----------
function onInventoryClick(itemId) {
  sfx.playClick();
  // The one inventory-on-inventory combination: oil the rusted crank.
  if (selectedItem && selectedItem !== itemId
      && ((selectedItem === 'oilCan' && itemId === 'crank')
        || (selectedItem === 'crank' && itemId === 'oilCan'))) {
    const result = useItemOn(state, 'oilCan', 'crank');
    examine(result.message);
    if (result.ok) { toast('⚙️ Oiled crank — it turns free now'); sfx.playPickup(); selectedItem = 'oiledCrank'; }
    renderAll(); saveGame();
    return;
  }
  if (itemId === 'tornPage') { openPanel('tornPage'); return; }
  selectedItem = selectedItem === itemId ? null : itemId;
  examine(selectedItem ? describeSelected(selectedItem) : ITEMS[itemId].blurb);
  renderAll();
}

function pickup(itemId, message) {
  gainItem(state, itemId);
  markProgress(state);
  sfx.playPickup();
  toast(`${ITEMS[itemId].icon} Got: ${ITEMS[itemId].name}`);
  examine(message);
  renderAll(); saveGame();
}

// ---------- hotspot clicks ----------
function onHotspotClick(id) {
  if (state.ending) return;
  const spot = hotspotById(id);
  const firstTime = !state.foundHotspots.includes(id);
  if (firstTime) state.foundHotspots.push(id);

  if (selectedItem) {
    const result = useItemOn(state, selectedItem, id);
    if (result.ok) {
      examine(result.message);
      toast('✦ ' + result.message.split('.')[0] + '.');
      if (id === 'lampWick' || id === 'lantern') sfx.playFlame(); else sfx.playUnlock();
      if (!hasItem(state, selectedItem)) selectedItem = null;
      renderAll(); saveGame();
      return;
    }
    if (['fusePanel', 'crankSocket', 'lampWick', 'lantern', 'doorPadlock', 'window'].includes(id)) {
      examine(result.message);
      noteFruitlessClick(state);
      sfx.playWrongBuzz();
      renderHud(); saveGame();
      return;
    }
    // Otherwise fall through and examine the thing itself.
  }

  sfx.playClick();
  const f = state.flags;
  switch (spot.action) {
    case 'takeOil':
      if (!hasItem(state, 'oilCan')) pickup('oilCan', 'You take the oil can. Half full, smelling of paraffin.');
      else examine(spot.examine);
      break;
    case 'takeWhistle':
      if (!hasItem(state, 'whistle')) pickup('whistle', "You take the keeper's whistle. It might not save you, but it is company.");
      else examine(spot.examine);
      break;
    case 'painting':
      if (!f.paintingMoved) {
        f.paintingMoved = true; markProgress(state);
        examine('The painting swings aside on a hidden hinge. Behind it, in a niche: a rusted crank handle!');
        toast('🖼️ Behind the painting: a crank handle');
        renderAll(); saveGame();
      } else if (!hasItem(state, 'crank') && !hasItem(state, 'oiledCrank') && !f.crankIn) {
        pickup('crank', 'You take the crank handle. The joint is rusted stiff — it will not turn dry.');
      } else examine('The niche behind the painting is empty now.');
      break;
    case 'rug':
      if (!f.rugLifted) {
        f.rugLifted = true; markProgress(state);
        examine(f.lanternLit
          ? 'By lantern light: a red signal flare lies flat under the rug.'
          : 'Under the rug, flat against the boards: a red signal flare.');
        toast('🧨 Under the rug: a signal flare');
        renderAll(); saveGame();
      } else if (!hasItem(state, 'flare') && !f.flareFired) {
        pickup('flare', 'You take the signal flare. A boat would see this through any rain.');
      } else examine('Only dust and floorboards under the rug now.');
      break;
    case 'vent':
      if (!f.ventOpen) {
        f.ventOpen = true; markProgress(state);
        examine('The vent slats bend back. Wedged behind them: a waxed box of matches, bone dry.');
        toast('🔥 In the vent: matches');
        renderAll(); saveGame();
      } else if (!hasItem(state, 'matches')) {
        pickup('matches', 'You take the matches. Three left, all good.');
      } else examine('Cold air breathes through the vent. Nothing else hides there.');
      break;
    case 'drawer': openPanel('drawer'); break;
    case 'safe': openPanel('safe'); break;
    case 'logbook':
      f.readLogbook = true; openPanel('logbook'); break;
    case 'chart':
      f.readChart = true; openPanel('chart'); break;
    case 'bell': case 'bellRope': openPanel('bell'); break;
    case 'bellPlate':
      f.readBell = true; examine(spot.examine); break;
    case 'plaque':
      f.readPlaque = true; examine(spot.examine); break;
    case 'lens': case 'wick':
      if (deriveStage(state) === 'finale') openPanel('finale');
      else examine(`${spot.examine} Lamp: fuse ${f.fuseIn ? '✓' : '✗'} · crank ${f.crankIn ? '✓' : '✗'} · wick ${f.wickLit ? 'lit ✓' : 'dark ✗'}.`);
      break;
    case 'door': case 'padlock':
      if (deriveStage(state) === 'finale') openPanel('finale');
      else if (f.padlockOpen) examine('The padlock hangs open, but tide-pressure holds the door. Restore the lamp — light and signal are the way out now.');
      else examine(spot.examine + (hasItem(state, 'brassKey') ? ' Select the brass key, then click the padlock.' : ''));
      break;
    case 'fusePanel':
      examine(f.panelOpen
        ? (f.fuseIn ? 'The fuse sits seated, warm. The lamp circuit hums faintly.' : 'The panel is open. An empty fuse slot, blackened at the edges, waits for a fuse.')
        : spot.examine + (hasItem(state, 'screwdriver') ? ' Select the screwdriver, then click the panel.' : ''));
      break;
    case 'crankSocket':
      examine(f.crankIn ? 'The oiled crank is seated and turns the lens gear smoothly.'
        : spot.examine + (hasItem(state, 'oiledCrank') ? ' Select the oiled crank, then click the socket.' : ''));
      break;
    case 'window':
      examine(spot.examine + (hasItem(state, 'flare') ? ' Select the flare, then click the window to fire it.' : ''));
      break;
    case 'lantern':
      examine(f.lanternLit ? 'The storm lantern burns steady, a small brave sun.' : spot.examine);
      break;
    default:
      examine(spot.examine);
      if (!firstTime) noteFruitlessClick(state);
  }
  renderHud();
  saveGame();
}

// ---------- panels ----------
function openPanel(kind) {
  panelKind = kind;
  panel.hidden = false;
  panel.classList.remove('shake');
  if (kind === 'drawer') renderDrawerPanel();
  else if (kind === 'safe') renderSafePanel();
  else if (kind === 'logbook') renderLogbookPanel();
  else if (kind === 'chart') renderChartPanel();
  else if (kind === 'tornPage') renderTornPagePanel();
  else if (kind === 'bell' || kind === 'finale') renderBellPanel(kind === 'finale');
}
function closePanel() { panel.hidden = true; panelKind = null; }
function panelShell(title, bodyHtml) {
  panel.innerHTML = `<h2>${title}</h2>${bodyHtml}
    <div class="closeRow"><button id="panelClose">Close (Esc)</button></div>`;
  $('panelClose').addEventListener('click', () => { sfx.playClick(); closePanel(); });
}
function shakePanel() {
  panel.classList.remove('shake');
  void panel.offsetWidth;
  panel.classList.add('shake');
}

function dialRowHtml() {
  return `<div class="dialRow">${dialDigits.map((d, i) => `
    <div class="dial">
      <button data-dial="${i}" data-dir="1" aria-label="Dial ${i + 1} up">▲</button>
      <div class="dialFace">${d}</div>
      <button data-dial="${i}" data-dir="-1" aria-label="Dial ${i + 1} down">▼</button>
    </div>`).join('')}</div>`;
}
function wireDials(onChange) {
  panel.querySelectorAll('[data-dial]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.dial);
      dialDigits[i] = (dialDigits[i] + Number(btn.dataset.dir) + 10) % 10;
      sfx.playDialTick();
      onChange();
    });
  });
}
function tryOpenDrawer() {
  const result = tryDrawerCode(state, dialDigits.join(''));
  if (result.ok) {
    sfx.playUnlock();
    closePanel();
    toast('🪛 Drawer open: screwdriver + torn log page');
    examine('The dials settle — 7-9-4 — and the drawer slides open. Inside: a screwdriver and a torn log page.');
    renderAll(); saveGame();
  } else {
    sfx.playWrongBuzz(); shakePanel(); noteFruitlessClick(state);
    const err = $('panelError'); if (err) err.textContent = result.reason;
    renderHud();
  }
}
function renderDrawerPanel() {
  if (state.flags.drawerOpen) {
    panelShell('🗄️ DESK DRAWER — OPEN', '<p>The drawer stands open, empty now. 7-9-4. The room told you so itself.</p>');
    return;
  }
  panelShell('🗄️ DESK DRAWER · 3 DIALS', `
    <p>Three brass dials. The logbook says the number is already in this room —<br>
    the hour the clock died, then tonight's tide in feet, no dot.</p>
    ${dialRowHtml()}
    <p class="panelError" id="panelError"></p>
    <button id="drawerTry">Try the dials</button>`);
  wireDials(renderDrawerPanelKeepError);
  $('drawerTry').addEventListener('click', tryOpenDrawer);
}
function renderDrawerPanelKeepError() { renderDrawerPanel(); }

function renderSafePanel() {
  if (state.flags.safeOpen) {
    panelShell('🔐 WALL SAFE — OPEN', '<p>The safe stands open. 8-7-3-1: the bell\'s year and the keeper\'s years, joined.</p>');
    return;
  }
  const display = (keypadEntry + '••••').slice(0, 4).split('').join(' ');
  panelShell('🔐 WALL SAFE · KEYPAD', `
    <p>Four digits. The torn page: <i>bell year, last two — then my years keeping this light.</i></p>
    <div class="keypadDisplay">${display}</div>
    <div class="keypadGrid">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-key="${n}">${n}</button>`).join('')}
      <button data-key="clear">C</button><button data-key="0">0</button><button data-key="back">⌫</button>
    </div>
    <p class="panelError" id="panelError"></p>`);
  panel.querySelectorAll('[data-key]').forEach((btn) => {
    btn.addEventListener('click', () => pressKeypad(btn.dataset.key));
  });
}
function pressKeypad(key) {
  if (key === 'clear') keypadEntry = '';
  else if (key === 'back') keypadEntry = keypadEntry.slice(0, -1);
  else if (keypadEntry.length < 4) keypadEntry += key;
  sfx.playKeypadBeep();
  if (keypadEntry.length === 4) {
    const result = trySafeCode(state, keypadEntry);
    if (result.ok) {
      sfx.playUnlock();
      keypadEntry = '';
      closePanel();
      toast('🗝️ Safe open: brass door key + ceramic fuse');
      examine('8-7-3-1. The safe sighs open: a brass door key and a ceramic fuse, wrapped in cloth.');
      renderAll(); saveGame();
      return;
    }
    sfx.playWrongBuzz(); shakePanel(); noteFruitlessClick(state);
    keypadEntry = '';
    renderSafePanel();
    const err = $('panelError'); if (err) err.textContent = result.reason;
    renderHud();
    return;
  }
  renderSafePanel();
}

function renderLogbookPanel() {
  panelShell('📖 THE KEEPER LOGBOOK', `
    <div class="logPage">
      <p><b>Last entry — E. Marlowe.</b> Storm rising, relief keeper due at dusk.
      If the power dies, mind this:</p>
      <p>The <b>desk drawer</b> takes <b>the hour the clock died</b>, then
      <b>tonight's high tide in feet, no dot</b>. Both numbers are in plain sight.
      I never could remember codes, so I let the room remember for me.</p>
      <p>The rest is on the page I tore out and locked in that drawer.
      Ring the bell true and the boat will know. — E.M.</p>
    </div>
    <p>The drawer dials, ready below — the clock stopped at <b>7:12</b>;
    the chart rings <b>9.4 FT</b>.</p>
    ${state.flags.drawerOpen ? '<p><b>Drawer already open.</b></p>' : `${dialRowHtml()}
    <p class="panelError" id="panelError"></p>
    <button id="drawerTry">Try the dials</button>`}`);
  if (!state.flags.drawerOpen) {
    wireDials(renderLogbookPanel);
    $('drawerTry').addEventListener('click', tryOpenDrawer);
  }
}

function renderChartPanel() {
  panelShell('🌊 TIDE TABLE — TONIGHT', `
    <div class="logPage">
      <p><b>HIGH TIDE — 9.4 FT at 21:40</b> (ringed in red pencil)</p>
      <p>Low tide — 1.2 FT. The stair floods an hour before high water.
      Whoever is in the lamp room at 21:40 had better have signalled,
      or be ready to swim.</p>
    </div>
    <p>The clue was never hidden. It was pinned to the wall.</p>`);
}

function renderTornPagePanel() {
  panelShell('📄 TORN LOG PAGE', `
    <div class="logPage">
      <p><b>Safe:</b> bell year, last two — then my years keeping this light.
      Two numbers this room wears openly; join them.</p>
      <p><b>For the boat:</b> ring the tide bell <b>slow, slow, quick, slow, slow</b>.
      Any other pattern and they will think it is only the storm.</p>
      <p>— E.M.</p>
    </div>`);
}

function renderBellPanel(isFinale) {
  const dots = BELL_PATTERN.map((_, i) => (i < state.bellProgress ? '●' : '○')).join(' ');
  panelShell(isFinale ? '🔔 THE WAY OUT' : '🔔 THE TIDE BELL', `
    <p>${isFinale
      ? 'The lamp burns, the padlock hangs open, the tide is at the door. Two ways out:'
      : 'Cast 1887. Ring slow for a long note, quick for a short one. The boat listens for one pattern only — and only once the lamp burns and the door is free.'}</p>
    <div class="bellDots">${dots}</div>
    <div class="bellBtns">
      <button id="ringSlow">🔔 SLOW toll</button>
      <button id="ringQuick">🔔 QUICK strike</button>
    </div>
    ${isFinale ? '<button id="lampFull">🌟 TURN LAMP FULL &amp; ESCAPE BY THE GALLERY</button>' : ''}
    <p class="panelError" id="panelError"></p>`);
  $('ringSlow').addEventListener('click', () => ringBell('slow'));
  $('ringQuick').addEventListener('click', () => ringBell('quick'));
  if (isFinale) $('lampFull').addEventListener('click', () => {
    const result = turnLampFull(state);
    if (result.ok) { closePanel(); showEnding(); }
  });
}
function ringBell(note) {
  sfx.playBellNote(note);
  const bell = document.querySelector('.bellSwing');
  if (bell) { bell.classList.remove('ringing'); void bell.getBoundingClientRect(); bell.classList.add('ringing'); }
  const result = ringBellNote(state, note);
  if (result.complete) { closePanel(); showEnding(); return; }
  if (!result.ok) { noteFruitlessClick(state); shakePanel(); }
  examine(result.message);
  renderBellPanel(panelKind === 'finale');
  const err = $('panelError');
  if (err && !result.ok) err.textContent = result.message;
  renderHud(); saveGame();
}

// ---------- endings / intro ----------
function scoreRows() {
  const s = computeScore(state, TOTAL_HOTSPOTS);
  return `<table class="scoreTable">
    <tr><td>⏱️ Time to spare (${formatClock(state.secondsLeft)})</td><td>+${s.timeBonus}</td></tr>
    <tr><td>🔍 Room explored (${s.hotspotsFound}/${s.totalHotspots} hotspots)</td><td>+${s.exploreBonus}</td></tr>
    ${s.flareBonus ? `<tr><td>🧨 Flare fired</td><td>+${s.flareBonus}</td></tr>` : ''}
    <tr><td>💡 Hints used (${state.hintsUsed})</td><td>−${s.hintPenalty}</td></tr>
    <tr><td>${state.ending === 'bell' ? '🔔 Bell signal ending' : '🌟 Gallery escape ending'}</td><td>+${s.endingBonus}</td></tr>
    <tr class="totalRow"><td>SCORE</td><td>${s.total}</td></tr>
  </table>`;
}
function showEnding() {
  renderAll();
  sfx.playEndingChord();
  const bellEnding = state.ending === 'bell';
  overlay.innerHTML = `<div class="overlayCard">
    <h2>${bellEnding ? '🔔 THE BOAT ANSWERS' : '🌟 OUT BY THE GALLERY'}</h2>
    <p>${bellEnding
      ? 'Slow, slow, quick, slow, slow — and out in the rain a horn replies, long and certain. '
        + 'The lamp turns above you, the tide bell still humming, as the rescue boat shoulders '
        + 'through the white water toward your light. You are going home.'
      : 'You wind the crank to full and the beam cuts the storm in two. The gallery door gives '
        + 'with a shriek of iron; you step out onto the walkway, forty feet above a sea gone mad, '
        + 'and climb down the lee side as the light sweeps past you, over and over, showing the way.'}</p>
    ${scoreRows()}
    <button id="playAgain">↺ Play again</button>
  </div>`;
  overlay.hidden = false;
  $('playAgain').addEventListener('click', restartGame);
  saveGame();
}
function showTideEnding() {
  state.ending = 'tide';
  renderAll();
  overlay.innerHTML = `<div class="overlayCard">
    <h2>🌊 THE TIDE TAKES THE STAIR</h2>
    <p>The gauge tops out. Water finds the door seam, then the floorboards.
    The lamp room keeps its secrets a little longer — but the room remembers
    every clue, and so will you.</p>
    <p>Explored ${state.foundHotspots.length}/${TOTAL_HOTSPOTS} hotspots · ${state.hintsUsed} hints used</p>
    <button id="playAgain">↺ Try again</button>
  </div>`;
  overlay.hidden = false;
  $('playAgain').addEventListener('click', restartGame);
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}
function showIntro() {
  overlay.innerHTML = `<div class="overlayCard">
    <h2>🔔 THE TIDE BELL</h2>
    <p>You are the relief keeper, locked in the lighthouse lamp room as the storm
    takes the power — and the tide takes the stair. The door is padlocked,
    the great lens is dark, and the water is climbing.</p>
    <p><b>Three locks chain together.</b> Every code is written somewhere in this room,
    in plain sight. You have <b>12 minutes</b> before the tide tops the gauge.
    Hints appear only once the room has truly stalled.</p>
    <p>Click the room to search it. Select an item, then click where to use it.</p>
    <button id="startBtn">🌊 Begin — the tide is rising</button>
  </div>`;
  overlay.hidden = false;
  $('startBtn').addEventListener('click', () => {
    state.started = true;
    overlay.hidden = true;
    sfx.playThunder();
    examine('The door slams. The padlock clicks. Somewhere below, the sea starts climbing the stair.');
    renderAll(); saveGame();
  });
}
function restartGame() {
  state = createInitialState();
  selectedItem = null; dialDigits = [0, 0, 0]; keypadEntry = '';
  closePanel();
  overlay.hidden = true;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  examine('');
  showIntro();
  renderAll();
}

// ---------- hint / HUD buttons / keyboard ----------
function useHint() {
  if (state.ending || !hintUnlocked(state)) return;
  const stage = deriveStage(state);
  const hint = nextHint(state, stage);
  sfx.playClick();
  toast(`💡 Hint ${hint.tier}/3`);
  examine(`💡 ${hint.text}`);
  // A hint buys thinking time: the stall clock restarts.
  state.secondsSinceProgress = 0;
  state.fruitlessClicks = 0;
  renderHud(); saveGame();
}
$('hintBtn').addEventListener('click', useHint);
$('muteBtn').addEventListener('click', () => {
  sfx.setMuted(!sfx.isMuted());
  $('muteBtn').textContent = sfx.isMuted() ? '🔇' : '🔊';
});
$('restartBtn').addEventListener('click', restartGame);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closePanel();
  else if (event.key.toLowerCase() === 'h') useHint();
  else if (panelKind === 'safe' && /^[0-9]$/.test(event.key)) pressKeypad(event.key);
  else if (panelKind === 'safe' && event.key === 'Backspace') pressKeypad('back');
});

// ---------- timer ----------
let tickCount = 0;
setInterval(() => {
  if (shotMode || !state.started || state.ending) return;
  state.secondsLeft -= 1;
  state.secondsSinceProgress += 1;
  tickCount += 1;
  if (state.secondsLeft <= 0) { state.secondsLeft = 0; showTideEnding(); return; }
  if (state.secondsLeft === 120) { toast('🌊 Two minutes — the tide is at the door!'); sfx.playThunder(); }
  renderHud();
  if (tickCount % 15 === 0) { renderAll(); saveGame(); } // tide gauge creep
  if (tickCount % 47 === 0) sfx.playRainGust(); // storm breathing on the window
}, 1000);

// ---------- boot ----------
if (shotMode) {
  applyShotPreset(shotMode);
  renderAll();
  if (shotMode === 'cover') {
    examine('Drawer open. Now the safe: bell year + keeper\'s years — both numbers are on this wall.');
  } else if (shotMode === 'keypad') {
    examine('1887 on the bell… 31 years on the plaque. The keypad waits.');
    openPanel('safe');
  } else if (shotMode === 'logbook') {
    examine('The logbook lets the room remember the code: the clock, the chart, the dials.');
    openPanel('logbook');
  } else if (shotMode === 'ending') {
    showEnding();
  }
} else if (loadGame()) {
  renderAll();
  examine('The storm is still here. So are you. The tide has not waited.');
} else {
  renderAll();
  showIntro();
}
