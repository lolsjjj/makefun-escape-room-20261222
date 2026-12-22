// hints.js — three hint tiers per stage, offered only once the room has
// stalled (see hintUnlocked in puzzles.js). Author: lolsjjj.

export const HINTS = {
  drawer: [
    'The logbook explains the drawer. Read it on the desk — the room itself holds both halves of the number.',
    'One half is the hour the wall clock died. The other half is pinned to the wall in red pencil.',
    'Clock died at 7. Tonight\'s high tide is 9.4 feet — drop the dot. Dial 7-9-4.',
  ],
  safe: [
    'The torn page in the drawer tells you how the safe code is built: two clues, joined.',
    'First half: the last two digits of the year cast on the bell. Second half: the keeper\'s years on his plaque.',
    'Bell cast 1887, keeper served 31 years. Keypad: 8-7-3-1.',
  ],
  lamp: [
    'The lamp wants three things: power, winding, and fire. The door wants the brass key.',
    'Screwdriver opens the fuse panel; the fuse goes in. The crank hides behind the painting but is rusted — oil it first. Matches hide in the floor vent.',
    'Order: unscrew panel, seat fuse, oil the crank, fit the crank, light the wick with matches, unlock the padlock with the brass key.',
  ],
  finale: [
    'Two ways out now. The torn page remembers the bell pattern the boat listens for.',
    'Ring slow, slow, quick, slow, slow — or simply turn the lamp to full and take the gallery.',
    'Use the bell panel: SLOW, SLOW, QUICK, SLOW, SLOW. Or press TURN LAMP FULL on the lens. (Fired the flare from under the rug yet? It is worth points.)',
  ],
};

export function nextHint(state, stage) {
  const tiers = HINTS[stage] || [];
  const used = state.hintTierByStage[stage] || 0;
  if (used >= tiers.length) return { text: 'No more hints for this stage — you have everything the room can tell you.', tier: used, exhausted: true };
  state.hintTierByStage[stage] = used + 1;
  state.hintsUsed += 1;
  return { text: tiers[used], tier: used + 1, exhausted: used + 1 >= tiers.length };
}

export function hintButtonLabel(state, unlocked, secondsToWait) {
  if (!unlocked) return `Hint in ${secondsToWait}s`;
  const stage = state.ending ? 'ended' : null;
  return stage ? 'Hint' : 'Hint (H)';
}
