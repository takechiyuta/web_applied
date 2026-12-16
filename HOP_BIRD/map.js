// ワールドマップ：霊峰の麓から頂上へ登り詰める縦長ダークファンタジー調ステージ選択画面（プレイヤー追尾カメラ対応）

const MAP_WORLD_HEIGHT = 920;

const STAGES = [
  { id: 0, name: "STAGE 1 : 霧深き麓の古森",       x: 210, y: 815, goal: 5,  chasers: 0, bars: 0, isBoss: false },
  { id: 1, name: "STAGE 2 : 山腹のゴシック廃墟",   x: 430, y: 655, goal: 8,  chasers: 1, bars: 1, isBoss: false },
  { id: 2, name: "STAGE 3 : 断崖の煤煙スラム街",   x: 205, y: 495, goal: 10, chasers: 1, bars: 1, isBoss: false },
  { id: 3, name: "STAGE 4 : 霊峰中腹の魔導巨塔",   x: 425, y: 330, goal: 14, chasers: 2, bars: 2, isBoss: false },
  { id: 4, name: "FINAL : 山頂の天上門・創造神戦", x: 320, y: 145, goal: 1,  chasers: 0, bars: 0, isBoss: true }
];

const SAVE_STORAGE_KEY = "hopbird_save_slots_v1";
const SAVE_SLOT_COUNT = 3;

let activeSaveSlot = 0;
let unlockedStage = 0;
let selectedStage = 0;
let mapInputWait = 0;
let mapTime = 0;

let mapBirdX = STAGES[0].x;
let mapBirdY = STAGES[0].y;
let mapCameraY = MAP_WORLD_HEIGHT - GAME_HEIGHT;

function calcTargetCameraY(focusY) {
  const minCamY = 0;
  const maxCamY = MAP_WORLD_HEIGHT - GAME_HEIGHT;
  return Math.max(minCamY, Math.min(maxCamY, focusY - GAME_HEIGHT * 0.54));
}

function loadAllSaveSlots() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return [null, null, null];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [null, null, null];
    }
    return [parsed[0] || null, parsed[1] || null, parsed[2] || null];
  } catch (e) {
    return [null, null, null];
  }
}

function writeSaveSlot(slotIdx) {
  if (slotIdx < 0 || slotIdx >= SAVE_SLOT_COUNT) {
    return;
  }
  const slots = loadAllSaveSlots();
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const dateStr = now.getFullYear() + "/" + pad(now.getMonth() + 1) + "/" + pad(now.getDate()) + " " + pad(now.getHours()) + ":" + pad(now.getMinutes());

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
  mapBirdX = STAGES[0].x;
  mapBirdY = STAGES[0].y;
  mapCameraY = calcTargetCameraY(mapBirdY);
  mapInputWait = 0.25;
  writeSaveSlot(slotIdx);
}

function loadGameFromSlot(slotIdx) {
  const slots = loadAllSaveSlots();
  const data = slots[slotIdx];
  if (!data) {
    return false;
  }
  activeSaveSlot = slotIdx;
  unlockedStage = Math.max(0, Math.min(STAGES.length - 1, data.unlockedStage || 0));
  selectedStage = unlockedStage;
  hasCrown = Boolean(data.hasCrown);
  mapBirdX = STAGES[selectedStage].x;
  mapBirdY = STAGES[selectedStage].y;
  mapCameraY = calcTargetCameraY(mapBirdY);
  mapInputWait = 0.25;
  return true;
}

function resetMap() {
  unlockedStage = 0;
  selectedStage = 0;
  mapBirdX = STAGES[0].x;
  mapBirdY = STAGES[0].y;
  mapCameraY = calcTargetCameraY(mapBirdY);
  mapInputWait = 0.25;
}

function setupStageData(stageIndex) {
  const s = STAGES[stageIndex];

  bars = [];
  if (s.bars >= 1) {
    bars.push(createBar(320, 190, 1.5));
  }
  if (s.bars >= 2) {
    bars.push(createBar(175, 160, -1.7));
    bars.push(createBar(465, 160, 1.7));
  }

  chasers = [];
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

  const target = STAGES[selectedStage];
  mapBirdX += (target.x - mapBirdX) * 9 * dt;
  mapBirdY += (target.y - mapBirdY) * 9 * dt;

  // プレイヤーの上下位置に追尾するカメラワーク
  const targetCamY = calcTargetCameraY(mapBirdY);
  mapCameraY += (targetCamY - mapCameraY) * 7.5 * dt;
}

