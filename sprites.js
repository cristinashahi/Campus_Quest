// sprites.js — tiny pixel-art sprites drawn as SVG (no image files needed).
// Each sprite is a grid of letters; each letter is a colour from a palette.

export function pixelSVG(rows, palette, scale = 1, cls = "") {
  const h = rows.length;
  const w = rows[0].length;
  let rects = "";
  rows.forEach((row, y) => {
    let x = 0;
    while (x < w) {
      const c = row[x];
      let run = 1;
      while (x + run < w && row[x + run] === c) run++;
      if (c !== "." && palette[c]) {
        rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${palette[c]}"/>`;
      }
      x += run;
    }
  });
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${rects}</svg>`;
}

const WOOD = { o: "#4a2511", w: "#b5652b", d: "#8a4a1f", g: "#f5c542", y: "#c98f1b", k: "#2b1608", h: "#fff6c9" };

const CHEST_CLOSED = [
  "..oooooooooooo..",
  ".owwgwwwwwwgwwo.",
  "owwwgwwwwwwgwwwo",
  "owwwgwwwwwwgwwwo",
  "oddddddggddddddo",
  "ooooooyggyoooooo",
  "owwwgwykkywgwwwo",
  "owwwgwyggywgwwwo",
  "owwwgwwyywwgwwwo",
  "owwwgwwwwwwgwwwo",
  "oddddddddddddddo",
  "oooooooooooooooo",
];

const CHEST_OPEN = [
  "..oooooooooooo..",
  ".oddddddddddddo.",
  "odwwwwwwwwwwwwdo",
  "oooooooooooooooo",
  "oyghyggggyghyggo",
  "ogyggyggyggyggyo",
  "oooooooyyooooooo",
  "owwwgwwwwwwgwwwo",
  "owwwgwwwwwwgwwwo",
  "owwwgwwwwwwgwwwo",
  "oddddddddddddddo",
  "oooooooooooooooo",
];

export const chestSVG = (open, scale = 3) =>
  pixelSVG(open ? CHEST_OPEN : CHEST_CLOSED, WOOD, scale, "chest");

const COIN = [
  "..oooo..",
  ".oggggo.",
  "oghgggyo",
  "ogggggyo",
  "ogggggyo",
  "oggggyyo",
  ".oyyyyo.",
  "..oooo..",
];
export const coinSVG = (scale = 2) => pixelSVG(COIN, WOOD, scale, "coin");

const MEDAL = [
  "orro....orro",
  ".orro..orro.",
  "..orroorro..",
  "...oooooo...",
  "..ommmmmmo..",
  ".ommhmmmmmo.",
  "ommhmmmmmmmo",
  "ommmmmmmmmmo",
  "ommmmmmmmmmo",
  "ommmmmmmmmso",
  ".ommmmmmmso.",
  "..osssssso..",
  "...oooooo...",
];

// Bronze / silver / gold medal colours for the three badges.
export const MEDAL_COLORS = {
  "first-steps": { o: "#3b1d0c", r: "#c0392b", m: "#d08a4a", h: "#f4c89a", s: "#9a5a28" },
  "explorer":    { o: "#26303a", r: "#2e86c1", m: "#c7d0d8", h: "#ffffff", s: "#8b98a5" },
  "master":      { o: "#4a2511", r: "#8e44ad", m: "#f5c542", h: "#fff6c9", s: "#c98f1b" },
};
export const medalSVG = (id, scale = 5) =>
  pixelSVG(MEDAL, MEDAL_COLORS[id] || MEDAL_COLORS.master, scale, "medal");
