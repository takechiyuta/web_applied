// ワールドマップ：霊峰の麓から頂上へ登り詰める縦長ダークファンタジー調ステージ選択画面（高精細ゴシック大聖堂＆追尾カメラ）

const MAP_WORLD_HEIGHT = 920;

const STAGES = Array.of(
  { id: 0, name: "STAGE 1 : 霧深き麓の古森",       x: 210, y: 815, goal: 5,  chasers: 0, bars: 0, isBoss: false },
  { id: 1, name: "STAGE 2 : 山腹のゴシック廃墟",   x: 430, y: 655, goal: 8,  chasers: 1, bars: 1, isBoss: false },
  { id: 2, name: "STAGE 3 : 白亜のゴシック大聖堂", x: 205, y: 495, goal: 10, chasers: 1, bars: 1, isBoss: false },
  { id: 3, name: "STAGE 4 : 霊峰中腹の魔導巨塔",   x: 425, y: 330, goal: 14, chasers: 2, bars: 2, isBoss: false },
  { id: 4, name: "FINAL : 山頂の天上門・創造神戦", x: 320, y: 145, goal: 1,  chasers: 0, bars: 0, isBoss: true }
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

function calcTargetCameraY(focusY) {
  const minCamY = 0;
  const maxCamY = MAP_WORLD_HEIGHT - GAME_HEIGHT;
  return Math.max(minCamY, Math.min(maxCamY, focusY - GAME_HEIGHT * 0.54));
}

function loadAllSaveSlots() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return Array.of(null, null, null);
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return Array.of(null, null, null);
    }
    return Array.of(parsed.at(0) || null, parsed.at(1) || null, parsed.at(2) || null);
  } catch (e) {
    return Array.of(null, null, null);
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
  mapBirdX = STAGES.at(0).x;
  mapBirdY = STAGES.at(0).y;
  mapCameraY = calcTargetCameraY(mapBirdY);
  mapInputWait = 0.25;
  writeSaveSlot(slotIdx);
}

