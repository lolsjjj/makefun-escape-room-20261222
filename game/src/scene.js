// scene.js — draws the whole lamp room as one inline SVG frame.
// Author: lolsjjj. No external assets: stone, lens, storm and locks are code.

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

function stoneWall() {
  let bricks = '';
  for (let row = 0; row < 9; row++) {
    const y = 24 + row * 62;
    const off = row % 2 ? -70 : 0;
    for (let x = off; x < 1280; x += 140) {
      const tone = 18 + ((row * 7 + x / 20) % 9);
      bricks += `<rect x="${x + 3}" y="${y}" width="134" height="56" rx="9" fill="hsl(193,38%,${tone}%)"/>`;
    }
  }
  return `<rect width="1280" height="640" fill="#0a222c"/>${bricks}
    <rect width="1280" height="640" fill="url(#wallShade)"/>`;
}

function floorBoards() {
  let lines = '';
  for (let x = -200; x < 1500; x += 92) lines += `<line x1="${x}" y1="640" x2="${x + 190}" y2="556" stroke="#2a1c10" stroke-width="3"/>`;
  return `<polygon points="0,556 1280,556 1280,640 0,640" fill="#503a22"/>${lines}
       <rect y="550" width="1280" height="8" fill="#241708"/>`;
}

function ironDoor(state) {
  const open = state.flags.padlockOpen;
  const gaugePct = Math.round((1 - state.secondsLeft / 720) * 100);
  const gaugeH = Math.round(2.6 * gaugePct);
  return `
  <g>
    <rect x="36" y="140" width="184" height="420" rx="10" fill="#10181c" stroke="#5b6b70" stroke-width="5"/>
    <rect x="52" y="158" width="152" height="384" rx="8" fill="#1d2b30" stroke="#3d4c50" stroke-width="3"/>
    ${[190, 300, 410, 510].map((y) => `<line x1="52" y1="${y}" x2="204" y2="${y}" stroke="#121d20" stroke-width="5"/>`).join('')}
    <circle cx="128" cy="232" r="34" fill="#0d2c3a" stroke="#c9962e" stroke-width="6"/>
    <path d="M100 244 Q114 226 128 242 T156 240" fill="none" stroke="#7fd4e8" stroke-width="4" class="waveLine"/>
    <circle cx="128" cy="232" r="34" fill="none" stroke="#0a1418" stroke-width="2"/>
    <text x="128" y="310" text-anchor="middle" class="plaque">IRON DOOR</text>
    <g class="${open ? 'padlockOpen' : ''}">
      <path d="M182 356 v-22 a20 20 0 0 1 40 0 v22" fill="none" stroke="#d8dde0" stroke-width="9"/>
      <rect x="170" y="352" width="64" height="58" rx="9" fill="${open ? '#7a8a4a' : '#c9962e'}" stroke="#6e4f10" stroke-width="3"/>
      <circle cx="202" cy="376" r="8" fill="#241708"/><rect x="198" y="376" width="8" height="16" fill="#241708"/>
    </g>
    <text x="128" y="446" text-anchor="middle" class="plaque small">${open ? 'PADLOCK OPEN — TIDE HOLDS IT' : 'PADLOCKED'}</text>
    <g>
      <rect x="228" y="166" width="28" height="310" rx="8" fill="#0d1c22" stroke="#8fa5ab" stroke-width="3"/>
      <rect x="233" y="${471 - gaugeH}" width="18" height="${gaugeH}" fill="#2e9db8" class="tideFill"/>
      ${[0, 1, 2, 3, 4].map((i) => `<line x1="228" y1="${196 + i * 62}" x2="244" y2="${196 + i * 62}" stroke="#f3e5c3" stroke-width="3"/>`).join('')}
      <text x="242" y="156" text-anchor="middle" class="plaque small">TIDE</text>
    </g>
  </g>`;
}

