"use strict";

const underworldBackdrop = (() => {
  const bronzeHalls = {
    frame: "#271a21", wall: "#503031", trim: "#916657",
    roof: "#2b2a32", tile: "#49404a", ridge: "#a3835b", paper: "#eda260"
  };
  const duskHalls = {
    frame: "#42292e", wall: "#633937", trim: "#8a4d42",
    roof: "#3b2930", tile: "#57343a", ridge: "#775449", paper: "#bc653f"
  };

  function rectangle(color, x, y, w, h) {
    if (w > 0 && h > 0) rect(ctx, color, x, y, w, h);
  }

  function gradient(width, stops) {
    const fill = ctx.createLinearGradient(0, 0, 0, height);
    for (const [at, color] of stops) fill.addColorStop(at, color);
    rectangle(fill, 0, 0, width, height);
  }

  function glare(x, y, rx, ry, colors) {
    if (x + rx < -2 || x - rx > canvas.width + 2) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    for (const [stop, color] of colors) light.addColorStop(stop, color);
    ctx.fillStyle = light;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }

  function scarps(camera, width, layer, colors, baseline, spacing) {
    const first = Math.floor((camera * (.24 + layer * .18) - spacing) / spacing);
    const count = Math.ceil(width / spacing) + 3;
    for (let i = first; i <= first + count; i++) {
      const seed = i + layer * 101 + 54;
      const x = i * spacing + hash(seed) * spacing * .35 - camera * (.24 + layer * .18);
      const y = baseline - 21 - (29 + layer * 15) * hash(seed + 70);
      const apex = x + spacing * (.42 + hash(seed + 21) * .56);
      const foot = baseline + 18;
      pixelShape(colors[0], [[x-spacing*.66,foot],[x-spacing*.18,baseline-8],[x+7,y+27],
        [apex,y],[apex-9,y+22],[apex-14,y+48],[apex+2,baseline-4],[apex+20,foot]]);
      pixelShape(colors[1], [[x-spacing*.22,baseline+8],[x+2,baseline-10],[apex-28,y+30],
        [apex,y],[apex-15,y+27],[apex-25,baseline-4]]);
      pixelShape(colors[2], [[apex,y+1],[apex-13,y+31],[apex-15,y+49],[apex+1,baseline-4],
        [apex+15,foot],[x+12,foot],[x+21,baseline-16]]);
      if (layer > 0) {
        for (let chip = 0; chip < 4; chip++) {
          const yy = baseline - 12 - chip * 9;
          const xx = x + (baseline - yy) * .51 + hash(seed + chip) * 12;
          rectangle(colors[1], xx, yy, 3 + hash(seed + 8 + chip) * 7, 2);
        }
      }
    }
  }

  function deadTree(x, y, scale, faded) {
    ctx.save();
    ctx.translate(Math.round(x), y);
    ctx.scale(scale, scale);
    const bark = faded ? "#4a3531" : "#272127";
    pixelShape(bark, [[-24,3],[-10,-4],[-5,-16],[-6,-31],[-16,-50],[-26,-57],[-17,-55],
      [-31,-69],[-22,-66],[-14,-58],[-10,-60],[-15,-78],[-10,-73],[-6,-58],[-3,-43],
      [1,-59],[11,-73],[23,-82],[16,-72],[8,-61],[5,-50],[17,-56],[30,-69],[28,-61],
      [23,-54],[34,-58],[37,-63],[37,-59],[30,-54],[19,-50],[7,-38],[5,-19],
      [10,-7],[23,1],[9,0],[2,-5],[-1,-9],[-5,-4],[-10,1]]);
    paintLine(faded ? "#584038" : "#483134", [[-17,1],[-8,-3],[-3,-16],[-1,-32],[-7,-48],[-13,-55]], 2);
    paintLine(bark, [[-16,-51],[-28,-51],[-33,-54],[-40,-54]], 1);
    paintLine(bark, [[17,-55],[21,-61],[20,-69]], 1);
    paintLine(faded ? "#63493c" : "#513a39", [[7,-57],[5,-46],[2,-37],[1,-22],[3,-14]], 1);
    ctx.restore();
  }

  function grave(x, y, seed) {
    const w = 7 + Math.round(hash(seed) * 4);
    const h = 12 + Math.round(hash(seed + 2) * 8);
    pixelShape("#403538", [[x-w,y],[x-w+3,y-3],[x-w+3,y-h+4],[x-2,y-h],
      [x+2,y-h],[x+w-3,y-h+3],[x+w-2,y-2],[x+w,y]]);
    pixelShape("#6b5c55", [[x-w+4,y-3],[x-w+4,y-h+4],[x-2,y-h+1],[x+2,y-h+1],
      [x+w-4,y-h+4],[x+w-4,y-3]]);
    paintLine("#938073", [[x-w+4,y-4],[x-w+4,y-h+5],[x-1,y-h+2],[x+w-5,y-h+4]], 1);
    for (let i = 0; i < 3; i++) rectangle("#534a48", x - 2, y - h + 5 + 3 * i, 4 + i % 2, 1);
    rectangle("#372d30", x - w - 2, y - 1, w * 2 + 3, 2);
  }

  function burial(camera, width) {
    gradient(width, [[0,"#2a2427"],[.35,"#503835"],[.65,"#966950"],[.86,"#ae7c54"],[1,"#3d302e"]]);
    const glow = width * .89 - camera * .12;
    glare(glow, 151, 150, 102, [[0,"#f9c67abe"],[.55,"#c48e5949"],[1,"#a86c4400"]]);
    for (let i = 0; i < 17; i++) {
      const x = ((hash(i + 287) * (width + 172) - camera * .052) % (width + 172)) - 85;
      const y = 28 + hash(i + 447) * 70;
      const w = 75 + hash(i + 617) * 157;
      glare(x, y, w, 10 + hash(i + 929) * 25, [[0,"#32272886"],[.54,"#3d2d3060"],[1,"#44313000"]]);
    }
    ridge(width, camera, 165, 43, 404, "#8d644e", .18);
    scarps(camera, width, 0, ["#956952","#a17256","#805b4c"], 173, 64);
    scarps(camera, width, 1, ["#644a42","#79594b","#563f3a"], 183, 79);
    scarps(camera, width, 2, ["#3c3134","#534044","#342c31"], 193, 84);
    pixelShape("#4f3c35", [[-2,191],[width*.19,185],[width*.55,191],[width*.83,187],
      [width+2,186],[width+2,height],[-2,height]]);
    pixelShape("#775543", [[glow,186],[glow+25,184],[glow+9,195],[glow-14,206],
      [glow+4,217],[width+12,226],[width+12,height],[width*.47,height],
      [glow-37,232],[glow-40,218],[glow-43,206],[glow-12,196]]);
    for (let i = 0; i < 111; i++) {
      const x = (hash(i + 621) * (width + 82) - camera * .78 % (width + 82) + width + 82) % (width + 82) - 40;
      const y = 191 + hash(i + 103) * 65;
      const patch = i % 11 === 0 ? "#a6805765" : i % 4 ? "#30292b6e" : "#946e534f";
      rectangle(patch, x, y, 2 + hash(i + 113) * 20, i % 7 ? 1 : 2);
    }
    for (const [x,y,s] of [[10,206,1.28],[168,201,.75],[276,197,.48],[347,207,.68],[487,199,.44],[646,217,1.23]]) {
      if (x - camera >= -84 && x - camera < width + 84) deadTree(x - camera, y, s, s < .64);
    }
    for (const [i, x] of [87,114,236,260,333,421,541,571,627].entries()) {
      grave(x - camera, 199 + hash(i + 123) * 11, i + 235);
    }
    for (let i = 0; i < 13; i++) {
      const x = i * 53 - camera;
      const y = 208 + hash(i + 45) * 29;
      pixelShape("#30272b", [[x-8,y],[x-4,y-3],[x+2,y-4],[x+6,y-2],[x+9,y]]);
      rectangle(i % 3 ? "#746050" : "#b89975", x - 2, y - 3, 4, 1);
    }
  }

  function iceRock(x, top, foot, w, seed, palette, lean) {
    if (foot <= top) return;
    const h = foot - top;
    const bend = Math.round(h * lean);
    pixelShape(palette[0], [[x-w+bend,top],[x+w*.52+bend,top],[x+w*.57+bend,top+13],
      [x+w*.26+bend*.53,top+h*.31],[x+w*.37,top+h*.61],[x+w*.75,foot-8],
      [x+w,foot],[x-w*.86,foot],[x-w*.66,top+h*.55],[x-w*.74+bend*.44,top+h*.27]]);
    pixelShape(palette[1], [[x-w*.31+bend,top],[x+w*.52+bend,top],[x+w*.57+bend,top+13],
      [x+w*.26+bend*.53,top+h*.31],[x+w*.37,top+h*.61],[x+w*.75,foot-8],
      [x+w,foot],[x+w*.14,foot],[x-w*.17,top+h*.65],[x-w*.02+bend*.39,top+h*.38]]);
    for (let i = 0; i < 6; i++) {
      const yy = top + h * (i + hash(seed + i)*.7) / 7;
      const xx = x + (1 - (yy - top)/h) * bend + (hash(seed + i + 188) - .45) * w;
      const reach = 8 + hash(seed + i + 133) * Math.min(16, w*.55);
      pixelShape(i % 3 ? palette[2] : palette[3], [[xx-5,yy],[xx+3,yy+2],[xx+1,yy+6],
        [xx-4,yy+reach*.63],[xx-9,yy+reach],[xx-7,yy+reach*.55]]);
    }
  }

  function caveIcicles(camera, width) {
    for (let n = -3; n < 31; n++) {
      const x = n * 27 - camera * .79;
      if (x < -39 || x > width + 45) continue;
      const top = 1 + hash(n + 39) * 17;
      const reach = 13 + hash(n + 503) * 46;
      const w = 4 + hash(n + 915) * 12;
      const tip = x + w*.6 + (hash(n + 429) - .5) * 5;
      pixelShape("#233c55", [[x-7,0],[x+w+15,0],[x+w+6,top+1],[x+w,top+9],
        [tip,top+reach],[x+w*.35,top+reach*.72],[x-w*.24,top+8]]);
      pixelShape("#517991", [[x+1,top+3],[x+w,top+9],[tip,top+reach],[tip-2,top+reach*.75],
        [x+4,top+reach*.53],[x+3,top+13]]);
      paintLine("#add1de", [[x+w-2,top+11],[tip,top+reach-5]], 1);
      rectangle("#7ea4bd", x + w - 5, top + 9, 3, 3);
    }
  }

  function icePillar(x, y, facing) {
    const cut = facing * 11;
    pixelShape("#2e4a66", [[x-20,y],[x-17+cut,y-122],[x+21+cut,y-122],
      [x+19,y-3],[x+23,y]]);
    pixelShape("#52728a", [[x-9+cut,y-122],[x+12+cut,y-122],[x+11,y-11],[x-10,y-11]]);
    paintLine("#819eae68", [[x-15+cut,y-120],[x-14,y-7],[x+13,y-7]], 2);
    const center = x + cut*.5;
    const yy = y - 70;
    for (let i = 0; i < 3; i++) {
      paintLine("#9bb1bf69", [[center-10,yy+2+i*5],[center-5,yy-4+i*5],[center,yy-5+i*5],
        [center+4,yy-1+i*5],[center+2,yy+3+i*5],[center-1,yy+3+i*5]], 1);
    }
    rectangle("#688498", x - 17, y - 11, 33, 3);
    rectangle("#8aa2ae", x - 21, y - 4, 41, 2);
  }

  function spring(camera, width) {
    const altar = 353 - camera;
    const hole = altar + 5;
    gradient(width, [[0,"#0f1b2c"],[.49,"#1f344a"],[.81,"#3f6179"],[1,"#1b3246"]]);
    for (let i = -2; i < 17; i++) {
      const x = 51 * i - camera * .49;
      if (x < -70 || x > width + 70) continue;
      iceRock(x, -2, 190 + hash(i + 77) * 41, 29 + hash(i + 13) * 33, i * 28,
        ["#20344c","#355269","#436479","#5c7a8d"], (hash(i + 11) - .6) * .27);
    }
    icePillar(altar - 94, 199, -1);
    icePillar(altar + 100, 200, 1);
    for (const [x,w,lean] of [[20,75,.3],[96,39,.27],[178,34,-.18],[220,25,.16],[486,38,-.19],[566,85,-.32],[656,55,-.23]]) {
      const at = x - camera * .92;
      if (at < -134 || at > width + 134) continue;
      iceRock(at, -5, 211 + hash(x) * 24, w, x,
        ["#132438","#243d54","#355970","#587c92"], lean);
    }
    const ray = ctx.createLinearGradient(hole, 2, hole - 18, 201);
    ray.addColorStop(0, "#c7fbffa8");
    ray.addColorStop(.24, "#96d4e78c");
    ray.addColorStop(1, "#8dd6ec00");
    shape(ctx, ray, [[hole-41,0],[hole+35,0],[hole+83,197],[hole-101,200]]);
    shape(ctx, "#b0e8ef21", [[hole-15,0],[hole+11,0],[hole+49,181],[hole-62,181]]);
    glare(hole, 3, 67, 94, [[0,"#c8f4fec9"],[.45,"#b0e7f84a"],[1,"#b0e7f800"]]);
    caveIcicles(camera, width);
    rectangle("#254659", 0, 210, width, height - 210);
    const water = ctx.createLinearGradient(0, 207, 0, height);
    water.addColorStop(0, "#779aa54d");
    water.addColorStop(1, "#12283b");
    rectangle(water, 0, 208, width, height - 208);
    for (let i = -1; i < 30; i++) {
      const x = i * 28 - camera * .88;
      const y = 211 + hash(i + 77) * 39;
      rectangle(i % 3 ? "#9ec4cf5e" : "#b9d9df6f", x, y, 4 + hash(i + 83) * 15, 1);
    }
    for (const [worldX,y,w] of [[42,177,45],[98,202,51],[152,195,25],[222,197,61],[515,205,35],[592,198,62]]) {
      const x = worldX - camera;
      pixelShape("#253d56", [[x-w,y+15],[x-w*.8,y+6],[x-w*.48,y],[x+w*.48,y-2],
        [x+w*.7,y+4],[x+w,y+20],[x+w*.74,y+29],[x-w*.6,y+29]]);
      pixelShape("#4d758b", [[x-w*.79,y+5],[x-w*.48,y],[x+w*.49,y-2],
        [x+w*.83,y+8],[x+w*.53,y+13],[x-w*.48,y+12]]);
      paintLine("#9dc7d4", [[x-w*.78,y+6],[x-w*.47,y],[x+w*.4,y-1],[x+w*.72,y+6]], 2);
      for (let i = 0; i < 10; i++) {
        const at = x - w*.61 + i * w*.134;
        const base = y + 10 + hash(i + worldX) * 14;
        paintLine(i % 4 ? "#52798d" : "#a8cbd4", [[at,y+5],[at+1,base]], i % 5 === 0 ? 2 : 1);
      }
    }
    const slab = 184;
    pixelShape("#304f69", [[altar-109,225],[altar-96,207],[altar-82,203],[altar-75,slab+13],
      [altar+82,slab+13],[altar+98,207],[altar+122,232],[altar+95,242],[altar-116,244]]);
    for (let row = 0; row < 5; row++) {
      const y = slab+12 + row*8;
      const left = altar - 80 - row*9;
      const span = 165 + row*19;
      pixelShape(row % 2 ? "#7596aa" : "#80a0b0", [[left+9,y-3],[left+span-13,y-3],
        [left+span,y+2],[left+span-3,y+5],[left,y+4]]);
      rectangle("#b6d2dc", left + 9, y - 3, span - 23, 1);
      for (let tile = 1; tile < 7; tile++) {
        const x = left + tile * span / 7 + hash(row * 73 + tile) * 9;
        paintLine("#47687b", [[x+2,y-3],[x,y+3]], 1);
      }
    }
    for (const x of [altar-75, altar+78]) {
      glare(x, 177, 21, 26, [[0,"#8fe2fb65"],[.42,"#7ed8f828"],[1,"#73c9ee00"]]);
      pixelShape("#304a60", [[x-9,198],[x-5,193],[x-5,187],[x-8,183],[x-7,174],
        [x-12,171],[x,162],[x+12,171],[x+7,174],[x+8,183],[x+4,188],[x+5,193],[x+9,198]]);
      paintLine("#9ebfcb", [[x-10,171],[x,164],[x+10,171]], 2);
      rectangle("#729aab", x-7, 183, 14, 2);
      rectangle("#9fd5e0", x-4, 175, 8, 7);
      rectangle("#e6f7f2", x-2, 175, 4, 6);
      rectangle("#7d9eae", x-7, 195, 14, 2);
    }
    for (let i = 0; i < 30; i++) {
      const x = hole - 98 + hash(i + 930) * 195;
      const y = 9 + (hash(i + 441) * 171 + time * .14) % 171;
      rectangle(i % 6 ? "#c0e7f182" : "#edffffd1", x, y, i % 6 ? 1 : 2, 1);
    }
    glare(altar - 114, 206, 125, 20, [[0,"#9ac2d255"],[.62,"#8caebe22"],[1,"#89bdcf00"]]);
  }

  function cloudBanks(width, camera, tint, edge) {
    for (let i = -2; i < 11; i++) {
      const x = i * 69 - camera * .085 + (hash(i+67)-.5)*41;
      const y = 9 + hash(i+52)*65;
      const span = 83 + hash(i+99)*92;
      const depth = 8 + hash(i+42)*18;
      pixelShape(tint, [[x,y+depth],[x+span*.16,y+5],[x+span*.34,y+4],
        [x+span*.52,y],[x+span*.78,y+3],[x+span,y+depth*.49],[x+span*.84,y+depth],
        [x+span*.57,y+depth*.89],[x+span*.38,y+depth*1.25]]);
      paintLine(edge, [[x+span*.09,y+depth],[x+span*.34,y+depth*1.2],[x+span*.52,y+depth*.9]], 1);
    }
  }

  function vein(points, large = false) {
    paintLine(large ? "#ba3627" : "#75322c", points, large ? 7 : 4);
    paintLine("#e36232", points, large ? 4 : 2);
    for (let i = 1; i < points.length; i++) {
      if ((i + Math.floor(time / 14)) % 4 !== 0) {
        paintLine(i % 3 ? "#ff9c4b" : "#ffcf71", [points[i-1], points[i]], large ? 2 : 1);
      }
    }
  }

  function volcano(x, y, rise, spread, seed, near) {
    const summit = y - rise;
    const rockInk = near ? "#2d222a" : "#482a30";
    const face = near ? "#493038" : "#6c393a";
    const dim = near ? "#36272e" : "#563035";
    const cap = [[x-spread,y],[x-spread*.79,y-18],[x-spread*.55,summit+rise*.51],
      [x-spread*.37,summit+rise*.35],[x-spread*.26,summit+15],[x-11,summit+1],
      [x+2,summit+6],[x+14,summit],[x+26,summit+17],[x+spread*.41,summit+rise*.45],
      [x+spread*.72,summit+rise*.73],[x+spread,y]];
    pixelShape(rockInk, cap);
    pixelShape(face, [[x-spread*.84,y-7],[x-spread*.59,y-rise*.34],[x-spread*.33,summit+rise*.36],
      [x-11,summit+1],[x-7,summit+rise*.25],[x-spread*.17,summit+rise*.51],[x-spread*.41,y-4]]);
    pixelShape(dim, [[x+13,summit+3],[x+26,summit+17],[x+spread*.38,summit+rise*.45],
      [x+spread*.79,y-7],[x+spread*.33,y],[x+spread*.21,summit+rise*.6],[x+spread*.11,summit+rise*.29]]);
    for (let i = 0; i < 4; i++) {
      const polarity = i % 2 ? -1 : 1;
      const bend = 17 + i*7 + hash(i+seed)*12;
      const begin = summit + (i > 1 ? 20 : 5);
      const points = [
        [x + i*2 - 4, begin],
        [x + bend*polarity*.28, begin + rise*.19],
        [x + bend*polarity*.27, begin + rise*.34],
        [x + bend*polarity*.72, begin + rise*.51],
        [x + bend*polarity*.63, begin + rise*.62],
        [x + bend*polarity*1.35, Math.min(y-6, begin + rise*.83)]
      ];
      vein(points, near && i === 0);
    }
    glare(x, summit + 3, 26 + spread*.2, 34, [[0,"#ff8b437d"],[.45,"#d9582728"],[1,"#a0422200"]]);
    for (let i = 0; i < 11; i++) {
      const s = hash(seed + i*13);
      const xp = x + (s-.5) * (11 + i*8);
      const yp = summit - 7 - i*4 - hash(seed+3+i)*7;
      const bloom = 7 + i*2.7;
      glare(xp, yp, bloom, bloom*.6, [[0,"#241f27a3"],[.58,"#36252d69"],[1,"#2a202900"]]);
    }
  }

  function masonry(x, y, w, h, depth, gate = false, textureX = x) {
    const screen = canvas.width;
    if (x + w + 4 < 0 || x - 4 > screen) return;
    const mortar = depth ? "#533337" : "#443037";
    const shades = depth ? ["#633a39","#70463e","#572f35"] : ["#57403f","#684842","#4b3338"];
    rectangle(mortar, x, y, w, h);
    for (let row = 0; row < Math.ceil(h/6); row++) {
      const yy = y + row*6;
      const stagger = (row % 2) * 6;
      const first = Math.max(-1, Math.floor((-x - stagger - 3) / 13) - 1);
      const last = Math.min(Math.ceil(w / 13), Math.ceil((screen + 3 - x - stagger) / 13));
      for (let brick = first; brick < last; brick++) {
        const left = Math.max(x, x + brick * 13 + (row % 2) * 6);
        const right = Math.min(x + w, x + (brick+1)*13+(row%2)*6-1);
        rectangle(shades[Math.floor(hash(brick + row*19 + textureX*.03)*shades.length)],
          left, yy+1, right-left, Math.min(5, y+h-yy-1));
      }
    }
    rectangle(depth ? "#956349" : "#9c6c56", x-2, y-2, w+4, 2);
    for (let tower = 1; tower < w/10; tower++) {
      rectangle(shades[tower%3], x + tower*10 - 4, y-5, 6, 4);
      rectangle("#95695b", x + tower*10 - 4, y-5, 5, 1);
    }
    if (gate) {
      const center = x + w/2;
      pixelShape("#291b22", [[center-12,y+h],[center-12,y+h-16],[center-8,y+h-23],
        [center,y+h-27],[center+9,y+h-23],[center+12,y+h-16],[center+12,y+h]]);
      paintLine("#a57357", [[center-14,y+h],[center-14,y+h-16],[center-10,y+h-24],
        [center,y+h-29],[center+10,y+h-24],[center+14,y+h-16],[center+14,y+h]], 2);
      rectangle("#603838", center - 9, y+h-16, 18, 16);
      rectangle("#b17f5b", center - 1, y+h-16, 1, 16);
    }
  }

  function palace(x, y, scale, distant) {
    const palette = distant ? duskHalls : bronzeHalls;
    backgroundHall(x, y, scale, palette, 5);
    backgroundHall(x, y - 30*scale, scale*.8, palette, 5);
    backgroundHall(x, y - 54*scale, scale*.64, palette, 3);
    const base = Math.round(49*scale);
    rectangle("#6e4940", x-base, y-2, base*2, 2);
    rectangle("#a47457", x-base-1, y-5, base*2+2, 1);
  }

  function banner(x, y, length) {
    rectangle("#2b1c22", x-6, y-2, 13, 2);
    pixelShape("#76342d", [[x-6,y],[x+6,y],[x+6,y+length-5],[x,y+length], [x-6,y+length-4]]);
    paintLine("#aa5239", [[x-5,y+2],[x-5,y+length-6],[x,y+length-2],[x+5,y+length-6]], 1);
    const g = y+8;
    ellipse(ctx,"#bd7449", x, g, 3, 3);
    ellipse(ctx,"#76342d", x, g, 2, 2);
    for (const [dx,dy] of [[0,-4],[0,4],[-4,0],[4,0]]) rectangle("#be7e4d", x+dx, g+dy, 1, 1);
  }

  function embers(camera, width, seed) {
    for (let i = 0; i < 46; i++) {
      const x = (hash(i+147+seed)*(width+50) - camera*.13 % (width+50) + width+50)%(width+50)-25;
      const y = 221 - ((hash(i+seed)*155 + time * (.19 + (i % 5)*.035)) % 179);
      rectangle(i % 4 ? "#e08b4f8a" : "#ffd895bc", x, y, i % 8 ? 1 : 2, 1);
    }
  }

  function volcanicSky(camera, width) {
    gradient(width, [[0,"#211820"],[.32,"#502832"],[.64,"#a4533f"],[.85,"#ae6346"],[1,"#492832"]]);
    glare(width*.44, 142, Math.max(width*.88,150), 87, [[0,"#f2955a59"],[.49,"#e6794440"],[1,"#bd4d3200"]]);
    cloudBanks(width, camera, "#291c26bd", "#81424166");
    ridge(width,camera,163,84,570,"#6d3939",.16);
  }

  function nightless(camera, width) {
    volcanicSky(camera, width);
    volcano(205-camera*.26, 165, 128, 125, 789, true);
    volcano(356-camera*.24, 168, 82, 71, 465, false);
    volcano(512-camera*.34, 169, 181, 157, 901, true);
    const cityAnchor = 466;
    const city = cityAnchor - Math.round(camera*.38);
    pixelShape("#3e2930", [[city-154,192],[city-137,155],[city-88,144],[city-62,115],[city+6,110],
      [city+91,128],[city+161,160],[city+179,197]]);
    vein([[city-14,123],[city-21,141],[city-20,153],[city-29,166],[city-30,173],[city-46,185],[city-44,198]], true);
    // Keep brick colors tied to their wall, even as the camera scrolls.
    masonry(city-119, 100, 237, 43, true, true, cityAnchor-119);
    for (const [dx,y] of [[-114,99],[-72,93],[63,98],[112,104]]) {
      masonry(city+dx-10, y-4, 23, 147-y, true, false, cityAnchor+dx-10);
      backgroundHall(city+dx+1, y, .43, duskHalls, 3);
    }
    palace(city+9, 104, .96, true);
    const haze = ctx.createLinearGradient(0, 131, 0, 199);
    haze.addColorStop(0,"#cf5d3400");
    haze.addColorStop(.66,"#ce593b40");
    haze.addColorStop(1,"#6a32323b");
    rectangle(haze,0,131,width,68);
    const scroll = Math.round(camera*.78);
    const spacing = 283;
    const start = Math.floor((scroll - 190)/spacing);
    for (let i = start; i < start+Math.ceil(width/245)+2; i++) {
      const worldX = 86 + i*spacing;
      const x = worldX - scroll;
      masonry(x-101, 176, 252, 25, false, true, worldX-101);
      masonry(x+79, 163, 27, 39, false, false, worldX+79);
      masonry(x-112, 160, 28, 41, false, false, worldX-112);
      const scale = i % 2 ? .78 : 1.08;
      backgroundHall(x+6, 198, scale, bronzeHalls, 5);
      backgroundHall(x+6, 198 - 38*scale, scale*.8, bronzeHalls, 5);
      backgroundHall(x+134, 175, .74, bronzeHalls, 3);
      banner(x-94, 167, 21);
      banner(x+92, 173, 19);
      for (const dx of [-34,45,119]) glare(x+dx, 194, 26, 20, [[0,"#f6813a61"],[.48,"#de532627"],[1,"#95312500"]]);
    }
    rectangle("#65423d", 0, 200, width, ground-200);
    rectangle("#82544a", 0, 200, width, 1);
    for (let i = 0; i < Math.ceil(width/12)+2; i++) rectangle("#3f2b33",i*12-scroll%12,202,1,6);
    embers(camera, width, 177);
  }

  function chain(x1, y1, x2, y2, dip) {
    if (x2 <= x1) return;
    const links = Math.max(3, Math.ceil((x2 - x1)/5));
    for (let n = 0; n <= links; n++) {
      const t = n / links;
      const x = x1 + (x2 - x1)*t;
      const y = y1 + (y2 - y1)*t + Math.sin(Math.PI*t)*dip;
      rectangle("#20191f", x-2, y-1, n % 2 ? 4 : 6, 3);
      rectangle(n % 2 ? "#634747" : "#97705e", x-1, y, n % 2 ? 2 : 4, 1);
    }
  }

  function escape(camera, width) {
    volcanicSky(camera, width);
    volcano(156-camera*.21, 172, 81, 88, 477, false);
    volcano(338-camera*.25, 172, 86, 91, 584, false);
    volcano(623-camera*.31, 169, 113, 111, 678, false);
    const citadel = 535 - camera*.58;
    masonry(citadel-152, 101, 316, 59, true, true);
    for (const [dx,y] of [[-144,92],[-88,87],[91,83],[146,93]]) {
      masonry(citadel+dx-12, y, 25, 163-y, true);
      backgroundHall(citadel+dx, y+1, .49, duskHalls, 3);
    }
    palace(citadel+10, 111, .88, true);
    banner(citadel-35,121,27);
    banner(citadel+50, 121, 25);
    for (const [worldX, apex, span] of [[18,71,64],[143,105,58],[247,49,73],[328,109,59],
      [437,92,58],[544,85,59],[650,37,73],[787,83,80]]) {
      const x = worldX - camera*.72;
      if (x < -100 || x > width + 100) continue;
      pixelShape("#302229", [[x-span,height],[x-span*.72,197],[x-span*.54,apex+61],
        [x-span*.23,apex+27],[x+10,apex],[x+13,apex+37],[x+span*.49,apex+84],[x+span,height]]);
      pixelShape("#503637", [[x-span*.76,height],[x-span*.55,apex+61],[x+10,apex],
        [x+7,apex+30],[x-span*.28,apex+100],[x-span*.34,height]]);
      vein([[x+9,apex+43],[x+1,apex+68],[x+4,apex+82],[x-9,apex+105],[x-11,apex+123],
        [x-2,Math.min(251,apex+146)]], false);
    }
    const lava = ctx.createLinearGradient(0, 194, 0, height);
    lava.addColorStop(0,"#de4b2100");
    lava.addColorStop(.6,"#cf4b258a");
    lava.addColorStop(1,"#ff943dba");
    rectangle(lava,0,194,width,height-194);
    for (let i = 0; i < Math.ceil(width/15)+5; i++) {
      const x = i*17 - camera*.18%17;
      const y = 232 + hash(i+81)*15;
      rectangle(i%5 ? "#ff9e5799" : "#ffd57cbd", x,y,hash(i+84)*17+3,1+i%3);
    }
    const ledges = [[0,139,ground], ...escapeSteps];
    for (const [i,[worldX,w,y]] of ledges.entries()) {
      const x = worldX - camera;
      if (x > width + 115 || x + w < -115) continue;
      const tooth = x + w*.47;
      pixelShape("#281c24", [[x+3,y+9],[x+w-3,y+9],[tooth+w*.18,y+41],
        [tooth+w*.09,y+58],[tooth,y+75],[tooth-w*.11,y+53],[tooth-w*.29,y+29]]);
      pixelShape("#4c3333", [[x+10,y+10],[tooth+9,y+13],[tooth-1,y+30],
        [tooth+5,y+43],[tooth-7,y+63],[tooth-15,y+44],[tooth-24,y+28]]);
      if (y < 160 && i % 2 === 0) masonry(tooth-9,y+49,18,height-y-49,false);
      if (i < ledges.length-1) {
        const [nextX, , nextY] = ledges[i+1];
        chain(x+w-9,y+13,nextX-camera+14,nextY+13,13+i*2);
        if (i%2) banner(x+w+17,y+15,22);
      }
      vein([[tooth+3,y+14],[tooth-1,y+28],[tooth+4,y+37],[tooth-2,y+48],[tooth+1,y+58]], false);
    }
    embers(camera,width,359);
  }

  return { burial, spring, nightless, escape };
})();

function drawBurialReference(camera, width) { underworldBackdrop.burial(camera, width); }
function drawSpringReference(camera, width) { underworldBackdrop.spring(camera, width); }
function drawNightlessReference(camera, width) { underworldBackdrop.nightless(camera, width); }
function drawEscapeReference(camera, width) { underworldBackdrop.escape(camera, width); }
