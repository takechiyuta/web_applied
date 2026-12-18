
// ============================================================
// WORLD MAP : 霊峰への巡礼
// 5ステージ・ダークファンタジー高精細マップ
// ============================================================

const MAP_WORLD_HEIGHT = 920;

const STAGES = Array.of(
  { id: 0, name: "STAGE 1 : 霧深き麓の古森",       x: 210, y: 815, goal: 5,  chasers: 0, bars: 0, isBoss: false },
  { id: 1, name: "STAGE 2 : 山腹のゴシック廃墟",   x: 430, y: 655, goal: 8,  chasers: 1, bars: 1, isBoss: false },
  { id: 2, name: "STAGE 3 : 白亜のゴシック大聖堂", x: 205, y: 495, goal: 10, chasers: 1, bars: 1, isBoss: false },
  { id: 3, name: "STAGE 4 : 霊峰中腹の魔導巨塔",   x: 425, y: 330, goal: 14, chasers: 2, bars: 2, isBoss: false },
  { id: 4, name: "STAGE 5 : 山頂の天上門・創造神戦", x: 320, y: 145, goal: 1, chasers: 0, bars: 0, isBoss: true }
);

const SAVE_STORAGE_KEY = "hopbird_save_slots_v1";
const SAVE_SLOT_COUNT = 3;

let activeSaveSlot = 0;
let unlockedStage = 0;
let selectedStage = 0;
let mapInputWait = 0;
let mapTime = 0;

let mapBirdX = STAGES.at(0).x;
let mapBirdY = STAGES.at(0).y;
let mapCameraY = MAP_WORLD_HEIGHT - GAME_HEIGHT;

// ============================================================
// セーブ・ステージ管理
// ============================================================

function calcTargetCameraY(focusY) {
  const maxCamY = MAP_WORLD_HEIGHT - GAME_HEIGHT;
  return Math.max(0, Math.min(maxCamY, focusY - GAME_HEIGHT * 0.54));
}

function loadAllSaveSlots() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return Array.of(null, null, null);

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return Array.of(null, null, null);

    return Array.of(
      parsed.at(0) || null,
      parsed.at(1) || null,
      parsed.at(2) || null
    );
  } catch (e) {
    return Array.of(null, null, null);
  }
}

function writeSaveSlot(slotIdx) {
  if (slotIdx < 0 || slotIdx >= SAVE_SLOT_COUNT) return;

  const slots = loadAllSaveSlots();
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");

  const dateStr =
    now.getFullYear() + "/" +
    pad(now.getMonth() + 1) + "/" +
    pad(now.getDate()) + " " +
    pad(now.getHours()) + ":" +
    pad(now.getMinutes());

  slots[slotIdx] = {
    unlockedStage: unlockedStage,
    hasCrown: hasCrown,
    updatedAt: dateStr
  };

  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(slots));
}

function deleteAllSaveSlots() {
  localStorage.removeItem(SAVE_STORAGE_KEY);
  hasCrown = false;
  unlockedStage = 0;
  selectedStage = 0;
}

function startNewGameInSlot(slotIdx) {
  activeSaveSlot = slotIdx;
  unlockedStage = 0;
  selectedStage = 0;
  hasCrown = false;

  mapBirdX = STAGES.at(0).x;
  mapBirdY = STAGES.at(0).y;
  mapCameraY = calcTargetCameraY(mapBirdY);
  mapInputWait = 0.25;

  writeSaveSlot(slotIdx);
}

function loadGameFromSlot(slotIdx) {
  const slots = loadAllSaveSlots();
  const data = slots.at(slotIdx);

  if (!data) return false;

  activeSaveSlot = slotIdx;
  unlockedStage = Math.max(
    0,
    Math.min(STAGES.length - 1, data.unlockedStage || 0)
  );

  selectedStage = unlockedStage;
  hasCrown = Boolean(data.hasCrown);

  mapBirdX = STAGES.at(selectedStage).x;
  mapBirdY = STAGES.at(selectedStage).y;
  mapCameraY = calcTargetCameraY(mapBirdY);
  mapInputWait = 0.25;

  return true;
}

function resetMap() {
  unlockedStage = 0;
  selectedStage = 0;

  mapBirdX = STAGES.at(0).x;
  mapBirdY = STAGES.at(0).y;
  mapCameraY = calcTargetCameraY(mapBirdY);
  mapInputWait = 0.25;
}

function setupStageData(stageIndex) {
  const s = STAGES.at(stageIndex);

  if (stageIndex === STAGES.length - 1) {
    enemies = Array.of();
    spawnTimer = 0;
  }

  bars = Array.of();

  if (s.bars >= 1) {
    bars.push(createBar(320, 190, 1.5));
  }

  if (s.bars >= 2) {
    bars.push(createBar(175, 160, -1.7));
    bars.push(createBar(465, 160, 1.7));
  }

  chasers = Array.of();

  if (s.chasers >= 1) {
    chasers.push(createChaser(560, 180));
  }

  if (s.chasers >= 2) {
    chasers.push(createChaser(80, 140));
  }

  resetMidBoss();
  resetBoss();

  if (s.isBoss) {
    spawnBoss();
  }
}

function updateMap(dt) {
  mapTime += dt;

  if (mapInputWait > 0) {
    mapInputWait = Math.max(0, mapInputWait - dt);
  }

  const target = STAGES.at(selectedStage);

  mapBirdX += (target.x - mapBirdX) * 9 * dt;
  mapBirdY += (target.y - mapBirdY) * 9 * dt;

  const targetCamY = calcTargetCameraY(mapBirdY);
  mapCameraY += (targetCamY - mapCameraY) * 7.5 * dt;
}

// ============================================================
// 入力処理
// ============================================================

document.addEventListener("keydown", e => {
  if (gameState !== "map" || mapInputWait > 0) return;

  if (typeof fadeMode !== "undefined" && fadeMode === "out") return;

  if (
    e.code === "ArrowUp" ||
    e.code === "KeyW" ||
    e.code === "ArrowRight" ||
    e.code === "KeyD"
  ) {
    selectedStage = Math.min(unlockedStage, selectedStage + 1);
  }

  if (
    e.code === "ArrowDown" ||
    e.code === "KeyS" ||
    e.code === "ArrowLeft" ||
    e.code === "KeyA"
  ) {
    selectedStage = Math.max(0, selectedStage - 1);
  }

  if (e.code === "Enter") {
    enterSelectedStage();
  }

  if (e.code === "Escape" || e.code === "KeyT") {
    if (typeof returnToTitle === "function") {
      returnToTitle(false);
    }
  }
});

canvas.addEventListener("pointerdown", () => {
  if (gameState !== "map" || mapInputWait > 0) return;

  if (typeof fadeMode !== "undefined" && fadeMode === "out") return;

  if (mouse.y < 40 || mouse.y > 315) return;

  const worldMouseY = mouse.y + mapCameraY;

  for (let i = 0; i <= unlockedStage; i++) {
    const s = STAGES.at(i);
    const dist = Math.hypot(
      mouse.x - s.x,
      worldMouseY - s.y
    );

    if (dist <= 28) {
      if (selectedStage === i) {
        enterSelectedStage();
      } else {
        selectedStage = i;
      }
      return;
    }
  }
});

