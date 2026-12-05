"use strict";

function mountainBackdropSky(width, stops) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  stops.forEach(([at, color]) => sky.addColorStop(at, color));
  rect(ctx, sky, 0, 0, width, height);
}

function mountainBackdropNight(camera, width, cool) {
  mountainBackdropSky(width, cool
    ? [[0, "#222747"], [.55, "#526e9b"], [.82, "#8397bb"], [1, "#a4b7cd"]]
    : [[0, "#231c3c"], [.48, "#674778"], [.8, "#a675a0"], [1, "#92799d"]]);
  const mx = Math.round(width * .78 - camera * .035);
  ellipse(ctx, "#ebbed51e", mx, 70, 51, 49);
  ellipse(ctx, "#e9bfd82c", mx, 70, 41, 40);
  ellipse(ctx, "#ffdeec", mx, 70, 32, 31);
  ellipse(ctx, "#f3b6d2", mx + 10, 79, 15, 16);
  rect(ctx, "#ffe9f0", mx - 17, 84, 9, 3);
  rect(ctx, "#f8cada", mx - 12, 88, 14, 1);
  for (let i = 0; i < 51; i++) {
    const x = ((hash(71 + i * 9) * (width + 60) - camera * .07) % (width + 60) + width + 60) % (width + 60) - 30;
    const y = 8 + hash(722 + i * 7) * 121;
    rect(ctx, i % 5 ? "#d4c4dc9b" : "#fff3e8", x, y, i % 11 ? 1 : 2, 1);
  }
  for (const [fraction, y, span] of [[.08, 68, 83], [.28, 96, 59], [.37, 87, 67], [.81, 106, 73], [1.08, 90, 59]]) {
    const x = width * fraction - camera * .06;
    cloud(x, y, span, cool ? "#d0bed05e" : "#e7bbd361", cool ? "#dacde36d" : "#f2d0eb75");
  }
}

function mountainBackdropCliff(x, base, w, rise, palette, seed) {
  const reach = w * .64 + 4;
  if (x + reach < 0 || x - reach > canvas.width) return;
  const summit = base - rise;
  const silhouette = [
    [x - w * .58, base + 16], [x - w * .46, base - rise * .21],
    [x - w * .35, base - rise * .38], [x - w * .28, base - rise * .69],
    [x - w * .12, summit + 8], [x + w * .03, summit],
    [x + w * .15, summit + 5], [x + w * .26, summit + 16],
    [x + w * .34, base - rise * .45], [x + w * .43, base - rise * .26],
    [x + w * .62, base + 16]
  ];
  shape(ctx, palette[0], silhouette);
  shape(ctx, palette[1], [
    [x - w * .46, base - rise * .21], [x - w * .26, summit + rise * .27],
    [x - w * .11, summit + 10], [x + w * .03, summit], [x + w * .15, summit + 5],
    [x + w * .11, summit + rise * .23], [x + w * .18, summit + rise * .40],
    [x + w * .07, summit + rise * .57], [x + w * .06, base + 16],
    [x - w * .15, base + 16], [x - w * .18, base - rise * .18],
    [x - w * .29, base - rise * .13]
  ]);
  shape(ctx, palette[2], [
    [x - w * .22, summit + rise * .3], [x - w * .07, summit + rise * .14],
    [x - w * .11, summit + rise * .5], [x - w * .20, summit + rise * .65],
    [x - w * .17, base - rise * .07], [x - w * .25, base]
  ]);
  shape(ctx, palette[2], [
    [x + w * .17, summit + rise * .14], [x + w * .24, summit + rise * .23],
    [x + w * .22, summit + rise * .42], [x + w * .28, summit + rise * .6],
    [x + w * .32, summit + rise * .80], [x + w * .21, summit + rise * .62]
  ]);
  for (let i = 0; i < 9; i++) {
    const dx = (hash(i + seed) * .48 - .25) * w;
    const down = rise * (.31 + hash(i * 7 + seed) * .59);
    const span = 4 + hash(i * 17 + seed) * rise * .11;
    paintLine(i % 3 ? palette[1] : palette[2], [[x + dx, summit + down],
      [x + dx - 2, summit + down + span * .42], [x + dx - 1, summit + down + span]], 1);
  }
}

function mountainBackdropRidges(camera, width, band, palettes, seed) {
  for (let layer = 0; layer < palettes.length; layer++) {
    const step = 82 + (palettes.length - layer) * 19;
    const offset = camera * (.12 + layer * .105);
    for (let i = Math.floor(offset / step) - 2; i * step - offset < width + step * 1.4; i++) {
      const x = (i + .5 * (layer % 2)) * step + hash(i + seed) * 19 - offset;
      const y = band[layer];
      const rise = 42 + hash(i * 9 + 43 + layer + seed) * (34 + layer * 11);
      mountainBackdropCliff(x, y, step * (1.02 + hash(i - seed) * .51), rise, palettes[layer], i * 23 + seed);
    }
  }
}