function tideChart() {
  return `
  <g transform="rotate(-1.5 366 178)">
    <rect x="278" y="66" width="176" height="224" rx="4" fill="#e8d9ae" stroke="#8a6f35" stroke-width="3"/>
    <circle cx="366" cy="78" r="7" fill="#e4572e"/>
    <text x="366" y="108" text-anchor="middle" class="chartTitle">TIDE TABLE</text>
    <text x="366" y="132" text-anchor="middle" class="chartSub">TONIGHT</text>
    <line x1="296" y1="144" x2="436" y2="144" stroke="#8a6f35" stroke-width="2"/>
    <text x="300" y="176" class="chartRow">HIGH</text>
    <text x="432" y="176" text-anchor="end" class="chartBig">9.4 FT</text>
    <text x="300" y="204" class="chartRow">at</text>
    <text x="432" y="204" text-anchor="end" class="chartRow">21:40</text>
    <ellipse cx="386" cy="166" rx="56" ry="24" fill="none" stroke="#e4572e" stroke-width="4" transform="rotate(-4 386 166)"/>
    <line x1="296" y1="218" x2="436" y2="218" stroke="#8a6f35" stroke-width="2"/>
    <text x="300" y="246" class="chartRow">LOW</text>
    <text x="432" y="246" text-anchor="end" class="chartRow">1.2 FT</text>
    <text x="366" y="274" text-anchor="middle" class="chartNote">mind the stair!</text>
  </g>`;
}

function stoppedClock() {
  // Hands frozen at 7:12.
  return `
  <g>
    <circle cx="516" cy="110" r="50" fill="#e8d9ae" stroke="#5a3d16" stroke-width="8"/>
    ${Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return `<line x1="${516 + 38 * Math.sin(a)}" y1="${110 - 38 * Math.cos(a)}" x2="${516 + 44 * Math.sin(a)}" y2="${110 - 44 * Math.cos(a)}" stroke="#3a2a10" stroke-width="3"/>`;
    }).join('')}
    <line x1="516" y1="110" x2="502" y2="129" stroke="#241708" stroke-width="7" stroke-linecap="round"/>
    <line x1="516" y1="110" x2="548" y2="99" stroke="#241708" stroke-width="5" stroke-linecap="round"/>
    <circle cx="516" cy="110" r="6" fill="#e4572e"/>
    <text x="516" y="178" text-anchor="middle" class="plaque small">STOPPED 7:12</text>
  </g>`;
}

function painting(state, hasCrank) {
  const moved = state.flags.paintingMoved;
  const niche = moved
    ? `<rect x="478" y="202" width="80" height="86" fill="#0a1418" stroke="#3d4c50" stroke-width="3"/>
       ${hasCrank ? '' : `<g stroke="#9fb3b8" stroke-width="8" stroke-linecap="round"><line x1="518" y1="222" x2="518" y2="258"/><line x1="518" y1="258" x2="544" y2="258"/><line x1="544" y1="258" x2="544" y2="280"/></g>
       <text x="518" y="306" text-anchor="middle" class="plaque small">CRANK!</text>`}`
    : '';
  return `${niche}
  <g transform="${moved ? 'translate(462 0) scale(0.3 1) translate(-462 0)' : ''}" class="paintingArt">
    <rect x="462" y="186" width="112" height="118" fill="#17394a" stroke="#8a6f35" stroke-width="8"/>
    <path d="M470 268 Q492 246 514 264 T566 260 V296 H470 Z" fill="#1f6f8b"/>
    <polygon points="528,196 540,196 544,252 524,252" fill="#e8d9ae"/>
    <polygon points="534,206 566,220 534,228" fill="#ffb454" opacity="0.85"/>
    <circle cx="492" cy="214" r="10" fill="#f3e5c3" opacity="0.8"/>
  </g>`;
}

