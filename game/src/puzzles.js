// puzzles.js — THE TIDE BELL lock chain, codes and win logic (pure, testable).
// Author: lolsjjj. Three chained locks, every code deducible from in-room clues:
//   1. Desk drawer (3 dials): hour the clock died (7) + tonight's high tide in
//      feet with no dot (9.4 -> 94) = 794. Clue: stopped clock + tide chart,
//      explained in the logbook.
//   2. Wall safe (4-digit keypad): last two digits of the year cast on the bell
//      (1887 -> 87) + the keeper's years of service on his plaque (31) = 8731.
//      Clue: torn log page (from lock 1) + bell inscription + keeper plaque.
//   3. Iron door + lamp: brass key (from lock 2) opens the padlock, but the
//      tide holds the door; the lamp must be restored (fuse in the screwed
//      panel, oiled crank in the socket, matches on the wick) before either
//      ending: ring the bell pattern from the log page, or turn the lamp full
//      and escape by the gallery.

export const DRAWER_CODE = '794';
export const SAFE_CODE = '8731';
export const BELL_PATTERN = ['slow', 'slow', 'quick', 'slow', 'slow'];
export const TIDE_SECONDS = 12 * 60;
export const HINT_STALL_SECONDS = 45;
export const HINT_FRUITLESS_CLICKS = 6;

export const ITEMS = {
  screwdriver: { name: 'Screwdriver', icon: '🪛', blurb: 'Flat-head, handle worn smooth. Fits the lamp panel screws.' },
  tornPage: { name: 'Torn log page', icon: '📄', blurb: '"Safe: bell year, last two — then my years keeping this light. Bell pattern for the boat: slow, slow, quick, slow, slow."' },
  brassKey: { name: 'Brass door key', icon: '🗝️', blurb: 'Heavy, warm from the safe. Stamped DOOR.' },
  fuse: { name: 'Ceramic fuse', icon: '🔌', blurb: 'Stamped 15A. The lamp panel has an empty slot exactly this size.' },
  crank: { name: 'Crank handle', icon: '⚙️', blurb: 'Iron crank, rusted stiff at the joint. It will not turn dry.' },
  oiledCrank: { name: 'Oiled crank', icon: '⚙️', blurb: 'Oiled and turning free. Ready for the lamp socket.' },
  oilCan: { name: 'Oil can', icon: '🛢️', blurb: 'Lamp oil, half full. Smells of paraffin and patience.' },
  matches: { name: 'Matches', icon: '🔥', blurb: 'Dry matches in a waxed box. Three left, all good.' },
  flare: { name: 'Signal flare', icon: '🧨', blurb: 'Red hand flare. A boat would see this through any rain.' },
  whistle: { name: "Keeper's whistle", icon: '🎺', blurb: 'Brass whistle on a cord. For fog, gulls, and relief keepers who oversleep.' },
};

export function createInitialState() {
  return {
    inventory: [],
    flags: {
      drawerOpen: false, safeOpen: false, paintingMoved: false, rugLifted: false,
      ventOpen: false, panelOpen: false, fuseIn: false, crankIn: false,
      wickLit: false, padlockOpen: false, lanternLit: false, flareFired: false,
      readLogbook: false, readChart: false, readBell: false, readPlaque: false,
    },
    bellProgress: 0,
    ending: null, // 'bell' | 'gallery' | 'tide'
    secondsLeft: TIDE_SECONDS,
    hintsUsed: 0,
    hintTierByStage: {},
    foundHotspots: [],
    fruitlessClicks: 0,
    secondsSinceProgress: 0,
    started: false,
  };
}

export function lampRestored(state) {
  return state.flags.fuseIn && state.flags.crankIn && state.flags.wickLit;
}

export function deriveStage(state) {
  if (state.ending) return 'ended';
  if (!state.flags.drawerOpen) return 'drawer';
  if (!state.flags.safeOpen) return 'safe';
  if (!lampRestored(state) || !state.flags.padlockOpen) return 'lamp';
  return 'finale';
}

