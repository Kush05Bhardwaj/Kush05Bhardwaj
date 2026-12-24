import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configPath = path.join(__dirname, "config.json");
const dataPath = path.join(__dirname, "data", "github.json");
const cardsDir = path.join(__dirname, "cards");
const fontsDir = path.join(__dirname, "fonts");

const config = JSON.parse(await fs.readFile(configPath, "utf8"));

let fetchedData = null;
try {
  fetchedData = JSON.parse(await fs.readFile(dataPath, "utf8"));
} catch {
  fetchedData = null;
}

const isSample = !fetchedData;
const data = fetchedData || buildSampleData();

const THEMES = {
  light: {
    card: "#F7F4FF",
    cardInner: "#EDE6FF",
    border: "#D3C4F5",
    text: "#160D30",
    sub: "#5E4B8B",
    gold: "#C98A16",
    crimson: "#9E143B",
    squares: ["#E9E0FA", "#B89FF0", "#6C2BD9", "#9E143B", "#D99B1E"],
    portraitShades: ["#E9E0FA", "#D3C4F5", "#A882E6", "#7B2CBF", "#5A189A", "#3C096C", "#160D30"]
  },
  dark: {
    card: "#0D081C",
    cardInner: "#150E2B",
    border: "#2E1F54",
    text: "#FFFFFF",
    sub: "#C8B6FF",
    gold: "#F5C451",
    crimson: "#B81D4B",
    squares: ["#1A1136", "#3E1F78", "#6C2BD9", "#B81D4B", "#F5C451"],
    portraitShades: ["#1A1136", "#2B1859", "#4B228A", "#7B2CBF", "#9D4EDD", "#C8B6FF", "#FFFFFF"]
  }
};

// 5x7 pixel font for header name (uppercase A-Z, 0-9, -, _)
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  " ": ["000", "000", "000", "000", "000", "000", "000"]
};

const ICON_SLUGS = {
  "python": "siPython",
  "typescript": "siTypescript",
  "javascript": "siJavascript",
  "go": "siGo",
  "rust": "siRust",
  "c++": "siCplusplus",
  "react": "siReact",
  "next.js": "siNextdotjs",
  "three.js": "siThreedotjs",
  "tailwind css": "siTailwindcss",
  "express": "siExpress",
  "fastapi": "siFastapi",
  "node.js": "siNodedotjs",
  "postgresql": "siPostgresql",
  "mongodb": "siMongodb",
  "redis": "siRedis",
  "pytorch": "siPytorch",
  "ollama": "siOllama",
  "docker": "siDocker",
  "github actions": "siGithubactions",
  "github": "siGithub",
  "instagram": "siInstagram",
  "tailwindcss": "siTailwindcss",
  "vite": "siVite",
  "flask": "siFlask",
  "sqlite": "siSqlite",
  "chromadb": "siChroma",
  "scikit-learn": "siScikitlearn"
};

// Fallback clean 24x24 line/solid paths for icons missing in simple-icons (e.g. LinkedIn / Mail)
const FALLBACK_ICONS = {
  linkedin: "M4.98 3.5c0 1.381-1.11 2.5-2.48 2.5s-2.48-1.119-2.48-2.5c0-1.38 1.11-2.5 2.48-2.5s2.48 1.12 2.48 2.5zm.02 4.5h-5v16h5v-16zm7.982 0h-4.968v16h4.969v-8.399c0-4.67 6.029-5.052 6.029 0v8.399h4.988v-10.131c0-7.88-8.922-7.593-11.018-3.714v-2.155z",
  mail: "M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z",
  portfolio: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-3.17a15.3 15.3 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.81 2h3.17c.32 1.25.78 2.45 1.38 3.56A8.03 8.03 0 0 1 5.07 16zm3.17-8H5.07a8.03 8.03 0 0 1 4.55-3.56A15.3 15.3 0 0 0 8.24 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h3.17a8.03 8.03 0 0 1-4.55 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z",
  terminal: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm3 4 4 3-4 3v-2l2-1-2-1V9zm5 5h5v1h-5v-1z"
};

function getIconPath(name) {
  const key = name.toLowerCase();
  if (FALLBACK_ICONS[key]) return FALLBACK_ICONS[key];
  const siKey = ICON_SLUGS[key];
  if (siKey && simpleIcons[siKey]) return simpleIcons[siKey].path;
  return FALLBACK_ICONS.terminal;
}

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

let regularFontBuf = null;
let boldFontBuf = null;
try {
  regularFontBuf = await fs.readFile(path.join(fontsDir, "JetBrainsMono-Regular.ttf"));
  boldFontBuf = await fs.readFile(path.join(fontsDir, "JetBrainsMono-Bold.ttf"));
} catch {
  // Optional fallback to system monospace if font files aren't downloaded
}

