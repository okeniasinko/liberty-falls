// Hand-drawn colour icons for parts, gadgets and items, so each reads at a glance instead of as a grey model.
const O = '#231b26';
const svg = (body, bg) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="${O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${bg ? `<circle cx="32" cy="32" r="29" fill="${bg}" stroke="none" opacity=".35"/>` : ''}${body}</g></svg>`)}`;
const bolt = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M4-14L-8 2h7l-3 13 12-17H1z" fill="${c}"/>`;

const DRAW = {
  // parts
  energy: `<rect x="17" y="12" width="30" height="44" rx="6" fill="#3fd4c6"/><rect x="25" y="6" width="14" height="7" rx="2" fill="#8a9aa3"/><rect x="17" y="40" width="30" height="16" rx="5" fill="#2a9f95"/>${bolt(32, 32, 1.25, '#fff6b0')}`,
  scrap: `<path d="M32 8l5 6 8-2 1 8 7 4-4 7 4 7-7 4-1 8-8-2-5 6-5-6-8 2-1-8-7-4 4-7-4-7 7-4 1-8 8 2z" fill="#d07a3e"/><circle cx="32" cy="32" r="9" fill="#7a4426"/><path d="M22 20l6 4M40 44l-4-5" stroke="#f3b27a"/>`,
  metal: `<path d="M8 40l14-8 34 6-14 9z" fill="#8fa0ad"/><path d="M8 40v7l34 7v-7z" fill="#6c7c88"/><path d="M42 47v7l14-9v-7z" fill="#56636e"/><path d="M12 28l14-8 30 5-14 9z" fill="#c9d4dc"/><path d="M12 28v6l30 6v-6z" fill="#9aa9b4"/><path d="M42 34v6l14-9v-6z" fill="#7d8c97"/>`,
  wires: `<path d="M14 40c0-14 36-14 36 0s-36 14-36 0z" fill="none" stroke="#e8584a" stroke-width="7"/><path d="M14 40c0-14 36-14 36 0s-36 14-36 0z" fill="none" stroke="${O}" stroke-width="2" opacity=".5"/><path d="M18 30c4-14 30-14 32 0" fill="none" stroke="#3b7fc4" stroke-width="6"/><path d="M22 22c6-8 22-8 26 2" fill="none" stroke="#f0c43a" stroke-width="5"/><path d="M50 40l8-6" stroke-width="4" stroke="#c98a4b"/>`,
  ammo: `${[16, 28, 40].map((x) => `<path d="M${x} 52V26c0-8 5-14 5-14s5 6 5 14v26z" fill="#f0b429"/><path d="M${x} 26c0-8 5-14 5-14s5 6 5 14z" fill="#c45a32"/><rect x="${x - 1}" y="48" width="12" height="6" rx="1" fill="#a3741a"/>`).join('')}`,
  // gadgets
  smoke: `<path d="M10 38c-6-10 6-20 14-14 2-12 20-12 22 0 10-4 16 8 8 14 4 8-6 14-12 10-4 8-18 8-22 0-8 4-16-4-10-10z" fill="#e7e9e8"/><path d="M14 42c6 2 10-2 12-4M34 46c4 0 8-4 8-8M44 30c4 0 6 4 4 6" fill="none" stroke="#9aa0a4"/><rect x="24" y="44" width="16" height="16" rx="3" fill="#6d7a80"/><rect x="24" y="48" width="16" height="4" fill="#f0c43a"/>`,
  fire: `<path d="M34 6c8 10 18 14 14 30-2 10-10 14-16 14S16 46 16 36c0-8 6-10 6-18 6 4 8 8 8 12 4-6 4-16 4-24z" fill="#ff8a22"/><path d="M32 22c4 6 10 10 8 18-1 5-5 8-8 8s-8-3-8-8c0-4 4-6 4-10 2 2 3 4 3 6 2-4 1-10 1-14z" fill="#ffd84a"/><path d="M24 50h16v10H24z" fill="#4f9a5c"/><path d="M28 46h8v5h-8z" fill="#f5ecd9"/>`,
  flash: `${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 32 30)" d="M32 4l3 10h-6z" fill="#ffe14a"/>`).join('')}<circle cx="32" cy="30" r="13" fill="#fff6b0"/><rect x="24" y="34" width="16" height="24" rx="4" fill="#3d4650"/><rect x="24" y="40" width="16" height="4" fill="#ffd23f"/><rect x="24" y="50" width="16" height="4" fill="#ffd23f"/><path d="M38 34l7-6" stroke-width="3"/>`,
  spikes: `<path d="M8 40a24 18 0 0 1 48 0z" fill="#9aa7b0"/><path d="M14 40l4-9 4 9 4-11 4 11 4-11 4 11 4-11 4 11 4-9 4 9" fill="#e6edf0"/><path d="M6 40h52v8H6z" fill="#6b665f"/><circle cx="32" cy="44" r="4" fill="#d9402f"/><path d="M6 52h52" stroke="#4b4743"/>`,
  snare: `<circle cx="30" cy="38" r="18" fill="#2f86e8"/><path d="M22 22h16v-6H22z" fill="#8a9aa3"/><path d="M38 18l10-8" stroke-width="4"/>${bolt(30, 38, 1.3, '#c9fbff')}<path d="M50 30l8-4M52 40l9 1M48 50l6 6" stroke="#7fe3ff" stroke-width="3"/>`,
  mine: `<ellipse cx="32" cy="42" rx="24" ry="12" fill="#6e7d4f"/><ellipse cx="32" cy="38" rx="24" ry="12" fill="#8a9b62"/><ellipse cx="32" cy="34" rx="8" ry="4" fill="#d9402f"/><path d="M32 18v-10M18 22l-6-8M46 22l6-8" stroke="#ff8a22" stroke-width="4"/>`,
  // items
  boots: `<path d="M18 10h16v26l16 6c4 2 6 6 6 10v4H14V40z" fill="#c9703a"/><path d="M14 50h42v6H14z" fill="#5b3a26"/><path d="M34 22h6M34 28h6" stroke="#f3d6a8"/><path d="M4 24h10M2 32h12M6 40h8" stroke="#7fe3ff" stroke-width="3"/>`,
  trigger: `<path d="M8 22h40l6 6v8H30l-4 16H14l4-16H8z" fill="#5d6b78"/><path d="M26 36c2 6 8 6 8 0" fill="none"/><path d="M48 18h10M50 26h10" stroke="#ffcf4d" stroke-width="4"/><path d="M44 46l6-6 6 6M44 54l6-6 6 6" stroke="#ffcf4d" stroke-width="4" fill="none"/>`,
  blade: `<path d="M48 6l10 0 0 10-30 30-10-10z" fill="#dbe4e8"/><path d="M52 10L26 36" stroke="#9aa7b0"/><path d="M14 34l16 16-4 4-16-16z" fill="#c98a4b"/><path d="M10 50l6 6-6 4-4-4z" fill="#5b3a26"/>`,
  vest: `<path d="M32 6l22 8v16c0 14-10 22-22 28C20 52 10 44 10 30V14z" fill="#6f9ab8"/><path d="M32 12l16 6v12c0 10-7 16-16 20z" fill="#a9c8de"/><rect x="18" y="26" width="10" height="4" rx="2" fill="#3d4650"/><circle cx="40" cy="36" r="3" fill="#d9402f"/>`,
  rations: `<rect x="14" y="16" width="36" height="40" rx="5" fill="#c9cfcf"/><ellipse cx="32" cy="16" rx="18" ry="5" fill="#e6edf0"/><rect x="14" y="26" width="36" height="20" fill="#e8584a"/><path d="M32 42c-8-5-10-9-6-12 3-2 5 0 6 2 1-2 3-4 6-2 4 3 2 7-6 12z" fill="#fff3dc"/>`,
  battery: `<rect x="12" y="18" width="34" height="30" rx="5" fill="#4fe0d2"/><rect x="46" y="27" width="6" height="12" rx="2" fill="#8a9aa3"/><rect x="12" y="18" width="14" height="30" rx="5" fill="#2a9f95"/><path d="M40 8a24 24 0 0 1 14 18" fill="none" stroke="#ffcf4d" stroke-width="4"/><path d="M50 22l4 6 5-6" fill="none" stroke="#ffcf4d" stroke-width="4"/>${bolt(30, 33, 0.8, '#fff6b0')}`,
  fangs: `<path d="M8 14c8 10 40 10 48 0v10c-8 8-40 8-48 0z" fill="#b8493a"/><path d="M16 22l4 22 6-20M48 22l-4 22-6-20" fill="#fff6e0"/><path d="M32 40c-4 6-6 10-6 13a6 6 0 0 0 12 0c0-3-2-7-6-13z" fill="#e8584a"/>`,
  drill: `<path d="M8 26h18v14H8z" fill="#f0b429"/><path d="M26 22h8v22h-8z" fill="#5d6b78"/><path d="M34 24l24 9-24 9z" fill="#c9d4dc"/><path d="M38 28l4 10M46 30l3 7" stroke="#7d8c97"/><path d="M12 40v12h8V40" fill="#3d4650"/>`,
  tier: `<path d="M12 56l20-14 20 14v-10L32 32 12 46z" fill="#ffcf4d"/><path d="M12 38l20-14 20 14V28L32 14 12 28z" fill="#ffe08a"/><path d="M26 10l6-6 6 6" fill="none" stroke="#fff3c4" stroke-width="4"/>`,
  // signs
  heal: `<path d="M24 8h16v16h16v16H40v16H24V40H8V24h16z" fill="#7be38a"/>`,
  reload: `<path d="M48 22A18 18 0 1 0 50 38" fill="none" stroke="#ffcf4d" stroke-width="6"/><path d="M40 12l12 10-14 4z" fill="#ffcf4d"/>`,
  power: `<path d="M32 6l6 18h18l-14 11 5 19-15-11-15 11 5-19L8 24h18z" fill="#ffcf4d"/>`,
};
const BG = { energy: '#4fe0d2', scrap: '#d07a3e', metal: '#c9d4dc', wires: '#e8584a', ammo: '#f0b429', smoke: '#cfd3d4', fire: '#ff8a22', flash: '#ffe14a', spikes: '#9aa7b0', snare: '#2f86e8', mine: '#8a9b62' };
export const ICONS = Object.fromEntries(Object.entries(DRAW).map(([k, v]) => [k, svg(v, BG[k])]));