function forestBackdropBamboo(x, base, tall, lean, colors, seed, detailed) {
  const reach = Math.abs(lean) + 30;
  if (x + reach < 0 || x - reach > canvas.width) return;
  const top = base - tall;
  const half = detailed ? 2 + hash(seed) * 1.45 : 1.25;
  shape(ctx, colors[0], [[x - half, base], [x + half, base], [x + lean + half * .65, top], [x + lean - half * .65, top]]);
  if (detailed) {
    paintLine(colors[1], [[x - half * .46, base], [x + lean - half * .4, top + 2]], 1);
    paintLine(colors[2], [[x + half * .64, base], [x + lean + half * .54, top + 2]], 1);
  }
  const step = detailed ? 16 + Math.floor(hash(seed + 31) * 6) : 25;
  for (let lift = step * .8 + hash(seed + 22) * 7; lift < tall - 2; lift += step) {
    const cx = x + lean * lift / tall;
    const cy = base - lift;
    if (cy < -14 || cy > base - 8) continue;
    rect(ctx, colors[1], cx - half - 1, cy, half * 2 + 2, 1);
    if (detailed) rect(ctx, colors[2], cx - half, cy + 1, half * 2, 1);
    for (const side of [-1, 1]) {
      if ((lift + seed * side) % 4 < .63) continue;
      const r = side * (detailed ? 12 + hash(seed + lift * side) * 12 : 9 + hash(seed - lift) * 8);
      const tip = cy - 4;
      paintLine(colors[0], [[cx,cy],[cx + r * .56,tip - 2],[cx+r * .88,tip-2]], 1);
      shape(ctx, colors[0], [[cx+r*.35,tip],[cx+r*.48,tip-7],[cx+r*.7,tip-12],[cx+r*.63,tip-5]]);
      shape(ctx, colors[0], [[cx+r*.54,tip-1],[cx+r*.8,tip-7],[cx+r*1.12,tip-9],[cx+r*.84,tip-4]]);
      shape(ctx, colors[0], [[cx+r*.47,tip],[cx+r*.80,tip],[cx+r*1.14,tip+5],[cx+r*.75,tip+3]]);
      if (detailed) {
        shape(ctx, colors[2], [[cx+r*.37,tip],[cx+r*.62,tip+3],[cx+r*.79,tip+8],[cx+r*.5,tip+5]]);
        paintLine(colors[1], [[cx+r*.55,tip-1],[cx+r*.8,tip-5]], 1);
      }
    }
  }
}

function forestBackdropGrass(camera, width, y, tint, seed) {
  for (let i = Math.floor(camera / 4) - 1; i * 4 < camera + width + 5; i++) {
    const x = i * 4 + hash(i + 6) * 3 - camera;
    const tall = 2 + Math.round(hash(i + seed) * 5);
    if (hash(i + seed + 3) < .23) continue;
    const shade = tint[(i % tint.length + tint.length) % tint.length];
    paintLine(shade, [[x, y], [x + (i % 3 - 1) * 3, y - tall]], 1);
  }
}

function forestBackdropStele(x, y, scale) {
  ctx.save();
  ctx.translate(Math.round(x), y);
  ctx.scale(scale, scale);
  shape(ctx, "#403c56", [[-11,0],[-11,-4],[-8,-4],[-8,-22],[-4,-26],[5,-26],
    [9,-21],[9,-4],[12,-4],[12,0]]);
  paintLine("#9b91aa", [[-11,-1],[-10,-3],[-6,-5],[-6,-21],[-3,-24],[4,-24],[7,-21],[7,-5],[10,-3],[11,-1]], 1);
  rect(ctx, "#6e637e", -3, -20, 8, 15);
  for (let i = 0; i < 4; i++) {
    rect(ctx, "#4b435e", -2 + i % 2, -17 + i * 3, 5, 1);
  }
  ctx.restore();
}