function enterSelectedStage() {
  if (typeof initAudio === "function") {
    initAudio();
  }

  if (typeof startLoadingTransition === "function") {
    startLoadingTransition("play");
  } else {
    resetGame();
    setupStageData(selectedStage);
    gameState = "play";
  }
}

// ============================================================
// 描画用共通関数
// ============================================================

function mapPath(points, fill, stroke, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);

  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }

  ctx.closePath();

  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }

  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function mapGlow(x, y, radius, color, alpha = 1) {
  ctx.save();

  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");

  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function mapRock(x, y, w, h, color) {
  ctx.save();

  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(5,8,12,0.7)";
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x - w * 0.65, y - h * 0.65);
  ctx.lineTo(x - w * 0.15, y - h);
  ctx.lineTo(x + w * 0.7, y - h * 0.55);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w * 0.55, y + h * 0.35);
  ctx.lineTo(x - w * 0.65, y + h * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(220,230,230,0.18)";
  ctx.beginPath();
  ctx.moveTo(x - w * 0.55, y - h * 0.48);
  ctx.lineTo(x - w * 0.1, y - h * 0.78);
  ctx.lineTo(x + w * 0.4, y - h * 0.35);
  ctx.stroke();

  ctx.restore();
}

function mapPineTree(x, y, s, color = "#10251f") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // 幹
  ctx.fillStyle = "#241c17";
  ctx.fillRect(-4, -3, 8, 24);

  // 根
  ctx.strokeStyle = "#30241c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(-12, 20);
  ctx.moveTo(0, 12);
  ctx.lineTo(13, 19);
  ctx.stroke();

  // 枝葉
  const layers = [
    { y: -66, w: 9, h: 27 },
    { y: -49, w: 15, h: 29 },
    { y: -30, w: 22, h: 31 },
    { y: -10, w: 29, h: 29 }
  ];

  for (let i = 0; i < layers.length; i++) {
    const a = layers[i];

    ctx.fillStyle = i % 2 === 0 ? color : "#18372b";
    ctx.beginPath();
    ctx.moveTo(0, a.y);
    ctx.lineTo(a.w, a.y + a.h);
    ctx.lineTo(a.w * 0.55, a.y + a.h - 3);
    ctx.lineTo(-a.w, a.y + a.h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(110,145,117,0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore();
}

function mapDeadTree(x, y, s, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * flip, s);

  ctx.strokeStyle = "#211a16";
  ctx.lineCap = "round";

  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.bezierCurveTo(-12, -5, 8, -25, -4, -58);
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-1, -26);
  ctx.quadraticCurveTo(-29, -42, -35, -67);
  ctx.moveTo(-8, -41);
  ctx.quadraticCurveTo(-27, -47, -47, -45);
  ctx.moveTo(-2, -42);
  ctx.quadraticCurveTo(20, -52, 28, -78);
  ctx.moveTo(1, -13);
  ctx.quadraticCurveTo(24, -29, 43, -27);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.strokeStyle = "#69513b";
  ctx.beginPath();
  ctx.moveTo(-2, 10);
  ctx.lineTo(-5, -25);
  ctx.lineTo(-4, -55);
  ctx.stroke();

  ctx.restore();
}