async function fontCssForText(text) {
  if (!regularFontBuf || !boldFontBuf) return "";
  const uniqueChars = [...new Set(`${text}0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.-_:/()+@,%·>~|$ `)].join("");
  try {
    const [regSub, boldSub] = await Promise.all([
      subsetFont(regularFontBuf, uniqueChars, { targetFormat: "woff2" }),
      subsetFont(boldFontBuf, uniqueChars, { targetFormat: "woff2" })
    ]);
    return `
      @font-face {
        font-family: 'JetBrains Mono';
        font-style: normal;
        font-weight: 400;
        src: url(data:font/woff2;base64,${regSub.toString("base64")}) format('woff2');
      }
      @font-face {
        font-family: 'JetBrains Mono';
        font-style: normal;
        font-weight: 700;
        src: url(data:font/woff2;base64,${boldSub.toString("base64")}) format('woff2');
      }
    `;
  } catch {
    return "";
  }
}

function buildSampleData() {
  const weeks = [];
  const rand = seededRand(42);
  const start = new Date("2026-01-04T00:00:00Z");
  for (let w = 0; w < 52; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const dt = new Date(start.getTime() + (w * 7 + d) * 86400000);
      const isStreak = w >= 28 && w <= 31;
      const count = isStreak ? Math.floor(rand() * 7) + 3 : rand() > 0.38 ? Math.floor(rand() * 6) + 1 : 0;
      const level = count === 0 ? "NONE" : count <= 2 ? "FIRST_QUARTILE" : count <= 4 ? "SECOND_QUARTILE" : count <= 6 ? "THIRD_QUARTILE" : "FOURTH_QUARTILE";
      days.push({ date: dt.toISOString().slice(0, 10), contributionCount: count, contributionLevel: level });
    }
    weeks.push({ contributionDays: days });
  }
  return {
    stats: { commits: 482, prs: 38, issues: 24, stars: 64, repos: 29, followers: 18 },
    languages: [
      { name: "Python", size: 42000, color: "#3572A5" },
      { name: "TypeScript", size: 28000, color: "#3178C6" },
      { name: "Go", size: 15000, color: "#00ADD8" },
      { name: "JavaScript", size: 9000, color: "#F1E05A" },
      { name: "Other", size: 6000, color: "#8B8B8B" }
    ],
    streak: {
      totalContributions: 842,
      currentStreak: 14,
      longestStreak: 28,
      longestStart: "2026-07-19",
      longestEnd: "2026-08-15",
      weeks
    }
  };
}

async function loadPortraitGrid() {
  const candidates = ["avatar.jpg", "avatar.jpeg", "avatar.png", "avatar.webp"];
  let avatarPath = null;
  for (const file of candidates) {
    const p = path.join(__dirname, file);
    try {
      await fs.access(p);
      avatarPath = p;
      break;
    } catch {
      // continue
    }
  }

  if (avatarPath) {
    const { data: pixels } = await sharp(avatarPath)
      .resize(40, 40, { fit: "cover", position: "attention" })
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Corner average to detect light background
    const corners = [pixels[0], pixels[39], pixels[39 * 40], pixels[39 * 40 + 39]];
    const cornerAvg = corners.reduce((a, b) => a + b, 0) / 4;
    const bgLight = cornerAvg > 185;

    const grid = [];
    for (let y = 0; y < 40; y += 1) {
      const row = [];
      for (let x = 0; x < 40; x += 1) {
        const v = pixels[y * 40 + x];
        if (bgLight && v > 228) {
          row.push(0); // empty background square
        } else {
          const darkness = 1 - v / 255;
          const level = Math.max(1, Math.min(6, Math.round(darkness * 6)));
          row.push(level);
        }
      }
      grid.push(row);
    }
    return grid;
  }

  // Clean 40x40 geometric/monogram fallback if avatar.jpg is not provided yet
  const grid = Array.from({ length: 40 }, () => Array(40).fill(0));
  const rand = seededRand(105);
  for (let y = 2; y < 38; y += 1) {
    for (let x = 2; x < 38; x += 1) {
      const dx = (x - 19.5) / 16;
      const dy = (y - 19.5) / 16;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.96) {
        const ring = dist > 0.84 ? 5 : dist > 0.68 ? 3 : 1;
        grid[y][x] = Math.min(6, ring + (rand() > 0.6 ? 1 : 0));
      }
    }
  }
  // Draw bold "KB" monogram in center
  const kb = [
    "1001001110",
    "1010001001",
    "1100001110",
    "1010001001",
    "1001001110"
  ];
  for (let r = 0; r < kb.length; r += 1) {
    for (let c = 0; c < kb[r].length; c += 1) {
      if (kb[r][c] === "1") {
        for (let sy = 0; sy < 3; sy += 1) {
          for (let sx = 0; sx < 2; sx += 1) {
            const gx = 10 + c * 2 + sx;
            const gy = 13 + r * 3 + sy;
            if (gy < 40 && gx < 40) grid[gy][gx] = 6;
          }
        }
      }
    }
  }
  return grid;
}

const portraitGrid = await loadPortraitGrid();

function svgShell({ width, height, themeName, fontCss, extraCss, body }) {
  const t = THEMES[themeName];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">
  <style>
    ${fontCss}
    * { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .card { fill: ${t.card}; stroke: ${t.border}; stroke-width: 1.5; }
    .text { fill: ${t.text}; }
    .sub { fill: ${t.sub}; }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; }
    }
    ${extraCss}
  </style>
  <rect class="card" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" />
  ${body}