function drawBambooReference(camera, width) {
  mountainBackdropNight(camera, width, false);
  mountainBackdropRidges(camera, width, [163, 193, 211], [
    ["#7f6594", "#9274a5", "#a584ad"],
    ["#5b5078", "#68608a", "#7b6b91"],
    ["#393752", "#484364", "#5b4f72"]
  ], 122);
  for (const layer of [
    { rate: .35, step: 34, total: 92, detail: false, colors: ["#5b5272", "#716482", "#5e5674"] },
    { rate: .64, step: 48, total: 144, detail: true, colors: ["#344351", "#647365", "#455462"] },
    { rate: .86, step: 79, total: 164, detail: true, colors: ["#293746", "#627a71", "#394553"] }
  ]) {
    const shift = camera * layer.rate;
    for (let i = Math.floor(shift / layer.step) - 2; i * layer.step - shift < width + layer.step; i++) {
      const x = i * layer.step + hash(i + 45) * 38 - shift;
      const tall = layer.total + (hash(i + 17) - .43) * layer.total * .72;
      forestBackdropBamboo(x, ground + 3, tall, Math.round((hash(i + 66) - .5) * 17), layer.colors, i * 11 + 6, layer.detail);
    }
  }
  for (const [x, y, s] of [[39,ground,.65],[279,ground,.84],[717,ground,.76],[1122,ground,.79]]) {
    if (x - camera > -35 && x - camera < width + 35) forestBackdropStele(x - camera, y, s);
  }
  forestBackdropGrass(camera, width, ground, ["#626971", "#87917d", "#5e5b6a", "#47545d"], 604);
}

function mountainBackdropPine(x, y, size, colors, seed) {
  const trunk = colors[0];
  const canopy = colors[1];
  const high = colors[2];
  shape(ctx, trunk, [[x-size*.07,y],[x+size*.10,y],[x+size*.03,y-size*.22],
    [x-size*.14,y-size*.47],[x+size*.06,y-size*.69],[x+size*.04,y-size*.82],
    [x-size*.09,y-size*.54],[x-size*.20,y-size*.39],[x-size*.09,y-size*.19]]);
  paintLine(trunk, [[x-size*.12,y-size*.35],[x+size*.29,y-size*.55]], Math.max(1, size * .035));
  paintLine(trunk, [[x-size*.16,y-size*.43],[x-size*.43,y-size*.61]], Math.max(1, size * .032));
  for (const [dx, lift, span] of [[-.39, .53, .30], [.28, .52, .31], [-.14, .72, .34], [.17, .82, .29]]) {
    const px = x + dx * size;
    const py = y - lift * size;
    const rr = span * size;
    shape(ctx, canopy, [[px-rr,py+2],[px-rr*.86,py-rr*.40],[px-rr*.59,py-rr*.40],
      [px-rr*.46,py-rr*.65],[px-rr*.10,py-rr*.72],[px+rr*.17,py-rr*.61],
      [px+rr*.51,py-rr*.44],[px+rr*.70,py-rr*.26],[px+rr*.94,py-rr*.14],
      [px+rr,py+1],[px+rr*.74,py+rr*.18],[px-rr*.74,py+rr*.20]]);
    rect(ctx, high, px - rr * .52, py - rr * .47, rr * (0.72 + hash(seed + lift) * .2), 1);
    rect(ctx, high, px - rr * .84, py - rr * .12, rr * .49, 1);
    rect(ctx, high, px + rr * .24, py - rr * .29, rr * .5, 1);
  }
}

function mountainBackdropMoss(x, y, spread, colors, seed) {
  for (let i = 0; i < 11; i++) {
    const px = x + (hash(seed+i*3) - .5) * spread;
    const py = y + hash(seed-i*19) * spread * .23;
    const s = 2 + hash(seed+i*8) * spread * .13;
    shape(ctx, colors[i % colors.length], [[px-s,py+1],[px-s*.76,py-s*.27],[px-s*.45,py-s*.4],
      [px+s*.25,py-s*.4],[px+s*.76,py-s*.19],[px+s,py+1],[px+s*.45,py+3],[px-s*.82,py+3]]);
  }
}

function mountainBackdropFall(x, y, travel, size, shaded = false) {
  const accent = shaded ? "#c6dfe88a" : "#e7f5edbb";
  const body = shaded ? "#aacbd57c" : "#c3e4dfb6";
  const shift = size * .48;
  const path = [[x-1,y+1],[x+size,y],[x+size-1,y+travel*.34],[x+size+shift*.5,y+travel*.56],
    [x+size+shift,y+travel],[x+shift-3,y+travel],[x-1,y+travel*.62],[x+1,y+travel*.30]];
  shape(ctx, body, path);
  for (let i = 0; i < 7; i++) {
    const move = (i * 9 + time * (.54 + i % 3 * .17)) % travel;
    const dx = (i * 7 % 11) / 11 * size + Math.max(0, move / travel - .4) * shift * 1.5;
    rect(ctx, i % 3 ? accent : "#789ea8bb", x + dx, y + move, i % 3 ? 1 : 2, 4 + i % 7);
  }
  paintLine(accent, [[x-1,y+1],[x+size*.43,y-1],[x+size-1,y]], 1);
  ellipse(ctx, "#e1f4ee72", x + size * .7, y + travel, size * 1.32, 3);
}