function mapMistyLayer(y, color, alpha, height) {
  ctx.save();

  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;

  for (let i = 0; i < 9; i++) {
    const x = ((i * 91 + 30) % 720) - 40;
    const yy = y + Math.sin(i * 2.3) * 12;

    ctx.beginPath();
    ctx.ellipse(
      x,
      yy,
      50 + (i % 3) * 25,
      height,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

function mapCrack(x, y, length, direction = 1) {
  ctx.save();

  ctx.strokeStyle = "rgba(5,8,12,0.8)";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 5 * direction, y + length * 0.28);
  ctx.lineTo(x - 2 * direction, y + length * 0.55);
  ctx.lineTo(x + 8 * direction, y + length);
  ctx.stroke();

  ctx.strokeStyle = "rgba(190,190,180,0.16)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x + 2, y);
  ctx.lineTo(x + 7 * direction, y + length * 0.28);
  ctx.stroke();

  ctx.restore();
}

// ============================================================
// STAGE 1 : 霧深き麓の古森
// ============================================================

function drawForestLandscape() {
  ctx.save();

  // 森の地面
  const ground = ctx.createLinearGradient(0, 760, 0, 920);
  ground.addColorStop(0, "#263b34");
  ground.addColorStop(0.45, "#142820");
  ground.addColorStop(1, "#091711");

  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, 785);
  ctx.quadraticCurveTo(130, 755, 250, 795);
  ctx.quadraticCurveTo(420, 750, 640, 790);
  ctx.lineTo(640, 920);
  ctx.lineTo(0, 920);
  ctx.closePath();
  ctx.fill();

  // 遠景の山
  mapPath(
    [[0,800],[0,720],[80,650],[125,700],[210,600],[290,685],
     [390,570],[490,680],[570,620],[640,710],[640,850]],
    "#243b3c"
  );

  mapPath(
    [[0,790],[55,700],[105,735],[185,640],[250,730],
     [350,650],[435,730],[530,660],[640,750],[640,870]],
    "#1b3030"
  );

  // 遠くの針葉樹
  for (let i = 0; i < 19; i++) {
    const x = 15 + i * 34;
    const y = 790 + Math.sin(i * 1.7) * 25;
    mapPineTree(x, y, 0.65 + (i % 3) * 0.13, "#18352c");
  }

  // 巨大な古木
  mapDeadTree(86, 794, 2.25, 1);
  mapDeadTree(560, 800, 1.55, -1);

  // 手前の巨大針葉樹
  mapPineTree(15, 864, 1.85, "#0b1d18");
  mapPineTree(615, 870, 1.95, "#0a1b17");
  mapPineTree(130, 875, 1.15, "#142b20");
  mapPineTree(510, 880, 1.2, "#142b20");

  // 苔むした岩
  mapRock(52, 868, 28, 16, "#263b35");
  mapRock(170, 890, 32, 18, "#34433a");
  mapRock(285, 870, 23, 15, "#293a33");
  mapRock(430, 885, 36, 19, "#263b34");
  mapRock(575, 865, 28, 16, "#344139");

  // 倒木
  ctx.strokeStyle = "#30231a";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(170, 860);
  ctx.quadraticCurveTo(220, 838, 300, 875);
  ctx.stroke();

  ctx.strokeStyle = "#806047";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(180, 855);
  ctx.quadraticCurveTo(230, 840, 290, 869);
  ctx.stroke();

  // 倒木の枝
  ctx.strokeStyle = "#30231a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(230, 850);
  ctx.lineTo(214, 824);
  ctx.lineTo(194, 816);
  ctx.moveTo(252, 857);
  ctx.lineTo(273, 834);
  ctx.stroke();

  // キノコ
  for (const m of [
    [110, 875], [325, 884], [475, 865], [550, 892]
  ]) {
    mapGlow(m[0], m[1], 18, "rgba(151,90,220,0.6)", 0.6);

    ctx.fillStyle = "#d2c7d9";
    ctx.fillRect(m[0] - 1, m[1] - 1, 3, 10);

    ctx.fillStyle = "#9472c3";
    ctx.beginPath();
    ctx.ellipse(m[0], m[1] - 2, 7, 4, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d8c4f4";
    ctx.fillRect(m[0] - 2, m[1] - 5, 2, 2);
  }

  // シダ植物
  ctx.strokeStyle = "#4b7050";
  ctx.lineWidth = 2;

  for (let i = 0; i < 18; i++) {
    const x = 20 + i * 35;
    const y = 900 - (i % 3) * 8;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 8, y - 15, x - 12, y - 20);
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 8, y - 15, x + 12, y - 20);
    ctx.stroke();
  }

  // 霧
  mapMistyLayer(815, "#a6b7b4", 0.12, 14);
  mapMistyLayer(850, "#bac8c5", 0.09, 18);

  // 光芒
  ctx.save();
  ctx.globalAlpha = 0.11;
  ctx.fillStyle = "#d6e5d4";

  for (let i = 0; i < 4; i++) {
    const x = 210 + i * 75;
    ctx.beginPath();
    ctx.moveTo(x, 710);
    ctx.lineTo(x + 18, 710);
    ctx.lineTo(x + 90, 850);
    ctx.lineTo(x + 48, 850);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  ctx.restore();
}

// ============================================================
// STAGE 2 : 山腹のゴシック廃墟
// ============================================================

function drawRuinTower(x, base, w, h, broken = false) {
  ctx.save();

  const top = base - h;

  const wall = ctx.createLinearGradient(x, top, x + w, base);
  wall.addColorStop(0, "#50505a");
  wall.addColorStop(0.45, "#292a34");
  wall.addColorStop(1, "#11141d");

  ctx.fillStyle = wall;
  ctx.strokeStyle = "#0b0e15";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x, top + 16);
  ctx.lineTo(x + w * 0.5, top);
  if (broken) {
    ctx.lineTo(x + w * 0.7, top + 12);
    ctx.lineTo(x + w * 0.85, top + 5);
    ctx.lineTo(x + w, top + 28);
  } else {
    ctx.lineTo(x + w, top + 16);
  }
  ctx.lineTo(x + w, base);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 石積み
  ctx.strokeStyle = "rgba(180,180,190,0.12)";
  ctx.lineWidth = 1;

  for (let y = top + 22; y < base; y += 13) {
    ctx.beginPath();
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + w - 2, y);
    ctx.stroke();
  }

  // 窓
  for (let y = top + 28; y < base - 16; y += 26) {
    const wx = x + w * 0.5 - 4;

    ctx.fillStyle = "#090b12";
    ctx.fillRect(wx, y, 8, 15);

    ctx.beginPath();
    ctx.arc(wx + 4, y, 4, Math.PI, 0);
    ctx.fill();

    mapGlow(wx + 4, y + 7, 12, "rgba(255,130,45,0.65)", 0.55);

    ctx.fillStyle = "rgba(255,140,65,0.7)";
    ctx.fillRect(wx + 3, y + 5, 2, 7);
  }

  // 壁の縦柱
  ctx.fillStyle = "#55515a";
  ctx.fillRect(x + 3, top + 20, 3, h - 20);
  ctx.fillRect(x + w - 6, top + 20, 3, h - 20);

  // 崩れた石
  if (broken) {
    mapRock(x + w + 4, base - 4, 11, 8, "#38363b");
  }

  ctx.restore();
}

