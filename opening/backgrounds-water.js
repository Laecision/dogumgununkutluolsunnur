"use strict";

const watersideArt = (() => {
  const pier = {
    ink: "#342639", roof: "#45334d", tiles: "#5b4865", edge: "#8b697d",
    upperRoof: "#383045", upperTiles: "#51455c", wood: "#714b52", light: "#b17871",
    inset: "#47303e", paper: "#d9a39b", stone: "#544554", rail: "#734e59", glow: "#ffd99d"
  };
  const lake = {
    ink: "#17202d", roof: "#223044", tiles: "#35465d", edge: "#576b7e",
    upperRoof: "#202d40", upperTiles: "#40516a", wood: "#544143", light: "#946f62",
    inset: "#352c36", paper: "#ebc98d", stone: "#59616d", rail: "#58444a", glow: "#ffe0a4"
  };
  const roof = {
    ink: "#192634", roof: "#283c50", tiles: "#405972", edge: "#60819a",
    upperRoof: "#23364a", upperTiles: "#3a556d", wood: "#3e3b45", light: "#786d6c",
    inset: "#262e3c", paper: "#d8c4a6", stone: "#3d5161", rail: "#53515b", glow: "#ffe0aa"
  };

  function sky(width, camera, stops, tones, starCount = 72) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    stops.forEach(([position, color]) => gradient.addColorStop(position, color));
    rect(ctx, gradient, 0, 0, width, height);
    for (let i = 0; i < starCount; i++) {
      const x = hash(47 + i * 6) * width;
      const y = 7 + hash(237 + i * 11) * 114;
      rect(ctx, i % 6 === 0 ? tones[0] : tones[1], x, y, i % 25 === 0 ? 2 : 1, 1);
    }
    for (const [where, y, span] of [[.05,69,88],[.24,89,58],[.45,103,68],[.73,111,69],[.89,137,43]]) {
      const x = where * width - camera * .08;
      if (x + span > 0) cloud(x, y, span, tones[2], tones[3]);
    }
  }

  function pinkMoon(x, y, radius) {
    ellipse(ctx, "#f6b9e324", x, y, radius * 1.68, radius * 1.68);
    ellipse(ctx, "#f7caed2a", x, y, radius * 1.33, radius * 1.33);
    ellipse(ctx, "#ffe4ee", x, y, radius, radius);
    ellipse(ctx, "#f2b4d5ba", x + 9, y + 8, radius * .51, radius * .55);
    for (const [dx, dy, w, color] of [[-15,-13,4,"#f7cbe1"],[-21,5,9,"#fbd5e9"],[-11,17,7,"#fbd3e8"],[10,-10,6,"#f9d4e7"]]) {
      rect(ctx, color, x + dx, y + dy, w, 2);
    }
  }

  function stoneWalk(points, palette) {
    const lower = points.map(([x, y]) => [x, y + 10]);
    pixelShape(palette.ink, [...points, ...lower.slice().reverse()]);
    pixelShape(palette.stone, [...points.map(([x, y]) => [x, y + 1]), ...lower.map(([x, y]) => [x, y - 2]).reverse()]);
    paintLine(palette.edge, points, 2);
    for (let i = 1; i < points.length; i++) {
      const [a, ay] = points[i - 1];
      const [b, by] = points[i];
      const steps = Math.max(1, Math.ceil((b - a) / 12));
      for (let j = 0; j < steps; j++) {
        const x = a + (b - a) * j / steps;
        const y = ay + (by - ay) * j / steps;
        paintLine(palette.ink, [[x,y+1],[x-3,y+6]], 1);
        rect(ctx, palette.edge, x + 3, y + 4, 4, 1);
      }
    }
  }

  function bridge(x, y, span, rise, palette) {
    const deck = [[x-span,y],[x-span*.64,y-rise*.66],[x-span*.22,y-rise],
      [x+span*.22,y-rise],[x+span*.64,y-rise*.66],[x+span,y]];
    paintLine(palette.ink, deck, 4);
    paintLine(palette.edge, deck, 1);
    for (let i = -5; i <= 5; i++) {
      const px = x + i * span / 5;
      const py = y - rise * (1 - Math.abs(i / 5) ** 1.64);
      rect(ctx, palette.ink, px, py - 4, 1, 5);
    }
    paintLine(palette.edge, deck.map(([px, py]) => [px, py - 3]), 1);
  }

  function roofTiles(span, y, ridgeY, ridgeSpan, palette, topTier) {
    const rise = y - ridgeY;
    const roofCover = [
      [-span,y-6],[-span+6,y-2],[-span*.82,y-3],[-span*.59,y-10],
      [-ridgeSpan-3,ridgeY+4],[-ridgeSpan-5,ridgeY-3],[-ridgeSpan,ridgeY-6],
      [-ridgeSpan+3,ridgeY-1],[ridgeSpan-3,ridgeY-1],[ridgeSpan,ridgeY-6],
      [ridgeSpan+5,ridgeY-3],[ridgeSpan+3,ridgeY+4],[span*.59,y-10],
      [span*.82,y-3],[span-6,y-2],[span,y-6],[span-3,y+1],[span*.85,y+4],
      [-span*.85,y+4],[-span+3,y+1]
    ];
    shape(ctx, palette.ink, roofCover);
    shape(ctx, topTier ? palette.upperRoof : palette.roof, roofCover.map(([x, py]) => [x * .965, py < y - 3 ? py + 2 : py - .5]));
    const tileColor = topTier ? palette.upperTiles : palette.tiles;
    for (let i = -15; i <= 15; i++) {
      const t = i / 15;
      const dip = Math.abs(t);
      const cap = t * (ridgeSpan - 3);
      const end = t * (span - 8);
      paintLine(tileColor, [[cap,ridgeY+3],[cap*(1-dip*.12)+t*rise*.43,ridgeY+rise*.53],[end,y-1-dip*4]], 1);
      if (i % 2 === 0) rect(ctx, palette.edge, end, y - dip * 4, 2, 1);
    }
    paintLine(palette.edge, [[-ridgeSpan-2,ridgeY-4],[-ridgeSpan+2,ridgeY],[ridgeSpan-2,ridgeY],[ridgeSpan+2,ridgeY-4]], 1);
    paintLine(palette.edge, [[-span+4,y-3],[-span*.82,y],[-span*.56,y+2],[span*.56,y+2],[span*.82,y],[span-4,y-3]], 1);
    for (let tx = -span*.78; tx < span*.79; tx += 5) rect(ctx, palette.wood, tx, y + 4, 2, 2);
  }

  function lattice(x, y, w, h, palette, lit) {
    rect(ctx, palette.ink, x, y, w, h);
    rect(ctx, palette.light, x + 1, y + 1, w - 2, h - 2);
    rect(ctx, lit ? palette.paper : palette.wood, x + 2, y + 2, w - 4, h - 4);
    rect(ctx, palette.wood, x + w * .5, y + 2, 1, h - 3);
    rect(ctx, palette.wood, x + 2, y + h * .59, w - 4, 1);
    for (let lx = x + 3; lx < x + w - 2; lx += 3) {
      rect(ctx, palette.wood, lx, y + 3, 1, 5);
      rect(ctx, palette.wood, lx, y + h - 7, 1, 5);
    }
    rect(ctx, palette.wood, x + 2, y + 5, w - 4, 1);
    rect(ctx, palette.wood, x + 2, y + h - 5, w - 4, 1);
  }

  function rail(x, y, span, palette) {
    rect(ctx, palette.ink, x, y - 9, span, 10);
    rect(ctx, palette.rail, x + 1, y - 8, span - 2, 1);
    rect(ctx, palette.light, x, y - 6, span, 1);
    rect(ctx, palette.rail, x, y - 1, span, 1);
    for (let i = 0; i <= span; i += 8) {
      rect(ctx, palette.light, x + i, y - 9, 1, 9);
      rect(ctx, palette.rail, x + i + 1, y - 4, 4, 1);
    }
  }

  function hangingLight(x, y, palette) {
    ellipse(ctx, "#ffb66a37", x, y + 3, 8, 10);
    rect(ctx, palette.wood, x - 2, y, 5, 9);
    rect(ctx, "#d79665", x - 2, y + 1, 5, 7);
    rect(ctx, palette.glow, x - 1, y + 1, 3, 7);
    rect(ctx, "#fff4cd", x, y + 2, 1, 5);
    for (let i = 2; i < 8; i += 2) rect(ctx, "#e3a97a", x - 2, y + i, 5, 1);
    rect(ctx, palette.ink, x, y + 8, 1, 2);
  }

  function tower(x, y, scale, palette, bays = 3, tiers = 2, lit = true) {
    const reach = (bays * 13 + 31) * scale + 2;
    if (x + reach < 0 || x - reach > canvas.width) return;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    const span = bays * 13 + 9;
    rect(ctx, palette.ink, -span-4, -4, span * 2 + 8, 10);
    rect(ctx, palette.stone, -span-3, 1, span * 2 + 6, 3);
    rect(ctx, palette.edge, -span-4, -1, span * 2 + 8, 1);
    for (let i = -span; i < span; i += 12) {
      rect(ctx, palette.wood, i, 5, 3, 8);
      rect(ctx, palette.stone, i + 1, 6, 1, 6);
    }
    const bottom = -7;
    const panelH = 36;
    rect(ctx, palette.inset, -span+1, bottom - panelH, span * 2 - 2, panelH);
    for (let i = 0; i < bays; i++) {
      const left = (i - (bays-1)/2) * (span * 2 - 14) / bays - 9;
      lattice(left, bottom - panelH + 6, 18, 26, palette, lit);
    }
    for (let i = 0; i <= bays; i++) {
      const px = -span + 4 + i * (span * 2 - 8) / bays;
      rect(ctx, palette.ink, px - 1, bottom - panelH, 5, panelH + 2);
      rect(ctx, palette.wood, px, bottom - panelH + 2, 3, panelH - 1);
      rect(ctx, palette.light, px, bottom - panelH + 3, 1, panelH - 3);
      rect(ctx, palette.edge, px - 2, bottom, 7, 1);
    }
    if (lit) for (const px of [-span+3,span-4]) hangingLight(px, bottom - panelH + 3, palette);
    rail(-span-1, -1, 2 * span + 2, palette);
    roofTiles(span + 15, -41, -61, span * .52, palette, false);
    if (tiers > 1) {
      const upper = Math.round(span * .63);
      if (palette !== pier) {
        rect(ctx, palette.inset, -upper, -77, upper * 2, 18);
        for (let px = -upper + 4; px + 8 < upper; px += 11) lattice(px, -73, 8, 12, palette, lit);
        rect(ctx, palette.light, -upper-2, -59, 2 * upper + 4, 2);
      }
      roofTiles(upper + 12, palette === pier ? -61 : -76, palette === pier ? -81 : -97, upper * .55, palette, true);
    }
    ctx.restore();
  }

  function canopy(x, y, span, palette) {
    rect(ctx, palette.stone, x, y, span, 4);
    rect(ctx, palette.wood, x, y - 22, span, 2);
    for (let i = 0; i <= span; i += 14) {
      rect(ctx, palette.ink, x + i, y - 22, 4, 27);
      rect(ctx, palette.light, x + i + 1, y - 21, 1, 21);
    }
    rail(x, y - 1, span, palette);
    pixelShape(palette.ink, [[x-4,y-20],[x+2,y-25],[x+7,y-31],[x+span-5,y-31],[x+span+3,y-20]]);
    for (let i = 1; i < span; i += 4) paintLine(palette.tiles, [[x+i+3,y-30],[x+i-1,y-23]], 1);
    rect(ctx, palette.edge, x - 2, y - 22, span + 4, 1);
  }

  function willow(x, y, scale, dark = false) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    const tones = dark ? ["#233847","#314653","#39505a"] : ["#334f4f","#496458","#64806b"];
    pixelShape(dark ? "#273743" : "#41393e", [[-8,1],[-3,-4],[-1,-17],[-4,-31],[3,-36],[5,-25],
      [9,-34],[14,-33],[6,-18],[2,-6],[6,1]]);
    paintLine(dark ? "#3e4548" : "#69554d", [[-3,-1],[1,-15],[3,-26],[11,-33]], 1);
    for (let i = 0; i < 27; i++) {
      const spread = (hash(323+i*15)-.5) * 46;
      const root = -38 - hash(23 + i*7)*13 + Math.abs(spread)*.28;
      const length = 11 + hash(734 + i*2)*23;
      pixelShape(tones[i % 3], [[spread-4,root+4],[spread-1,root],[spread+3,root+1],[spread+6,root+6],
        [spread+5,root+length*.66],[spread+2,root+length],[spread+2,root+9],[spread-2,root+length*.76],[spread-2,root+9],[spread-5,root+10]]);
    }
    ctx.restore();
  }

  function plankLight(x, y, palette) {
    const glow = ctx.createRadialGradient(x, y - 10, 0, x, y - 10, 13);
    glow.addColorStop(0, "#ffcb7950");
    glow.addColorStop(1, "#ffae5e00");
    rect(ctx, glow, x - 13, y - 23, 26, 26);
    rect(ctx, palette.ink, x - 1, y - 14, 3, 16);
    rect(ctx, palette.light, x, y - 14, 1, 16);
    rect(ctx, palette.wood, x - 3, y - 14, 7, 8);
    rect(ctx, "#f7be83", x - 2, y - 13, 5, 6);
    rect(ctx, palette.glow, x - 1, y - 13, 3, 5);
    rect(ctx, palette.ink, x - 3, y - 15, 7, 1);
    rect(ctx, palette.ink, x - 3, y + 1, 7, 1);
  }

  function water(width, camera, y, colors, shine) {
    const fill = ctx.createLinearGradient(0, y, 0, height);
    fill.addColorStop(0, colors[0]);
    fill.addColorStop(.54, colors[1]);
    fill.addColorStop(1, colors[2]);
    rect(ctx, fill, 0, y, width, height - y);
    const spacing = 12;
    const drift = camera * .56;
    for (let i = Math.floor(drift / spacing); i < (width + drift + 25) / spacing; i++) {
      for (let j = 0; j < 4; j++) {
        const seed = i * 41 + j * 35;
        const px = i * spacing - drift + hash(seed + 148) * 9;
        const py = y + 2 + hash(seed + 81) * (height - y - 2);
        const wobble = Math.sin(time * .022 + seed) * 3;
        rect(ctx, shine[(i + j + shine.length * 1000) % shine.length], px + wobble, py, 4 + hash(seed + 7) * 23, 1);
      }
    }
  }

  function reflection(x, y, scale, palette, bays, tiers) {
    ctx.save();
    ctx.translate(0, (y + 7) * 1.49);
    ctx.scale(1, -.49);
    ctx.globalAlpha *= .20;
    tower(x, y, scale, palette, bays, tiers);
    ctx.restore();
  }

  function reflectedLight(x, y, seed, colors) {
    for (let i = 0; i < 7; i++) {
      const wobble = Math.sin(time * .035 + seed + i * 1.33) * (1 + i * .4);
      const length = 2 + hash(i * 8 + seed) * (3 + i * 2);
      rect(ctx, colors[i % colors.length], x + wobble - length * .5, y + i * 2.5, length, 1);
    }
  }

  function lotusLeaves(camera, width, startY, endY, spacing, tint, bloom, seed) {
    const drift = camera * .84;
    for (let i = Math.floor(drift / spacing)-1; i * spacing < width + drift + spacing; i++) {
      const key = seed + i * 17;
      const py = startY + hash(key+26) * (endY-startY) + Math.sin(time * .023 + key) * .7;
      const scale = .37 + ((py-startY)/(endY-startY))*.37;
      const x = portalDecorationX(i * spacing + hash(key + 7) * spacing * .7 - drift, camera, py + 3 * scale, 14 * scale, 15 * scale);
      ellipse(ctx, "#142f3c55", x + 1, py + 1, (9 + hash(key) * 6) * scale, 5 * scale);
      pixelShape(tint, [[x-12*scale,py],[x-8*scale,py-3*scale],[x+3*scale,py-4*scale],[x+10*scale,py-2*scale],
        [x+12*scale,py+2*scale],[x+4*scale,py+4*scale],[x-6*scale,py+4*scale]]);
      paintLine("#d4d0b054", [[x-7*scale,py+1],[x,py-1],[x+5*scale,py-2*scale]], 1);
      if (i % 4 !== 1) lotus(x, py - 2, scale, i % 3 ? bloom : "#f0d3d4");
    }
  }

  function pierScenery(camera, width) {
    const evening = memories.has("rescued");
    sky(width, camera, [[0,evening ? "#282642" : "#403655"],[.49,"#715371"],[.71,"#b27a92"],[1,"#d395a8"]],
      ["#ffecf5","#dec3de","#d797b34a","#f9d6e04f"]);
    pinkMoon(width * .75 - camera * .045, 71, 30);
    ridge(width, camera, 149, 156, 72, "#94748f", .14);
    ridge(width, camera, 166, 125, 37, "#70586f", .31);
    ridge(width, camera, 167, 101, 93, "#55475e", .40);
    water(width, camera, 165, ["#947688","#796279","#594b65"], ["#c799a55f","#b58d9e64","#f0b7ab51","#65536882"]);
    const drift = camera * .63;
    for (let i = -1; i < 11; i++) {
      const x = 22 + i * 97 - drift;
      if (x < -80 || x > width + 85) continue;
      ctx.save();
      ctx.globalAlpha *= .42;
      tower(x, 166, .39 + hash(i + 52) * .12, pier, 2, 2, false);
      bridge(x + 47, 165, 22 + hash(i + 5) * 12, 9, pier);
      ctx.restore();
    }
    const buildings = [[83,182,1.23,3,2],[304,176,.94,3,2],[394,196,.56,2,2],
      [510,179,1.04,3,2],[680,183,.93,3,2],[798,176,.65,2,2]];
    for (const [wx,y,s,bays,tiers] of buildings) {
      const x = wx - drift;
      if (x < -110 || x > width + 110) continue;
      reflection(x, y, s, pier, bays, tiers);
      for (const dx of [-30,32]) reflectedLight(x + dx*s, y + 5, wx + dx, ["#f7c0a66b","#d99b9b44","#ffd6b336"]);
      tower(x, y, s, pier, bays, tiers);
    }
    const walkway = [[-64-drift,183],[183-drift,183],[183-drift,189],[204-drift,189]];
    stoneWalk(walkway, pier);
    rail(-64-drift, 180, 247, pier);
    lotusLeaves(camera, width, 186, height - 4, 30, "#578781", "#d99dc3", 115);
    for (const x of [-13, 88, 243, 407, 548, 705]) lantern(x - camera, ground);
    for (const x of [74, 304, 469, 613]) clanBanner(x - camera, ground - 52);
  }

  function lakeScenery(camera, width) {
    sky(width, camera, [[0,"#111e33"],[.53,"#253b54"],[.71,"#4e6a77"],[1,"#486473"]],
      ["#cddbd8","#9aaeb783","#7798a633","#a4c2c42d"], 65);
    ridge(width, camera, 113, 207, 306, "#395363", .18);
    ridge(width, camera, 124, 153, 66, "#2e4957", .27);
    water(width, camera, 119, ["#3b5c70","#234257","#142f45"], ["#88abc24d","#647e997d","#a9cad649","#132e4493"]);
    const drift = camera * .56;
    for (let i = -1; i < 11; i++) {
      const x = 16 + i * 83 - drift;
      if (x < -45 || x > width + 47) continue;
      willow(x, 128 + hash(i + 43)*9, .49 + hash(i+91)*.5, i % 3 === 0);
    }
    const center = width * .48 + 23 - drift;
    for (const [dx,y,s,bays,tiers] of [[-96,137,.62,3,2],[95,140,.59,2,2],[-34,121,.53,3,2]]) {
      ctx.save();
      ctx.globalAlpha *= .59;
      tower(center + dx, y, s, lake, bays, tiers);
      ctx.restore();
    }
    const halls = [[-141,134,.72,3,2],[-86,147,.58,2,2],[0,136,1.02,4,2],[104,138,.70,2,2],[234,136,.76,3,2]];
    for (const [dx,y,s,bays,tiers] of halls) reflection(center + dx, y, s, lake, bays, tiers);
    canopy(center - 147, 142, 132, lake);
    canopy(center + 52, 133, 55, lake);
    for (const [dx,y,s,bays,tiers] of halls) {
      const x = center + dx;
      if (x < -105 || x > width + 105) continue;
      tower(x, y, s, lake, bays, tiers);
      for (const lx of [-25,3,24]) reflectedLight(x+lx*s, y+12, dx+lx, ["#f3cc8e84","#bfaf895b","#94a1aa37"]);
    }
    const outerPath = [[center-27,140],[center-14,149],[center+27,162],[center+65,165],[width+28,163]];
    stoneWalk(outerPath, lake);
    for (const [x,y] of [[center+24,159],[center+54,161],[center+99,163],[center+159,162],[center+210,162]]) {
      plankLight(x, y, lake);
      reflectedLight(x, y + 9, x, ["#efc28694","#a7987764","#99a08447"]);
    }
    lotusLeaves(camera, width, 173, 207, 18, "#48736b", "#db9db7", 591);
    const arc = [[-26-drift*.45,165],[23-drift*.45,164],[63-drift*.45,172],[93-drift*.45,184],
      [104-drift*.45,196],[96-drift*.45,220]];
    stoneWalk(arc, lake);
    for (const [x,y] of [[46,169],[92,182],[103,201]]) {
      plankLight(x-drift*.45, y, lake);
      reflectedLight(x-drift*.45 + 7, y+11, x+91, ["#efc28680","#b8987650"]);
    }
  }

  function paleMoon(x, y) {
    const glow = ctx.createRadialGradient(x, y, 17, x, y, 47);
    glow.addColorStop(0, "#c4ebdf56");
    glow.addColorStop(1, "#c7e8ed00");
    rect(ctx, glow, x - 47, y - 47, 94, 94);
    ellipse(ctx, "#f3f0d9", x, y, 21, 21);
    const craters = [[-10,-11,5],[-3,-9,5],[6,-8,7],[11,-3,5],[-11,0,6],[-5,4,5],[3,11,6],[8,2,5],[-12,9,3]];
    for (const [dx,dy,s] of craters) {
      const cx = x + dx;
      const cy = y + dy;
      pixelShape("#b9c9ba9c", [[cx-s,cy],[cx-s*.5,cy-s*.58],[cx+s*.55,cy-s*.46],[cx+s,cy],[cx+s*.22,cy+s*.67],[cx-s*.38,cy+s*.34]]);
      rect(ctx, "#d8ddd0b8", cx - s*.3, cy + s*.38, s*.9, 1);
    }
  }

  function cypress(x, y, size, color) {
    pixelShape(color, [[x-2,y],[x-2,y-size*.18],[x-size*.31,y-size*.18],[x-size*.13,y-size*.43],[x-size*.24,y-size*.43],
      [x-size*.09,y-size*.65],[x-size*.15,y-size*.65],[x,y-size],[x+size*.17,y-size*.65],[x+size*.08,y-size*.65],
      [x+size*.23,y-size*.44],[x+size*.12,y-size*.45],[x+size*.32,y-size*.18],[x+2,y-size*.19],[x+2,y]]);
  }

  function roofScenery(camera, width) {
    sky(width, camera, [[0,"#101b2e"],[.41,"#213a53"],[.75,"#4b6c7e"],[1,"#587c8e"]],
      ["#f2efe1","#ccdae3a2","#7a9cb319","#9ab7cd15"], 90);
    paleMoon(width * .25 - camera * .053, 43);
    ridge(width, camera, 117, 180, 345, "#325068", .17);
    ridge(width, camera, 136, 149, 69, "#293f53", .29);
    for (let i = -2; i < 47; i++) {
      const x = i * 19 - camera * .39;
      if (x < -30 || x > width + 31) continue;
      cypress(x, 124 + hash(i+783)*20, 15 + hash(i+451)*33, i % 2 ? "#2a454f" : "#334e58");
    }
    const drift = camera * .56;
    for (const [x,y,s,bays,tiers] of [[290,119,.51,2,2],[391,127,.83,2,2],[535,134,.61,3,2],[645,130,.69,2,2]]) {
      tower(x - drift, y, s, roof, bays, tiers);
    }
    for (const [x,y,s,bays] of [[25,161,1.06,3],[150,151,1.15,3],[290,153,.98,3],[427,152,1.06,3],[570,161,.98,3],[715,151,1.15,3]]) {
      tower(x - drift, y, s, roof, bays, 1);
    }
    const crest = 341 - camera;
    const ridgeLine = [[-30,ground-16],[crest-236,ground-23],[crest-195,ground-38],[crest-156,ground-63],
      [crest-133,ground-72],[crest-89,ground-68],[crest-52,ground-65],[crest+168,ground-65],
      [crest+224,ground-69],[width+28,ground-74]];
    pixelShape("#1b2d3e", [...ridgeLine,[width+32,height],[-32,height]]);
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < ridgeLine.length; i++) {
      const [x,y] = ridgeLine[i];
      if (i === 0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.lineTo(width+32,height);
    ctx.lineTo(-32,height);
    ctx.closePath();
    ctx.clip();
    for (let row = 0; row < 8; row++) {
      const y = ground - 63 + row * 12;
      const tileWidth = 16 + row * 1.2;
      const drift = camera - row * 5;
      for (let i = Math.floor(drift / tileWidth) - 2; i * tileWidth - drift < width + 34; i++) {
        const x = i * tileWidth - drift;
        pixelShape("#233647", [[x,y+11],[x+4,y],[x+tileWidth-3,y],[x+tileWidth+1,y+3],[x+tileWidth-3,y+12]]);
        pixelShape(i % 3 === 0 ? "#405970" : "#344e63", [[x+3,y+10],[x+7,y+2],[x+tileWidth-4,y+2],[x+tileWidth-5,y+10]]);
        pixelShape("#506981", [[x+4,y+11],[x+9,y],[x+11,y],[x+8,y+10],[x+7,y+12]]);
        rect(ctx, "#637d91", x+9, y+2, 1, 5);
        rect(ctx, "#1b2d3d", x+6, y+11, tileWidth-8, 1);
      }
    }
    ctx.restore();
    paintLine("#23384a", ridgeLine, 9);
    paintLine("#456277", ridgeLine.map(([x,y]) => [x,y-2]), 5);
    paintLine("#7a94a8", ridgeLine.map(([x,y]) => [x,y-4]), 2);
    for (const [dx,dy] of [[-133,-72],[229,-69]]) {
      const x = crest + dx;
      const y = ground + dy;
      pixelShape("#233344", [[x-8,y+4],[x-8,y-3],[x-4,y-8],[x+1,y-9],[x+5,y-6],[x+4,y],[x+8,y+5]]);
      paintLine("#718ba0", [[x-5,y+4],[x-5,y-3],[x-3,y-6],[x+1,y-6],[x+2,y-4],[x,y-2]], 2);
    }
    rect(ctx, "#1d2c40", 0, ground + 18, width, 6);
    rect(ctx, "#526c82", 0, ground + 18, width, 2);
    rect(ctx, "#594547", 0, ground + 24, width, 4);
    for (let x = -camera % 27; x < width; x += 27) rect(ctx, "#332f3a", x, ground + 27, 4, 9);
  }

  return { pierScenery, lakeScenery, roofScenery };
})();

function drawLotusReference(camera, width) {
  watersideArt.pierScenery(camera, width);
}

function drawLakeReference(camera, width) {
  watersideArt.lakeScenery(camera, width);
}

function drawRoofReference(camera, width) {
  watersideArt.roofScenery(camera, width);
}