const mountainTemplePalette = {
  face: "#735f58", post: "#473c3c", bright: "#9c7c67", dark: "#27293c",
  roof: "#30434e", crests: "#647680", tiles: "#526872",
  window: "#ddcbad", sill: "#6f6261", stone: "#a0a7a2", stoneDark: "#627479"
};
const mountainAcademyPalette = {
  face: "#605459", post: "#413741", bright: "#9a7e77", dark: "#20263a",
  roof: "#2d4358", crests: "#66829a", tiles: "#47667e",
  window: "#dccaac", sill: "#5c555c", stone: "#a2b5bd", stoneDark: "#607785"
};
const mountainCloudPalette = {
  face: "#715464", post: "#48354a", bright: "#af7c7d", dark: "#35324e",
  roof: "#51415b", crests: "#83627d", tiles: "#71576d",
  window: "#f4bb98", sill: "#644852", stone: "#93778c", stoneDark: "#58536c"
};

function mountainBackdropRoof(span, rise, palette) {
  const eave = span / 2;
  const crown = eave * .47;
  const bank = [];
  const underside = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = t * eave;
    const y = t < .47 ? -rise : -rise + rise * (1 - Math.pow((1 - t) / .53, 2.1));
    bank.push([x, y - Math.max(0, t - .84) * 24]);
    underside.push([x, Math.max(2, 4 - Math.max(0, t - .81) * 25)]);
  }
  const lid = [...bank, ...underside.slice().reverse(), ...underside.map(([x, y]) => [-x, y]),
    ...bank.slice().reverse().map(([x, y]) => [-x, y])];
  shape(ctx, palette.dark, lid);
  shape(ctx, palette.roof, lid.map(([x,y]) => [x * .965, y > 0 ? y - 3 : y + 1]));
  for (let rib = -eave + 4; rib < eave - 3; rib += 3.1) {
    const t = rib / eave;
    const xTop = t * crown;
    paintLine(palette.tiles, [[xTop, -rise+2], [xTop * .52 + rib * .48, -rise * .63], [rib, -.9]], 1);
  }
  paintLine(palette.crests, [[-crown-2,-rise-3],[-crown,-rise],[-crown+5,-rise+1],
    [crown-5,-rise+1],[crown,-rise],[crown+2,-rise-3]], 1);
  paintLine(palette.dark, [[-eave,0],[-eave*.81,2],[eave*.81,2],[eave,0]], 2);
  rect(ctx, palette.crests, -eave*.79, 1, eave*1.58, 1);
}

function mountainBackdropHall(x, y, scale, palette, bays, paper = true) {
  const reach = (bays * 8 + 28) * scale + 3;
  if (x + reach < 0 || x - reach > canvas.width) return;
  const half = bays * 8;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  rect(ctx, palette.stoneDark, -half - 4, -4, half * 2 + 8, 4);
  rect(ctx, palette.stone, -half - 4, -4, half * 2 + 8, 1);
  rect(ctx, palette.post, -half, -28, half * 2, 24);
  for (let i = 0; i < bays; i++) {
    const left = -half + i * 16;
    rect(ctx, palette.face, left + 1, -26, 14, 19);
    rect(ctx, palette.bright, left + 1, -26, 1, 22);
    rect(ctx, palette.sill, left + 4, -23, 9, 13);
    if (paper) {
      rect(ctx, palette.window, left + 5, -22, 7, 10);
      for (const column of [6, 9, 11]) rect(ctx, palette.bright, left + column, -22, 1, 10);
      rect(ctx, palette.bright, left + 5, -17, 7, 1);
    } else {
      rect(ctx, palette.dark, left + 5, -22, 7, 10);
      rect(ctx, palette.face, left + 8, -21, 1, 9);
    }
    rect(ctx, palette.bright, left + 3, -11, 11, 1);
    rect(ctx, palette.dark, left + 3, -8, 11, 2);
  }
  rect(ctx, palette.bright, -half, -27, half * 2, 1);
  ctx.translate(0, -28);
  mountainBackdropRoof(half * 2 + 19, 20, palette);
  ctx.restore();
}

function mountainBackdropGate(x, y, scale, palette) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  const wall = palette.stone;
  shape(ctx, wall, [[-19,0],[-19,-21],[-13,-25],[13,-25],[19,-21],[19,0],
    [10,0],[10,-14],[5,-19],[-5,-19],[-11,-14],[-11,0]]);
  paintLine(palette.stoneDark, [[-11,0],[-11,-14],[-6,-19],[5,-19],[10,-14],[10,0]], 1);
  rect(ctx, "#6d797d", -12, -23, 24, 1);
  ctx.translate(0, -26);
  mountainBackdropRoof(44, 7, palette);
  ctx.restore();
}