function loadGameFromSlot(slotIdx) {
  const slots = loadAllSaveSlots();
  const data = slots.at(slotIdx);
  if (!data) {
    return false;
  }
  activeSaveSlot = slotIdx;
  unlockedStage = Math.max(0, Math.min(STAGES.length - 1, data.unlockedStage || 0));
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

document.addEventListener("keydown", (e) => {
  if (gameState !== "map" || mapInputWait > 0) {
    return;
  }
  if (typeof fadeMode !== "undefined" && fadeMode === "out") {
    return;
  }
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
  if (mouse.y < 40 || mouse.y > 315) {
    return;
  }
  const worldMouseY = mouse.y + mapCameraY;
  for (let i = 0; i <= unlockedStage; i++) {
    const s = STAGES.at(i);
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

  ctx.fillStyle = "#1c140d";
  ctx.fillRect(-3, 4, 6, 14);

  const tiers = Array.of(
    { y: -22, w: 14, h: 16 },
    { y: -12, w: 19, h: 17 },
    { y: -2,  w: 24, h: 18 }
  );
  for (const t of tiers) {
    ctx.fillStyle = "#0d2318";
    ctx.beginPath();
    ctx.moveTo(0, t.y);
    ctx.lineTo(t.w, t.y + t.h);
    ctx.lineTo(-t.w, t.y + t.h);
    ctx.closePath();
    ctx.fill();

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

  ctx.strokeStyle = "rgba(15, 18, 24, 0.55)";
  ctx.lineWidth = 0.8;
  for (let sy = topY + 28; sy < bottomY - 8; sy += 12) {
    ctx.beginPath();
    ctx.moveTo(x + 2, sy);
    ctx.lineTo(x + w - 2, sy);
    ctx.stroke();
  }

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

  ctx.fillStyle = "#2d4c1e";
  ctx.beginPath();
  ctx.arc(x + 4, bottomY - 6, 8, 0, Math.PI * 2);
  ctx.arc(x + w - 4, bottomY - 10, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDetailedGothicSpire(cx, bottomY, w, h, roofH, roofColor) {
  const topY = bottomY - h;
  const peakY = topY - roofH;

  ctx.fillStyle = "#cfc5b2";
  ctx.fillRect(cx - w / 2, topY, w * 0.62, h);
  ctx.fillStyle = "#968a75";
  ctx.fillRect(cx - w / 2 + w * 0.62, topY, w * 0.38, h);

  ctx.strokeStyle = "#241f18";
  ctx.lineWidth = 0.9;
  ctx.strokeRect(cx - w / 2, topY, w, h);

  // 石積み目地と水平コーニス
  ctx.strokeStyle = "rgba(45, 38, 30, 0.42)";
  ctx.lineWidth = 0.6;
  for (let sy = topY + 8; sy < bottomY - 4; sy += 8) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, sy);
    ctx.lineTo(cx + w / 2, sy);
    ctx.stroke();
  }

  ctx.fillStyle = "#e6dec8";
  ctx.fillRect(cx - w / 2 - 1, topY - 1, w + 2, 2);
  if (h > 36) {
    ctx.fillRect(cx - w / 2 - 1, topY + h * 0.48, w + 2, 1.8);
  }

  // 急勾配の尖塔屋根
  ctx.fillStyle = roofColor;
  ctx.strokeStyle = "#1c1917";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(cx + w / 2 + 1.5, topY);
  ctx.lineTo(cx - w / 2 - 1.5, topY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(10, 12, 16, 0.38)";
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(cx + w / 2 + 1.5, topY);
  ctx.lineTo(cx + 0.5, topY);
  ctx.closePath();
  ctx.fill();

  // 十字フィニアル
  ctx.strokeStyle = "#3f382e";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(cx, peakY - 4);
  ctx.moveTo(cx - 1.8, peakY - 2.5);
  ctx.lineTo(cx + 1.8, peakY - 2.5);
  ctx.stroke();

  // ランセット窓
  if (w >= 9 && h >= 20) {
    const winW = Math.max(2.4, w * 0.25);
    const winH = Math.min(9, h * 0.22);
    const wx = cx - winW / 2;
    const wy = topY + 5;
    ctx.fillStyle = "#1f1b16";
    ctx.fillRect(wx, wy, winW, winH);
    ctx.beginPath();
    ctx.arc(cx, wy, winW / 2, Math.PI, 0);
    ctx.fill();
  }
}

function drawDetailedGothicCathedral() {
  const baseX = 206;
  const baseY = 508;

  ctx.save();

  // 1. 城壁と外周城郭の石積み基壇
  ctx.fillStyle = "#8a7f6c";
  ctx.strokeStyle = "#26211a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(baseX - 86, baseY);
ctx.lineTo(baseX - 78, baseY - 22);
ctx.lineTo(baseX + 78, baseY - 22);
ctx.lineTo(baseX + 86, baseY);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 城壁の狭間（クレネル）
ctx.fillStyle = "#cfc5b2";
for (let bx = baseX - 76; bx <= baseX + 72; bx += 8) {
ctx.fillRect(bx, baseY - 25, 5, 3);
}
// 2. 後列の遠景小尖塔群
drawDetailedGothicSpire(baseX - 58, baseY - 20, 10, 44, 15, "#363940");
drawDetailedGothicSpire(baseX - 38, baseY - 20, 11, 58, 18, "#474139");
drawDetailedGothicSpire(baseX + 38, baseY - 20, 11, 58, 18, "#474139");
drawDetailedGothicSpire(baseX + 58, baseY - 20, 10, 44, 15, "#363940");
// 3. 中央主聖堂の身廊＆翼廊ファサード
const naveW = 46;
const naveH = 68;
const naveX = baseX - naveW / 2;
const naveY = baseY - 20 - naveH;
ctx.fillStyle = "#d6ccb8";
ctx.fillRect(naveX, naveY, naveW * 0.65, naveH);
ctx.fillStyle = "#a69a84";
ctx.fillRect(naveX + naveW * 0.65, naveY, naveW * 0.35, naveH);
ctx.strokeStyle = "#26211a";
ctx.lineWidth = 1;
ctx.strokeRect(naveX, naveY, naveW, naveH);
// 石積み横線
ctx.strokeStyle = "rgba(45, 38, 30, 0.35)";
ctx.lineWidth = 0.6;
for (let sy = naveY + 6; sy < baseY - 20; sy += 6) {
ctx.beginPath();
ctx.moveTo(naveX, sy);
ctx.lineTo(naveX + naveW, sy);
ctx.stroke();
}
// 三角破風（ペディメント）と頂上主尖塔
ctx.fillStyle = "#cfc5b2";
ctx.strokeStyle = "#26211a";
ctx.lineWidth = 0.9;
ctx.beginPath();
ctx.moveTo(baseX, naveY - 20);
ctx.lineTo(naveX + naveW + 2, naveY);
ctx.lineTo(naveX - 2, naveY);
ctx.closePath();
ctx.fill();
ctx.stroke();
drawDetailedGothicSpire(baseX, naveY - 18, 10, 16, 16, "#6e5832");
// 4. 薔薇窓（ローズウィンドウ）の細密彫刻
const roseY = naveY + 15;
ctx.fillStyle = "#1f1b16";
ctx.beginPath();
ctx.arc(baseX, roseY, 6.5, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#ebe4d5";
ctx.lineWidth = 1;
ctx.stroke();
ctx.strokeStyle = "#a69a84";
ctx.lineWidth = 0.6;
for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
ctx.beginPath();
ctx.moveTo(baseX, roseY);
ctx.lineTo(baseX + Math.cos(a) * 6, roseY + Math.sin(a) * 6);
ctx.stroke();
}
// 盲アーチ列柱（トリフォリウム）
ctx.fillStyle = "#2b251e";
for (let ax = naveX + 4; ax <= naveX + naveW - 6; ax += 4.5) {
if (Math.abs(ax - baseX) < 8) continue;
ctx.fillRect(ax, naveY + 9, 2, 10);
}
// 5. 左右から中央聖堂を支える多層フライングバットレス（飛梁）
const buttressLevels = Array.of(0, 11, 22);
for (const dy of buttressLevels) {
ctx.strokeStyle = "#26211a";
ctx.lineWidth = 3.2;
ctx.beginPath();
ctx.moveTo(baseX - 48, naveY + 24 + dy);
ctx.quadraticCurveTo(baseX - 35, naveY + 16 + dy, baseX - 22, naveY + 14 + dy);
ctx.moveTo(baseX + 48, naveY + 24 + dy);
ctx.quadraticCurveTo(baseX + 35, naveY + 16 + dy, baseX + 22, naveY + 14 + dy);
ctx.stroke();
ctx.strokeStyle = "#dfd6c5";
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.moveTo(baseX - 48, naveY + 24 + dy);
ctx.quadraticCurveTo(baseX - 35, naveY + 16 + dy, baseX - 22, naveY + 14 + dy);
ctx.moveTo(baseX + 48, naveY + 24 + dy);
ctx.quadraticCurveTo(baseX + 35, naveY + 16 + dy, baseX + 22, naveY + 14 + dy);
ctx.stroke();
}
// 6. 前列の双子大尖塔と控え壁タワー
drawDetailedGothicSpire(baseX - 26, baseY - 18, 12, 74, 20, "#363940");
drawDetailedGothicSpire(baseX + 26, baseY - 18, 12, 74, 20, "#363940");
drawDetailedGothicSpire(baseX - 50, baseY - 16, 11, 52, 16, "#474139");
drawDetailedGothicSpire(baseX + 50, baseY - 16, 11, 52, 16, "#474139");
drawDetailedGothicSpire(baseX - 70, baseY - 12, 12, 38, 14, "#363940");
drawDetailedGothicSpire(baseX + 70, baseY - 12, 12, 38, 14, "#363940");
// 7. 正面大階段と尖頭アーチ正門
ctx.fillStyle = "#dfd6c5";
ctx.strokeStyle = "#4a4236";
ctx.lineWidth = 0.8;
ctx.beginPath();
ctx.moveTo(baseX - 10, baseY - 34);
ctx.lineTo(baseX + 10, baseY - 34);
ctx.lineTo(baseX + 18, baseY);
ctx.lineTo(baseX - 18, baseY);
ctx.closePath();
ctx.fill();
ctx.stroke();
for (let sy = baseY - 30; sy < baseY; sy += 4) {
const r = (sy - (baseY - 34)) / 34;
ctx.beginPath();
ctx.moveTo(baseX - 10 - r * 8, sy);
ctx.lineTo(baseX + 10 + r * 8, sy);
ctx.stroke();
}
// 正門アーチ
ctx.fillStyle = "#1c1813";
ctx.fillRect(baseX - 5, baseY - 46, 10, 12);
ctx.beginPath();
ctx.arc(baseX, baseY - 46, 5, Math.PI, 0);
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
ctx.translate(0, -mapCameraY);
// 1. 標高によって移り変わる霊峰の空グラデーション
const skyGrad = ctx.createLinearGradient(0, 0, 0, MAP_WORLD_HEIGHT);
skyGrad.addColorStop(0.0,  "#5e491c");
skyGrad.addColorStop(0.18, "#292738");
skyGrad.addColorStop(0.42, "#19263b");
skyGrad.addColorStop(0.62, "#3b3832");
skyGrad.addColorStop(1.0,  "#0c1b17");
ctx.fillStyle = skyGrad;
ctx.fillRect(0, 0, GAME_WIDTH, MAP_WORLD_HEIGHT);
// 高高度の星屑
ctx.fillStyle = "rgba(254, 249, 195, 0.65)";
for (let i = 0; i < 36; i++) {
const sx = (i * 97 + 41) % GAME_WIDTH;
const sy = 52 + ((i * 73) % 340);
const twinkle = 0.4 + Math.sin(mapTime * 2.5 + i) * 0.4;
ctx.globalAlpha = Math.max(0.1, twinkle);
ctx.fillRect(sx, sy, (i % 3 === 0) ? 2 : 1.2, (i % 3 === 0) ? 2 : 1.2);
}
ctx.globalAlpha = 1.0;
// 遠景に連なる霊峰の稜線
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
// 2. 霊峰本体
const mountainGrad = ctx.createLinearGradient(0, 110, 0, MAP_WORLD_HEIGHT);
mountainGrad.addColorStop(0.0,  "#6b5628");
mountainGrad.addColorStop(0.24, "#24354d");
mountainGrad.addColorStop(0.52, "#453f36");
mountainGrad.addColorStop(0.76, "#28332c");
mountainGrad.addColorStop(1.0,  "#13291e");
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
ctx.strokeStyle = "rgba(229, 193, 108, 0.28)";
ctx.lineWidth = 1.6;
ctx.stroke();
// 右斜面の立体陰影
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
drawCliffStratification(135, 835, 315, 835, 28);
drawCliffStratification(335, 675, 515, 675, 30);
drawCliffStratification(118, 512, 325, 512, 32);
drawCliffStratification(330, 350, 490, 350, 30);
// 3. 標高ごとのランドマーク建築・自然ディテール
// --- 【STAGE 1：霧深き麓の古森】 ---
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
ctx.fillStyle = "#334155";
ctx.fillRect(156, 792, 6, 24);
ctx.fillRect(152, 788, 14, 4);
ctx.fillStyle = "#fde047";
ctx.fillRect(157, 784, 4, 4);
const forestCoords = Array.of(
{ x: 48,  y: 830, s: 1.25 },
{ x: 88,  y: 805, s: 1.15 },
{ x: 124, y: 845, s: 1.3  },
{ x: 145, y: 780, s: 0.95 },
{ x: 285, y: 825, s: 1.1  },
{ x: 345, y: 840, s: 1.25 },
{ x: 495, y: 810, s: 1.2  },
{ x: 555, y: 835, s: 1.35 },
{ x: 602, y: 795, s: 1.15 }
);
for (const fc of forestCoords) {
drawPineTreeCluster(fc.x, fc.y, fc.s);
}
// --- 【STAGE 2：山腹のゴシック廃墟】 ---
drawGothicRuinTower(375, 668, 28, 78, false);
drawGothicRuinTower(408, 665, 36, 102, false);
drawGothicRuinTower(452, 670, 26, 68, true);
ctx.strokeStyle = "#333b48";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.arc(348, 668, 18, Math.PI, 0);
ctx.stroke();
ctx.lineWidth = 1;
// --- 【STAGE 3：白亜のゴシック大聖堂（発光なし・高精細彫刻）】 ---
drawDetailedGothicCathedral();
// --- 【STAGE 4：霊峰中腹の魔導巨塔】 ---
const mageTowers = Array.of(
{ x: 378, y: 274, w: 18, h: 62 },
{ x: 404, y: 248, w: 24, h: 88 },
{ x: 438, y: 268, w: 20, h: 68 }
);
for (const mt of mageTowers) {
ctx.fillStyle = "#132238";
ctx.strokeStyle = "#38bdf8";
ctx.lineWidth = 1.1;
ctx.fillRect(mt.x, mt.y, mt.w, mt.h);
ctx.strokeRect(mt.x, mt.y, mt.w, mt.h);
ctx.fillStyle = "#7dd3fc";
ctx.beginPath();
ctx.moveTo(mt.x + mt.w / 2, mt.y - 14);
ctx.lineTo(mt.x + mt.w - 3, mt.y);
ctx.lineTo(mt.x + 3, mt.y);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "rgba(56, 189, 248, 0.65)";
ctx.fillRect(mt.x + mt.w / 2 - 1.5, mt.y + 8, 3, mt.h - 16);
}
const floatOffset = Math.sin(mapTime * 3) * 4;
ctx.fillStyle = "#38bdf8";
ctx.beginPath();
ctx.moveTo(364, 290 + floatOffset);
ctx.lineTo(369, 298 + floatOffset);
ctx.lineTo(364, 306 + floatOffset);
ctx.lineTo(359, 298 + floatOffset);
ctx.closePath();
ctx.fill();
// --- 【FINAL：山頂の天上門・創造神の聖域】 ---
const summitGlow = ctx.createRadialGradient(320, 130, 8, 320, 130, 185);
summitGlow.addColorStop(0.0, "rgba(255, 255, 255, 0.65)");
summitGlow.addColorStop(0.38, "rgba(254, 240, 138, 0.32)");
summitGlow.addColorStop(1.0, "rgba(234, 179, 8, 0)");
ctx.fillStyle = summitGlow;
ctx.beginPath();
ctx.arc(320, 130, 185, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "rgba(241, 245, 249, 0.24)";
const summitClouds = Array.of(
{ x: 185, y: 185, rx: 52, ry: 12 },
{ x: 455, y: 185, rx: 52, ry: 12 },
{ x: 235, y: 205, rx: 45, ry: 10 },
{ x: 405, y: 205, rx: 45, ry: 10 }
);
for (const sc of summitClouds) {
ctx.beginPath();
ctx.ellipse(sc.x, sc.y, sc.rx, sc.ry, 0, 0, Math.PI * 2);
ctx.fill();
}
ctx.fillStyle = "#e2e8f0";
ctx.beginPath();
ctx.moveTo(276, 152);
ctx.lineTo(364, 152);
ctx.lineTo(395, 192);
ctx.lineTo(245, 192);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#f8fafc";
ctx.strokeStyle = "#94a3b8";
ctx.lineWidth = 1;
const pillars = Array.of(286, 300, 334, 348);
for (const px of pillars) {
ctx.fillRect(px, 102, 6, 50);
ctx.strokeRect(px, 102, 6, 50);
}
ctx.strokeStyle = "#facc15";
ctx.lineWidth = 3;
ctx.strokeRect(304, 106, 32, 42);
ctx.beginPath();
ctx.arc(320, 106, 16, Math.PI, 0);
ctx.stroke();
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
// 4. 巡礼の山道
const pathControlPoints = Array.of(
{ cx: 345, cy: 760 },
{ cx: 310, cy: 565 },
{ cx: 315, cy: 420 },
{ cx: 410, cy: 225 }
);
for (let i = 0; i < STAGES.length - 1; i++) {
const a = STAGES.at(i);
const b = STAGES.at(i + 1);
const cp = pathControlPoints.at(i);
ctx.beginPath();
ctx.moveTo(a.x, a.y);
ctx.quadraticCurveTo(cp.cx, cp.cy, b.x, b.y);
ctx.strokeStyle = "rgba(8, 10, 15, 0.85)";
ctx.lineWidth = 11;
ctx.setLineDash(Array.of());
ctx.stroke();
ctx.beginPath();
ctx.moveTo(a.x, a.y);
ctx.quadraticCurveTo(cp.cx, cp.cy, b.x, b.y);
if (i < unlockedStage) {
ctx.strokeStyle = "#e5c16c";
ctx.lineWidth = 4.5;
ctx.setLineDash(Array.of());
} else {
ctx.strokeStyle = "rgba(203, 213, 225, 0.45)";
ctx.lineWidth = 2.5;
ctx.setLineDash(Array.of(6, 6));
}
ctx.stroke();
}
ctx.setLineDash(Array.of());
ctx.lineWidth = 1;
// 5. 各ステージ拠点の紋章ノード
for (let i = 0; i < STAGES.length; i++) {
const s = STAGES.at(i);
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
ctx.fillStyle = "#0b0d13";
ctx.beginPath();
ctx.arc(s.x, s.y, 17, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = isUnlocked ? "#e5c16c" : "#475569";
ctx.lineWidth = 2.2;
ctx.stroke();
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
// 6. プレイヤー（黒鋼の騎士）の登山アイコン
const hop = Math.abs(Math.sin(mapTime * 6)) * 5;
ctx.drawImage(playerImg, 0, 0, FRAME_SIZE, FRAME_SIZE, mapBirdX - 16, mapBirdY - 46 - hop, 32, 32);
if (hasCrown) {
drawCrown(mapBirdX + 2, mapBirdY - 44 - hop);
}
ctx.restore();
// 7. 画面固定UIフレーム
ctx.fillStyle = "#090a0f";
ctx.fillRect(0, 0, GAME_WIDTH, 40);
ctx.fillStyle = "#c8a45d";
ctx.fillRect(0, 39, GAME_WIDTH, 1.5);
ctx.fillStyle = "#f8fafc";
ctx.font = "700 18px 'Cinzel', Georgia, serif";
ctx.textAlign = "center";
ctx.fillText("WORLD MAP - 創造神への霊峰  [DATA " + (activeSaveSlot + 1) + "]", GAME_WIDTH / 2, 26);
const altPercent = Math.round(((MAP_WORLD_HEIGHT - mapBirdY - 105) / (MAP_WORLD_HEIGHT - 250)) * 100);
const clampedAlt = Math.max(0, Math.min(100, altPercent));
ctx.textAlign = "right";
ctx.font = "600 11px 'Cinzel', monospace";
ctx.fillStyle = "#e5c16c";
ctx.fillText("ALT " + clampedAlt + "%", GAME_WIDTH - 14, 25);
const cur = STAGES.at(selectedStage);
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