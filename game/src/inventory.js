// inventory.js — the always-visible inventory bar: render, select, describe.
// Author: lolsjjj.

import { ITEMS } from './puzzles.js';

export function renderInventoryBar(state, selectedItem) {
  const slots = state.inventory.map((id) => {
    const item = ITEMS[id];
    const sel = id === selectedItem ? ' selected' : '';
    return `<button class="invSlot${sel}" data-item="${id}" title="${item.blurb}">
      <span class="invIcon">${item.icon}</span><span class="invName">${item.name}</span>
    </button>`;
  }).join('');
  const empty = state.inventory.length === 0
    ? '<span class="invEmpty">Inventory empty — click the room to search it. Select an item, then click where to use it.</span>'
    : '';
  return `<div class="invLabel">INVENTORY</div><div class="invSlots">${slots}${empty}</div>`;
}

export function describeSelected(selectedItem) {
  if (!selectedItem) return '';
  const item = ITEMS[selectedItem];
  const combo = selectedItem === 'oilCan' ? ' Or click the crank in your inventory to oil it.' : '';
  return `${item.icon} ${item.name} — ${item.blurb} Now click where to use it.${combo}`;
}

export function inventoryCount(state) {
  return state.inventory.length;
}