function mountainBackdropRail(x, y, span, palette, post = 13) {
  if (x + span + 3 < 0 || x - 3 > canvas.width) return;
  rect(ctx, palette.stoneDark, x, y-3, span, 3);
  rect(ctx, palette.stone, x+1, y-6, span-2, 2);
  rect(ctx, palette.stone, x+1, y-2, span-2, 1);
  for (let i = 0; i <= span; i += post) {
    rect(ctx, palette.stoneDark, x + i - 1, y - 10, 3, 11);
    rect(ctx, palette.stone, x + i, y - 10, 1, 10);
    rect(ctx, palette.stone, x + i - 1, y - 10, 3, 1);
  }
}

function mountainBackdropStoneBank(x, y, span, tint) {
  shape(ctx, tint[0], [[x,y],[x+span,y-2],[x+span-5,y+9],[x+span-14,y+15],
    [x+span-24,y+31],[x+23,y+33],[x+11,y+22],[x+4,y+19]]);
  shape(ctx, tint[1], [[x+2,y+1],[x+span-1,y-2],[x+span-8,y+6],[x+24,y+8],[x+10,y+5]]);
  for (let i = 7; i < span - 7; i += 8) {
    const py = y + 7 + hash(i) * 11;
    shape(ctx, tint[i % 3 === 0 ? 2 : 3], [[x+i-4,py+5],[x+i-1,py],[x+i+5,py-2],[x+i+8,py+2],[x+i+4,py+7]]);
  }
}

function mountainBackdropSteps(x, top, count, start, tint) {
  for (let i = 0; i < count; i++) {
    const y = top + i * 3;
    const w = start + i * 2;
    rect(ctx, tint[0], x - w / 2, y, w, 3);
    rect(ctx, tint[1], x - w / 2 + 1, y, w - 2, 1);
  }
}

function mountainBackdropBridge(x, y, span, stone) {
  if (stone) {
    shape(ctx, "#576971", [[x,y],[x+span*.23,y-5],[x+span*.5,y-9],[x+span*.8,y-5],
      [x+span,y],[x+span,y+6],[x+span*.77,y+5],[x+span*.63,y],[x+span*.37,y],
      [x+span*.24,y+5],[x,y+6]]);
    paintLine("#aebdbd", [[x,y],[x+span*.23,y-6],[x+span*.5,y-10],[x+span*.8,y-6],[x+span,y]], 1);
  } else {
    shape(ctx, "#68534e", [[x,y-4],[x+span,y-4],[x+span,y+1],[x,y+1]]);
    rect(ctx, "#b39a85", x, y-4, span, 1);
  }
  for (let i = 0; i <= span; i += 7) {
    const top = stone ? y - Math.sin(i / span * Math.PI) * 9 : y - 4;
    rect(ctx, stone ? "#8f9fa7" : "#6a5a52", x + i, top - 6, 1, 7);
  }
  paintLine(stone ? "#aebdc0" : "#a48873", [[x,y-7],[x+span*.25,y-(stone?13:7)],
    [x+span*.5,y-(stone?16:7)],[x+span*.76,y-(stone?13:7)],[x+span,y-7]], 1);
}