function drawRuinLandscape() {
  ctx.save();

  // 黒い山腹
  const ground = ctx.createLinearGradient(0, 565, 0, 750);
  ground.addColorStop(0, "#373640");
  ground.addColorStop(0.55, "#20232d");
  ground.addColorStop(1, "#11151d");

  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, 690);
  ctx.lineTo(0, 625);
  ctx.lineTo(100, 590);
  ctx.lineTo(180, 640);
  ctx.lineTo(280, 580);
  ctx.lineTo(400, 620);
  ctx.lineTo(520, 570);
  ctx.lineTo(640, 620);
  ctx.lineTo(640, 760);
  ctx.closePath();
  ctx.fill();

  // 遠景の廃城シルエット
  for (let i = 0; i < 12; i++) {
    const x = i * 54 - 10;
    const h = 35 + (i * 29) % 65;
    mapPath(
      [[x, 675],[x, 675-h],[x+10, 675-h-20],
       [x+20, 675-h],[x+30, 675]],
      "#1a1c26"
    );
  }

  // 主城の巨大な本体
  ctx.fillStyle = "#24232c";
  ctx.strokeStyle = "#080a11";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(295, 682);
  ctx.lineTo(305, 565);
  ctx.lineTo(330, 535);
  ctx.lineTo(350, 570);
  ctx.lineTo(370, 535);
  ctx.lineTo(395, 568);
  ctx.lineTo(415, 530);
  ctx.lineTo(440, 565);
  ctx.lineTo(470, 682);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 城の中央塔
  drawRuinTower(365, 680, 55, 155, false);
  drawRuinTower(330, 674, 34, 100, true);
  drawRuinTower(425, 680, 42, 125, true);
  drawRuinTower(285, 685, 35, 82, true);
  drawRuinTower(475, 682, 32, 95, false);

  // 正面の巨大な門
  ctx.fillStyle = "#090b10";
  ctx.beginPath();
  ctx.moveTo(375, 680);
  ctx.lineTo(375, 640);
  ctx.arc(400, 640, 25, Math.PI, 0);
  ctx.lineTo(425, 680);
  ctx.closePath();
  ctx.fill();

  mapGlow(400, 655, 45, "rgba(255,110,35,0.6)", 0.5);

  ctx.fillStyle = "#b56b37";
  ctx.fillRect(397, 651, 6, 28);

  // 城へ続く石段
  ctx.strokeStyle = "#80634a";
  ctx.lineWidth = 3;

  for (let i = 0; i < 12; i++) {
    const y = 680 - i * 5;
    const w = 15 + i * 4;

    ctx.beginPath();
    ctx.moveTo(400 - w, y);
    ctx.lineTo(400 + w, y);
    ctx.stroke();
  }

  // 崩落した壁
  mapPath(
    [[315,680],[310,645],[325,632],[333,647],[345,639],
     [355,680]],
    "#4b4547",
    "#15151a",
    2
  );

  mapPath(
    [[455,682],[460,650],[477,638],[490,660],[500,680]],
    "#48434a",
    "#15151a",
    2
  );

  // 瓦礫
  for (let i = 0; i < 27; i++) {
    const x = 30 + ((i * 73) % 580);
    const y = 690 + ((i * 17) % 38);
    mapRock(x, y, 5 + (i % 5) * 2, 4 + (i % 3) * 2, "#45434a");
  }

  // 石壁の亀裂
  mapCrack(345, 610, 48);
  mapCrack(460, 630, 38);
  mapCrack(280, 660, 24);

  // 雨と霧
  mapMistyLayer(620, "#9da4ad", 0.12, 12);
  mapMistyLayer(700, "#c3c7cc", 0.08, 15);

  // 暗い雲
  ctx.fillStyle = "rgba(17,20,29,0.55)";
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(60 + i * 90, 575 + Math.sin(i) * 20, 70, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============================================================
// STAGE 3 : 白亜のゴシック大聖堂
// ============================================================

function drawCathedralSpire(cx, baseY, w, h, color = "#d5d0c3") {
  ctx.save();

  const topY = baseY - h;
  const roofH = h * 0.35;

  // 塔本体
  const wall = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  wall.addColorStop(0, "#8f9698");
  wall.addColorStop(0.35, color);
  wall.addColorStop(0.75, "#b5b7b2");
  wall.addColorStop(1, "#555f67");

  ctx.fillStyle = wall;
  ctx.fillRect(cx - w / 2, topY, w, h);

  ctx.strokeStyle = "#59616a";
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - w / 2, topY, w, h);

  // 屋根
  mapPath(
    [[cx, topY - roofH],
     [cx + w * 0.65, topY + 2],
     [cx - w * 0.65, topY + 2]],
    "#333b4a",
    "#141a24",
    1
  );

  // 屋根の明るい稜線
  ctx.strokeStyle = "rgba(230,230,220,0.55)";
  ctx.beginPath();
  ctx.moveTo(cx, topY - roofH);
  ctx.lineTo(cx - w * 0.5, topY);
  ctx.stroke();

  // 石積み
  ctx.strokeStyle = "rgba(40,45,50,0.22)";
  for (let y = topY + 8; y < baseY; y += 10) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y);
    ctx.lineTo(cx + w / 2, y);
    ctx.stroke();
  }

  // 縦長の窓
  if (w > 7) {
    const winW = Math.max(3, w * 0.25);

    ctx.fillStyle = "#1c2b3b";
    ctx.fillRect(cx - winW / 2, topY + 9, winW, Math.min(18, h * 0.3));

    ctx.beginPath();
    ctx.arc(cx, topY + 9, winW / 2, Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = "#d8cba8";
    ctx.lineWidth = 0.8;
    ctx.strokeRect(cx - winW / 2, topY + 9, winW, Math.min(18, h * 0.3));
  }

  // 十字の装飾
  ctx.strokeStyle = "#c5b991";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, topY - roofH - 5);
  ctx.lineTo(cx, topY - roofH + 3);
  ctx.moveTo(cx - 3, topY - roofH - 2);
  ctx.lineTo(cx + 3, topY - roofH - 2);
  ctx.stroke();

  ctx.restore();
}

function drawCathedralLandscape() {
  ctx.save();

  // 空
  const sky = ctx.createLinearGradient(0, 380, 0, 570);
  sky.addColorStop(0, "#9eb6c6");
  sky.addColorStop(0.5, "#637e91");
  sky.addColorStop(1, "#303e50");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 370, 640, 200);

  // 遠くの雪山
  mapPath(
    [[0,535],[0,450],[70,390],[115,450],[175,370],
     [240,445],[310,380],[385,455],[465,375],
     [540,440],[600,395],[640,440],[640,560]],
    "#536a7b"
  );

  mapPath(
    [[0,455],[70,390],[115,450],[175,370],[240,445],
     [190,425],[175,390],[145,438],[115,420],[70,410]],
    "#d9e0df"
  );

  mapPath(
    [[300,430],[310,380],[385,455],[350,430],[310,397]],
    "#d4dfe0"
  );

  // 聖堂の台地
  ctx.fillStyle = "#626b70";
  ctx.beginPath();
  ctx.moveTo(60, 535);
  ctx.lineTo(120, 510);
  ctx.lineTo(520, 510);
  ctx.lineTo(590, 540);
  ctx.lineTo(590, 565);
  ctx.lineTo(60, 565);
  ctx.closePath();
  ctx.fill();

  // 後方の尖塔群
  drawCathedralSpire(105, 515, 23, 112, "#aeb6b5");
  drawCathedralSpire(155, 520, 19, 145, "#c8cbc4");
  drawCathedralSpire(260, 520, 22, 115, "#c2c8c4");
  drawCathedralSpire(480, 520, 24, 132, "#aeb7b7");
  drawCathedralSpire(530, 525, 18, 96, "#d0d0c8");

  // 本堂の身廊
  const body = ctx.createLinearGradient(170, 0, 300, 0);
  body.addColorStop(0, "#8f9b9e");
  body.addColorStop(0.3, "#e0ded3");
  body.addColorStop(0.7, "#b7b9b4");
  body.addColorStop(1, "#606d79");

  ctx.fillStyle = body;
  ctx.fillRect(165, 430, 310, 92);

  ctx.strokeStyle = "#3b4854";
  ctx.lineWidth = 2;
  ctx.strokeRect(165, 430, 310, 92);

  // 屋根
  mapPath(
    [[150,435],[205,400],[280,385],[355,400],[490,435]],
    "#404957",
    "#171f2b",
    2
  );

  // 正面ファサード
  ctx.fillStyle = "#d8d7cb";
  ctx.fillRect(240, 414, 160, 108);

  ctx.strokeStyle = "#59636c";
  ctx.lineWidth = 2;
  ctx.strokeRect(240, 414, 160, 108);

  // 正面の大きな三角破風
  mapPath(
    [[225,416],[320,365],[415,416]],
    "#d7d7ce",
    "#68727a",
    2
  );

  // 薔薇窓
  ctx.fillStyle = "#243c54";
  ctx.beginPath();
  ctx.arc(320, 400, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#e4d8bd";
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 2 * i / 12;

    ctx.beginPath();
    ctx.moveTo(320, 400);
    ctx.lineTo(
      320 + Math.cos(a) * 16,
      400 + Math.sin(a) * 16
    );
    ctx.stroke();
  }

  // 正面の尖頭アーチ窓
  for (const x of [260, 290, 350, 380]) {
    ctx.fillStyle = "#203a54";
    ctx.fillRect(x - 5, 440, 10, 33);

    ctx.beginPath();
    ctx.arc(x, 440, 5, Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = "#d8cda9";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 5, 440, 10, 33);
  }

  // 正門
  ctx.fillStyle = "#172536";
  ctx.fillRect(304, 475, 32, 47);

  ctx.beginPath();
  ctx.arc(320, 475, 16, Math.PI, 0);
  ctx.fill();

  // 扉の金具
  ctx.strokeStyle = "#c9b47d";
  ctx.lineWidth = 2;
  ctx.strokeRect(308, 488, 24, 30);

  // 双塔
  drawCathedralSpire(225, 510, 32, 145, "#d8d7cc");
  drawCathedralSpire(415, 510, 32, 145, "#d8d7cc");

  // 中央の巨大尖塔
  drawCathedralSpire(320, 400, 27, 180, "#e4e0d4");

  // 左右の控え塔
  drawCathedralSpire(185, 520, 18, 95, "#c0c5c1");
  drawCathedralSpire(455, 520, 18, 95, "#c0c5c1");

  // 飛梁
  ctx.strokeStyle = "#c5c7be";
  ctx.lineWidth = 7;

  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 450 + i * 18;

      ctx.beginPath();
      ctx.moveTo(320 + side * 35, y);
      ctx.quadraticCurveTo(
        320 + side * 65,
        y - 30,
        320 + side * 100,
        y + 3
      );
      ctx.stroke();
    }
  }

  // 装飾柱
  ctx.fillStyle = "#e6dfcc";

  for (let x = 245; x <= 395; x += 15) {
    ctx.fillRect(x, 415, 3, 105);
    ctx.fillRect(x - 2, 414, 7, 4);
    ctx.fillRect(x - 2, 518, 7, 4);
  }

  // 階段
  ctx.fillStyle = "#b2b6b4";
  ctx.strokeStyle = "#58616a";

  for (let i = 0; i < 9; i++) {
    const y = 520 + i * 5;
    const w = 35 + i * 9;

    ctx.fillRect(320 - w, y, w * 2, 5);
    ctx.strokeRect(320 - w, y, w * 2, 5);
  }

  // 石橋
  ctx.strokeStyle = "#aeb6b3";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(20, 555);
  ctx.quadraticCurveTo(160, 485, 320, 550);
  ctx.quadraticCurveTo(480, 490, 620, 555);
  ctx.stroke();

  // 橋のアーチ
  ctx.strokeStyle = "#465564";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(160, 562, 60, Math.PI, 0);
  ctx.arc(480, 562, 60, Math.PI, 0);
  ctx.stroke();

  // 石畳
  ctx.strokeStyle = "rgba(34,43,51,0.5)";
  ctx.lineWidth = 1;

  for (let y = 550; y < 585; y += 7) {
    ctx.beginPath();
    ctx.moveTo(100, y);
    ctx.lineTo(540, y);
    ctx.stroke();
  }

  // 光の反射
  mapGlow(320, 445, 95, "rgba(170,215,255,0.35)", 0.35);

  ctx.restore();
}

