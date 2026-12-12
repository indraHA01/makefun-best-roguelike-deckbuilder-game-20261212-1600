// art.js — hand-drawn SVG creatures (no image files). Each enemy and the hero
// moth is a small vector illustration built from shapes, so the game is fully
// self-contained and scales crisply at any window size.

const eye = (cx, cy, r = 4) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff8e6"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="#1a1426"/>`;

const CREATURES = {
  hero: `
    <ellipse cx="50" cy="58" rx="13" ry="24" fill="#f3e2b8"/>
    <path d="M42 44 Q6 18 8 52 Q10 78 42 66 Z" fill="#ffd98a" opacity=".92"/>
    <path d="M58 44 Q94 18 92 52 Q90 78 58 66 Z" fill="#ffd98a" opacity=".92"/>
    <path d="M42 62 Q16 66 22 86 Q34 96 44 76 Z" fill="#f7b267" opacity=".9"/>
    <path d="M58 62 Q84 66 78 86 Q66 96 56 76 Z" fill="#f7b267" opacity=".9"/>
    <circle cx="50" cy="34" r="12" fill="#f8ecd2"/>
    <path d="M44 24 Q36 8 28 8 M56 24 Q64 8 72 8" stroke="#f3e2b8" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="28" cy="8" r="3.4" fill="#ffe9a8"/><circle cx="72" cy="8" r="3.4" fill="#ffe9a8"/>
    ${eye(45, 34, 3.6)}${eye(55, 34, 3.6)}
    <circle cx="50" cy="86" r="9" fill="#ffb84d"/>
    <circle cx="50" cy="86" r="15" fill="#ffcf7d" opacity=".35"/>
    <path d="M44 78 h12 M44 94 h12" stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round"/>`,
  aphid: `
    <ellipse cx="50" cy="60" rx="24" ry="20" fill="#8fce62"/>
    <ellipse cx="50" cy="52" rx="17" ry="14" fill="#a8dd82"/>
    <circle cx="50" cy="36" r="11" fill="#7fbf52"/>
    <path d="M34 76 l-12 12 M66 76 l12 12 M30 62 H14 M70 62 h16" stroke="#5d9440" stroke-width="4" stroke-linecap="round"/>
    ${eye(45, 35)}${eye(55, 35)}
    <path d="M44 26 Q40 14 32 12 M56 26 Q60 14 68 12" stroke="#5d9440" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  beetle: `
    <ellipse cx="50" cy="60" rx="27" ry="24" fill="#5b4a8a"/>
    <path d="M50 38 V84 M28 52 Q50 44 72 52" stroke="#3d3163" stroke-width="4" fill="none"/>
    <circle cx="50" cy="34" r="12" fill="#463a73"/>
    <path d="M42 26 Q34 12 24 14 M58 26 Q66 12 76 14" stroke="#3d3163" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M26 72 l-14 10 M74 72 l14 10 M24 56 H10 M76 56 h14" stroke="#3d3163" stroke-width="5" stroke-linecap="round"/>
    ${eye(45, 33)}${eye(55, 33)}
    <circle cx="38" cy="62" r="4" fill="#8f7fd1"/><circle cx="62" cy="68" r="4" fill="#8f7fd1"/>`,
  wasp: `
    <ellipse cx="50" cy="62" rx="17" ry="25" fill="#f2b63c"/>
    <path d="M36 54 h28 M35 66 h30 M38 78 h24" stroke="#2c2118" stroke-width="6"/>
    <path d="M50 88 l-5 10 h10 Z" fill="#2c2118"/>
    <ellipse cx="30" cy="40" rx="18" ry="9" fill="#cfe8ff" opacity=".75" transform="rotate(-28 30 40)"/>
    <ellipse cx="70" cy="40" rx="18" ry="9" fill="#cfe8ff" opacity=".75" transform="rotate(28 70 40)"/>
    <circle cx="50" cy="34" r="13" fill="#f7c95c"/>
    ${eye(45, 33, 4.4)}${eye(55, 33, 4.4)}`,
  spider: `
    <path d="M34 50 Q10 36 8 16 M32 62 Q6 62 4 44 M34 74 Q12 84 10 96 M66 50 Q90 36 92 16 M68 62 Q94 62 96 44 M66 74 Q88 84 90 96" stroke="#4a3b5e" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="66" rx="21" ry="19" fill="#6b568c"/>
    <circle cx="50" cy="44" r="13" fill="#57457a"/>
    <circle cx="50" cy="68" r="7" fill="#a58fd1" opacity=".8"/>
    ${eye(44, 42, 3.6)}${eye(56, 42, 3.6)}${eye(38, 48, 2.4)}${eye(62, 48, 2.4)}
    <path d="M44 54 l3 6 M56 54 l-3 6" stroke="#e8defc" stroke-width="3" stroke-linecap="round"/>`,
  bat: `
    <path d="M44 50 Q14 30 6 52 Q18 54 16 66 Q30 62 44 70 Z" fill="#7a5aa8"/>
    <path d="M56 50 Q86 30 94 52 Q82 54 84 66 Q70 62 56 70 Z" fill="#7a5aa8"/>
    <ellipse cx="50" cy="60" rx="14" ry="19" fill="#9476c4"/>
    <path d="M40 40 L36 24 L48 34 M60 40 L64 24 L52 34" fill="#7a5aa8"/>
    <circle cx="50" cy="42" r="12" fill="#a889d6"/>
    ${eye(45, 41, 3.8)}${eye(55, 41, 3.8)}
    <path d="M45 50 l2 5 M55 50 l-2 5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`,
  snail: `
    <path d="M18 84 Q14 66 34 64 L72 64 Q86 64 84 84 Z" fill="#c9a876"/>
    <circle cx="44" cy="50" r="26" fill="#8a97a8"/>
    <circle cx="44" cy="50" r="18" fill="#a7b4c4"/>
    <circle cx="44" cy="50" r="10" fill="#c3cfdd"/>
    <circle cx="44" cy="50" r="4" fill="#8a97a8"/>
    <path d="M72 64 Q74 44 66 36 M80 64 Q84 46 78 38" stroke="#c9a876" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${eye(66, 34, 4)}${eye(78, 36, 4)}`,
  mantis: `
    <path d="M50 84 L44 48 M50 84 L58 50" stroke="#6fae5a" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="50" cy="58" rx="11" ry="20" fill="#8fce62" transform="rotate(8 50 58)"/>
    <path d="M44 48 Q22 40 20 22 L34 34 M58 46 Q80 38 82 20 L68 32" stroke="#6fae5a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M50 34 L38 18 H62 Z" fill="#a8dd82"/>
    ${eye(44, 26, 4.6)}${eye(56, 26, 4.6)}`,
  frog: `
    <ellipse cx="50" cy="66" rx="28" ry="20" fill="#5fae7a"/>
    <ellipse cx="50" cy="72" rx="18" ry="12" fill="#cdeac8"/>
    <circle cx="34" cy="44" r="9" fill="#5fae7a"/><circle cx="66" cy="44" r="9" fill="#5fae7a"/>
    ${eye(34, 43, 5)}${eye(66, 43, 5)}
    <path d="M36 60 Q50 70 64 60" stroke="#3c7a52" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <circle cx="28" cy="58" r="4" fill="#f2a7b8" opacity=".8"/><circle cx="72" cy="58" r="4" fill="#f2a7b8" opacity=".8"/>
    <path d="M24 82 q-8 6 -14 2 M76 82 q8 6 14 2" stroke="#4c9466" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  owl: `
    <ellipse cx="50" cy="58" rx="27" ry="32" fill="#8a6a4a"/>
    <ellipse cx="50" cy="66" rx="18" ry="22" fill="#d9bd94"/>
    <path d="M30 34 L26 16 L42 26 M70 34 L74 16 L58 26" fill="#75573c"/>
    <circle cx="39" cy="42" r="11" fill="#f3e2b8"/><circle cx="61" cy="42" r="11" fill="#f3e2b8"/>
    ${eye(39, 42, 5.4)}${eye(61, 42, 5.4)}
    <path d="M46 52 h8 l-4 7 Z" fill="#f2a03c"/>
    <path d="M26 58 Q14 70 20 84 M74 58 Q86 70 80 84" stroke="#75573c" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  centipede: `
    <path d="M14 74 Q30 44 50 62 Q70 80 86 48" stroke="#b0563c" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M14 74 Q30 44 50 62 Q70 80 86 48" stroke="#cf7350" stroke-width="17" fill="none" stroke-dasharray="3 9" stroke-linecap="round"/>
    <path d="M22 78 l-6 10 M38 66 l-4 12 M56 70 l0 12 M74 62 l6 10" stroke="#8c4230" stroke-width="4" stroke-linecap="round"/>
    <circle cx="88" cy="44" r="11" fill="#cf7350"/>
    ${eye(85, 42, 3.6)}${eye(93, 42, 3.6)}
    <path d="M92 34 Q98 22 92 14 M84 34 Q80 20 70 16" stroke="#8c4230" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  keeper: `
    <path d="M34 92 L40 46 Q50 36 60 46 L66 92 Z" fill="#3c4668"/>
    <path d="M40 46 Q50 56 60 46 L62 92 H38 Z" fill="#4c5a86"/>
    <circle cx="50" cy="34" r="14" fill="#e8dcc0"/>
    <path d="M34 30 Q50 8 66 30 L60 22 Q50 14 40 22 Z" fill="#2c3350"/>
    ${eye(45, 34, 3.8)}${eye(55, 34, 3.8)}
    <path d="M44 44 Q50 48 56 44" stroke="#8a7a5a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M62 54 Q80 48 82 34" stroke="#e8dcc0" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M82 22 a9 9 0 0 1 9 9 l2 6 H71 l2-6 a9 9 0 0 1 9-9" fill="#f2b63c"/>
    <circle cx="81" cy="41" r="3.4" fill="#c98a2b"/>
    <path d="M38 56 Q26 62 24 76" stroke="#e8dcc0" stroke-width="6" fill="none" stroke-linecap="round"/>`,
};

export function creatureSvg(artKey, label) {
  const body = CREATURES[artKey] || CREATURES.aphid;
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${label || artKey}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

// Small status / resource icons used across the HUD.
export const ICONS = {
  heart: '❤️', block: '🛡️', energy: '🔆', gold: '💧', deck: '🃏',
  pollen: '🌼', exposed: '🔆', dulled: '💧', glow: '🔥', shroud: '🧵', strength: '💪',
};