</svg>`;
}

function sampleBadge(themeName, x, y) {
  if (!isSample) return "";
  const t = THEMES[themeName];
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="6" fill="${t.cardInner}" stroke="${t.border}" />
    <text x="48" y="15" text-anchor="middle" font-size="10" fill="${t.sub}">Sample data</text>
  </g>`;
}

async function renderHeader(themeName) {
  const t = THEMES[themeName];
  const rawName = config.headerName.toUpperCase().trim();
  const lines = rawName.includes(" ")
    ? rawName.split(/\s+/).slice(0, 2)
    : [rawName];
  const textContent = `${rawName}${config.role}${config.location}`;
  const fontCss = await fontCssForText(textContent);

  let giphyBase64 = "";
  try {
    const gifBuf = await fs.readFile(path.join(rootDir, "giphy.gif"));
    giphyBase64 = gifBuf.toString("base64");
  } catch {
    giphyBase64 = "";
  }

  // Name grid on left (x=40..840 -> 800px max width)
  const startX = 40;
  const maxW = 800;
  const rowsPerLine = 7;
  const lineCols = lines.map((ln) => ln.length * 6 - 1);
  const maxCols = Math.max(...lineCols, 1);
  const gap = 3;
  const cell = Math.max(8, Math.min(lines.length > 1 ? 13 : 16, Math.floor(maxW / maxCols) - gap));
  const step = cell + gap;
  const gridW = maxCols * step;
  const lineGap = lines.length > 1 ? 14 : 0;
  const lineH = rowsPerLine * step;
  const totalGridH = lines.length * lineH + (lines.length - 1) * lineGap;
  const startY = lines.length > 1 ? 36 : 72;
  const rand = seededRand(99 + (themeName === "dark" ? 1 : 0));

  let nameGridSvg = "";
  lines.forEach((line, lineIdx) => {
    const cols = line.length * 6 - 1;
    const lineY = startY + lineIdx * (lineH + lineGap);
    const nameMask = Array.from({ length: rowsPerLine }, () => Array(cols).fill(false));
    for (let i = 0; i < line.length; i += 1) {
      const ch = PIXEL_FONT[line[i]] || PIXEL_FONT[" "];
      const offset = i * 6;
      for (let r = 0; r < rowsPerLine; r += 1) {
        for (let c = 0; c < ch[r].length; c += 1) {
          if (ch[r][c] === "1") nameMask[r][offset + c] = true;
        }
      }
    }

    for (let r = 0; r < rowsPerLine; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const isLit = nameMask[r][c];
        const bgShade = t.squares[Math.floor(rand() * 2)];
        const litShade = themeName === "dark" ? t.squares[4] : t.squares[3];
        const delay = (c * 0.03 + r * 0.015 + lineIdx * 0.2).toFixed(2);
        const sx = startX + c * step;
        const sy = lineY + r * step;
        nameGridSvg += `<rect x="${sx}" y="${sy}" width="${cell}" height="${cell}" rx="2.5" fill="${bgShade}" />`;
        if (isLit) {
          nameGridSvg += `<rect class="name-sq" x="${sx}" y="${sy}" width="${cell}" height="${cell}" rx="2.5" fill="${litShade}" style="animation-delay:${delay}s" />`;
        }
      }
    }
  });

  // Right side: giphy.gif (x=884, y=30, 360x360 rounded square)
  let rightVisualSvg = "";
  if (giphyBase64) {
    rightVisualSvg = `
      <rect x="884" y="30" width="360" height="360" rx="14" fill="${t.cardInner}" stroke="${t.border}" stroke-width="1.5" />
      <image href="data:image/gif;base64,${giphyBase64}" x="886" y="32" width="356" height="356" preserveAspectRatio="xMidYMid slice" clip-path="url(#gif-clip)" />
    `;
  } else {
    for (let y = 0; y < 40; y += 1) {
      for (let x = 0; x < 40; x += 1) {
        const rawLvl = portraitGrid[y][x];
        const lvl = rawLvl === 0 ? 0 : themeName === "dark" ? 7 - rawLvl : rawLvl;
        const fill = lvl === 0 ? t.squares[0] : t.portraitShades[lvl];
        const delay = ((x + y) * 0.018).toFixed(2);
        const cls = lvl === 0 ? "px-bg" : "px-fg";
        rightVisualSvg += `<rect class="${cls}" x="${884 + x * 9}" y="${30 + y * 9}" width="7.5" height="7.5" rx="2" fill="${fill}" style="animation-delay:${delay}s" />`;
      }
    }
  }

  const roleY = lines.length > 1 ? 316 : 272;
  const locY = lines.length > 1 ? 348 : 312;
  const sqY = lines.length > 1 ? 374 : 342;

  const extraCss = `
    @keyframes popCell {
      0%, 4% { opacity: 0.15; transform: scale(0.75); }
      12%, 82% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0.15; transform: scale(0.75); }
    }
    @keyframes nameLight {
      0%, 6% { opacity: 0; }
      18%, 82% { opacity: 1; }
      90%, 100% { opacity: 0; }
    }
    @keyframes sweep {
      0%, 20% { transform: translateX(-180px); opacity: 0; }
      32% { opacity: 0.35; }
      48% { transform: translateX(${gridW + 180}px); opacity: 0; }
      100% { transform: translateX(${gridW + 180}px); opacity: 0; }
    }
    .px-fg { transform-box: fill-box; transform-origin: center; animation: popCell 12s ease-in-out infinite; }
    .px-bg { opacity: 0.45; }
    .name-sq { animation: nameLight 12s ease-in-out infinite; }
    .sweep-bar { animation: sweep 12s ease-in-out infinite; }
  `;

  const body = `
    <defs>
      <clipPath id="name-clip">
        <rect x="${startX}" y="${startY}" width="${gridW}" height="${totalGridH}" rx="4" />
      </clipPath>
      <clipPath id="gif-clip">
        <rect x="886" y="32" width="356" height="356" rx="12" />
      </clipPath>
      <linearGradient id="sweep-grad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${t.text}" stop-opacity="0" />
        <stop offset="50%" stop-color="${t.text}" stop-opacity="0.7" />
        <stop offset="100%" stop-color="${t.text}" stop-opacity="0" />
      </linearGradient>
    </defs>
    ${nameGridSvg}
    <g clip-path="url(#name-clip)">
      <rect class="sweep-bar" x="${startX}" y="${startY - 10}" width="120" height="${totalGridH + 20}" fill="url(#sweep-grad)" />
    </g>
    <text class="text" x="${startX}" y="${roleY}" font-size="22" font-weight="700">${esc(config.role)}</text>
    <text class="sub" x="${startX}" y="${locY}" font-size="16">${esc(config.location)} · @${esc(config.username)}</text>
    <rect x="${startX}" y="${sqY}" width="12" height="12" rx="2" fill="${t.squares[1]}" />
    <rect x="${startX + 18}" y="${sqY}" width="12" height="12" rx="2" fill="${t.squares[2]}" />
    <rect x="${startX + 36}" y="${sqY}" width="12" height="12" rx="2" fill="${t.squares[3]}" />
    <rect x="${startX + 54}" y="${sqY}" width="12" height="12" rx="2" fill="${t.squares[4]}" />
    ${rightVisualSvg}
  `;

  return svgShell({ width: 1280, height: 420, themeName, fontCss, extraCss, body });
}

