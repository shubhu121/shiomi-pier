import * as THREE from 'three';
import { canvasTexture } from './surfaces.js';
import { random } from './geometry.js';

const font = '"Yu Gothic", "Hiragino Kaku Gothic ProN", Meiryo, "Microsoft YaHei", Arial, sans-serif';
function type(g, value, x, y, size, color, weight = 600, align = 'left') {
  g.font = weight + ' ' + size + 'px ' + font;
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(value, x, y);
}
function wear(g, w, h, strength, seed = 14) {
  const r = random(seed);
  for (let i = 0; i < w * h / 44; i++) {
    g.fillStyle = 'rgba(40,34,28,' + (r() * strength) + ')';
    g.fillRect(r() * w, r() * h, r() * 1.5 + 1, r() * 2 + 1);
  }
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(52,44,29,.17)');
  shade.addColorStop(.20, 'transparent');
  shade.addColorStop(.86, 'transparent');
  shade.addColorStop(1, 'rgba(49,44,32,.18)');
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
}
function printed(w, h, draw, illuminated = false) {
  const map = canvasTexture(w, h, draw);
  return illuminated ? new THREE.MeshBasicMaterial({ map, color: 0xdadcd2 }) :
    new THREE.MeshStandardMaterial({ map, roughness: .57, metalness: .04 });
}

function route(stage) {
  return canvasTexture(1024, 188, (g, w, h) => {
    const ink = '#232d2d', verdant = stage === 2 ? '#305660' : '#35636b';
    g.fillStyle = '#dadbd0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = verdant;
    g.fillRect(0, 0, w, 38);
    type(g, stage === 2 ? '湾 07     終 点     FERRY CONNECTION' : '湾 07     湾岸連絡線     HARBOUR SERVICE',
      18, 28, 23, '#e9e9db');
    g.strokeStyle = '#334636';
    g.lineWidth = 4;
    g.strokeRect(15, 53, 83, 99);
    type(g, '湾', 56, 83, 25, ink, 650, 'center');
    type(g, '07', 56, 137, 52, ink, 700, 'center');
    type(g, ['次は','まもなく','終点'][stage], 116, 70, 21, ink);
    type(g, '潮見ふ頭', 113, 127, 49, ink, 750);
    type(g, ['Next: Shiomi Pier','Arriving: Shiomi Pier','Shiomi Pier'][stage], 117, 162, 23, ink);
    g.strokeStyle = '#557445';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(447, 105);
    g.lineTo(984, 105);
    g.stroke();
    ['東陽町', '運河通り', '潮見橋', '潮見ふ頭'].forEach((s, i) => {
      const x = 484 + i * 148, active = i === (stage === 2 ? 3 : 2);
      type(g, s, x, 82, 23, active ? '#8c3430' : ink, 650, 'center');
      g.fillStyle = active ? '#8c3530' : '#d8dacb';
      g.strokeStyle = active ? '#6f2925' : '#516849';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, 105, active ? 11 : 7, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      type(g, '0' + (4 - i), x, 150, 19, '#536151', 600, 'center');
    });
    wear(g, w, h, .13);
  });
}

function advert(night) {
  return printed(768, 224, (g, w, h) => {
    g.fillStyle = night ? '#d7c9b6' : '#c6d0bc';
    g.fillRect(0, 0, w, h);
    const r = random(night ? 612 : 147);
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, night ? '#263c57' : '#607b75');
    sky.addColorStop(.69, night ? '#ad8093' : '#aab4a0');
    sky.addColorStop(1, '#ded3b5');
    g.fillStyle = sky;
    g.fillRect(0, 0, 340, h);
    g.fillStyle = night ? '#d6beb7' : '#d5c08f';
    g.beginPath(); g.arc(236, 62, 29, 0, Math.PI * 2); g.fill();
    for (let layer = 0; layer < 3; layer++) {
      g.fillStyle = ['#798895', '#526572', '#344a51'][layer];
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= 340; x += 10) {
        g.lineTo(x, 116 + layer * 30 + 14 * Math.sin(x / 60 + layer * 1.7) + r() * 10);
      }
      g.lineTo(340, h); g.fill();
    }
    for (let i = 0; i < 65; i++) {
      const x = r() * 330, y = 183 + r() * 42;
      g.fillStyle = '#293c43'; g.fillRect(x, y, 5 + r() * 11, 30);
      g.fillStyle = '#c4ad83'; g.fillRect(x + 2, y + 3, 2, 3);
    }
    type(g, night ? '海の向こうへ' : '朝市のたより', 362, 99, 48, '#443b37', 700);
    type(g, night ? '潮見ふ頭から、朝の船旅' : '運河通り・魚河岸の朝市', 366, 141, 25, '#615950');
    type(g, night ? 'SHIOMI  /  FIRST SAILING' : 'CANAL STREET MORNING MARKET', 369, 192, 15, '#63695c');
    wear(g, w, h, .23);
  });
}