function deskAndDrawer(state) {
  const open = state.flags.drawerOpen;
  const dials = [0, 1, 2].map((i) => `
    <g>
      <circle cx="${344 + i * 58}" cy="516" r="23" fill="#241708" stroke="#c9962e" stroke-width="4"/>
      <text x="${344 + i * 58}" y="525" text-anchor="middle" class="dialDigit">${open ? '794'[i] : '0'}</text>
    </g>`).join('');
  return `
  <g>
    <rect x="268" y="408" width="268" height="20" rx="4" fill="#6b4a26"/>
    <rect x="282" y="428" width="240" height="134" fill="#503a22"/>
    <rect x="300" y="470" width="204" height="92" rx="6" fill="${open ? '#3a2a16' : '#5f4426'}" stroke="#c9962e" stroke-width="3"/>
    ${dials}
    ${open ? '<text x="402" y="556" text-anchor="middle" class="plaque small">DRAWER OPEN ✓</text>' : ''}
    <text x="402" y="458" text-anchor="middle" class="plaque">DESK DRAWER · 3 DIALS</text>
    <g transform="rotate(-3 345 383)">
      <rect x="286" y="356" width="118" height="54" rx="4" fill="#e8d9ae" stroke="#8a6f35" stroke-width="3"/>
      <line x1="345" y1="358" x2="345" y2="408" stroke="#8a6f35" stroke-width="2"/>
      ${[368, 380, 392].map((y) => `<line x1="296" y1="${y}" x2="334" y2="${y}" stroke="#7a6234" stroke-width="3"/><line x1="356" y1="${y}" x2="394" y2="${y}" stroke="#7a6234" stroke-width="3"/>`).join('')}
      <text x="345" y="352" text-anchor="middle" class="plaque small">LOGBOOK</text>
    </g>
    <g>
      <rect x="434" y="356" width="38" height="52" rx="8" fill="${state.flags.lanternLit ? '#ffb454' : '#37505a'}" stroke="#c9962e" stroke-width="3" class="${state.flags.lanternLit ? 'lanternGlow' : ''}"/>
      <path d="M440 356 a13 12 0 0 1 26 0" fill="none" stroke="#c9962e" stroke-width="4"/>
      ${state.flags.lanternLit ? '<circle cx="453" cy="382" r="9" fill="#fff3cf"/>' : ''}
    </g>
    <rect x="498" y="378" width="30" height="30" rx="4" fill="#b84a32"/><path d="M528 384 a10 9 0 1 1 0 18" fill="none" stroke="#b84a32" stroke-width="5"/>
    <rect x="404" y="394" width="92" height="14" fill="#d9c48f" transform="rotate(2 450 400)"/>
  </g>`;
}