async function renderAbout(themeName) {
  const t = THEMES[themeName];
  const commits = config.about;
  const textContent = `$ git log --graph --all (HEAD -> main)${commits.map((c) => `${c.hash || shortHash(c.message)}${c.message}${c.date}`).join("")}`;
  const fontCss = await fontCssForText(textContent);

  const rowStep = 44;
  const startY = 104;
  const lineLen = Math.max(100, (commits.length - 1) * rowStep + 20);
  const cardH = startY + (commits.length - 1) * rowStep + 46;

  let rowsSvg = "";
  commits.forEach((c, idx) => {
    const y = startY + idx * rowStep;
    const hash = c.hash || shortHash(c.message);
    const delay = (idx * 0.22).toFixed(2);
    const headTag = idx === 0 ? `<tspan fill="${t.gold}" font-weight="700">(HEAD -&gt; main) </tspan>` : "";
    rowsSvg += `
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="40" y="${y - 11}" width="14" height="14" rx="3" fill="${idx === 0 ? t.gold : t.crimson}" />
        <text x="72" y="${y}" font-size="15">
          <tspan fill="${t.crimson}" font-weight="700">${esc(hash)}</tspan>
          <tspan> </tspan>${headTag}<tspan class="text">${esc(c.message)}</tspan>
        </text>
        <text class="sub" x="1236" y="${y}" text-anchor="end" font-size="14">${esc(c.date)}</text>
      </g>
    `;
  });

  const extraCss = `
    @keyframes drawLine {
      0%, 4% { stroke-dashoffset: ${lineLen}; }
      24%, 84% { stroke-dashoffset: 0; }
      92%, 100% { stroke-dashoffset: ${lineLen}; }
    }
    @keyframes fadeRow {
      0%, 4% { opacity: 0; transform: translateX(-8px); }
      14%, 84% { opacity: 1; transform: translateX(0); }
      92%, 100% { opacity: 0; transform: translateX(-8px); }
    }
    .branch-line { stroke-dasharray: ${lineLen}; animation: drawLine 12s ease-in-out infinite; }
    .commit-row { animation: fadeRow 12s ease-in-out infinite; }
  `;

  const body = `
    <text class="sub" x="40" y="52" font-size="15" font-weight="700">$ git log --graph --all</text>
    <line class="branch-line" x1="47" y1="${startY}" x2="47" y2="${startY + (commits.length - 1) * rowStep}" stroke="${t.border}" stroke-width="2.5" />
    ${rowsSvg}
  `;

  return svgShell({ width: 1280, height: cardH, themeName, fontCss, extraCss, body });
}