export function makeLettering() {
  const screens = [route(0), route(1), route(2)];
  const destination = new THREE.MeshBasicMaterial({ map: screens[0], color: 0xcecfc2 });
  const station = printed(768, 428, (g, w, h) => {
    g.fillStyle = '#d4cdb4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#365246'; g.fillRect(0, 300, w, 57);
    type(g, '湾岸交通     港湾連絡線', 31, 48, 26, '#4f5246', 700);
    type(g, 'しおみふとう', w / 2, 99, 28, '#413e32', 600, 'center');
    type(g, '潮見ふ頭', w / 2, 217, 105, '#332f28', 750, 'center');
    type(g, 'SHIOMI PIER', w / 2, 275, 43, '#3e3b30', 650, 'center');
    type(g, '連絡船   Ferry landing', 24, 339, 24, '#d9d6bc');
    type(g, '第２桟橋   BERTH 2', 746, 339, 22, '#dfd9c6', 600, 'right');
    type(g, '湾 07      潮見橋・東陽町方面', 22, 399, 24, '#4b4b3f');
    const r = random(108);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = 'rgba(83,54,30,' + (r() * .22) + ')';
      g.fillRect(r() * w, r() * 20, 1 + r() * 3, r() ** 2 * h * .8);
    }
    wear(g, w, h, .35);
  });
  const map = printed(512, 272, (g, w, h) => {
    g.fillStyle = '#d2d3bd'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#374e40'; g.fillRect(0, 0, w, 35);
    type(g, '湾岸交通   運行路線図   ROUTE MAP', 14, 26, 18, '#eee9d4');
    const r = random(324);
    for (let line = 0; line < 5; line++) {
      const c = ['#789271','#a39166','#a77b71','#829ca3','#a1a183'][line];
      let y = 58 + line * 40;
      g.beginPath(); g.moveTo(19,y);
      for (let x = 25; x < 510; x += 31) {
        g.lineTo(x, y); y += (Math.floor(r() * 3) - 1) * 14;
        g.lineTo(x + 14,y);
      }
      g.strokeStyle = c; g.lineWidth = 3; g.stroke();
    }
    for (let i = 0; i < 63; i++) {
      const x = 17 + r() * 467, y = 49 + r() * 201;
      type(g, ['東口','神田','通り','本町'][i % 4], x, y, 9, '#4e554c');
    }
    wear(g, w, h, .18);
  });
  const caution = printed(384, 80, (g, w, h) => {
    g.fillStyle = '#c7bd88'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#716a4c'; g.fillRect(4, 4, 5, h-8);
    type(g, 'ドアにご注意', 23, 37, 28, '#3e4035');
    type(g, 'CAUTION    KEEP DOOR CLEAR', 24, 65, 15, '#555448');
  });
  const fleet = printed(384, 95, (g, w, h) => {
    g.fillStyle = '#263432'; g.fillRect(0, 0, w, h);
    type(g, '湾岸交通   S–206', 16, 61, 40, '#d6d7c6');
    type(g, 'BAYSIDE TRANSIT   ·   SHIOMI DEPOT', 18, 84, 13, '#b8c0ab');
  });
  const headsign = printed(768, 136, (g, w, h) => {
    g.fillStyle = '#151a14'; g.fillRect(0, 0, w, h);
    type(g, '湾07   潮見ふ頭', 20, 81, 68, '#ffae4d', 750);
    type(g, 'SHIOMI PIER   /   FERRY CONNECTION', 23, 117, 24, '#d49349');
    g.fillStyle = 'rgba(20,23,16,.48)';
    for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 1, h);
    for (let y = 1; y < h; y += 5) g.fillRect(0, y, w, 1);
  }, true);
  const boat=printed(640,80,(g,w,h)=>{
    g.fillStyle='#cdc5b1';g.fillRect(0,0,w,h);
    type(g,'しおかぜ   •   SHIOKAZE',w/2,57,46,'#294450',700,'center');wear(g,w,h,.22);
  });
  const plate=printed(288,150,(g,w,h)=>{
    g.fillStyle='#254a3b';g.fillRect(0,0,w,h);g.strokeStyle='#c4cfb3';g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);
    type(g,'江 東  200',w/2,49,32,'#e2e1cc',600,'center');
    type(g,'か  05–46',w/2,116,57,'#dedfc8',700,'center');
  });
  const request=printed(512,84,(g,w,h)=>{
    g.fillStyle='#36201b';g.fillRect(0,0,w,h);type(g,'つぎ とまります',w/2,60,43,'#f7a16a',700,'center');
  },true);
  const exit=printed(384,70,(g,w,h)=>{
    g.fillStyle='#285055';g.fillRect(0,0,w,h);type(g,'降車口    EXIT',w/2,52,43,'#e3e6d6',700,'center');
  });
  const accessible=printed(128,144,(g,w,h)=>{
    g.fillStyle='#477386';g.fillRect(0,0,w,h);g.strokeStyle='#f0ecda';g.lineWidth=6;
    g.beginPath();g.arc(53,81,26,0,Math.PI*1.70);g.stroke();
    g.beginPath();g.moveTo(51,47);g.lineTo(57,72);g.lineTo(83,72);g.lineTo(96,94);g.stroke();
    g.fillStyle='#f0ecda';g.beginPath();g.arc(50,34,9,0,Math.PI*2);g.fill();
    type(g,'優先席',64,129,21,'#eeebda',600,'center');
  });
  const stopFlag=printed(320,320,(g,w,h)=>{
    g.fillStyle='#a34e3d';g.fillRect(0,0,w,h);
    g.fillStyle='#e2e0c9';g.beginPath();g.arc(160,160,147,0,Math.PI*2);g.fill();
    type(g,'湾岸バス',160,92,43,'#854338',700,'center');
    g.fillStyle='#365858';g.fillRect(12,115,296,79);
    type(g,'潮見ふ頭',160,171,49,'#eae6ca',700,'center');
    type(g,'湾07',160,243,39,'#324f4e',700,'center');
    type(g,'SHIOMI PIER',160,268,17,'#465850',600,'center');
  });
  const timetable=printed(216,330,(g,w,h)=>{
    g.fillStyle='#d3d0b8';g.fillRect(0,0,w,h);g.fillStyle='#365b62';g.fillRect(0,0,w,48);
    type(g,'時 刻 表',108,35,27,'#f3efda',700,'center');
    type(g,'平日     WEEKDAYS',10,75,16,'#324a4c');
    for(let row=0;row<11;row++){
      const y=85+row*21;
      g.fillStyle=row%2?'#c6c8b5':'#e0dcc5';g.fillRect(5,y,206,21);
      type(g,String(row+5).padStart(2,'0'),12,y+16,15,'#325456');
      type(g,row===0?'46':row<4?'06   26   46':'10   40',51,y+16,14,'#44483e');
    }
  });
  let current = 0;
  return { destination, station, map, caution, fleet, headsign, boat, plate, request, exit, accessible, stopFlag, timetable, ads: [advert(true), advert(false)],
    setStage(stage) {
      if (stage !== current) { destination.map = screens[stage]; current = stage; }
    }
  };
}