function fresnelLens(state) {
  const lit = state.flags.wickLit;
  let rings = '';
  for (let i = 0; i < 7; i++) {
    const y = 150 + i * 40;
    rings += `<path d="M606 ${y} Q690 ${y - 16} 774 ${y}" fill="none" stroke="${lit ? '#ffd98a' : '#9fd8e8'}" stroke-width="7" opacity="${0.45 + i * 0.07}"/>`;
  }
  return `
  <g>
    ${lit ? '<circle cx="690" cy="278" r="215" fill="url(#lampGlow)" class="lampHalo"/>' : '<circle cx="690" cy="278" r="150" fill="url(#lampGlow)" opacity="0.35"/>'}
    <polygon points="690,104 640,140 740,140" fill="#2c3e44"/>
    <rect x="592" y="128" width="196" height="300" rx="88" fill="${lit ? '#5a3a10' : '#12333f'}" stroke="#c9962e" stroke-width="6"/>
    ${rings}
    <path d="M636 140 Q618 278 636 416" fill="none" stroke="#c9962e" stroke-width="5" opacity="0.8"/>
    <path d="M744 140 Q762 278 744 416" fill="none" stroke="#c9962e" stroke-width="5" opacity="0.8"/>
    <ellipse cx="690" cy="292" rx="34" ry="58" fill="${lit ? '#ffb454' : '#1d4250'}" stroke="#e8d9ae" stroke-width="3"/>
    ${lit ? '<path d="M690 244 Q706 282 690 316 Q674 282 690 244" fill="#fff3cf" class="flame"/>' : '<rect x="684" y="286" width="12" height="34" fill="#0a1418"/>'}
    <text x="690" y="452" text-anchor="middle" class="plaque">${lit ? 'LAMP LIT' : 'THE GREAT LENS'}</text>
    <polygon points="612,462 768,462 788,580 592,580" fill="#22333a" stroke="#3d4c50" stroke-width="3"/>
    <g>
      <rect x="622" y="486" width="92" height="76" rx="6" fill="#10181c" stroke="#8fa5ab" stroke-width="3"/>
      ${state.flags.panelOpen
        ? `<rect x="646" y="506" width="44" height="20" rx="9" fill="${state.flags.fuseIn ? '#7fd4e8' : '#3a1512'}" stroke="#c9962e" stroke-width="3"/>
           <text x="668" y="552" text-anchor="middle" class="plaque small">${state.flags.fuseIn ? 'FUSE IN' : 'FUSE SLOT'}</text>`
        : `<text x="668" y="520" text-anchor="middle" class="plaque small">FUSE</text><text x="668" y="540" text-anchor="middle" class="plaque small">PANEL ⚡</text>
           ${[[632, 496], [704, 496], [632, 552], [704, 552]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#9fb3b8"/>`).join('')}`}
    </g>
    <g>
      <circle cx="756" cy="524" r="27" fill="#10181c" stroke="#c9962e" stroke-width="4"/>
      ${state.flags.crankIn
        ? '<g stroke="#d8dde0" stroke-width="9" stroke-linecap="round"><line x1="756" y1="524" x2="756" y2="488"/><line x1="756" y1="488" x2="784" y2="488"/></g>'
        : '<rect x="746" y="514" width="20" height="20" fill="#000" stroke="#8fa5ab" stroke-width="3"/>'}
      <text x="756" y="488" text-anchor="middle" class="plaque small">CRANK</text>
    </g>
  </g>`;
}

function stormWindow(state) {
  let rain = '';
  for (let i = 0; i < 26; i++) {
    const x = 828 + ((i * 53) % 152);
    const y = 66 + ((i * 37) % 140);
    rain += `<line x1="${x}" y1="${y}" x2="${x - 7}" y2="${y + 20}" stroke="#bfe8f4" stroke-width="2.5" opacity="0.55" class="rainDrop" style="animation-delay:${(i % 7) * 0.13}s"/>`;
  }
  return `
  <g>
    <clipPath id="winClip"><circle cx="904" cy="142" r="82"/></clipPath>
    <circle cx="904" cy="142" r="88" fill="#0d2c3a" stroke="#c9962e" stroke-width="9"/>
    <g clip-path="url(#winClip)">
      <rect x="816" y="54" width="176" height="176" fill="#10394c"/>
      <polygon points="946,66 922,116 940,116 916,164 958,104 940,104 962,66" fill="#fff3cf" class="lightning"/>
      <path d="M816 176 Q852 150 888 172 T960 168 T1032 174 V230 H816 Z" fill="#1f6f8b" class="seaWave"/>
      <path d="M816 196 Q856 174 896 194 T976 190 V230 H816 Z" fill="#155263" class="seaWave slow"/>
      ${state.flags.flareFired ? '<circle cx="856" cy="104" r="10" fill="#ff5a3c" class="flareGlow"/><circle cx="856" cy="104" r="26" fill="#ff5a3c" opacity="0.25"/>' : ''}
      ${rain}
    </g>
    <line x1="904" y1="60" x2="904" y2="224" stroke="#c9962e" stroke-width="6"/>
    <line x1="822" y1="142" x2="986" y2="142" stroke="#c9962e" stroke-width="6"/>
    <text x="904" y="248" text-anchor="middle" class="plaque small">STORM WINDOW</text>
  </g>`;
}

function tideBell() {
  return `
  <g class="bellSwing">
    <line x1="1068" y1="0" x2="1068" y2="70" stroke="#8a6f35" stroke-width="7"/>
    <path d="M1032 168 Q1032 92 1068 78 Q1104 92 1104 168 L1116 186 H1020 Z" fill="#3f7d6b" stroke="#c9962e" stroke-width="4"/>
    <path d="M1038 150 Q1068 138 1098 150" fill="none" stroke="#c9962e" stroke-width="4"/>
    <circle cx="1068" cy="196" r="11" fill="#c9962e"/>
    <text x="1068" y="126" text-anchor="middle" class="bellYear">1887</text>
  </g>
  <line x1="1068" y1="206" x2="1068" y2="442" stroke="#a98a4f" stroke-width="6" stroke-dasharray="10 6"/>
  <rect x="1006" y="196" width="124" height="40" rx="4" fill="#c9962e" stroke="#6e4f10" stroke-width="3"/>
  <text x="1068" y="214" text-anchor="middle" class="plateText">CAST 1887</text>
  <text x="1068" y="230" text-anchor="middle" class="plateText small">E. MARLOWE</text>`;
}

function wallSafe(state) {
  const open = state.flags.safeOpen;
  let keys = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    keys += `<rect x="${1086 + c * 28}" y="${292 + r * 28}" width="22" height="22" rx="5" fill="#37505a" stroke="#8fa5ab" stroke-width="2"/>
             <circle cx="${1097 + c * 28}" cy="${303 + r * 28}" r="3.5" fill="#f3e5c3"/>`;
  }
  return `
  <g>
    <rect x="1006" y="252" width="176" height="168" rx="10" fill="#1d2b30" stroke="#8fa5ab" stroke-width="5"/>
    ${open
      ? `<rect x="1022" y="268" width="88" height="136" fill="#0a1418"/><text x="1066" y="330" text-anchor="middle" class="plaque small">SAFE</text><text x="1066" y="350" text-anchor="middle" class="plaque small">OPEN</text>
         <rect x="1110" y="268" width="56" height="136" fill="#2c3e44" stroke="#8fa5ab" stroke-width="3"/>`
      : `<rect x="1022" y="268" width="52" height="136" rx="6" fill="#141f24" stroke="#3d4c50" stroke-width="3"/>
         <circle cx="1048" cy="336" r="20" fill="none" stroke="#c9962e" stroke-width="6"/>
         <rect x="1082" y="262" width="88" height="24" rx="4" fill="#0a2a1e"/>
         <text x="1126" y="280" text-anchor="middle" class="safeDisplay">• • • •</text>${keys}`}
    <text x="1094" y="446" text-anchor="middle" class="plaque">WALL SAFE · KEYPAD</text>
  </g>`;
}

function shelvesAndProps(state, inventory) {
  const has = (id) => inventory.includes(id);
  return `
  <g>
    <rect x="812" y="300" width="180" height="14" fill="#6b4a26"/>
    <rect x="812" y="398" width="180" height="14" fill="#6b4a26"/>
    ${has('oilCan') ? '' : `<g><path d="M836 300 L842 262 H862 L868 300 Z" fill="#b84a32" stroke="#6e2a1a" stroke-width="3"/>
      <line x1="858" y1="262" x2="876" y2="240" stroke="#c9962e" stroke-width="6" stroke-linecap="round"/>
      <text x="852" y="290" text-anchor="middle" class="plaque small">OIL</text></g>`}
    ${[900, 926].map((x, i) => `<rect x="${x}" y="${262 + i * 6}" width="22" height="${38 - i * 6}" rx="5" fill="${i ? '#7fd4e8' : '#e8d9ae'}" opacity="0.85" stroke="#37505a" stroke-width="2"/>`).join('')}
    ${['#7a3b2e', '#2e5a6b', '#6b5a2e', '#4a2e5a'].map((c, i) => `<rect x="${820 + i * 20}" y="336" width="17" height="62" fill="${c}" stroke="#14100a" stroke-width="2"/>`).join('')}
    ${has('whistle') ? '' : `<g><line x1="934" y1="318" x2="934" y2="356" stroke="#a98a4f" stroke-width="3"/>
      <rect x="922" y="356" width="26" height="13" rx="6" fill="#c9962e"/><circle cx="928" cy="362" r="4" fill="#6e4f10"/></g>`}
    <rect x="1140" y="66" width="118" height="84" rx="5" fill="#e8d9ae" stroke="#8a6f35" stroke-width="4"/>
    <text x="1199" y="94" text-anchor="middle" class="plateText">E. MARLOWE</text>
    <text x="1199" y="116" text-anchor="middle" class="plateText">KEEPER</text>
    <text x="1199" y="140" text-anchor="middle" class="chartBig" textLength="102" lengthAdjust="spacingAndGlyphs">31 YEARS</text>
    <g><circle cx="1221" cy="210" r="30" fill="#e8d9ae" stroke="#5a3d16" stroke-width="6"/>
       <line x1="1221" y1="210" x2="1202" y2="228" stroke="#e4572e" stroke-width="5" stroke-linecap="round"/>
       <text x="1221" y="258" text-anchor="middle" class="plaque small">STORM</text></g>
    <g>${[0, 1, 2, 3].map((i) => `<circle cx="${1156 + i * 30}" cy="434" r="5" fill="#c9962e"/>`).join('')}
       <text x="1196" y="426" text-anchor="middle" class="plaque small">KEYS: NONE</text></g>
    <path d="M1212 452 L1248 452 L1258 578 L1202 578 Z" fill="#c96a1e" stroke="#7a3d0a" stroke-width="3"/>
    <path d="M1146 596 L1146 556 H1178 L1178 584 L1214 584 L1214 596 Z" fill="#22333a"/>
    <path d="M820 606 L826 548 H862 L868 606 Z" fill="#37505a" stroke="#8fa5ab" stroke-width="3"/>
    <ellipse cx="844" cy="548" rx="19" ry="6" fill="#7fd4e8" class="bucketRipple"/>
    <g stroke="#503a22" stroke-width="8"><line x1="908" y1="532" x2="896" y2="596"/><line x1="956" y1="532" x2="968" y2="596"/></g>
    <ellipse cx="932" cy="526" rx="40" ry="12" fill="#6b4a26"/>
    <rect x="796" y="420" width="52" height="66" rx="8" fill="#d9c48f" opacity="0.9"/>
    <ellipse cx="1004" cy="588" rx="34" ry="12" fill="#37505a"/><text x="1004" y="584" text-anchor="middle" class="plaque small">CAPTAIN</text>
  </g>`;
}

function floorProps(state, inventory) {
  const lifted = state.flags.rugLifted;
  const hasFlare = inventory.includes('flare') || state.flags.flareFired;
  return `
  <g>
    <polygon points="470,572 830,572 862,616 438,616" fill="#6b2e35" stroke="#c9962e" stroke-width="3"/>
    <polygon points="500,580 800,580 820,608 480,608" fill="none" stroke="#e8d9ae" stroke-width="2" opacity="0.6"/>
    ${lifted && !hasFlare ? `<g transform="rotate(-18 650 592)"><rect x="618" y="584" width="64" height="15" rx="7" fill="#e4572e" stroke="#7a2a12" stroke-width="3"/>
      <text x="650" y="576" text-anchor="middle" class="plaque small">FLARE!</text></g>` : ''}
    ${lifted ? '<polygon points="438,616 540,572 560,616" fill="#4a1f24"/>' : ''}
    <g>
      <rect x="44" y="566" width="96" height="56" rx="5" fill="#141f24" stroke="#5b6b70" stroke-width="3"/>
      ${[578, 590, 602].map((y) => `<line x1="52" y1="${y}" x2="132" y2="${y}" stroke="#5b6b70" stroke-width="5"/>`).join('')}
      ${state.flags.ventOpen && !inventory.includes('matches') && !state.flags.wickLit && !state.flags.lanternLit
        ? '<rect x="76" y="592" width="34" height="20" rx="3" fill="#e4572e"/><text x="93" y="562" text-anchor="middle" class="plaque small">MATCHES!</text>' : ''}
    </g>
    <rect x="160" y="560" width="104" height="52" rx="6" fill="#7a3b2e" stroke="#3a1c14" stroke-width="3"/>
    <path d="M184 560 a28 16 0 0 1 56 0" fill="none" stroke="#3a1c14" stroke-width="6"/>
  </g>`;
}

function ceilingProps() {
  return `
  <g>
    <rect x="540" y="16" width="470" height="22" rx="11" fill="#37505a" stroke="#5b6b70" stroke-width="3"/>
    ${[620, 760, 900].map((x) => `<rect x="${x}" y="12" width="14" height="30" fill="#c9962e"/>`).join('')}
    <g class="hangLamp">
      <line x1="248" y1="0" x2="248" y2="34" stroke="#8a6f35" stroke-width="4"/>
      <polygon points="222,62 274,62 260,32 236,32" fill="#c9962e"/>
      <circle cx="248" cy="68" r="12" fill="#ffd98a" class="lampBulb"/>
      <circle cx="248" cy="68" r="42" fill="url(#lampGlow)" opacity="0.55"/>
    </g>
  </g>`;
}

export function renderScene(state) {
  const inventory = state.inventory;
  const hasCrank = inventory.includes('crank') || inventory.includes('oiledCrank') || state.flags.crankIn;
  return `
  <svg id="roomSvg" viewBox="0 0 1280 640" preserveAspectRatio="xMidYMid meet" role="img"
       aria-label="The lamp room: iron door with padlock, tide chart, desk with three-dial drawer, great lens, storm window, tide bell and wall safe with keypad">
    <defs>
      <radialGradient id="lampGlow"><stop offset="0%" stop-color="#ffb454" stop-opacity="0.5"/><stop offset="100%" stop-color="#ffb454" stop-opacity="0"/></radialGradient>
      <linearGradient id="wallShade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#000" stop-opacity="0.25"/><stop offset="55%" stop-color="#000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.45"/>
      </linearGradient>
    </defs>
    ${stoneWall()}
    ${floorBoards()}
    ${ceilingProps()}
    ${ironDoor(state)}
    ${tideChart()}
    ${stoppedClock()}
    ${painting(state, hasCrank)}
    ${deskAndDrawer(state)}
    ${fresnelLens(state)}
    ${stormWindow(state)}
    ${tideBell()}
    ${wallSafe(state)}
    ${shelvesAndProps(state, inventory)}
    ${floorProps(state, inventory)}
    <g id="hotspotLayer"></g>
  </svg>`;
}

export function sceneTitle() { return esc('THE TIDE BELL — lamp room'); }
