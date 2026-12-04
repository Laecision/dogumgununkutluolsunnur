"use strict";

const courtyardBackdrop = (() => {
  const paint = (color, x, y, w, h) => rect(ctx, color, x, y, w, h);

  function sky(width, colors) {
    const gradient = ctx.createLinearGradient(0, 0, 0, ground);
    colors.forEach(([at, color]) => gradient.addColorStop(at, color));
    paint(gradient, 0, 0, width, height);
  }

  function glow(x, y, radius, center, edge) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, center);
    gradient.addColorStop(1, edge);
    paint(gradient, x - radius, y - radius, radius * 2, radius * 2);
  }

  function stars(camera, width, count) {
    for (let i = 0; i < count; i++) {
      const x = hash(i + 218) * 790 - camera * .085;
      if (x < -3 || x > width + 3) continue;
      const y = 6 + hash(i * 2 + 313) * 100;
      const bright = i % 9 === 0;
      paint(bright ? "#e5e5f0bb" : "#aebad167", x, y, bright ? 2 : 1, 1);
      if (bright) paint("#b9c5df69", x, y - 1, 1, 3);
    }
  }

  function lunarDisk(x, y, radius, warm) {
    glow(x, y, radius * 2.2, warm ? "#ffc1a659" : "#b5caff50", warm ? "#ffc1a600" : "#b5caff00");
    ellipse(ctx, warm ? "#f3bfa13a" : "#b6c7f429", x, y, radius * 1.31, radius * 1.31);
    ellipse(ctx, warm ? "#ffe0c4" : "#e2e6f7", x, y, radius, radius);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius - 1, 0, Math.PI * 2);
    ctx.clip();
    const maria = warm ? ["#daa89991", "#e5b59c88", "#f2c6abcc", "#ffe9d39f"]
      : ["#939dbe99", "#a3aaca95", "#bdc5e1c1", "#f5f6fcba"];
    for (let i = 0; i < 27; i++) {
      const angle = hash(i + 57) * Math.PI * 2;
      const distance = hash(i * 2 + 11) * radius * .96;
      const dx = Math.round(x + Math.cos(angle) * distance);
      const dy = Math.round(y + Math.sin(angle) * distance);
      const extent = (2 + hash(i + 115) * 8) * radius / 29;
      pixelShape(maria[i % maria.length], [[dx-extent,dy-2],[dx-extent*.6,dy-extent*.6],
        [dx+extent*.3,dy-extent*.48],[dx+extent,dy+1],[dx+extent*.71,dy+extent*.63],[dx-extent*.22,dy+extent*.72]]);
    }
    ctx.restore();
  }

  function haze(width, y, depth, color, edge) {
    const fill = ctx.createLinearGradient(0, y, 0, y + depth);
    fill.addColorStop(0, edge);
    fill.addColorStop(.54, color);
    fill.addColorStop(1, edge);
    paint(fill, 0, y, width, depth);
  }

  function peak(x, base, spread, rise, palette, seed) {
    const tip = base - rise;
    pixelShape(palette[0], [[x-spread,base],[x-spread*.79,base-rise*.25],[x-spread*.62,base-rise*.29],
      [x-spread*.43,tip+rise*.37],[x-spread*.27,tip+rise*.31],[x-9,tip+5],[x+3,tip],
      [x+spread*.25,tip+rise*.37],[x+spread*.4,base-rise*.36],[x+spread*.73,base-rise*.27],[x+spread,base]]);
    pixelShape(palette[1], [[x-spread*.76,base],[x-spread*.53,base-rise*.25],[x-spread*.34,tip+rise*.38],
      [x-9,tip+5],[x+3,tip],[x+3,tip+rise*.29],[x-spread*.17,tip+rise*.47],
      [x-spread*.07,tip+rise*.53],[x-spread*.43,base-rise*.11],[x-spread*.35,base]]);
    pixelShape(palette[2], [[x+3,tip],[x+spread*.17,tip+rise*.3],[x+spread*.25,tip+rise*.37],
      [x+spread*.07,tip+rise*.44],[x+spread*.16,tip+rise*.62],[x+spread*.13,base],[x-spread*.11,base]]);
    for (let i = 0; i < 6; i++) {
      const y = tip + rise*(.28 + hash(seed + i)*.69);
      const dx = x + (hash(seed * 2 + i)-.5) * spread * (y-tip)/rise;
      paintLine(i%3 ? palette[1] : palette[2], [[dx,y],[dx-4,y+4],[dx-5,y+7]], 1);
    }
  }

  function cloudRibbon(x, y, w, h, tone) {
    pixelShape(tone, [[x-w*.5,y],[x-w*.31,y-h*.18],[x-w*.19,y-h*.68],[x-w*.04,y-h*.57],
      [x+w*.11,y-h],[x+w*.24,y-h*.71],[x+w*.38,y-h*.19],[x+w*.5,y-h*.15],
      [x+w*.35,y+h*.12],[x+w*.13,y+h*.16],[x-w*.23,y+h*.23]]);
  }

  function pine(x, y, size, color) {
    paint(color, x - 1, y - size + 1, 2, size);
    for (let row = 1; row <= 4; row++) {
      const top = y-size+(row-1)*size*.18;
      const w = size*(.12+row*.055);
      pixelShape(color, [[x,top],[x+w,top+size*.39],[x+2,top+size*.34],
        [x-w,top+size*.4],[x-w*.63,top+size*.28]]);
    }
  }

  function masonry(x, y, w, h, seed, colors) {
    paint(colors[0], x, y, w, h);
    for (let row = 0; row < Math.ceil(h/6); row++) {
      const offset = row % 2 ? 7 : 0;
      for (let col = -1; col <= w/15; col++) {
        const start = Math.max(0, col*15+offset), end = Math.min(w, (col+1)*15+offset-1);
        const layer = Math.min(h - row*6, 5);
        if (end <= start || layer < 1) continue;
        paint(colors[1 + Math.floor(hash(seed + row*29 + col*11)*2)], x + start, y + row*6, end - start, layer);
        paint(colors[3], x + start + 1, y + row*6, Math.max(0, end-start-2), 1);
      }
    }
  }

  function walkwayRailing(camera, width, start, y, length, wood = false) {
    const x = start - camera;
    const ink = wood ? "#332731" : "#4f454f";
    const surface = wood ? "#886d5c" : "#98838b";
    const edge = wood ? "#b09071" : "#c6aeb1";
    paint(ink, x - 2, y+1, length+4, 5);
    paint(surface, x - 2, y, length+4, 3);
    paint(edge, x - 2, y, length+4, 1);
    paint(ink, x, y+12, length, 4);
    paint(surface, x, y+12, length, 1);
    const gap = wood ? 34 : 23;
    const first = Math.max(0, Math.floor((-x - 8) / gap));
    for (let i = first; i * gap < length && x + i*gap < width+12; i++) {
      const post = x+i*gap;
      paint(ink, post-1, y-5, 6, 24);
      paint(surface, post, y-5, 4, 22);
      paint(edge, post, y-5, 1, 21);
      pixelShape(wood ? "#a78a68" : edge, [[post-1,y-6],[post+1,y-10],[post+3,y-10],
        [post+5,y-6],[post+3,y-4],[post,y-4]]);
      paint(ink, post+gap/2, y+4, 3, 8);
    }
  }

  function courtLamp(x, y) {
    glow(x, y - 31, 15, "#ffce9c30", "#ffce9c00");
    paint("#433441", x-2, y-31, 4, 30);
    paint("#906a71", x-1, y-29, 1, 25);
    paint("#443247", x-6, y-2, 12, 3);
    paint("#715263", x-7, y-36, 14, 9);
    paint("#e2b5a2", x-5, y-34, 10, 6);
    paint("#fff0cb", x-3, y-33, 5, 4);
    paint("#473441", x-9, y-38, 18, 2);
    paint("#aa828c", x-7, y-38, 14, 1);
  }

  function courtStory(cx, base, half, structure) {
    const { roofHeight, walls, bays, shadow = false } = structure;
    const spring = base - walls;
    const apex = spring - roofHeight;
    const eave = half + 11;
    const cap = half * .59;
    const offsetX = Math.round(cx);
    const colors = shadow ? ["#312a38","#4b424e","#6a5867","#8b7183","#a38383"]
      : ["#27222e","#42333d","#5a4553","#866572","#e7b4aa"];
    const facade = (color, x, y, w, h) => paint(color, offsetX+x,y,w,h);
    const fold = (color, points) => pixelShape(color, points.map(([x,y]) => [offsetX+x,y]));
    const line = (color, points, thickness = 1) => paintLine(color, points.map(([x,y]) => [offsetX+x,y]), thickness);
    facade(colors[0], -half, spring, half*2, walls);
    const bay = (half*2-5)/bays;
    for (let i = 0; i < bays; i++) {
      const left = -half+2+i*bay, span = bay-5;
      facade(colors[1],left+1,spring+4,span+3,walls-5);
      facade(colors[4],left+3,spring+6,span,walls-14);
      facade("#8e6977",left+3,spring+6,span,4);
      facade("#9e7886",left+3,base-14,span,3);
      for (let l = 1; l < span; l += 2.3) facade(colors[0],left+3+l,spring+6,1,walls-13);
      for (const y of [spring+10,spring+Math.round(walls*.58),base-12]) facade(colors[2],left+3,y,span,1);
      facade("#44303a",left, spring+1,4,walls);
      facade(colors[3],left+1,spring+3,1,walls-7);
      facade(colors[3],left-1,base-3,6,3);
    }
    facade(colors[2], -half, base-5, half*2, 2);
    facade("#977582", -half-4,base-1,half*2+8,2);

    fold(colors[0], [[-eave,spring-7],[-eave+8,spring-5],[-cap-9,apex+6],[-cap-3,apex],
      [cap+3,apex],[cap+9,apex+6],[eave-8,spring-5],[eave,spring-7],[eave-3,spring+3],[-eave+3,spring+3]]);
    fold("#342b39", [[-eave+5,spring-3],[-cap-7,apex+7],[-cap,apex+3],[cap,apex+3],
      [cap+7,apex+7],[eave-5,spring-3]]);
    for (let i=-Math.ceil(half/4); i<=Math.ceil(half/4); i++) {
      const t = i/Math.ceil(half/4);
      const pitch = [[t*cap,apex+4],[t*(cap+8),apex+13],[t*(eave-6),spring-3]];
      line(colors[0],pitch,2);
      line(i%4 ? "#69515d" : "#806672",pitch.map(([x,y])=>[x+1,y]),1);
    }
    line("#937382", [[-cap-8,apex-3],[-cap-6,apex+1],[-cap,apex+2],
      [cap,apex+2],[cap+6,apex+1],[cap+8,apex-3]], 2);
    line(colors[3],[[-eave,spring-5],[-eave+8,spring-2],[eave-8,spring-2],[eave,spring-5]]);
    for (let i=-eave+3; i<eave-4; i+=5) facade("#896778",i,spring,3,1);
  }

  function stoneCourt(camera, width) {
    sky(width, [[0,"#24232f"],[.36,"#423645"],[.74,"#705865"],[1,"#876979"]]);
    const cloudDrift = Math.round(camera*.12);
    for (const [x, y, w, h] of [[25,71,186,12],[229,77,246,12],[396,30,206,16],[601,51,248,14]]) {
      cloudRibbon(x-cloudDrift,y,w,h,"#2b2939");
      paint("#7b5e692f",x-w*.34-cloudDrift,y+3,w*.66,1);
    }
    for (const [x, w, h, seed] of [[42,98,59,510],[158,96,73,102],[269,78,85,76],[440,107,101,814],[555,85,109,92],[670,100,91,41]]) {
      peak(x-Math.round(camera*.24), 174, w,h, ["#655261","#795e6c","#6d5664"],seed);
    }
    for (const [x, w, h, seed] of [[218,58,73,576],[475,71,80,91],[709,92,72,9]]) {
      peak(x-Math.round(camera*.4), 181, w,h, ["#3c3742","#534753","#48404c"], seed);
    }
    const patioY = 176;
    paint("#4f424f", 0, patioY, width, ground-patioY+2);
    for (let row = 0; row<5; row++) {
      const top = patioY + row * (row+7)/2;
      const span = 20 + row * 9;
      if (top >= ground) break;
      paint("#816b79", 0, top, width, 1);
      for (let col = Math.floor(camera/span)-1; col*span-camera<width+span; col++) {
        const x = col*span-camera+(row%2)*span*.48;
        paintLine("#392f3c",[[x,top],[x+row+1,Math.min(ground,top+row+4)]]);
      }
    }
    const hallX = 67 - Math.round(camera*.59), outbuilding = hallX + 84;
    courtStory(outbuilding,166,41,{ roofHeight:21,walls:34,bays:4,shadow:true });
    courtStory(outbuilding-4,115,31,{ roofHeight:20,walls:24,bays:3,shadow:true });
    const tower = 327 - Math.round(camera*.67);
    courtStory(tower,177,20,{ roofHeight:13,walls:16,bays:3,shadow:true });
    courtStory(tower,151,19,{ roofHeight:12,walls:17,bays:3,shadow:true });
    courtStory(tower,127,17,{ roofHeight:14,walls:16,bays:3,shadow:true });
    masonry(hallX-115,171,230,26,82,["#443746","#584958","#625060","#71626d"]);
    courtStory(hallX,176,95,{ roofHeight:41,walls:44,bays:10 });
    courtStory(hallX-1,106,64,{ roofHeight:34,walls:29,bays:8 });
    for (let i=0; i<10; i++) {
      const x = hallX-66+i*14;
      paint("#77606f", x, 99, 14, 7);
      paint("#bb9ca3", x, 99, 13, 1);
      paint("#9d838d", x+2,100,10,4);
      paint("#635160", x+3,101,8,2);
    }
    for (let i=0; i<9; i++) {
      const half = 23+i*3.8;
      const y = 177+i*3.5;
      paint("#756371",hallX-half,y,half*2,3.5);
      paint("#aa9099",hallX-half,y,half*2,1);
    }
    for (const sign of [-1,1]) {
      const points = [[hallX+sign*24,167],[hallX+sign*55,190],[hallX+sign*56,207]];
      paintLine("#4c3e4e", points, 5);
      paintLine("#bd9fa5", points.map(([x,y])=>[x-1,y-2]), 2);
      for (const [x,y] of points) paint("#a68d97",x-1,y,3,7);
    }
    walkwayRailing(camera*.83,width,225,168,670);
    for (const x of [139,256,408,524,660,777]) {
      const px = x - camera * .86;
      if (px>-18 && px<width+18) courtLamp(px,ground - 8);
    }
    for (let i=0;i<14;i++) {
      const x = (hash(i+300)*830-camera*.38+830)%830-20;
      const y = 105+((hash(i+512)*89-time*.1+9000)%89);
      if (i%4===0) paint("#f7ca8ba8",x,y,2,1);
      else paint("#d3a99150",x,y,1,1);
    }
  }

  function mountainField(camera, width, warm) {
    sky(width, warm
      ? [[0,"#1c2740"],[.4,"#35415d"],[.76,"#777887"],[1,"#9e99a2"]]
      : [[0,"#111b32"],[.53,"#23344c"],[1,"#435e73"]]);
    stars(camera,width,warm ? 53 : 34);
    const moonX = (warm ? 328 : 370)-camera*.16;
    lunarDisk(moonX,warm ? 80 : 55, warm ? 32 : 28,warm);
    const palettes = warm
      ? [["#576178","#687084","#515b73"],["#424e63","#546171","#39485c"],["#30414c","#47575c","#293945"]]
      : [["#344660","#40526a","#30425c"],["#283c54","#344c63","#22334b"],["#213248","#31495e","#1c2a40"]];
    for (let layer=0;layer<3;layer++) {
      for (let i=-1;i<11;i++) {
        const seed = 72 + i*19 + layer*107;
        const x = i*(layer===1?91:66)+hash(seed)*31-Math.round(camera*(.18+layer*.17));
        const span = 30+hash(seed+6)*28;
        if (x+span < -10 || x-span > width+10) continue;
        const high = 132-layer*15 + hash(seed+3)*40;
        peak(x,182+layer*5,span, high-38,palettes[layer],seed);
      }
      haze(width, 116+layer*23, 32, warm ? "#b2b1bf65" : "#6b829c49", warm ? "#aaaaaf00" : "#6b829c00");
    }
    for (let i=0; i<26; i++) {
      const x=hash(i+458)*790-camera*.61;
      if (x < -25 || x > width + 25) continue;
      const y=176+hash(i+722)*14;
      pine(x,y,8+hash(i+291)*16,warm ? "#2f414d" : "#1e3045");
    }
    for (let i=0; i<13; i++) {
      const x = (i*83 + 44 - camera*.19 + (reduceMotion ? 0 : time*.09)) % 1110 - 80;
      const y = 91 + (i*19)%97;
      cloudRibbon(x,y,92+hash(i+733)*105,4+hash(i+555)*7,warm ? "#c9c2c34a" : "#9eb1c438");
    }
  }

  function meditation(camera, width) {
    mountainField(camera,width,false);
    const lakeY = 178;
    const fill = ctx.createLinearGradient(0,lakeY,0,ground);
    fill.addColorStop(0,"#3b5c77");
    fill.addColorStop(1,"#20374d");
    paint(fill,0,lakeY,width,ground-lakeY+1);
    paint("#7599aa",0,lakeY,width,1);
    const cliffX = 75 - Math.round(camera * .49);
    peak(cliffX+7,180,108,95,["#242b3e","#353d51","#252e41"],112);
    pixelShape("#353b4c",[[cliffX-93,90],[cliffX-53,89],[cliffX-25,96],[cliffX+38,98],
      [cliffX+55,120],[cliffX+68,178],[cliffX-77,181],[cliffX-102,132]]);
    for (let i=0;i<12;i++) {
      const x=cliffX - 65 + i*9;
      const top=96+hash(i+932)*10;
      const w=4+hash(i+935)*6;
      pixelShape(i%3 ? "#242d41" : "#4c5366", [[x,top],[x+w,top+4],[x+w*1.8,154],
        [x+w*.6,181],[x-3,164],[x+1,top+22]]);
      if (i%2===0) pine(x-4,top+2,12+hash(i+97)*16,"#223245");
    }
    const falls = cliffX+24;
    pixelShape("#7893aa", [[falls-11,99],[falls+6,99],[falls+11,110],[falls+12,147],[falls+16,179],
      [falls-14,179],[falls-10,154],[falls-9,117]]);
    pixelShape("#b5cad9", [[falls-9,99],[falls+3,100],[falls+7,112],[falls+7,149],[falls+11,178],[falls-9,177]]);
    for (let i=0;i<21;i++) {
      const streamY=100+(hash(i+89)*78+(reduceMotion ? 0 : time*(1.14+i%3*.26)))%78;
      const fallX=falls-8 + (i%7)*2.5 + (streamY-100)*.04;
      paint(i%3 ? "#e0ecf4b8" : "#5a819dbf",fallX,streamY,1+Number(i%3===0),Math.min(180-streamY,4+hash(i+542)*12));
    }
    ellipse(ctx,"#b3d6e15f",falls+1,179,23,6);
    ellipse(ctx,"#c4e2f2a3",falls+2,179,13,2.5);
    for (let i=0;i<48;i++) {
      const x=(hash(i+881)*850-camera*.39 + (reduceMotion ? 0 : time*.26)+850)%850-20;
      const y=179+hash(i*3+88)*28;
      paint(i%4===0?"#b7d8ed95":"#85adc05f",x,y,2+hash(i+628)*21,1);
    }
    for (let i=0;i<19;i++) {
      const x=falls+(hash(i+730)-.5)*60;
      const phase=(i*7+(reduceMotion ? 0 : time*.56))%41;
      const y=181-Math.sin(phase/41*Math.PI)*(4+hash(i+512)*16);
      paint("#d5e7ed95",x,y,1,1);
    }
    for (const [x, y, s] of [[25,193,.25],[148,187,.3],[237,199,.39],[355,193,.33],[463,194,.37],[575,202,.32],[663,187,.25]]) {
      const px=x-camera*.82;
      if (px>=-15 && px<=width+15) lotus(portalDecorationX(px,camera,y,10*s,10*s),y,s,"#e3aecc");
    }
    for (const [x,y] of [[213,189],[301,198],[508,185],[710,194]]) {
      const px=x-camera*.77;
      if (px < -14 || px > width+14) continue;
      glow(px,y-2,13,"#fdcd8656","#fdcd8600");
      paint("#807184",px-3,y-6,6,6);
      paint("#f4c492",px-2,y-5,4,5);
      paint("#ffe2aa",px-1,y-5,2,4);
      paint("#d3a28b74",px-2,y+3,5,1);
      paint("#d3a28b44",px-4,y+6,7,1);
    }
    const floorX=-Math.round(camera);
    paint("#222031",0,ground,width,height-ground);
    paint("#433b4d",0,ground,width,8);
    for (let i=Math.floor(camera/15)-1;i*15+floorX<width+11;i++) {
      const x=i*15+floorX, shade=hash(i+195);
      paint(shade>.45?"#746271":"#62576a",x,ground,14,5);
      paint("#9c8491",x+1,ground,12,1);
      paint("#4d4054",x+3,ground+7+shade*17,6+shade*4,2);
      if (shade>.81) {
        const y=ground-1;
        paintLine("#596254",[[x,y],[x-3,y-6],[x-2,y-8]]);
        paintLine("#777a63",[[x,y],[x+1,y-7],[x+5,y-9]]);
      }
    }
  }

  function chimes(camera, width) {
    mountainField(camera,width,true);
    const x0 = -Math.round(camera);
    const y0 = ground;
    const stride = 44;
    const start = Math.floor(camera/stride)-1;
    for (let post=start;post*stride+x0<width+stride;post++) {
      const x=post*stride+x0;
      paint("#342d38",x-2,y0+8,9,height-y0);
      paint("#5a4949",x,y0+8,5,height-y0);
      paint("#81706c",x,y0+10,1,height-y0-10);
      paintLine("#544445",[[x+6,y0+34],[x+20,y0+18],[x+28,y0+12]],3);
      paintLine("#79615a",[[x+7,y0+33],[x+18,y0+21]],1);
      paintLine("#4c3e43",[[x+13,y0+12],[x+29,y0+32],[x+40,y0+33]],3);
      paint("#745a48",x-4,y0+9,13,8);
      paint("#ac8a61",x-2,y0+10,8,5);
      paint("#796355",x,y0+11,4,3);
      paint("#242132",x+1,y0+12,2,1);
    }
    paint("#4e4146",0,y0+26,width,5);
    paint("#776665",0,y0+26,width,1);
    paint("#3b303a",0,y0+4,width,6);
    paint("#6d5549",0,y0+4,width,3);
    for (let col=Math.floor(camera/14)-1;col*14+x0<width+14;col++) {
      const x=col*14+x0;
      paint(hash(col+818)>.4?"#816350":"#74584f",x,y0,13,4);
      paint("#b79573",x+1,y0,11,1);
      paint("#463339",x+3,y0+2,6,1);
    }
    walkwayRailing(Math.round(camera), width, -60, y0-15, 900, true);
    haze(width, y0+19, height-y0-14, "#a8a8bc72", "#a8a8bc00");
    for (const [x,y,spread,rise] of [[-22,height+6,91,42],[762,height+4,93,47]]) {
      const px=x-camera*.94;
      if (px+spread >= 0 && px-spread <= width) peak(px,y,spread,rise,["#26303e","#3a404d","#272733"],x);
    }
  }

  return { stoneCourt, meditation, chimes };
})();

function drawStoneCourtReference(camera, width) { courtyardBackdrop.stoneCourt(camera, width); }
function drawMeditationReference(camera, width) { courtyardBackdrop.meditation(camera, width); }
function drawChimesReference(camera, width) { courtyardBackdrop.chimes(camera, width); }