async function renderStack(themeName) {
  const t = THEMES[themeName];
  const stack = config.stack.slice(0, 24);
  const rows = Math.ceil(stack.length / 8);
  const cardH = 84 + rows * 96 + 20;
  const textContent = `$ ls ~/stack | wc -l ${stack.length} ${stack.join("")}`;
  const fontCss = await fontCssForText(textContent);

  let tilesSvg = "";
  stack.forEach((tool, idx) => {
    const col = idx % 8;
    const row = Math.floor(idx / 8);
    const x = 40 + col * 151;
    const y = 84 + row * 96;
    const delay = (idx * 0.08).toFixed(2);
    const iconPath = getIconPath(tool);
    tilesSvg += `
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="138" height="82" rx="10" fill="${t.cardInner}" stroke="${t.border}" />
        <g transform="translate(${x + 55}, ${y + 16}) scale(1.15)">
          <path d="${iconPath}" fill="${idx % 3 === 0 ? t.squares[4] : t.text}" />
        </g>
        <text class="text" x="${x + 69}" y="${y + 66}" text-anchor="middle" font-size="12" font-weight="700">${esc(tool)}</text>
      </g>
    `;
  });

  const extraCss = `
    @keyframes flipTile {
      0%, 4% { opacity: 0; transform: scaleY(0.15); }
      14%, 84% { opacity: 1; transform: scaleY(1); }
      92%, 100% { opacity: 0; transform: scaleY(0.15); }
    }
    .tile { transform-box: fill-box; transform-origin: center; animation: flipTile 12s ease-out infinite; }
  `;

  const body = `
    <text class="sub" x="40" y="52" font-size="15" font-weight="700">$ ls ~/stack | wc -l</text>
    <text x="1236" y="52" text-anchor="end" font-size="15" font-weight="700" fill="${t.gold}">${stack.length}</text>
    ${tilesSvg}
  `;

  return svgShell({ width: 1280, height: cardH, themeName, fontCss, extraCss, body });
}

async function renderStats(themeName) {
  const t = THEMES[themeName];
  const items = [
    { label: "Commits", val: data.stats.commits },
    { label: "PRs", val: data.stats.prs },
    { label: "Issues", val: data.stats.issues },
    { label: "Stars", val: data.stats.stars },
    { label: "Repos", val: data.stats.repos }
  ];
  const maxLog = Math.max(...items.map((i) => Math.log10(i.val + 1)), 1);
  const textContent = `GitHub Stats Sample data ${items.map((i) => `${i.label}${i.val}`).join("")}`;
  const fontCss = await fontCssForText(textContent);

  let towersSvg = "";
  items.forEach((item, col) => {
    const blocks = Math.max(2, Math.min(10, Math.round((Math.log10(item.val + 1) / maxLog) * 10)));
    const cx = 86 + col * 114;
    for (let b = 0; b < blocks; b += 1) {
      const by = 244 - b * 16;
      const shade = t.squares[Math.min(4, 1 + Math.floor((b / 10) * 4))];
      const delay = (col * 0.14 + b * 0.05).toFixed(2);
      towersSvg += `<rect class="drop-blk" x="${cx - 22}" y="${by}" width="44" height="12" rx="3" fill="${shade}" style="animation-delay:${delay}s" />`;
    }
    const topY = 244 - blocks * 16 - 4;
    towersSvg += `
      <text class="text stat-num" x="${cx}" y="${topY}" text-anchor="middle" font-size="15" font-weight="700" style="animation-delay:${(col * 0.14 + blocks * 0.05).toFixed(2)}s">${item.val}</text>
      <text class="sub" x="${cx}" y="284" text-anchor="middle" font-size="13">${item.label}</text>
    `;
  });

  const extraCss = `
    @keyframes dropIn {
      0%, 4% { opacity: 0; transform: translateY(-18px); }
      14%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(-18px); }
    }
    .drop-blk, .stat-num { animation: dropIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
  `;

  const body = `
    <text class="sub" x="32" y="42" font-size="15" font-weight="700">Stats</text>
    ${sampleBadge(themeName, 504, 24)}
    ${towersSvg}
  `;

  return svgShell({ width: 630, height: 320, themeName, fontCss, extraCss, body });
}

async function renderLanguages(themeName) {
  const t = THEMES[themeName];
  const total = data.languages.reduce((s, l) => s + l.size, 0) || 1;
  const topLangs = data.languages.slice(0, 5);
  const percents = topLangs.map((l) => Math.round((l.size / total) * 100));
  const diff = 100 - percents.reduce((a, b) => a + b, 0);
  if (percents.length > 0) percents[0] += diff;

  const cellColors = [];
  topLangs.forEach((l, i) => {
    const shade = t.squares[4 - Math.min(3, i)];
    for (let k = 0; k < percents[i]; k += 1) cellColors.push(shade);
  });
  while (cellColors.length < 100) cellColors.push(t.squares[1]);

  const textContent = `Languages Sample data ${topLangs.map((l, i) => `${l.name}${percents[i]}%`).join("")}`;
  const fontCss = await fontCssForText(textContent);

  let gridSvg = "";
  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = 34 + c * 22;
    const y = 70 + r * 22;
    const delay = (i * 0.018).toFixed(2);
    gridSvg += `<rect x="${x}" y="${y}" width="18" height="18" rx="3" fill="${t.squares[0]}" />`;
    gridSvg += `<rect class="lang-sq" x="${x}" y="${y}" width="18" height="18" rx="3" fill="${cellColors[i]}" style="animation-delay:${delay}s" />`;
  }

  let legendSvg = "";
  topLangs.forEach((l, i) => {
    const y = 92 + i * 40;
    const shade = t.squares[4 - Math.min(3, i)];
    legendSvg += `
      <rect x="292" y="${y - 12}" width="14" height="14" rx="3" fill="${shade}" />
      <text class="text" x="318" y="${y}" font-size="14" font-weight="700">${esc(l.name)}</text>
      <text class="sub" x="594" y="${y}" text-anchor="end" font-size="14">${percents[i]}%</text>
    `;
  });

  const extraCss = `
    @keyframes fillSq {
      0%, 4% { opacity: 0; transform: scale(0.5); }
      12%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.5); }
    }
    .lang-sq { transform-box: fill-box; transform-origin: center; animation: fillSq 12s ease-out infinite; }
  `;

  const body = `
    <text class="sub" x="32" y="42" font-size="15" font-weight="700">Languages</text>
    ${sampleBadge(themeName, 504, 24)}
    ${gridSvg}
    ${legendSvg}
  `;

  return svgShell({ width: 630, height: 320, themeName, fontCss, extraCss, body });
}