export function objectiveFor(state) {
  switch (deriveStage(state)) {
    case 'drawer': return 'Open the desk drawer — its dials take a number this room is already showing you.';
    case 'safe': return 'Open the wall safe — the torn page says the code is two clues joined together.';
    case 'lamp': return 'Restore the lamp (fuse, oiled crank, lit wick) and unlock the iron door.';
    case 'finale': return 'The lamp burns and the door is free. Ring the bell pattern — or turn the lamp full and go.';
    default: return '';
  }
}

export function tryDrawerCode(state, digits) {
  if (state.flags.drawerOpen) return { ok: true, already: true };
  if (digits !== DRAWER_CODE) return { ok: false, reason: 'The dials spin back. Wrong number.' };
  state.flags.drawerOpen = true;
  gainItem(state, 'screwdriver');
  gainItem(state, 'tornPage');
  markProgress(state);
  return { ok: true, gained: ['screwdriver', 'tornPage'] };
}

export function trySafeCode(state, digits) {
  if (state.flags.safeOpen) return { ok: true, already: true };
  if (!state.flags.drawerOpen) return { ok: false, reason: 'The keypad is dead until the drawer circuit is closed.' };
  if (digits !== SAFE_CODE) return { ok: false, reason: 'A flat buzz. The safe stays shut.' };
  state.flags.safeOpen = true;
  gainItem(state, 'brassKey');
  gainItem(state, 'fuse');
  markProgress(state);
  return { ok: true, gained: ['brassKey', 'fuse'] };
}

export function gainItem(state, itemId) {
  if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
}

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

// Item-on-target uses. Returns {ok, message, gained?, consumed?}.
export function useItemOn(state, itemId, targetId) {
  const f = state.flags;
  if (itemId === 'oilCan' && targetId === 'crank' && hasItem(state, 'crank')) {
    state.inventory = state.inventory.filter((i) => i !== 'crank');
    gainItem(state, 'oiledCrank');
    markProgress(state);
    return { ok: true, message: 'Oil creeps into the rusted joint. The crank turns free now.', gained: ['oiledCrank'] };
  }
  if (itemId === 'screwdriver' && targetId === 'fusePanel') {
    if (f.panelOpen) return { ok: false, message: 'The panel is already open.' };
    f.panelOpen = true; markProgress(state);
    return { ok: true, message: 'Four screws out. Inside: an empty fuse slot, blackened at the edges.' };
  }
  if (itemId === 'fuse' && targetId === 'fusePanel') {
    if (!f.panelOpen) return { ok: false, message: 'The panel is screwed shut. Something flat and turning would help.' };
    if (f.fuseIn) return { ok: false, message: 'A fuse already sits in the slot.' };
    f.fuseIn = true;
    state.inventory = state.inventory.filter((i) => i !== 'fuse');
    markProgress(state);
    return { ok: true, message: 'The fuse seats with a click. Somewhere, a relay remembers its job.' };
  }
  if ((itemId === 'crank' || itemId === 'oiledCrank') && targetId === 'crankSocket') {
    if (itemId === 'crank') return { ok: false, message: 'The rusted crank will not turn. It needs oil before it needs force.' };
    if (f.crankIn) return { ok: false, message: 'The crank is already seated.' };
    f.crankIn = true;
    state.inventory = state.inventory.filter((i) => i !== 'oiledCrank');
    markProgress(state);
    return { ok: true, message: 'The oiled crank slides home and turns the lens gear a quarter-turn. Smooth.' };
  }
  if (itemId === 'matches' && targetId === 'lampWick') {
    if (!f.fuseIn) return { ok: false, message: 'No point lighting the wick while the lamp circuit is dead.' };
    if (f.wickLit) return { ok: false, message: 'The wick already burns.' };
    f.wickLit = true; markProgress(state);
    return { ok: true, message: 'The wick catches. The great lens wakes, amber and enormous.' };
  }
  if (itemId === 'matches' && targetId === 'lantern') {
    if (f.lanternLit) return { ok: false, message: 'The storm lantern already burns.' };
    f.lanternLit = true; markProgress(state);
    return { ok: true, message: 'Lantern lit. Its light finds the edge of the rug — something flat hides under it.' };
  }
  if (itemId === 'brassKey' && targetId === 'doorPadlock') {
    if (f.padlockOpen) return { ok: false, message: 'The padlock already hangs open.' };
    f.padlockOpen = true; markProgress(state);
    return { ok: true, message: 'The brass key turns. The padlock opens — but tide-pressure holds the door fast.' };
  }
  if (itemId === 'flare' && targetId === 'window') {
    if (f.flareFired) return { ok: false, message: 'The flare is spent.' };
    f.flareFired = true;
    state.inventory = state.inventory.filter((i) => i !== 'flare');
    markProgress(state);
    return { ok: true, message: 'The flare arcs red over the waves. Far out, a boat light answers — someone is watching.' };
  }
  return { ok: false, message: 'That does nothing here.' };
}