function drawGusuReference(camera, width) {
  mountainBackdropSky(width, [[0, "#c2ced8"], [.50, "#dce8eb"], [.77, "#edf5f1"], [1, "#a6c4c9"]]);
  const drift = camera * .19;
  for (let i = -1; i < 11; i++) {
    const x = i * 123 + 34 + hash(i + 203) * 29 - drift;
    if (x < -134 || x > width + 134) continue;
    const base = 148 + hash(i + 131) * 31;
    const rise = 82 + hash(i + 301) * 53;
    mountainBackdropCliff(x, base, 126 + hash(i + 32) * 57, rise, ["#a9c1ca", "#bbd0d6", "#c8dce0"], i * 23 + 19);
    if (i % 2 === 0) mountainBackdropFall(x - 12, base - rise * .59, rise * .56, 4 + i % 3, true);
  }
  valleyMist(width, 78, 56, .70);
  for (const [x0, y, span, rise] of [[52,173,113,98],[304,175,184,150],[542,184,136,111],
    [721,174,176,138],[915,179,144,111],[1101,185,176,137]]) {
    const x = x0 - camera * .37;
    if (x < -125 || x > width + 125) continue;
    const summit = y - rise;
    mountainBackdropCliff(x, y, span, rise, ["#627f8b", "#819fa7", "#9db4b6"], x0);
    mountainBackdropMoss(x + 2, summit + 3, span * .38, ["#556f67", "#658278", "#749285"], x0);
    mountainBackdropMoss(x - span * .19, summit + rise * .24, span * .32, ["#54736e", "#63877d", "#6f8f81"], x0 + 15);
    mountainBackdropFall(x - span * .12, summit + rise * .28, rise * (.65 + hash(x0) * .14), span * .081);
    mountainBackdropFall(x + span * .18, summit + rise * .49, rise * .44, span * .035, true);
  }
  valleyMist(width, 123, 70, .77);
  mountainBackdropSkyBand(width, 175, "#638f99", "#9cb8b9");
  const waterOffset = camera * .54;
  const firstReflection = Math.floor((waterOffset - 20) / 37);
  const lastReflection = Math.ceil((waterOffset + width - 20) / 37);
  for (let i = firstReflection; i <= lastReflection; i++) {
    const x = i * 37 + 20 - waterOffset;
    const y = 178 + hash(i + 733) * 66;
    rect(ctx, i % 2 ? "#7eafb0aa" : "#d1e8df87", x, y, 4 + hash(i * 3) * 22, 1);
  }
  const ledges = [
    [-41,154,175,42,.58],[158,176,90,191,.58],[285,144,78,326,.58],[362,164,151,453,.58],
    [552,174,120,610,.58],[718,155,104,787,.58],[852,170,123,915,.58],[997,153,185,1085,.58]
  ];
  const stone = ["#56666d", "#85987e", "#8b9b9a", "#6c7d80"];
  for (const [world, y, span, hall, depth] of ledges) {
    const x = world - camera * depth;
    const h = hall - camera * depth;
    if (x + span < -12 || x > width + 25) continue;
    mountainBackdropStoneBank(x, y, span, stone);
    if (world % 3 !== 0) mountainBackdropFall(x + span*.79, y + 6, 32, 7);
    mountainBackdropPine(x + span * .18, y + 4, 23 + hash(world) * 21, ["#594d48", "#486b5d", "#648974"], world);
    if (world < 0 || world === 552 || world === 852) {
      rect(ctx, "#bcc0b1", x + 9, y - 19, span - 14, 19);
      rect(ctx, "#5d6c70", x + 8, y - 20, span - 12, 2);
      mountainBackdropGate(h, y, .75, mountainTemplePalette);
    } else {
      mountainBackdropHall(h, y - 2, span > 130 ? 1 : .67, mountainTemplePalette, span > 130 ? 5 : 3);
      if (span > 130) mountainBackdropHall(h, y - 32, .72, mountainTemplePalette, 5);
    }
  }
  for (const [x, y, span, stonework] of [[110,164,56,false],[232,190,51,true],[330,173,54,false],
    [496,179,63,false],[676,185,56,true],[807,168,50,false],[982,182,60,true]]) {
    mountainBackdropBridge(x - camera*.58, y, span, stonework);
  }
  valleyMist(width, 171, 33, .36);
  for (let i = -1; i < 19; i++) {
    const x = i * 82 + 37 - camera * .76;
    if (x < -58 || x > width + 58) continue;
    mountainBackdropMoss(x, 200, 49, ["#637f77", "#58776d", "#7e9b7d"], i * 21 + 411);
    if (i % 2 === 0) mountainBackdropPine(x + 12, 208, 37 + hash(i + 11) * 11,
      ["#504946", "#355e52", "#618274"], i * 99 + 18);
  }
}

function mountainBackdropSkyBand(width, start, top, bottom) {
  const fill = ctx.createLinearGradient(0, start, 0, height);
  fill.addColorStop(0, top);
  fill.addColorStop(1, bottom);
  rect(ctx, fill, 0, start, width, height - start);
}

function mountainAcademyGarden(x, y, seed) {
  mountainBackdropMoss(x, y + 3, 54, ["#344e4f", "#49635c", "#647e6e"], seed);
  mountainBackdropPine(x - 12, y + 1, 38, ["#454650", "#3a5754", "#618075"], seed);
  paintLine("#69615c", [[x+14,y+1],[x+12,y-10],[x+9,y-17],[x+16,y-24]], 2);
  for (const [dx, dy] of [[2,-23],[7,-27],[13,-30],[20,-26],[25,-23],[18,-18],[9,-18]]) {
    const px = x + dx;
    const py = y + dy;
    paintLine("#8d7974", [[x+12,y-13],[px,py]], 1);
    shape(ctx, "#c7c4bb", [[px-4,py],[px-1,py-3],[px+3,py-3],[px+5,py],[px+1,py+3],[px-2,py+2]]);
    rect(ctx, "#eee1d2", px-1, py-2, 2, 2);
  }
}