async function renderStreak(themeName) {
  const t = THEMES[themeName];
  const s = data.streak;
  const textContent = `Streak Total Contributions Current Streak Longest Streak Sample data ${s.totalContributions}${s.currentStreak}${s.longestStreak}${s.longestStart}${s.longestEnd}`;
  const fontCss = await fontCssForText(textContent);

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };

  let graphSvg = "";
  const weeks = s.weeks.slice(-52);
  let streakStep = 0;
  weeks.forEach((w, wi) => {
    w.contributionDays.forEach((d, di) => {
      const x = 40 + wi * 15;
      const y = 84 + di * 18;
      const inLongest = s.longestStart && s.longestEnd && d.date >= s.longestStart && d.date <= s.longestEnd && d.contributionCount > 0;
      const lvl = levelMap[d.contributionLevel] ?? 0;
      graphSvg += `<rect x="${x}" y="${y}" width="12" height="12" rx="2.5" fill="${t.squares[lvl]}" />`;
      if (inLongest) {
        streakStep += 1;
        const delay = (0.3 + streakStep * 0.045).toFixed(2);
        graphSvg += `<rect class="streak-sq" x="${x}" y="${y}" width="12" height="12" rx="2.5" fill="${t.squares[4]}" style="animation-delay:${delay}s" />`;
      }
    });
  });

  const extraCss = `
    @keyframes streakLit {
      0%, 8% { opacity: 0; transform: scale(0.7); }
      18%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.7); }
    }
    .streak-sq { transform-box: fill-box; transform-origin: center; animation: streakLit 12s ease-out infinite; }
  `;

  const body = `
    <text class="sub" x="40" y="50" font-size="15" font-weight="700">Streak &amp; Contributions</text>
    ${sampleBadge(themeName, 1144, 28)}
    ${graphSvg}
    <g transform="translate(860, 82)">
      <text class="sub" x="0" y="16" font-size="13">Total Contributions</text>
      <text class="text" x="0" y="46" font-size="28" font-weight="700">${s.totalContributions}</text>
      <text class="sub" x="0" y="88" font-size="13">Current Streak</text>
      <text class="text" x="0" y="118" font-size="28" font-weight="700">${s.currentStreak} days</text>
      <text class="sub" x="200" y="88" font-size="13">Longest Streak</text>
      <text x="200" y="118" font-size="28" font-weight="700" fill="${t.squares[3]}">${s.longestStreak} days</text>
      <text class="sub" x="200" y="142" font-size="11">${esc(s.longestStart)} → ${esc(s.longestEnd)}</text>
    </g>
  `;

  return svgShell({ width: 1280, height: 262, themeName, fontCss, extraCss, body });
}

async function renderProjectsHeading(themeName) {
  const t = THEMES[themeName];
  const fontCss = await fontCssForText("Projects Selected work & open-source");
  const body = `
    <rect x="34" y="29" width="14" height="14" rx="3" fill="${t.squares[3]}" />
    <text class="text" x="60" y="42" font-size="18" font-weight="700">Projects</text>
    <text class="sub" x="1244" y="42" text-anchor="end" font-size="14">Selected work &amp; open-source</text>
  `;
  return svgShell({ width: 1280, height: 72, themeName, fontCss, extraCss: "", body });
}