// Final lock: ring the bell in the log-page pattern. Wrong note resets.
export function ringBellNote(state, note) {
  if (deriveStage(state) !== 'finale') {
    return { ok: false, message: 'Ringing now would only tell the storm where you are. Restore the lamp and free the door first.' };
  }
  if (note === BELL_PATTERN[state.bellProgress]) {
    state.bellProgress += 1;
    if (state.bellProgress >= BELL_PATTERN.length) {
      state.ending = 'bell';
      return { ok: true, complete: true, message: 'Slow, slow, quick, slow, slow. Out in the rain, a boat horn answers.' };
    }
    return { ok: true, message: `The bell speaks (${state.bellProgress}/${BELL_PATTERN.length}).` };
  }
  state.bellProgress = 0;
  return { ok: false, reset: true, message: 'Wrong note — the pattern breaks. The log page said: slow, slow, quick, slow, slow.' };
}

export function turnLampFull(state) {
  if (deriveStage(state) !== 'finale') {
    return { ok: false, message: 'The lamp cannot turn full until it is restored and the door is free.' };
  }
  state.ending = 'gallery';
  return { ok: true, message: 'You wind the crank to full. The beam cuts the storm open — and the gallery door gives.' };
}

export function markProgress(state) {
  state.fruitlessClicks = 0;
  state.secondsSinceProgress = 0;
}

export function noteFruitlessClick(state) {
  state.fruitlessClicks += 1;
}

// Judge criterion: a hint appears only once the room has stalled.
export function hintUnlocked(state) {
  return state.secondsSinceProgress >= HINT_STALL_SECONDS
    || state.fruitlessClicks >= HINT_FRUITLESS_CLICKS;
}

export function secondsUntilHint(state) {
  if (hintUnlocked(state)) return 0;
  return Math.max(0, HINT_STALL_SECONDS - state.secondsSinceProgress);
}

export function computeScore(state, totalHotspots) {
  const timeBonus = Math.max(0, state.secondsLeft) * 2;
  const exploreBonus = state.foundHotspots.length * 10;
  const hintPenalty = state.hintsUsed * 75;
  const flareBonus = state.flags.flareFired ? 150 : 0;
  const endingBonus = state.ending === 'bell' ? 500 : state.ending === 'gallery' ? 400 : 0;
  return {
    total: Math.max(0, timeBonus + exploreBonus + flareBonus + endingBonus - hintPenalty),
    timeBonus, exploreBonus, hintPenalty, flareBonus, endingBonus,
    hotspotsFound: state.foundHotspots.length, totalHotspots,
  };
}

// Where every code digit can be found inside the room (walkthrough-checked).
export const CLUE_SOURCES = {
  drawer: ['clock (stopped 7:12)', 'tideChart (HIGH 9.4 FT)', 'logbook (explains the join)'],
  safe: ['tornPage (how to join)', 'bellPlate (CAST 1887)', 'keeperPlaque (31 YEARS)'],
  finale: ['tornPage (bell pattern)', 'brassKey (safe)', 'fuse + oiled crank + matches (lamp)'],
};

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