function drawAcademyReference(camera, width) {
  mountainBackdropSky(width, [[0, "#294563"], [.51, "#4a7088"], [.78, "#7e9aa6"], [1, "#80949e"]]);
  mountainBackdropRidges(camera, width, [153, 167], [
    ["#53758a", "#648697", "#7597a4"],
    ["#405d71", "#59798a", "#7293a1"]
  ], 527);
  for (const [at, y, span, rise] of [[7,163,143,126],[454,168,126,132],[767,175,153,119],[1047,180,137,136]]) {
    const x = at - camera * .33;
    if (x < -100 || x > width + 100) continue;
    mountainBackdropCliff(x, y, span, rise, ["#395c70", "#577484", "#6b8893"], at);
    mountainBackdropMoss(x, y-rise+2, span*.37, ["#304e54", "#38595a", "#46645d"], at + 6);
    mountainBackdropFall(x+span*.21, y-rise*.75, rise*.59, 10, true);
  }
  valleyMist(width, 92, 58, .52);
  const court = width * .50 + 9 - camera * .58;
  const tiles = mountainAcademyPalette;
  shape(ctx, "#536d75", [[0,139],[width,139],[width,186],[0,186]]);
  const farWalls = [[-222,135,107], [81,135,175], [310,137,205], [522,136,120]];
  for (const [dx, y, span] of farWalls) {
    const x = court + dx;
    rect(ctx, "#8a9eaa", x, y, span, 25);
    rect(ctx, "#3e5668", x, y, span, 4);
    for (let i = 2; i < span; i += 4) rect(ctx, "#637c8b", x+i, y, 1, 3);
  }
  for (const [dx, y, s, bays] of [[-166,150,.76,3],[166,160,.84,5],[265,151,.75,3],[477,156,.95,5],[651,151,.79,3]]) {
    const x = court + dx;
    if (x < -120 || x > width + 120) continue;
    mountainBackdropHall(x, y, s, tiles, bays);
    if (bays === 3) mountainBackdropHall(x, y-27, s*.84, tiles, 3);
  }
  if (court > -150 && court < width + 150) {
    mountainBackdropHall(court, 143, 1.56, tiles, 7);
    mountainBackdropHall(court, 90, 1.28, tiles, 5);
    mountainBackdropHall(court, 144, .70, tiles, 3, false);
    rect(ctx, "#182231", court - 11, 127, 22, 16);
    rect(ctx, "#78828a", court - 10, 126, 20, 1);
    mountainBackdropSteps(court, 144, 7, 39, ["#748692", "#9babb2"]);
  }
  for (const [offset, y] of [[-105,158],[82,151],[195,168],[351,169],[526,161],[-229,155]]) {
    const x = court + offset;
    if (x > -65 && x < width + 65) mountainAcademyGarden(x, y, offset * 4 + 9);
  }
  shape(ctx, "#6f8896", [[court-28,159],[court+29,159],[court+81,191],[court-79,191]]);
  for (let i = 0; i < 7; i++) {
    const yy = 159 + i * 4;
    rect(ctx, "#9dafb455", court-29-i*6, yy, 59+i*13, 1);
    for (let col = -3; col < 4; col++) {
      rect(ctx, "#50677765", court + col * (7+i*2) + i % 2 * 4, yy, 1, 4);
    }
  }
  mountainBackdropSkyBand(width, 177, "#416577", "#395e75");
  mountainBackdropBridge(court + 44, 185, 67, true);
  if (court + 95 < width) {
    for (let bay = 0; bay < 9; bay++) {
      const x = court + 101 + bay * 14;
      rect(ctx, "#413c45", x, 141, 3, 25);
      rect(ctx, "#927a74", x+1, 143, 1, 20);
    }
    ctx.save();
    ctx.translate(Math.round(court + 162), 142);
    ctx.scale(.89, .65);
    mountainBackdropRoof(157, 12, tiles);
    ctx.restore();
    mountainBackdropRail(court+99, 166, 126, tiles, 14);
  }
  for (const [x, s] of [[court-164,.77],[court-116,.64],[court+296,.79],[court+449,.85]]) {
    if (x + 42 > 0 && x - 42 < width) mountainBackdropGate(x, 181, s, tiles);
  }
  for (let i = -2; i < 53; i++) {
    const y = 180 + hash(i * 94 + 167) * 26;
    const x = portalDecorationX(i * 28 + hash(i + 33) * 14 - camera * .68, camera, y, 8, 6);
    if (x < -20 || x > width + 20) continue;
    rect(ctx, "#779aa675", x - 12, y + 2, 12 + hash(i + 9) * 20, 1);
    if (i % 2 === 0) {
      ellipse(ctx, "#466d65", x, y, 7, 2.5);
      paintLine("#7e9a7a", [[x-4,y+1],[x+1,y-1]], 1);
      if (i % 4 === 0) lotus(x + 2, y - 1, .38, "#d5b6cc");
    }
  }
  for (const [x, span] of [[court-236,165],[court+69,239],[court+347,228]]) {
    mountainBackdropRail(x, 198, span, tiles);
  }
  for (const [x, y] of [[court-82,172],[court-34,166],[court+35,167],[court+193,171],[court+320,181]]) {
    if (x > -15 && x < width + 15) {
      ellipse(ctx, "#dfd29c32", x, y-9, 8, 7);
      rect(ctx, "#637788", x-1, y-10, 3, 10);
      rect(ctx, "#a2adb3", x-4, y-12, 9, 2);
      rect(ctx, "#ede0ae", x-2, y-15, 5, 4);
      rect(ctx, "#9ba9ad", x-4, y-16, 9, 2);
      rect(ctx, "#81979f", x-3, y-1, 7, 2);
    }
  }
}