// ============================================================
// STAGE 4 : 霊峰中腹の魔導巨塔
// ============================================================

function drawMagicCrystal(x, y, size, phase = 0) {
  const floatY = Math.sin(mapTime * 2 + phase) * 4;

  ctx.save();
  ctx.translate(x, y + floatY);

  mapGlow(0, 0, size * 2.8, "rgba(50,230,220,0.7)", 0.55);

  const grad = ctx.createLinearGradient(-size, 0, size, 0);
  grad.addColorStop(0, "#1c668b");
  grad.addColorStop(0.5, "#b8fff5");
  grad.addColorStop(1, "#287b9b");

  ctx.fillStyle = grad;
  ctx.strokeStyle = "#c4fff8";
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.moveTo(0, -size * 1.7);
  ctx.lineTo(size * 0.65, -size * 0.2);
  ctx.lineTo(size * 0.4, size);
  ctx.lineTo(0, size * 1.5);
  ctx.lineTo(-size * 0.4, size);
  ctx.lineTo(-size * 0.65, -size * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.5);
  ctx.lineTo(0, size * 1.3);
  ctx.stroke();

  ctx.restore();
}

function drawMagicTower(cx, baseY, w, h) {
  ctx.save();

  const topY = baseY - h;

  // 塔の影
  ctx.fillStyle = "rgba(3,10,24,0.5)";
  ctx.beginPath();
  ctx.moveTo(cx - w, baseY);
  ctx.lineTo(cx - w * 0.55, topY + 20);
  ctx.lineTo(cx + w * 0.55, topY + 20);
  ctx.lineTo(cx + w, baseY);
  ctx.closePath();
  ctx.fill();

  // 塔本体
  const tower = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  tower.addColorStop(0, "#102b3b");
  tower.addColorStop(0.25, "#246079");
  tower.addColorStop(0.5, "#123e59");
  tower.addColorStop(0.8, "#0c263d");
  tower.addColorStop(1, "#071927");

  ctx.fillStyle = tower;
  ctx.strokeStyle = "#54c9cf";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.55, baseY);
  ctx.lineTo(cx - w * 0.42, topY + 18);
  ctx.quadraticCurveTo(cx, topY - 8, cx + w * 0.42, topY + 18);
  ctx.lineTo(cx + w * 0.55, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 塔の縦リブ
  ctx.strokeStyle = "rgba(115,239,224,0.45)";
  ctx.lineWidth = 3;

  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * w * 0.12, baseY - 5);
    ctx.lineTo(cx + i * w * 0.09, topY + 15);
    ctx.stroke();
  }

  // 各階層の帯
  ctx.strokeStyle = "#58bdbb";
  ctx.lineWidth = 2;

  for (let y = topY + 35; y < baseY; y += 27) {
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.48, y);
    ctx.lineTo(cx + w * 0.48, y);
    ctx.stroke();
  }

  // 発光窓
  for (let y = topY + 38; y < baseY - 25; y += 35) {
    ctx.fillStyle = "#5ff5ec";
    ctx.fillRect(cx - 4, y, 8, 16);
    mapGlow(cx, y + 8, 16, "rgba(70,240,230,0.8)", 0.5);
  }

  // 塔頂部
  mapPath(
    [[cx, topY - 38],[cx + 17, topY + 15],[cx - 17, topY + 15]],
    "#1b6878",
    "#8bf9e8",
    1.5
  );

  ctx.strokeStyle = "#a6fff3";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, topY - 38);
  ctx.lineTo(cx, topY - 50);
  ctx.stroke();

  // 基壇
  ctx.fillStyle = "#344b55";
  ctx.strokeStyle = "#102a36";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.8, baseY);
  ctx.lineTo(cx - w * 0.65, baseY - 20);
  ctx.lineTo(cx + w * 0.65, baseY - 20);
  ctx.lineTo(cx + w * 0.8, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawMagicTowerLandscape() {
  ctx.save();

  // 空のグラデーション
  const sky = ctx.createLinearGradient(0, 230, 0, 420);
  sky.addColorStop(0, "#0d3155");
  sky.addColorStop(0.5, "#1b687e");
  sky.addColorStop(1, "#3a8e94");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 220, 640, 200);

  // 雲
  mapMistyLayer(285, "#d1f6ef", 0.16, 16);
  mapMistyLayer(390, "#b6e5e6", 0.12, 14);

  // 遠くの山
  mapPath(
    [[0,420],[0,360],[65,305],[125,380],[200,290],
     [280,375],[365,300],[460,370],[540,300],
     [640,360],[640,440]],
    "#2a5264"
  );

  mapPath(
    [[0,390],[65,305],[125,380],[200,290],[280,375],
     [245,350],[200,310],[170,365],[125,340],[65,330]],
    "#91c5c7"
  );

  // 塔の周囲の岩盤
  ctx.fillStyle = "#203e49";
  ctx.beginPath();
  ctx.moveTo(210, 395);
  ctx.lineTo(260, 365);
  ctx.lineTo(380, 365);
  ctx.lineTo(450, 395);
  ctx.lineTo(490, 430);
  ctx.lineTo(160, 430);
  ctx.closePath();
  ctx.fill();

  // 巨塔
  drawMagicTower(405, 420, 78, 180);

  // 手前の石段
  ctx.fillStyle = "#536f79";
  ctx.strokeStyle = "#1b3544";

  for (let i = 0; i < 10; i++) {
    const y = 420 + i * 4;
    const w = 25 + i * 7;

    ctx.fillRect(405 - w, y, w * 2, 4);
    ctx.strokeRect(405 - w, y, w * 2, 4);
  }

  // 浮遊結晶
  drawMagicCrystal(300, 330, 9, 0);
  drawMagicCrystal(510, 310, 12, 1);
  drawMagicCrystal(330, 390, 7, 2);
  drawMagicCrystal(490, 385, 8, 3);
  drawMagicCrystal(240, 365, 7, 4);

  // 巨大魔法陣
  ctx.save();
  ctx.translate(405, 310);
  ctx.rotate(mapTime * 0.12);

  ctx.strokeStyle = "rgba(89,245,224,0.7)";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.arc(0, 0, 155, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 135, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 95, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = Math.PI * 2 * i / 24;
    const x1 = Math.cos(a) * 135;
    const y1 = Math.sin(a) * 135;
    const x2 = Math.cos(a) * 153;
    const y2 = Math.sin(a) * 153;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // 魔法陣の幾何学模様
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * 2 * i / 6;
    const b = Math.PI * 2 * (i + 2) / 6;

    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 95, Math.sin(a) * 95);
    ctx.lineTo(Math.cos(b) * 95, Math.sin(b) * 95);
    ctx.stroke();
  }

  ctx.restore();

  // 空を走る光の軌跡
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = "#a2fff2";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(405, 310, 170, Math.PI * 1.05, Math.PI * 1.85);
  ctx.stroke();

  ctx.strokeStyle = "#74cfff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(405, 310, 185, Math.PI * 0.08, Math.PI * 0.88);
  ctx.stroke();

  ctx.restore();

  // 光の粒子
  for (let i = 0; i < 35; i++) {
    const x = (i * 83 + 37) % 640;
    const y = 250 + ((i * 47) % 180);
    const pulse = 0.35 + Math.sin(mapTime * 3 + i) * 0.35;

    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#aafff3";
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================
// STAGE 5 : 山頂の天上門・創造神の聖域
// ============================================================

function drawSummitPillar(x, baseY, h) {
  ctx.save();

  const top = baseY - h;

  ctx.fillStyle = "#e5d9ad";
  ctx.strokeStyle = "#9c8551";
  ctx.lineWidth = 1.5;

  ctx.fillRect(x - 7, top, 14, h);
  ctx.strokeRect(x - 7, top, 14, h);

  ctx.fillStyle = "#fff0c2";
  ctx.fillRect(x - 10, top - 4, 20, 5);
  ctx.fillRect(x - 10, baseY - 3, 20, 5);

  ctx.fillStyle = "#b69a5c";
  ctx.fillRect(x - 3, top + 10, 6, h - 20);

  ctx.restore();
}

function drawHeavenGate() {
  ctx.save();

  // 門の背後の巨大な光
  mapGlow(320, 105, 210, "rgba(255,216,112,0.9)", 0.85);
  mapGlow(320, 105, 125, "rgba(255,250,211,0.95)", 0.8);

  // 雲海
  mapMistyLayer(205, "#fff0c9", 0.38, 20);
  mapMistyLayer(235, "#fff8e8", 0.26, 18);

  // 雲上の島
  ctx.fillStyle = "#d7d2c0";
  ctx.strokeStyle = "#8e846c";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(170, 185);
  ctx.lineTo(220, 160);
  ctx.lineTo(420, 160);
  ctx.lineTo(470, 185);
  ctx.lineTo(435, 215);
  ctx.lineTo(205, 215);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 島の岩肌
  mapPath(
    [[205,210],[250,215],[280,230],[350,230],[390,215],
     [435,210],[410,250],[365,265],[260,255],[220,235]],
    "#776e61",
    "#403d38",
    1.5
  );

  // 神殿の基壇
  ctx.fillStyle = "#eee5cb";
  ctx.strokeStyle = "#b49a60";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(230, 170);
  ctx.lineTo(250, 130);
  ctx.lineTo(390, 130);
  ctx.lineTo(410, 170);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 階段
  for (let i = 0; i < 10; i++) {
    const y = 168 + i * 4;
    const w = 45 + i * 6;

    ctx.fillStyle = i % 2 === 0 ? "#fff3d4" : "#cbb889";
    ctx.fillRect(320 - w, y, w * 2, 4);

    ctx.strokeStyle = "#9f8b5d";
    ctx.strokeRect(320 - w, y, w * 2, 4);
  }

  // 門の外枠
  ctx.strokeStyle = "#e9c66d";
  ctx.lineWidth = 13;

  ctx.beginPath();
  ctx.moveTo(255, 170);
  ctx.lineTo(255, 88);
  ctx.arc(320, 88, 65, Math.PI, 0);
  ctx.lineTo(385, 170);
  ctx.stroke();

  // 内側の光
  ctx.strokeStyle = "#fff8d7";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(267, 166);
  ctx.lineTo(267, 88);
  ctx.arc(320, 88, 53, Math.PI, 0);
  ctx.lineTo(373, 166);
  ctx.stroke();

  // 門の内側
  const portal = ctx.createLinearGradient(270, 90, 370, 170);
  portal.addColorStop(0, "#fff6c9");
  portal.addColorStop(0.45, "#ffcf6a");
  portal.addColorStop(1, "#d97728");

  ctx.fillStyle = portal;
  ctx.beginPath();
  ctx.moveTo(270, 165);
  ctx.lineTo(270, 90);
  ctx.arc(320, 90, 50, Math.PI, 0);
  ctx.lineTo(370, 165);
  ctx.closePath();
  ctx.fill();

  // 門の奥の光
  mapGlow(320, 115, 75, "rgba(255,255,220,0.9)", 0.9);

  // 左右の大理石柱
  drawSummitPillar(230, 165, 80);
  drawSummitPillar(410, 165, 80);

  drawSummitPillar(275, 160, 55);
  drawSummitPillar(365, 160, 55);

  // 浮遊石橋
  ctx.fillStyle = "#d9d3c2";
  ctx.strokeStyle = "#8f876f";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(235, 195);
  ctx.lineTo(405, 195);
  ctx.lineTo(455, 220);
  ctx.lineTo(185, 220);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 石橋の継ぎ目
  ctx.strokeStyle = "#91866f";
  ctx.lineWidth = 1;

  for (let x = 200; x < 445; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 197);
    ctx.lineTo(x + 4, 217);
    ctx.stroke();
  }

  // 浮遊岩
  for (let i = 0; i < 8; i++) {
    const x = 65 + i * 72;
    const y = 220 + Math.sin(mapTime * 1.2 + i) * 5;

    mapRock(x, y, 13 + (i % 3) * 4, 10 + (i % 2) * 4, "#8c897d");
  }

  // 光の柱
  ctx.save();
  ctx.globalAlpha = 0.28;

  for (const x of [100, 170, 320, 470, 540]) {
    const g = ctx.createLinearGradient(x, 0, x, 230);
    g.addColorStop(0, "rgba(255,245,192,0)");
    g.addColorStop(0.5, "rgba(255,245,192,0.9)");
    g.addColorStop(1, "rgba(255,245,192,0)");

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 8, 0);
    ctx.lineTo(x + 8, 0);
    ctx.lineTo(x + 28, 230);
    ctx.lineTo(x - 28, 230);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // 回転する魔法の環
  ctx.save();
  ctx.translate(320, 88);
  ctx.rotate(mapTime * 0.25);

  ctx.strokeStyle = "rgba(255,231,151,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 92, 34, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,225,0.8)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 110, 44, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 2 * i / 12;
    const x = Math.cos(a) * 100;
    const y = Math.sin(a) * 40;

    ctx.fillStyle = "#fff6c6";
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // 光の粒子
  for (let i = 0; i < 42; i++) {
    const x = (i * 59 + 17) % 640;
    const y = 35 + ((i * 37) % 205);
    const pulse = 0.3 + Math.sin(mapTime * 2.5 + i) * 0.5;

    ctx.globalAlpha = Math.max(0.1, pulse);
    ctx.fillStyle = "#fff5c9";
    ctx.fillRect(x, y, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }

  ctx.globalAlpha = 1;

  ctx.restore();
}

// ============================================================
// 山全体・岩肌・地形
// ============================================================

function drawMountainBase() {
  ctx.save();

  // 空の色：標高ごとに変化
  const sky = ctx.createLinearGradient(0, 0, 0, MAP_WORLD_HEIGHT);
  sky.addColorStop(0, "#d7b76e");
  sky.addColorStop(0.16, "#3e4b5d");
  sky.addColorStop(0.36, "#1e3d52");
  sky.addColorStop(0.56, "#39434a");
  sky.addColorStop(0.78, "#263b34");
  sky.addColorStop(1, "#0c2119");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, MAP_WORLD_HEIGHT);

  // 星と空中の光
  for (let i = 0; i < 85; i++) {
    const x = (i * 97 + 23) % GAME_WIDTH;
    const y = (i * 73 + 15) % 920;
    const alpha = 0.15 + (Math.sin(mapTime * 2 + i) + 1) * 0.18;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 4 === 0 ? "#ffe9b0" : "#dce8ed";
    ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
  }

  ctx.globalAlpha = 1;

  // 遠景の山並み
  mapPath(
    [[0,920],[0,430],[65,350],[125,415],[210,280],
     [270,350],[340,180],[410,330],[500,260],
     [570,370],[640,320],[640,920]],
    "#1a2832"
  );

  mapPath(
    [[0,920],[0,570],[70,475],[135,545],[215,400],
     [285,500],[360,335],[440,490],[530,395],
     [590,490],[640,450],[640,920]],
    "rgba(30,45,53,0.85)"
  );

  // 霊峰本体
  const mountain = ctx.createLinearGradient(0, 100, 640, 900);
  mountain.addColorStop(0, "#8b8877");
  mountain.addColorStop(0.18, "#475361");
  mountain.addColorStop(0.38, "#344451");
  mountain.addColorStop(0.55, "#55514a");
  mountain.addColorStop(0.75, "#304039");
  mountain.addColorStop(1, "#14251e");

  ctx.fillStyle = mountain;

  ctx.beginPath();
  ctx.moveTo(-40, 920);
  ctx.lineTo(-40, 770);
  ctx.quadraticCurveTo(60, 710, 105, 620);
  ctx.quadraticCurveTo(145, 525, 180, 440);
  ctx.quadraticCurveTo(225, 330, 270, 220);
  ctx.lineTo(320, 125);
  ctx.lineTo(360, 220);
  ctx.quadraticCurveTo(415, 340, 460, 445);
  ctx.quadraticCurveTo(500, 555, 535, 650);
  ctx.quadraticCurveTo(590, 730, 680, 790);
  ctx.lineTo(680, 920);
  ctx.closePath();
  ctx.fill();

  // 右斜面の深い影
  const shadow = ctx.createLinearGradient(320, 200, 640, 700);
  shadow.addColorStop(0, "rgba(5,10,17,0.08)");
  shadow.addColorStop(1, "rgba(3,8,13,0.72)");

  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.moveTo(320, 125);
  ctx.quadraticCurveTo(450, 370, 535, 650);
  ctx.quadraticCurveTo(590, 730, 680, 790);
  ctx.lineTo(680, 920);
  ctx.lineTo(330, 920);
  ctx.quadraticCurveTo(360, 600, 320, 125);
  ctx.closePath();
  ctx.fill();

  // 岩の段差
  for (let i = 0; i < 18; i++) {
    const y = 260 + i * 34;
    const leftX = 90 + i * 2;
    const rightX = 540 - i * 2;

    ctx.strokeStyle = "rgba(10,14,20,0.34)";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(leftX, y);
    ctx.quadraticCurveTo(250, y - 10, 320, y + 5);
    ctx.quadraticCurveTo(440, y + 12, rightX, y);
    ctx.stroke();

    ctx.strokeStyle = "rgba(180,185,177,0.12)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(leftX + 4, y - 3);
    ctx.quadraticCurveTo(250, y - 13, 320, y + 2);
    ctx.quadraticCurveTo(440, y + 9, rightX - 4, y - 3);
    ctx.stroke();
  }

  // 岩の亀裂
  for (let i = 0; i < 38; i++) {
    const x = 55 + ((i * 89) % 530);
    const y = 260 + ((i * 47) % 590);
    mapCrack(x, y, 10 + (i % 5) * 5, i % 2 === 0 ? 1 : -1);
  }

  // 山頂の雪
  mapPath(
    [[260,205],[280,175],[298,188],[320,135],[340,177],
     [360,165],[388,215],[365,205],[350,216],
     [330,198],[315,211],[295,198],[280,210]],
    "#d9e2e4"
  );

  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(280, 180);
  ctx.lineTo(298, 188);
  ctx.lineTo(320, 135);
  ctx.lineTo(340, 177);
  ctx.stroke();

  // 雪の岩肌
  mapPath(
    [[225,315],[240,286],[260,300],[270,278],[285,315],
     [265,309],[250,322]],
    "rgba(222,232,236,0.65)"
  );

  mapPath(
    [[370,315],[390,290],[410,330],[390,320]],
    "rgba(220,230,235,0.55)"
  );

  // 斜面の岩
  for (let i = 0; i < 42; i++) {
    const x = 35 + ((i * 67) % 570);
    const y = 350 + ((i * 43) % 520);

    mapRock(
      x,
      y,
      4 + (i % 4) * 2,
      3 + (i % 3) * 2,
      i % 2 === 0 ? "#45494a" : "#343d3d"
    );
  }

  ctx.restore();
}