async function renderProjectCard(project, idx, themeName) {
  const t = THEMES[themeName];
  const textContent = `${project.name}${project.description}${project.language}${project.tags.join("")}↗`;
  const fontCss = await fontCssForText(textContent);

  // Word-wrap description into 2 lines
  const words = project.description.split(" ");
  let line1 = "";
  let line2 = "";
  for (const w of words) {
    if ((line1 + " " + w).trim().length <= 50) line1 = (line1 + " " + w).trim();
    else line2 = (line2 + " " + w).trim();
  }

  let tagsSvg = "";
  let tx = 32;
  project.tags.slice(0, 3).forEach((tag) => {
    const tw = tag.length * 8 + 20;
    tagsSvg += `
      <rect x="${tx}" y="164" width="${tw}" height="26" rx="6" fill="${t.cardInner}" stroke="${t.border}" />
      <text class="sub" x="${tx + tw / 2}" y="181" text-anchor="middle" font-size="12">${esc(tag)}</text>
    `;
    tx += tw + 10;
  });

  const extraCss = `
    @keyframes projPop {
      0%, 4% { opacity: 0; transform: translateY(6px); }
      14%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(6px); }
    }
    .proj-inner { animation: projPop 12s ease-out infinite; animation-delay: ${(idx * 0.14).toFixed(2)}s; }
  `;

  const body = `
    <g class="proj-inner">
      <rect x="32" y="34" width="12" height="12" rx="2.5" fill="${t.squares[3]}" />
      <text class="text" x="54" y="46" font-size="20" font-weight="700">${esc(project.name)}</text>
      <text class="sub" x="596" y="46" text-anchor="end" font-size="16">↗</text>
      <text class="sub" x="32" y="88" font-size="14">${esc(line1)}</text>
      <text class="sub" x="32" y="112" font-size="14">${esc(line2)}</text>
      ${tagsSvg}
      <circle cx="516" cy="177" r="5" fill="${t.squares[4]}" />
      <text class="text" x="530" y="182" font-size="13" font-weight="700">${esc(project.language)}</text>
    </g>
  `;

  return svgShell({ width: 630, height: 220, themeName, fontCss, extraCss, body });
}

async function renderLinkCard(link, idx, themeName) {
  const t = THEMES[themeName];
  const fontCss = await fontCssForText(link.label);
  const iconPath = getIconPath(link.icon || link.label);

  const extraCss = `
    @keyframes linkPop {
      0%, 4% { opacity: 0; transform: scale(0.92); }
      14%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.92); }
    }
    .link-inner { transform-box: fill-box; transform-origin: center; animation: linkPop 12s ease-out infinite; animation-delay: ${(idx * 0.1).toFixed(2)}s; }
  `;

  const body = `
    <g class="link-inner">
      <g transform="translate(30, 29) scale(1.05)">
        <path d="${iconPath}" fill="${t.squares[3]}" />
      </g>
      <text class="text" x="72" y="48" font-size="18" font-weight="700">${esc(link.label)}</text>
      <text class="sub" x="266" y="48" text-anchor="end" font-size="16">↗</text>
    </g>
  `;

  return svgShell({ width: 295, height: 84, themeName, fontCss, extraCss, body });
}

async function renderFooter(themeName) {
  const t = THEMES[themeName];
  const fontCss = await fontCssForText("$ git push origin main Everything up-to-date");
  const count = 24;
  let barSvg = "";
  for (let i = 0; i < count; i += 1) {
    const x = 350 + i * 22;
    const delay = (0.2 + i * 0.06).toFixed(2);
    const shade = t.squares[Math.min(4, 1 + Math.floor((i / count) * 4))];
    barSvg += `<rect x="${x}" y="42" width="16" height="16" rx="3" fill="${t.squares[0]}" />`;
    barSvg += `<rect class="prog-sq" x="${x}" y="42" width="16" height="16" rx="3" fill="${shade}" style="animation-delay:${delay}s" />`;
  }

  const extraCss = `
    @keyframes progFill {
      0%, 4% { opacity: 0; }
      10%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    @keyframes doneFade {
      0%, 24% { opacity: 0; }
      32%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    .prog-sq { animation: progFill 12s ease-out infinite; }
    .done-txt { animation: doneFade 12s ease-out infinite; }
  `;

  const body = `
    <text class="text" x="40" y="56" font-size="16" font-weight="700">$ git push origin main</text>
    ${barSvg}
    <text class="done-txt" x="1240" y="56" text-anchor="end" font-size="15" font-weight="700" fill="${t.gold}">Everything up-to-date</text>
  `;

  return svgShell({ width: 1280, height: 100, themeName, fontCss, extraCss, body });
}

await fs.mkdir(cardsDir, { recursive: true });

const cardsToWrite = [];
for (const theme of ["light", "dark"]) {
  cardsToWrite.push([`header-${theme}.svg`, await renderHeader(theme)]);
  cardsToWrite.push([`about-${theme}.svg`, await renderAbout(theme)]);
  cardsToWrite.push([`stack-${theme}.svg`, await renderStack(theme)]);
  cardsToWrite.push([`stats-${theme}.svg`, await renderStats(theme)]);
  cardsToWrite.push([`languages-${theme}.svg`, await renderLanguages(theme)]);
  cardsToWrite.push([`streak-${theme}.svg`, await renderStreak(theme)]);
  cardsToWrite.push([`projects-heading-${theme}.svg`, await renderProjectsHeading(theme)]);
  for (let i = 0; i < config.projects.length; i += 1) {
    cardsToWrite.push([`project-${i}-${theme}.svg`, await renderProjectCard(config.projects[i], i, theme)]);
  }
  for (let i = 0; i < config.links.length; i += 1) {
    cardsToWrite.push([`link-${i}-${theme}.svg`, await renderLinkCard(config.links[i], i, theme)]);
  }
  cardsToWrite.push([`footer-${theme}.svg`, await renderFooter(theme)]);
}

for (const [filename, svg] of cardsToWrite) {
  await fs.writeFile(path.join(cardsDir, filename), svg, "utf8");
}