document.addEventListener("keydown", (e) => {
  if (gameState !== "map" || mapInputWait > 0) {
    return;
  }
  if (typeof fadeMode !== "undefined" && fadeMode === "out") {
    return;
  }
  // 上キー・右キーで山を登る（次のステージへ）、下キー・左キーで山を下る（前のステージへ）
  if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "ArrowRight" || e.code === "KeyD") {
    selectedStage = Math.min(unlockedStage, selectedStage + 1);
  }
  if (e.code === "ArrowDown" || e.code === "KeyS" || e.code === "ArrowLeft" || e.code === "KeyA") {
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
  if (gameState !== "map" || mapInputWait > 0) {
    return;
  }
  if (typeof fadeMode !== "undefined" && fadeMode === "out") {
    return;
  }
  // 上下UIバー領域のクリックは除外
  if (mouse.y < 40 || mouse.y > 315) {
    return;
  }
  const worldMouseY = mouse.y + mapCameraY;
  for (let i = 0; i <= unlockedStage; i++) {
    const s = STAGES[i];
    const dist = Math.hypot(mouse.x - s.x, worldMouseY - s.y);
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

// ==========================================
// 細部描画ヘルパー関数群（山岳マップ専用）
// ==========================================
function drawPineTreeCluster(cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // 幹
  ctx.fillStyle = "#1c140d";
  ctx.fillRect(-3, 4, 6, 14);

  // 3段の針葉樹冠（影＋ハイライト）
  const tiers = [
    { y: -22, w: 14, h: 16 },
    { y: -12, w: 19, h: 17 },
    { y: -2,  w: 24, h: 18 }
  ];
  for (const t of tiers) {
    ctx.fillStyle = "#0d2318";
    ctx.beginPath();
    ctx.moveTo(0, t.y);
    ctx.lineTo(t.w, t.y + t.h);
    ctx.lineTo(-t.w, t.y + t.h);
    ctx.closePath();
    ctx.fill();

    // 左側からの月光ハイライト
    ctx.fillStyle = "#183b2a";
    ctx.beginPath();
    ctx.moveTo(0, t.y);
    ctx.lineTo(-2, t.y + t.h);
    ctx.lineTo(-t.w, t.y + t.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawGothicRuinTower(x, bottomY, w, h, brokenRight) {
  ctx.save();
  const topY = bottomY - h;

  // 石壁本体
  const wallGrad = ctx.createLinearGradient(x, topY, x + w, bottomY);
  wallGrad.addColorStop(0, "#3b4352");
  wallGrad.addColorStop(1, "#1e232c");
  ctx.fillStyle = wallGrad;
  ctx.strokeStyle = "#11141a";
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.moveTo(x, bottomY);
  ctx.lineTo(x, topY + 18);
  ctx.lineTo(x + w * 0.5, topY);
  if (brokenRight) {
    ctx.lineTo(x + w, topY + 24);
    ctx.lineTo(x + w - 6, topY + 36);
    ctx.lineTo(x + w, topY + 46);
  } else {
    ctx.lineTo(x + w, topY + 18);
  }
  ctx.lineTo(x + w, bottomY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 石積み目地ライン
  ctx.strokeStyle = "rgba(15, 18, 24, 0.55)";
  ctx.lineWidth = 0.8;
  for (let sy = topY + 28; sy < bottomY - 8; sy += 12) {
    ctx.beginPath();
    ctx.moveTo(x + 2, sy);
    ctx.lineTo(x + w - 2, sy);
    ctx.stroke();
  }

  // ゴシック尖頭アーチ窓
  ctx.fillStyle = "#090c10";
  const winW = 7;
  const winH = 14;
  const wx = x + w * 0.5 - winW / 2;
  for (let wy = topY + 32; wy < bottomY - 22; wy += 26) {
    ctx.fillRect(wx, wy, winW, winH);
    ctx.beginPath();
    ctx.arc(wx + winW / 2, wy, winW / 2, Math.PI, 0);
    ctx.fill();
  }

  // 絡みつく深緑の蔦
  ctx.fillStyle = "#2d4c1e";
  ctx.beginPath();
  ctx.arc(x + 4, bottomY - 6, 8, 0, Math.PI * 2);
  ctx.arc(x + w - 4, bottomY - 10, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCliffStratification(x1, y1, x2, y2, depth) {
  ctx.save();
  const cliffGrad = ctx.createLinearGradient(0, Math.min(y1, y2), 0, Math.max(y1, y2) + depth);
  cliffGrad.addColorStop(0, "rgba(18, 22, 30, 0.85)");
  cliffGrad.addColorStop(1, "rgba(8, 10, 15, 0.95)");
  ctx.fillStyle = cliffGrad;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2 - 12, y2 + depth);
  ctx.lineTo(x1 + 12, y1 + depth);
  ctx.closePath();
  ctx.fill();

  // 岩盤の縦亀裂
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 1;
  const steps = 6;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const cx = x1 + (x2 - x1) * t;
    const cy = y1 + (y2 - y1) * t;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 2);
    ctx.lineTo(cx + (i % 2 === 0 ? -4 : 4), cy + depth * 0.75);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMap() {
  ctx.save();

  // カメラ追尾の平行移動を適用
  ctx.translate(0, -mapCameraY);

  // ==========================================
  // 1. 標高によって移り変わる霊峰の空グラデーション（頂上＝神光黄金 〜 麓＝深淵の翠闇）
  // ==========================================
  const skyGrad = ctx.createLinearGradient(0, 0, 0, MAP_WORLD_HEIGHT);
  skyGrad.addColorStop(0.0,  "#5e491c"); // 頂上：聖域の黄金空
  skyGrad.addColorStop(0.18, "#292738"); // 上層：星屑と蒼穹の境界
  skyGrad.addColorStop(0.42, "#19263b"); // 中上層：魔導巨塔の蒼夜
  skyGrad.addColorStop(0.68, "#222026"); // 中下層：煤煙と灰霧の層
  skyGrad.addColorStop(1.0,  "#0c1b17"); // 麓：深森の夜霧
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, MAP_WORLD_HEIGHT);

  // 高高度の星屑（y=60〜420）
  ctx.fillStyle = "rgba(254, 249, 195, 0.65)";
  for (let i = 0; i < 36; i++) {
    const sx = (i * 97 + 41) % GAME_WIDTH;
    const sy = 52 + ((i * 73) % 360);
    const twinkle = 0.4 + Math.sin(mapTime * 2.5 + i) * 0.4;
    ctx.globalAlpha = Math.max(0.1, twinkle);
    ctx.fillRect(sx, sy, (i % 3 === 0) ? 2 : 1.2, (i % 3 === 0) ? 2 : 1.2);
  }
  ctx.globalAlpha = 1.0;

  // 遠景に連なる霊峰の稜線（奥行きレイヤー）
ctx.fillStyle = "rgba(12, 16, 24, 0.58)";
ctx.beginPath();
ctx.moveTo(0, MAP_WORLD_HEIGHT);
ctx.lineTo(0, 460);
ctx.lineTo(110, 310);
ctx.lineTo(220, 395);
ctx.lineTo(320, 175);
ctx.lineTo(435, 380);
ctx.lineTo(540, 290);
ctx.lineTo(640, 450);
ctx.lineTo(640, MAP_WORLD_HEIGHT);
ctx.closePath();
ctx.fill();
// ==========================================
// 2. 霊峰本体（裾野から山頂までそびえ立つ巨大な山体）
// ==========================================
const mountainGrad = ctx.createLinearGradient(0, 110, 0, MAP_WORLD_HEIGHT);
mountainGrad.addColorStop(0.0,  "#6b5628"); // 山頂の白亜・黄金岩盤
mountainGrad.addColorStop(0.24, "#24354d"); // 蒼白い霊岩
mountainGrad.addColorStop(0.52, "#2b2829"); // 煤けた断崖
mountainGrad.addColorStop(0.76, "#28332c"); // 苔むす山腹
mountainGrad.addColorStop(1.0,  "#13291e"); // 麓の深森大地
ctx.fillStyle = mountainGrad;
ctx.beginPath();
ctx.moveTo(-20, MAP_WORLD_HEIGHT);
ctx.lineTo(-20, 770);
ctx.quadraticCurveTo(60, 725, 110, 650);
ctx.quadraticCurveTo(135, 560, 150, 480);
ctx.quadraticCurveTo(185, 385, 215, 305);
ctx.quadraticCurveTo(255, 200, 285, 130);
ctx.lineTo(355, 130);
ctx.quadraticCurveTo(385, 200, 425, 305);
ctx.quadraticCurveTo(455, 385, 490, 480);
ctx.quadraticCurveTo(505, 560, 530, 650);
ctx.quadraticCurveTo(580, 725, 660, 770);
ctx.lineTo(660, MAP_WORLD_HEIGHT);
ctx.closePath();
ctx.fill();
// 山体の岩稜ハイライト＆陰影ファセット
ctx.strokeStyle = "rgba(229, 193, 108, 0.28)";
ctx.lineWidth = 1.6;
ctx.stroke();
// 中央尾根の立体陰影（右斜面を暗く落とす）
ctx.fillStyle = "rgba(7, 10, 16, 0.34)";
ctx.beginPath();
ctx.moveTo(320, 130);
ctx.lineTo(355, 130);
ctx.quadraticCurveTo(395, 230, 455, 385);
ctx.quadraticCurveTo(500, 540, 575, 730);
ctx.lineTo(660, 770);
ctx.lineTo(660, MAP_WORLD_HEIGHT);
ctx.lineTo(340, MAP_WORLD_HEIGHT);
ctx.quadraticCurveTo(360, 620, 315, 460);
ctx.quadraticCurveTo(345, 290, 320, 130);
ctx.closePath();
ctx.fill();
// 各段の断崖テラス（段丘の岩肌表現）
drawCliffStratification(135, 835, 315, 835, 28);
drawCliffStratification(335, 675, 515, 675, 30);
drawCliffStratification(145, 515, 310, 515, 32);
drawCliffStratification(330, 350, 490, 350, 30);
// ==========================================
// 3. 標高ごとのランドマーク建築・自然ディテール
// ==========================================
// --- 【STAGE 1：霧深き麓の古森（y=740〜880）】 ---
// 麓を流れる冷たい渓流と石橋
ctx.fillStyle = "#0e2926";
ctx.beginPath();
ctx.moveTo(0, 865);
ctx.quadraticCurveTo(220, 845, 410, 875);
ctx.quadraticCurveTo(540, 892, 640, 870);
ctx.lineTo(640, 900);
ctx.quadraticCurveTo(520, 915, 390, 895);
ctx.quadraticCurveTo(200, 870, 0, 890);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = "rgba(110, 231, 183, 0.25)";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(40, 876);
ctx.quadraticCurveTo(210, 858, 380, 882);
ctx.stroke();
// 古びた石灯籠と苔むす鳥居風門柱
ctx.fillStyle = "#334155";
ctx.fillRect(156, 792, 6, 24);
ctx.fillRect(152, 788, 14, 4);
ctx.fillStyle = "#fde047";
ctx.fillRect(157, 784, 4, 4);
// 麓を取り囲む針葉樹の密林
const forestCoords = [
{ x: 48,  y: 830, s: 1.25 },
{ x: 88,  y: 805, s: 1.15 },
{ x: 124, y: 845, s: 1.3  },
{ x: 145, y: 780, s: 0.95 },
{ x: 285, y: 825, s: 1.1  },
{ x: 345, y: 840, s: 1.25 },
{ x: 495, y: 810, s: 1.2  },
{ x: 555, y: 835, s: 1.35 },
{ x: 602, y: 795, s: 1.15 }
];
for (const fc of forestCoords) {
drawPineTreeCluster(fc.x, fc.y, fc.s);
}
// --- 【STAGE 2：山腹のゴシック廃墟（y=580〜700）】 ---
drawGothicRuinTower(375, 668, 28, 78, false);
drawGothicRuinTower(408, 665, 36, 102, false);
drawGothicRuinTower(452, 670, 26, 68, true);
// 崩れ落ちた石造りの水道橋アーチ
ctx.strokeStyle = "#333b48";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.arc(348, 668, 18, Math.PI, 0);
ctx.stroke();
ctx.lineWidth = 1;
// --- 【STAGE 3：断崖の煤煙スラム街（y=430〜540）】 ---
// 鉄骨の足場と煙突・トタン小屋群
ctx.fillStyle = "#1f2229";
ctx.strokeStyle = "#0c0d10";
ctx.lineWidth = 1.2;
ctx.fillRect(162, 452, 34, 44);
ctx.strokeRect(162, 452, 34, 44);
ctx.fillRect(232, 462, 38, 36);
ctx.strokeRect(232, 462, 38, 36);
// 高い煙突と立ち昇る煤煙
ctx.fillStyle = "#181a20";
ctx.fillRect(170, 412, 9, 40);
ctx.fillRect(256, 424, 8, 38);
ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
for (let s = 0; s < 3; s++) {
const drift = Math.sin(mapTime * 1.8 + s) * 8;
ctx.beginPath();
ctx.arc(174 + drift + s * 6, 402 - s * 12, 6 + s * 3, 0, Math.PI * 2);
ctx.fill();
}
// スラムの炉心・ランタンの橙光
ctx.fillStyle = "#f59e0b";
ctx.fillRect(172, 466, 6, 7);
ctx.fillRect(184, 466, 6, 7);
ctx.fillRect(244, 474, 8, 6);
// --- 【STAGE 4：霊峰中腹の魔導巨塔（y=260〜370）】 ---
// 蒼白い魔導結晶の柱と浮遊モノリス
const mageTowers = [
{ x: 378, y: 274, w: 18, h: 62 },
{ x: 404, y: 248, w: 24, h: 88 },
{ x: 438, y: 268, w: 20, h: 68 }
];
for (const mt of mageTowers) {
ctx.fillStyle = "#132238";
ctx.strokeStyle = "#38bdf8";
ctx.lineWidth = 1.1;
ctx.fillRect(mt.x, mt.y, mt.w, mt.h);
ctx.strokeRect(mt.x, mt.y, mt.w, mt.h);
// 塔頂の尖塔クリスタル
ctx.fillStyle = "#7dd3fc";
ctx.beginPath();
ctx.moveTo(mt.x + mt.w / 2, mt.y - 14);
ctx.lineTo(mt.x + mt.w - 3, mt.y);
ctx.lineTo(mt.x + 3, mt.y);
ctx.closePath();
ctx.fill();
// 縦に走る蒼い光脈
ctx.fillStyle = "rgba(56, 189, 248, 0.65)";
ctx.fillRect(mt.x + mt.w / 2 - 1.5, mt.y + 8, 3, mt.h - 16);
}
// 周囲を漂う魔導の結晶片
const floatOffset = Math.sin(mapTime * 3) * 4;
ctx.fillStyle = "#38bdf8";
ctx.beginPath();
ctx.moveTo(364, 290 + floatOffset);
ctx.lineTo(369, 298 + floatOffset);
ctx.lineTo(364, 306 + floatOffset);
ctx.lineTo(359, 298 + floatOffset);
ctx.closePath();
ctx.fill();
// --- 【FINAL：山頂の天上門・創造神の聖域（y=65〜195）】 ---
const summitGlow = ctx.createRadialGradient(320, 130, 8, 320, 130, 185);
summitGlow.addColorStop(0.0, "rgba(255, 255, 255, 0.65)");
summitGlow.addColorStop(0.38, "rgba(254, 240, 138, 0.32)");
summitGlow.addColorStop(1.0, "rgba(234, 179, 8, 0)");
ctx.fillStyle = summitGlow;
ctx.beginPath();
ctx.arc(320, 130, 185, 0, Math.PI * 2);
ctx.fill();
// 山頂を取り巻く聖なる雲海
ctx.fillStyle = "rgba(241, 245, 249, 0.24)";
const summitClouds = [
{ x: 185, y: 185, rx: 52, ry: 12 },
{ x: 455, y: 185, rx: 52, ry: 12 },
{ x: 235, y: 205, rx: 45, ry: 10 },
{ x: 405, y: 205, rx: 45, ry: 10 }
];
for (const sc of summitClouds) {
ctx.beginPath();
ctx.ellipse(sc.x, sc.y, sc.rx, sc.ry, 0, 0, Math.PI * 2);
ctx.fill();
}
// 白亜の神殿基壇と大階段
ctx.fillStyle = "#e2e8f0";
ctx.beginPath();
ctx.moveTo(276, 152);
ctx.lineTo(364, 152);
ctx.lineTo(395, 192);
ctx.lineTo(245, 192);
ctx.closePath();
ctx.fill();
// 4本の白亜の神殿柱
ctx.fillStyle = "#f8fafc";
ctx.strokeStyle = "#94a3b8";
ctx.lineWidth = 1;
const pillars = [276, 284, 356, 364];
for (const px of pillars) {
ctx.fillRect(px, 102, 6, 50);
ctx.strokeRect(px, 102, 6, 50);
}
// 黄金の天上門アーチ
ctx.strokeStyle = "#facc15";
ctx.lineWidth = 3;
ctx.strokeRect(304, 106, 32, 42);
ctx.beginPath();
ctx.arc(320, 106, 16, Math.PI, 0);
ctx.stroke();
// 門背後の回転する神聖光輪
ctx.save();
ctx.translate(320, 118);
ctx.rotate(mapTime * 0.4);
ctx.strokeStyle = "rgba(254, 240, 138, 0.78)";
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.arc(0, 0, 34, 0, Math.PI * 2);
ctx.stroke();
for (let r = 0; r < 8; r++) {
const ang = (Math.PI * 2 * r) / 8;
ctx.beginPath();
ctx.moveTo(Math.cos(ang) * 30, Math.sin(ang) * 30);
ctx.lineTo(Math.cos(ang) * 39, Math.sin(ang) * 39);
ctx.stroke();
}
ctx.restore();
// ==========================================
// 4. 山腹を縫うように登る巡礼の山道（曲線の登山ルート）
// ==========================================
const pathControlPoints = [
{ cx: 345, cy: 760 }, // STAGE 1 -> 2
{ cx: 310, cy: 565 }, // STAGE 2 -> 3
{ cx: 315, cy: 420 }, // STAGE 3 -> 4
{ cx: 410, cy: 225 }  // STAGE 4 -> FINAL
];
for (let i = 0; i < STAGES.length - 1; i++) {
const a = STAGES[i];
const b = STAGES[i + 1];
const cp = pathControlPoints[i];
// 道の土台影
ctx.beginPath();
ctx.moveTo(a.x, a.y);
ctx.quadraticCurveTo(cp.cx, cp.cy, b.x, b.y);
ctx.strokeStyle = "rgba(8, 10, 15, 0.85)";
ctx.lineWidth = 11;
ctx.setLineDash([]);
ctx.stroke();
// 解放済みは黄金の聖道、未解放は淡い点線ルート
ctx.beginPath();
ctx.moveTo(a.x, a.y);
ctx.quadraticCurveTo(cp.cx, cp.cy, b.x, b.y);
if (i < unlockedStage) {
ctx.strokeStyle = "#e5c16c";
ctx.lineWidth = 4.5;
ctx.setLineDash([]);
} else {
ctx.strokeStyle = "rgba(203, 213, 225, 0.45)";
ctx.lineWidth = 2.5;
ctx.setLineDash([6, 6]);
}
ctx.stroke();
}
ctx.setLineDash([]);
ctx.lineWidth = 1;
// ==========================================
// 5. 各ステージ拠点の紋章ノード
// ==========================================
for (let i = 0; i < STAGES.length; i++) {
const s = STAGES[i];
const isUnlocked = i <= unlockedStage;
const isSelected = i === selectedStage;
if (isSelected) {
const pulseR = 24 + Math.sin(mapTime * 5) * 3;
ctx.strokeStyle = "rgba(254, 240, 138, 0.9)";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(s.x, s.y, pulseR, 0, Math.PI * 2);
ctx.stroke();
}
// 外枠台座
ctx.fillStyle = "#0b0d13";
ctx.beginPath();
ctx.arc(s.x, s.y, 17, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = isUnlocked ? "#e5c16c" : "#475569";
ctx.lineWidth = 2.2;
ctx.stroke();
// 内部クリスタル色
if (!isUnlocked) {
ctx.fillStyle = "#334155";
} else if (i < unlockedStage) {
ctx.fillStyle = "#38bdf8";
} else {
ctx.fillStyle = s.isBoss ? "#facc15" : "#dc2626";
}
ctx.beginPath();
ctx.arc(s.x, s.y, 10.5, 0, Math.PI * 2);
ctx.fill();
// ステージ番号または南京錠
if (!isUnlocked) {
ctx.fillStyle = "#cbd5e1";
ctx.fillRect(s.x - 5, s.y - 1, 10, 8);
ctx.strokeStyle = "#cbd5e1";
ctx.lineWidth = 1.6;
ctx.strokeRect(s.x - 3.5, s.y - 6, 7, 5);
ctx.lineWidth = 1;
} else {
ctx.fillStyle = "#ffffff";
ctx.font = "bold 11px 'Cinzel', sans-serif";
ctx.textAlign = "center";
ctx.fillText(s.isBoss ? "★" : String(i + 1), s.x, s.y + 4);
ctx.textAlign = "left";
}
}
// ==========================================
// 6. プレイヤー（黒鋼の騎士）の登山アイコン
// ==========================================
const hop = Math.abs(Math.sin(mapTime * 6)) * 5;
ctx.drawImage(playerImg, 0, 0, FRAME_SIZE, FRAME_SIZE, mapBirdX - 16, mapBirdY - 46 - hop, 32, 32);
if (hasCrown) {
drawCrown(mapBirdX + 2, mapBirdY - 44 - hop);
}
// ワールド空間の座標変換を解除（以降は画面固定UI）
ctx.restore();
// ==========================================
// 7. 画面固定ダークファンタジー調UIフレーム（黒鉄＋鈍い金縁）
// ==========================================
ctx.fillStyle = "#090a0f";
ctx.fillRect(0, 0, GAME_WIDTH, 40);
ctx.fillStyle = "#c8a45d";
ctx.fillRect(0, 39, GAME_WIDTH, 1.5);
ctx.fillStyle = "#f8fafc";
ctx.font = "700 18px 'Cinzel', Georgia, serif";
ctx.textAlign = "center";
ctx.fillText("WORLD MAP - 創造神への霊峰  [DATA " + (activeSaveSlot + 1) + "]", GAME_WIDTH / 2, 26);
// 右端に現在の標高インジケーターを表示
const altPercent = Math.round(((MAP_WORLD_HEIGHT - mapBirdY - 105) / (MAP_WORLD_HEIGHT - 250)) * 100);
const clampedAlt = Math.max(0, Math.min(100, altPercent));
ctx.textAlign = "right";
ctx.font = "600 11px 'Cinzel', monospace";
ctx.fillStyle = "#e5c16c";
ctx.fillText("ALT " + clampedAlt + "%", GAME_WIDTH - 14, 25);
const cur = STAGES[selectedStage];
const goalText = cur.isBoss ? "目標：山頂の創造神を撃破せよ！" : "中ボス出現：" + cur.goal + "体撃破";
ctx.textAlign = "center";
ctx.fillStyle = "#090a0f";
ctx.fillRect(0, 315, GAME_WIDTH, 45);
ctx.fillStyle = "#c8a45d";
ctx.fillRect(0, 315, GAME_WIDTH, 1.5);
ctx.fillStyle = "#fef08a";
ctx.font = "bold 13px sans-serif";
ctx.fillText(cur.name + "（" + goalText + "）", GAME_WIDTH / 2, 334);
ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
ctx.font = "11px sans-serif";
ctx.fillText("[W / S・上下キー / クリック : 選択]   [Enter : 出発]   [T : タイトルへ戻る]", GAME_WIDTH / 2, 351);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}