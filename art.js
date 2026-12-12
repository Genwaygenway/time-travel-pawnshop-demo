'use strict';
const PawnArt = (() => {
  function shape(g, points, fill, stroke, width = 1) {
    g.beginPath();
    g.moveTo(...points[0]);
    for (const point of points.slice(1)) g.lineTo(...point);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }

  function oval(g, x, y, rx, ry, fill, stroke, width = 1, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }

  function gradient(g, x, y, endX, endY, colors) {
    const fill = g.createLinearGradient(x, y, endX, endY);
    colors.forEach((color, index) => fill.addColorStop(index / (colors.length - 1), color));
    return fill;
  }

  function rect(g, x, y, width, height, fill) {
    g.fillStyle = fill;
    g.fillRect(x, y, width, height);
  }

  function path(g, draw, fill, stroke, width = 1) {
    g.beginPath();
    draw(g);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }

  function lantern(g, x, y, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    const halo = g.createRadialGradient(0, 22, 3, 0, 22, 70);
    halo.addColorStop(0, '#ffaf674d');
    halo.addColorStop(1, '#ffaf6700');
    oval(g, 0, 22, 70, 70, halo);
    rect(g, -1, -30, 2, 43, '#6c482e');
    oval(g, 0, 20, 18, 24, gradient(g, -18, 0, 18, 0, ['#9b431f', '#f3a65e', '#b65b2c']), '#efaf7680', 2);
    oval(g, 0, 20, 9, 23, '#0000', '#a6583e', 1.5);
    rect(g, -9, 41, 18, 4, '#884531');
    rect(g, -1, 44, 2, 13, '#c67846');
    g.restore();
  }

  function roof(g, x, y, w, color) {
    g.save();
    g.translate(x, y);
    g.scale(w / 120, w / 120);
    rect(g, 8, 30, 104, 65, '#3a3930');
    for (let column = 17; column < 110; column += 28) {
      rect(g, column, 44, 18, 34, '#986747');
      for (let j = 2; j < 18; j += 5) rect(g, column + j, 44, 1, 34, '#46392c');
    }
    path(g, p => {
      p.moveTo(-13, 32); p.quadraticCurveTo(13, 32, 29, 5);
      p.quadraticCurveTo(60, 12, 92, 5); p.quadraticCurveTo(106, 31, 133, 32);
      p.quadraticCurveTo(62, 47, -13, 32);
    }, color, '#3f4335', 2);
    for (let x = 26; x <= 92; x += 11) {
      path(g, p => { p.moveTo(x, 11); p.quadraticCurveTo(x, 24, x * 1.4 - 24, 33); }, null, '#a89b71', 1);
    }
    g.restore();
  }

  function doorway(g, era) {
    g.save();
    g.beginPath();
    g.roundRect(260, 37, 320, 341, [150, 150, 0, 0]);
    g.clip();
    const modern = era === 'modern';
    rect(g, 245, 25, 350, 360, gradient(g, 400, 30, 400, 330, modern ?
      ['#233b51', '#55767a', '#a3b0a0'] : ['#566d60', '#aeac7b', '#ecc28f']));
    oval(g, modern ? 505 : 480, 101, 25, 25, modern ? '#aec8ba' : '#f3d7a4');
    for (let i = 0; i < 23; i++) {
      if (!modern) break;
      oval(g, 265 + (i * 61 % 312), 48 + (i * 17 % 105), 1, 1, '#c4e2c9a0');
    }
    if (modern) {
      for (let i = 0; i < 11; i++) {
        const x = 252 + i * 33;
        const y = 103 + i * 41 % 104;
        rect(g, x, y, 29, 277 - y, i % 2 ? '#355159' : '#283d49');
        for (let j = y + 11; j < 269; j += 13) {
          rect(g, x + 5, j, 6, 3, '#9db79e80');
          rect(g, x + 16, j, 7, 3, (j + i) % 3 ? '#c0a47c9a' : '#89b8bea0');
        }
      }
      shape(g, [[252, 260], [582, 260], [630, 380], [215, 380]], '#3e5250');
      for (let i = 0; i < 5; i++) rect(g, 294 + i * 49, 276, 31, 5, '#9aa4908e');
      rect(g, 513, 184, 43, 77, '#1c363e');
      rect(g, 521, 191, 26, 51, '#deb899');
      g.fillStyle = '#703b38'; g.font = '700 13px serif'; g.textAlign = 'center';
      g.fillText('古', 534, 211); g.fillText('玩', 534, 230);
    } else {
      shape(g, [[248, 225], [291, 150], [330, 174], [380, 115], [418, 141], [456, 105], [523, 170], [583, 143], [587, 263]], '#818d70');
      shape(g, [[246, 246], [309, 187], [359, 212], [413, 172], [483, 199], [540, 151], [584, 185], [600, 270]], '#6c7960');
      rect(g, 249, 244, 337, 133, '#a19869');
      roof(g, 255, 169, 155, '#5b6650');
      roof(g, 442, 178, 142, '#655b49');
      roof(g, 374, 188, 91, '#676e54');
      shape(g, [[377, 253], [448, 251], [529, 377], [296, 377]], '#c3ae7e');
      lantern(g, 295, 198, .64); lantern(g, 545, 203, .54);
    }
    for (let i = 0; i < 11; i++) {
      const x = 268 + i * 66 % 299;
      const y = 250 + i * 17 % 88;
      oval(g, x, y, 12 + i % 7, 1, '#e9d9ad2c');
    }
    g.restore();
    g.beginPath();
    g.roundRect(253, 30, 334, 350, [160, 160, 0, 0]);
    g.strokeStyle = '#171d17'; g.lineWidth = 17; g.stroke();
    g.strokeStyle = '#9a7851'; g.lineWidth = 3; g.stroke();
  }

  function shelving(g, x, shopModern) {
    rect(g, x, 75, 179, 273, '#141e19');
    rect(g, x + 5, 81, 169, 255, gradient(g, x, 80, x + 160, 222, ['#283228','#3a3828','#26291e']));
    for (let row = 0; row < 3; row++) {
      const y = 157 + row * 86;
      rect(g, x - 4, y, 186, 10, '#4c3a2a');
      rect(g, x - 4, y, 186, 2, '#a27f51');
      for (let col = 0; col < 3; col++) {
        const center = x + 35 + col * 53;
        const height = 28 + (col * 13 + row * 11) % 30;
        const color = ['#54695a','#927250','#8f8b61'][(col + row) % 3];
        if (shopModern && (col + row) % 2) {
          rect(g, center - 19, y - height, 37, height, '#75634a');
          rect(g, center - 16, y - height + 4, 31, height - 8, '#4b5341');
        } else {
          oval(g, center, y - height / 2, 17, height / 2, color, '#aa9666', 1.2);
          rect(g, center - 7, y - height, 14, 9, color);
          oval(g, center, y - height, 8, 3, '#393e2d', '#b3a479');
          oval(g, center, y - 6, 13, 3, '#2a3429');
        }
      }
    }
    for (const edge of [x, x + 171]) rect(g, edge, 72, 8, 276, '#4f3f2f');
    rect(g, x - 6, 71, 191, 6, '#8a6b47');
  }

  function person(g, who) {
    const palette = {
      scholar:['#637e72','#334d47','#b3ad8e','#24342c'],
      collector:['#656e82','#323b51','#c0bda7','#494131'],
      merchant:['#9a5140','#512c29','#d7a65f','#472725'],
      supplier:['#877353','#423d33','#cebc8e','#272d22'],
      trader:['#596b76','#2e4551','#aeb49a','#2b323c']
    };
    if (!palette[who]) return;
    const [light,dark,trim,hair] = palette[who];
    g.save();
    g.translate(who === 'merchant' ? 430 : 390, 0);
    path(g, p => {
      p.moveTo(-112, 372); p.quadraticCurveTo(-102, 268, -86, 231);
      p.quadraticCurveTo(-72, 202, -29, 192); p.lineTo(33, 191);
      p.quadraticCurveTo(88, 202, 102, 241); p.lineTo(115, 372); p.closePath();
    }, gradient(g, -100, 196, 90, 315, [dark,light,dark]), '#21342b', 3);
    path(g, p => { p.moveTo(-77, 230); p.quadraticCurveTo(-56, 264, -63, 348); p.moveTo(71, 228); p.quadraticCurveTo(53, 280, 66, 351); }, null, '#141e1b58', 5);
    path(g, p => { p.moveTo(-42, 201);p.lineTo(2,235);p.lineTo(39,201);p.lineTo(58,212);p.lineTo(-5,296);p.lineTo(-20,281);p.lineTo(-7,248);p.lineTo(-57,213);p.closePath(); }, trim, '#263c33', 2);
    path(g, p => { p.moveTo(-103, 336);p.quadraticCurveTo(-39, 319, -7, 348);p.quadraticCurveTo(44, 323, 101, 338); }, null, '#b9ac7e3c', 5);
    rect(g,-17,171,34,34,'#b68666');
    oval(g, -39, 143, 9, 14,'#af7d5c'); oval(g, 39, 143, 9, 14,'#af7d5c');
    path(g, p => {
      p.moveTo(-40, 116); p.quadraticCurveTo(-33, 91, 3, 92);
      p.quadraticCurveTo(44, 92, 40, 126); p.quadraticCurveTo(46, 176, 14, 194);
      p.quadraticCurveTo(-17, 206, -36, 165); p.closePath();
    },gradient(g,-40,120,40,166,['#97674d','#e0b58a','#be8a66']),'#745640',2);
    if (who === 'scholar' || who === 'merchant' || who === 'trader') {
      shape(g,[[-52,123],[-45,89],[-26,75],[36,79],[52,102],[52,122],[24,113],[-24,114]],hair,'#685d45',2);
      oval(g,0,120,54,8,hair,'#817150');
      if (who === 'merchant') oval(g,0,115,7,8,'#cca56a','#6d4028',2);
    } else {
      path(g,p=>{p.moveTo(-42,131);p.quadraticCurveTo(-52,83,-11,82);p.quadraticCurveTo(39,75,42,123);p.quadraticCurveTo(20,112,15,102);p.quadraticCurveTo(-8,116,-42,131);},hair);
    }
    for (const x of [-18,18]) {
      path(g,p=>{p.moveTo(x-9,138);p.quadraticCurveTo(x,134,x+8,138);},null,'#624b3a',3);
      oval(g,x,145,4,2.6,'#34291f');
    }
    path(g,p=>{p.moveTo(2,145);p.lineTo(-2,160);p.lineTo(5,161);p.moveTo(-9,174);p.quadraticCurveTo(1,178,11,173);},null,'#835643',2);
    if (who === 'collector') {
      oval(g,-18,145,13,9,'#0000','#4c5248',2); oval(g,18,145,13,9,'#0000','#4c5248',2);
      rect(g,-5,143,10,2,'#4c5248');
    }
    if (who === 'merchant') path(g,p=>{p.moveTo(-13,170);p.quadraticCurveTo(-1,161,13,170);p.quadraticCurveTo(5,176,0,171);p.quadraticCurveTo(-6,176,-13,170);},'#553a2d');
    g.restore();
  }

  function ware(g, x, y, scale, type, dust = 0, flipped = false) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    oval(g, 0, 43, 86, 12, '#100f0b80');
    if (type === 'mirror') {
      oval(g, 0, 34, 82, 23, gradient(g,-80,0,80,60,['#594734','#be9457','#4f604f']), '#b89867', 3);
      oval(g, 0, 28, 71, 18, '#455e50', '#e0ba78', 2);
      oval(g, 0, 28, 48, 13, '#9b9670', '#84865d', 2);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        oval(g, Math.cos(a) * 57, 28 + Math.sin(a) * 15, 3, 1.8, '#d1b57c');
      }
      oval(g, 0, 27, 8, 4, '#536856', '#dfba80');
    } else if (type === 'glass') {
      for (const offset of [-31,31]) {
        path(g,p=>{p.moveTo(offset-24,-25);p.lineTo(offset-17,29);p.quadraticCurveTo(offset,48,offset+17,29);p.lineTo(offset+24,-25);p.closePath();},
          gradient(g,offset-22,0,offset+24,0,['#b0d7bd80','#e5ffe32a','#a0d2bc80']), '#bcdecd', 2);
        oval(g,offset,-25,24,8,'#c3dfd025','#d2eadd',2);
        oval(g,offset,29,17,5,'#c6e4cf40','#bbd9c5',1);
      }
    } else {
      const tri = type === 'tricolor';
      const fake = type === 'replica';
      const edge = fake ? '#9a9b90' : '#d7d0a4';
      const body = gradient(g,-83,-9,87,28,tri ? ['#584431','#a88749','#a0a368','#80432a'] :
        fake ? ['#4b5656','#a0a69b','#677973'] : ['#385847','#829b75','#b0bb8a','#536b55']);
      if (flipped) {
        oval(g, 0, 11, 82, 31, body, edge, 2);
        oval(g, 0, 2, 35, 20, '#899370', '#c3b984', 4);
        oval(g, 0, 2, 26, 13, '#b7ad81', '#6a765b', 1.5);
        g.fillStyle = '#704834';g.font = '700 16px serif';g.textAlign = 'center';
        g.fillText(fake ? '仿' : tri ? '彩' : '盈', 0, 8);
      } else {
        oval(g,0,35,41,12,'#67684d',edge,2);
        path(g,p=>{p.moveTo(-85,-6);p.bezierCurveTo(-69,66,63,62,85,-6);p.closePath();},body,edge,2);
        oval(g,0,-8,86,27,gradient(g,0,-36,0,17,[edge,'#879b77','#3e5b49','#a7ab79']),edge,3);
        oval(g,0,-8,73,20,'#ffffff08','#b4b58c80',1.2);
        path(g,p=>{p.moveTo(-66,12);p.quadraticCurveTo(0,41,66,12);},null,'#e5deb080',2);
      }
      g.globalAlpha = dust;
      for (let i = 0; i < 65; i++) {
        const a = i * 2.39996;
        const radius = Math.sqrt(i / 65);
        oval(g, Math.sin(a) * radius * 66, 5 + Math.cos(a) * radius * 29,
          2 + i % 9, 1 + i % 5, i % 3 ? '#817052' : '#513e2f');
      }
    }
    g.restore();
  }

  function room(canvas, era, character, item, dust) {
    const g = canvas.getContext('2d');
    const modern = era === 'modern';
    rect(g,0,0,840,525,gradient(g,50,30,700,456,['#222e24','#53442e','#202e26']));
    for (let i = 0; i < 14; i++) rect(g,i * 64,20,2,361,'#9c7d5236');
    doorway(g,era);
    shelving(g,21,modern); shelving(g,640,modern);
    if (!modern) { lantern(g,202,81,1.32); lantern(g,641,73,1.24); }
    const light = g.createRadialGradient(420,165,50,420,165,435);
    light.addColorStop(0,'#ffe3a62d'); light.addColorStop(1,'#08151158');
    rect(g,0,0,840,420,light);
    rect(g,0,0,840,25,'#23291e');
    rect(g,0,24,840,4,'#81704b');
    person(g,character);
    shape(g,[[0,341],[840,341],[840,525],[0,525]],gradient(g,0,341,0,520,['#6f4c33','#9a6b46','#413225']));
    rect(g,0,342,840,3,'#bd8f60');
    for (let i = 0; i < 68; i++) {
      const y = 352 + i * 17 % 110;
      const x = (i * 113 % 1020) - 110;
      path(g,p=>{p.moveTo(x,y);p.quadraticCurveTo(x+67,y-4,x+154+i%60,y+2);},null,i % 3 ? '#4b32294e' : '#d2a3734d');
    }
    const center = character ? 549 : 420;
    oval(g,center,400,108,31,'#32281f9f');
    oval(g,center,396,100,27,gradient(g,center-97,386,center+103,401,['#324336','#657450','#314435']),'#a5925c',2);
    oval(g,center,396,93,22,'#0000','#b69a633f');
    if (item) ware(g,center,376,1.04,item,dust);
    const bottom = gradient(g,0,420,0,525,['#11171000','#131c16e0']);
    rect(g,0,420,840,105,bottom);
  }

  function inspect(canvas, type, clean, tool, flipped) {
    const g = canvas.getContext('2d');
    rect(g,0,0,580,360,gradient(g,0,0,580,360,['#334739','#152720','#324537']));
    for (const radius of [109,125,137]) oval(g,290,168,radius,radius,'#0000','#c6ae6a42',1);
    for (let i = 0; i < 24; i++) {
      const angle = i / 24 * Math.PI * 2;
      oval(g,290+Math.cos(angle)*131,168+Math.sin(angle)*131,2,2,'#d9bb7680');
    }
    ware(g,290,168,tool === 'lens' ? 2.63 : 1.95,type,1-clean/100,flipped);
  }
  function icon(canvas,type) {
    const g = canvas.getContext('2d');
    g.clearRect(0,0,canvas.width,canvas.height);
    if (type==='tricolor') {
      oval(g,80,77,33,5,'#211b12aa');
      path(g,p=>{
        p.moveTo(66,10);p.quadraticCurveTo(70,26,57,35);p.bezierCurveTo(35,56,48,76,79,76);
        p.bezierCurveTo(112,76,125,53,101,34);p.quadraticCurveTo(90,25,94,10);p.closePath();
      },gradient(g,48,12,109,70,['#f0c273','#9b6f45','#c4ad69','#67846a','#ad6441']),'#e4b980',2);
      oval(g,80,11,16,5,'#63553e','#eed19a',2);
      path(g,p=>{p.moveTo(52,48);p.quadraticCurveTo(68,60,80,42);p.quadraticCurveTo(90,31,108,47);},null,'#f4d4a484',3);
      return;
    }
    if (type==='mirror') {
      oval(g,80,78,27,5,'#211b12aa');
      rect(g,76,55,8,21,'#c0a372');
      oval(g,80,34,23,25,gradient(g,64,6,96,59,['#e1e8ce','#8aa89f','#d8d8ad']),'#efc789',3);
      path(g,p=>{p.moveTo(66,43);p.lineTo(89,18);},null,'#eaf6df91',3);
      return;
    }
    ware(g,80,36,.79,type,0);
  }

  return { room, inspect, icon };
})();