function mountainCloudIsland(x, y, span, seed, palette) {
  const s = span / 2;
  shape(ctx, palette[0], [[x-s,y],[x+s,y],[x+s-7,y+13],[x+s*.5,y+30],
    [x+s*.31,y+37],[x+s*.17,y+51],[x-s*.12,y+49],[x-s*.26,y+37],[x-s*.55,y+32],[x-s*.78,y+15]]);
  shape(ctx, palette[1], [[x-s+2,y+1],[x+s-1,y],[x+s-12,y+4],[x-s+9,y+5]]);
  for (let i = 0; i < 9; i++) {
    const px = x - s + 9 + i * span * .10;
    const py = y + 6 + hash(i + seed) * 6;
    const deep = 8 + (1 - Math.abs(px-x) / s) * (12 + hash(i * 8 + seed) * 14);
    shape(ctx, palette[i % 3 ? 2 : 3], [[px-5,py],[px+4,py-2],[px+8,py+3],[px+3,py+deep],
      [px-1,py+deep*.59],[px-3,py+6]]);
  }
}

function drawCloudReference(camera, width) {
  mountainBackdropNight(camera, width, true);
  mountainBackdropRidges(camera, width, [178, 195, 213], [
    ["#829ac1", "#95a8cd", "#a3b6d2"],
    ["#647eab", "#758fba", "#819bc7"],
    ["#445e91", "#4f6c9e", "#5f7bac"]
  ], 850);
  for (const [at, y, span] of [[129,168,43],[341,185,60],[540,162,48],[711,179,64],
    [964,167,56],[1156,192,42],[1337,173,58],[1560,178,68],[1749,167,53]]) {
    const x = at - camera * .48;
    if (x < -75 || x > width + 75) continue;
    mountainCloudIsland(x, y, span, at, ["#566b8f", "#7387a7", "#617a9c", "#71849f"]);
    if (at % 4 !== 0) {
      ctx.save();
      ctx.globalAlpha = .49;
      mountainBackdropHall(x+2, y, .40, mountainAcademyPalette, 3, false);
      ctx.restore();
    }
  }
  for (let i = -2; i < 27; i++) {
    const x = i * 57 - camera * .51;
    const y = 180 + hash(i * 13 + 162) * 65;
    if (x < -134 || x > width + 30) continue;
    cloud(x, y, 65 + hash(i + 91) * 69, "#c1bbd08f", "#dfd5e788");
  }
  for (const [world, y, scale] of [[431,178,1.06],[1112,170,.87],[1784,175,.95]]) {
    const x = world - camera * .71;
    if (x < -125 || x > width + 125) continue;
    mountainCloudIsland(x, y, 89 * scale, world, ["#4c4059", "#a38a9a", "#68556d", "#807086"]);
    mountainBackdropHall(x, y-1, scale, mountainCloudPalette, 5);
    mountainBackdropHall(x, y-34*scale, scale*.76, mountainCloudPalette, 3);
    mountainBackdropSteps(x, y-2, 3, 13 * scale, ["#6b5265", "#b0929c"]);
  }
  for (let i = -1; i < 61; i++) {
    const x = i * 31 + hash(i+36)*17 - camera * .65;
    if (x < -9 || x > width + 9) continue;
    const y = 147 + hash(i+87) * 61;
    ellipse(ctx, "#f1d6a126", x, y, 3, 3);
    rect(ctx, "#f1dbacac", x, y, 1, 1);
  }
}