// ============================================================
// 巡礼路・ステージノード
// ============================================================

function drawPilgrimagePath() {
  const controls = [
    { x: 345, y: 755 },
    { x: 310, y: 570 },
    { x: 315, y: 410 },
    { x: 410, y: 230 }
  ];

  for (let i = 0; i < STAGES.length - 1; i++) {
    const a = STAGES.at(i);
    const b = STAGES.at(i + 1);
    const c = controls[i];

    // 道の外側の影
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(c.x, c.y, b.x, b.y);
    ctx.strokeStyle = "rgba(3,7,12,0.85)";
    ctx.lineWidth = 13;
    ctx.stroke();

    // 石の道
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(c.x, c.y, b.x, b.y);

    if (i < unlockedStage) {
      ctx.strokeStyle = "#bda16b";
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = "rgba(205,215,225,0.55)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
    }

    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 道沿いの灯火
  for (let i = 0; i < 15; i++) {
    const x = 150 + ((i * 61) % 350);
    const y = 230 + ((i * 47) % 600);

    mapGlow(x, y, 13, "rgba(255,185,90,0.55)", 0.25);

    ctx.fillStyle = "#b99a64";
    ctx.fillRect(x - 1, y - 3, 3, 7);
    ctx.fillStyle = "#ffce83";
    ctx.fillRect(x, y - 5, 1, 3);
  }
}

function drawStageNodes() {
  for (let i = 0; i < STAGES.length; i++) {
    const s = STAGES.at(i);
    const unlocked = i <= unlockedStage;
    const selected = i === selectedStage;

    if (selected) {
      const r = 25 + Math.sin(mapTime * 5) * 4;

      ctx.strokeStyle = "rgba(255,225,140,0.9)";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.stroke();

      mapGlow(s.x, s.y, 42, "rgba(255,206,110,0.65)", 0.4);
    }

    // 外側の紋章
    ctx.fillStyle = "#10151c";
    ctx.beginPath();
    ctx.arc(s.x, s.y, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = unlocked ? "#d9bd7b" : "#526071";
    ctx.lineWidth = 2;
    ctx.stroke();

    // 中央
    ctx.fillStyle = !unlocked
      ? "#394554"
      : s.isBoss
        ? "#e8b64c"
        : i < unlockedStage
          ? "#438fa5"
          : "#a84c3c";

    ctx.beginPath();
    ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
    ctx.fill();

    // ステージ番号・ロック
    if (!unlocked) {
      ctx.fillStyle = "#d0d7df";
      ctx.fillRect(s.x - 5, s.y - 1, 10, 8);

      ctx.strokeStyle = "#d0d7df";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(s.x - 3.5, s.y - 6, 7, 5);
    } else {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(s.isBoss ? "★" : String(i + 1), s.x, s.y + 4);
    }
  }

  ctx.textAlign = "left";
}

// ============================================================
// マップ全体の描画
// ============================================================

function drawMap() {
  ctx.save();

  // カメラ
  ctx.translate(0, -mapCameraY);

  // 山と空
  drawMountainBase();

  // ステージごとの景観
  drawForestLandscape();
  drawRuinLandscape();
  drawCathedralLandscape();
  drawMagicTowerLandscape();
  drawHeavenGate();

  // 巡礼路
  drawPilgrimagePath();

  // ステージ選択ノード
  drawStageNodes();

  // プレイヤーアイコン
  const hop = Math.abs(Math.sin(mapTime * 6)) * 5;

  if (typeof playerImg !== "undefined" && playerImg) {
    ctx.drawImage(
      playerImg,
      0,
      0,
      FRAME_SIZE,
      FRAME_SIZE,
      mapBirdX - 16,
      mapBirdY - 46 - hop,
      32,
      32
    );
  }

  if (hasCrown) {
    drawCrown(mapBirdX + 2, mapBirdY - 44 - hop);
  }

  ctx.restore();

  // ========================================================
  // 画面固定UI
  // ========================================================

  ctx.fillStyle = "#080b11";
  ctx.fillRect(0, 0, GAME_WIDTH, 40);

  ctx.fillStyle = "#c8a45d";
  ctx.fillRect(0, 39, GAME_WIDTH, 1.5);

  ctx.fillStyle = "#f5e8c7";
  ctx.font = "700 18px Georgia, serif";
  ctx.textAlign = "center";

  ctx.fillText(
    "WORLD MAP - 創造神への霊峰  [DATA " + (activeSaveSlot + 1) + "]",
    GAME_WIDTH / 2,
    26
  );

  const altPercent = Math.round(
    ((MAP_WORLD_HEIGHT - mapBirdY - 105) /
    (MAP_WORLD_HEIGHT - 250)) * 100
  );

  const clampedAlt = Math.max(0, Math.min(100, altPercent));

  ctx.textAlign = "right";
  ctx.font = "600 11px monospace";
  ctx.fillStyle = "#e5c16c";

  ctx.fillText(
    "ALT " + clampedAlt + "%",
    GAME_WIDTH - 14,
    25
  );

  // 下部情報欄
  const cur = STAGES.at(selectedStage);

  const goalText = cur.isBoss
    ? "目標：山頂の創造神を撃破せよ！"
    : "中ボス出現：" + cur.goal + "体撃破";

  ctx.fillStyle = "#080b11";
  ctx.fillRect(0, 315, GAME_WIDTH, 45);

  ctx.fillStyle = "#c8a45d";
  ctx.fillRect(0, 315, GAME_WIDTH, 1.5);

  ctx.fillStyle = "#fef0a0";
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "center";

  ctx.fillText(
    cur.name + "（" + goalText + "）",
    GAME_WIDTH / 2,
    334
  );

  ctx.fillStyle = "rgba(226,232,240,0.75)";
  ctx.font = "11px sans-serif";

  ctx.fillText(
    "[W / S・上下キー / クリック : 選択]   [Enter : 出発]   [T : タイトルへ戻る]",
    GAME_WIDTH / 2,
    351
  );

  ctx.textAlign = "left";
  ctx.font = "14px monospace";
}