function pic(name, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${width}" />
</picture>`;
}

function linkedPic(href, name, alt, width) {
  return `<a href="${esc(href)}">${pic(name, alt, width)}</a>`;
}

const readme = `<div align="center">

${pic("header", `${config.headerName} — ${config.role}`, "100%")}

${pic("about", "About me — git log", "100%")}

${pic("stack", "Tech stack", "100%")}

${pic("stats", "GitHub stats", "49%")}
${pic("languages", "Most used languages", "49%")}

${pic("streak", "Contribution streak", "100%")}

${pic("projects-heading", "Projects", "100%")}

${linkedPic(config.projects[0].url, "project-0", config.projects[0].name, "49%")}
${linkedPic(config.projects[1].url, "project-1", config.projects[1].name, "49%")}

${linkedPic(config.projects[2].url, "project-2", config.projects[2].name, "49%")}
${linkedPic(config.projects[3].url, "project-3", config.projects[3].name, "49%")}

${config.links.map((l, i) => linkedPic(l.url, `link-${i}`, l.label, "23%")).join("\n")}

${pic("footer", "git push origin main — Everything up-to-date", "100%")}

</div>
`;

await fs.writeFile(path.join(rootDir, "README.md"), readme, "utf8");

// Generate local preview page (light & dark at GitHub README width)
const previewHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Profile Cards Preview — ${esc(config.username)}</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; display: grid; grid-template-columns: 1fr 1fr; }
  .col { padding: 28px; display: flex; flex-direction: column; align-items: center; }
  .light { background: #ffffff; color: #1f2328; }
  .dark { background: #0d1117; color: #e6edf3; }
  .wrap { width: 100%; max-width: 896px; display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; justify-content: space-between; gap: 10px; }
  img { display: block; border-radius: 10px; }
  h2 { margin: 0 0 12px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.7; }
</style>
</head>
<body>
  <div class="col light">
    <h2>Light Mode</h2>
    <div class="wrap">
      <img src="./cards/header-light.svg" width="100%" alt="Header" />
      <img src="./cards/about-light.svg" width="100%" alt="About" />
      <img src="./cards/stack-light.svg" width="100%" alt="Stack" />
      <div class="row">
        <img src="./cards/stats-light.svg" width="49%" alt="Stats" />
        <img src="./cards/languages-light.svg" width="49%" alt="Languages" />
      </div>
      <img src="./cards/streak-light.svg" width="100%" alt="Streak" />
      <img src="./cards/projects-heading-light.svg" width="100%" alt="Projects" />
      <div class="row">
        <img src="./cards/project-0-light.svg" width="49%" alt="Project 0" />
        <img src="./cards/project-1-light.svg" width="49%" alt="Project 1" />
      </div>
      <div class="row">
        <img src="./cards/project-2-light.svg" width="49%" alt="Project 2" />
        <img src="./cards/project-3-light.svg" width="49%" alt="Project 3" />
      </div>
      <div class="row">
        <img src="./cards/link-0-light.svg" width="23%" alt="Link 0" />
        <img src="./cards/link-1-light.svg" width="23%" alt="Link 1" />
        <img src="./cards/link-2-light.svg" width="23%" alt="Link 2" />
        <img src="./cards/link-3-light.svg" width="23%" alt="Link 3" />
      </div>
      <img src="./cards/footer-light.svg" width="100%" alt="Footer" />
    </div>
  </div>
  <div class="col dark">
    <h2>Dark Mode</h2>
    <div class="wrap">
      <img src="./cards/header-dark.svg" width="100%" alt="Header" />
      <img src="./cards/about-dark.svg" width="100%" alt="About" />
      <img src="./cards/stack-dark.svg" width="100%" alt="Stack" />
      <div class="row">
        <img src="./cards/stats-dark.svg" width="49%" alt="Stats" />
        <img src="./cards/languages-dark.svg" width="49%" alt="Languages" />
      </div>
      <img src="./cards/streak-dark.svg" width="100%" alt="Streak" />
      <img src="./cards/projects-heading-dark.svg" width="100%" alt="Projects" />
      <div class="row">
        <img src="./cards/project-0-dark.svg" width="49%" alt="Project 0" />
        <img src="./cards/project-1-dark.svg" width="49%" alt="Project 1" />
      </div>
      <div class="row">
        <img src="./cards/project-2-dark.svg" width="49%" alt="Project 2" />
        <img src="./cards/project-3-dark.svg" width="49%" alt="Project 3" />
      </div>
      <div class="row">
        <img src="./cards/link-0-dark.svg" width="23%" alt="Link 0" />
        <img src="./cards/link-1-dark.svg" width="23%" alt="Link 1" />
        <img src="./cards/link-2-dark.svg" width="23%" alt="Link 2" />
        <img src="./cards/link-3-dark.svg" width="23%" alt="Link 3" />
      </div>
      <img src="./cards/footer-dark.svg" width="100%" alt="Footer" />
    </div>
  </div>
</body>
</html>`;

await fs.writeFile(path.join(__dirname, "preview.html"), previewHtml, "utf8");
console.log(`Rendered ${cardsToWrite.length} SVG cards, README.md, and profile/preview.html (sample=${isSample}).`);
