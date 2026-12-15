// ワールドマップ：5つの世界をつなぐダークファンタジー調ステージ選択画面 ＋ セーブデータ連携

const STAGES = [
  { id: 0, name: "STAGE 1 : 木漏れ日の森",       x: 85,  y: 250, goal: 5,  chasers: 0, bars: 0, isBoss: false },
  { id: 1, name: "STAGE 2 : 緑の廃墟都市",       x: 200, y: 155, goal: 8,  chasers: 1, bars: 1, isBoss: false },
  { id: 2, name: "STAGE 3 : 路地裏のスラム街",   x: 320, y: 245, goal: 10, chasers: 1, bars: 1, isBoss: false },
  { id: 3, name: "STAGE 4 : 蒼白い未来都市",     x: 440, y: 155, goal: 14, chasers: 2, bars: 2, isBoss: false },
  { id: 4, name: "FINAL : 天上の門・創造神戦",   x: 555, y: 105, goal: 1,  chasers: 0, bars: 0, isBoss: true }
];

const SAVE_STORAGE_KEY = "hopbird_save_slots_v1";
const SAVE_SLOT_COUNT = 3;

let activeSaveSlot = 0;
let unlockedStage = 0;
let selectedStage = 0;
let mapInputWait = 0;
let mapTime = 0;

let mapBirdX = 85;
let mapBirdY = 250;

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
  mapInputWait = 0.25;
  return true;
}

function resetMap() {
  unlockedStage = 0;
  selectedStage = 0;
  mapBirdX = STAGES[0].x;
  mapBirdY = STAGES[0].y;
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
  mapBirdX += (target.x - mapBirdX) * 10 * dt;
  mapBirdY += (target.y - mapBirdY) * 10 * dt;
}

document.addEventListener("keydown", (e) => {
  if (gameState !== "map" || mapInputWait > 0) {
    return;
  }
  if (typeof fadeMode !== "undefined" && fadeMode === "out") {
    return;
  }
  if (e.code === "ArrowRight" || e.code === "ArrowUp" || e.code === "KeyD" || e.code === "KeyW") {
    selectedStage = Math.min(unlockedStage, selectedStage + 1);
  }
  if (e.code === "ArrowLeft" || e.code === "ArrowDown" || e.code === "KeyA" || e.code === "KeyS") {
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
  for (let i = 0; i <= unlockedStage; i++) {
    const s = STAGES[i];
    const dist = Math.hypot(mouse.x - s.x, mouse.y - s.y);
    if (dist <= 26) {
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

function drawMap() {
  // 1. 幻想的かつ重厚な黄昏〜天上の空グラデーション（暗くなりすぎない明度設計）
  const skyGrad = ctx.createLinearGradient(0, 40, GAME_WIDTH, 315);
  skyGrad.addColorStop(0.0, "#132a24");
  skyGrad.addColorStop(0.26, "#252c37");
  skyGrad.addColorStop(0.52, "#24222b");
  skyGrad.addColorStop(0.76, "#1b2e46");
  skyGrad.addColorStop(1.0, "#6e5623");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 40, GAME_WIDTH, 275);

  // 天上の門からの柔らかな神光（右上の視認性と神秘性を確保）
  const sanctuaryGlow = ctx.createRadialGradient(555, 105, 10, 555, 105, 195);
  sanctuaryGlow.addColorStop(0, "rgba(254, 240, 138, 0.55)");
  sanctuaryGlow.addColorStop(0.45, "rgba(234, 179, 8, 0.22)");
  sanctuaryGlow.addColorStop(1, "rgba(234, 179, 8, 0)");
  ctx.fillStyle = sanctuaryGlow;
  ctx.fillRect(340, 40, 300, 275);

  // 遠景の連なる山脈シルエット（大地の奥行き）
  ctx.fillStyle = "rgba(15, 20, 28, 0.52)";
  ctx.beginPath();
  ctx.moveTo(0, 315);
  ctx.lineTo(0, 185);
  ctx.lineTo(80, 145);
  ctx.lineTo(165, 180);
  ctx.lineTo(255, 120);
  ctx.lineTo(350, 175);
  ctx.lineTo(445, 115);
  ctx.lineTo(540, 82);
  ctx.lineTo(640, 110);
  ctx.lineTo(640, 315);
  ctx.closePath();
  ctx.fill();

  // 2. 5つの世界をつなぐ大地・地形アート
  const terrainGrad = ctx.createLinearGradient(0, 160, GAME_WIDTH, 315);
  terrainGrad.addColorStop(0.0, "#193829");
  terrainGrad.addColorStop(0.26, "#2b362b");
  terrainGrad.addColorStop(0.52, "#2c2927");
  terrainGrad.addColorStop(0.76, "#1e2f44");
  terrainGrad.addColorStop(1.0, "#4e3d1c");
  ctx.fillStyle = terrainGrad;
  ctx.beginPath();
  ctx.moveTo(0, 315);
  ctx.lineTo(0, 220);
  ctx.quadraticCurveTo(110, 205, 195, 145);
  ctx.quadraticCurveTo(270, 195, 335, 220);
  ctx.quadraticCurveTo(410, 165, 470, 130);
  ctx.quadraticCurveTo(540, 95, 640, 95);
  ctx.lineTo(640, 315);
  ctx.closePath();
  ctx.fill();

  // 大地の稜線ハイライト
  ctx.strokeStyle = "rgba(218, 178, 92, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // --- エリア1：深森の古木群 ---
  ctx.fillStyle = "#12291f";
  const forestTrees = Array.of(
    { x: 48, y: 205, r: 24 },
    { x: 76, y: 192, r: 28 },
    { x: 112, y: 210, r: 22 },
    { x: 58, y: 275, r: 20 },
    { x: 122, y: 278, r: 25 }
  );
  for (const t of forestTrees) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(74, 222, 128, 0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // --- エリア2：朽ちたゴシック大聖堂と廃墟塔 ---
  ctx.fillStyle = "#333b48";
  ctx.strokeStyle = "#181c24";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(182, 148);
  ctx.lineTo(182, 95);
  ctx.lineTo(195, 68);
  ctx.lineTo(208, 95);
  ctx.lineTo(208, 148);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillRect(172, 202, 24, 52);
  ctx.strokeRect(172, 202, 24, 52);
  ctx.fillRect(204, 216, 22, 38);
  ctx.strokeRect(204, 216, 22, 38);

  ctx.fillStyle = "#365314";
  ctx.beginPath();
  ctx.arc(178, 250, 14, 0, Math.PI * 2);
  ctx.arc(218, 250, 12, 0, Math.PI * 2);
  ctx.fill();

  // --- エリア3：煤煙スラムの工場群・煙突 ---
  ctx.fillStyle = "#27272a";
  ctx.strokeStyle = "#121215";
  ctx.fillRect(292, 165, 12, 52);
  ctx.fillRect(342, 178, 10, 44);
  ctx.fillRect(284, 205, 42, 34);
  ctx.strokeRect(284, 205, 42, 34);

  ctx.fillStyle = "rgba(245, 158, 11, 0.65)";
  ctx.fillRect(294, 216, 6, 8);
  ctx.fillRect(312, 216, 6, 8);

  // --- エリア4：蒼白い魔導巨塔 ---
  ctx.fillStyle = "#17253b";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 1;
  ctx.fillRect(418, 192, 18, 66);
  ctx.strokeRect(418, 192, 18, 66);
  ctx.fillRect(444, 176, 22, 82);
  ctx.strokeRect(444, 176, 22, 82);
  ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
  ctx.fillRect(425, 204, 4, 38);
  ctx.fillRect(453, 190, 4, 52);

  // --- エリア5：天上の門・白亜の聖域 ---
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(525, 132);
  ctx.lineTo(585, 132);
  ctx.lineTo(605, 175);
  ctx.lineTo(505, 175);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(538, 86, 34, 36);
  ctx.beginPath();
  ctx.arc(555, 86, 17, Math.PI, 0);
  ctx.stroke();

  ctx.strokeStyle = "rgba(254, 240, 138, 0.75)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(555, 105, 28 + Math.sin(mapTime * 3.5) * 3, 0, Math.PI * 2);
  ctx.stroke();

  // 3. 漂う淡い霧のレイヤー
  ctx.fillStyle = "rgba(203, 213, 225, 0.11)";
  for (let i = 0; i < 4; i++) {
    const cx = ((mapTime * (12 + i * 4) + i * 175) % 720) - 40;
    const cy = 92 + i * 52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 28, cy + 5, 32, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. ステージ間をつなぐ巡礼の道
  for (let i = 0; i < STAGES.length - 1; i++) {
    const a = STAGES[i];
    const b = STAGES[i + 1];

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = "rgba(10, 12, 18, 0.75)";
    ctx.lineWidth = 9;
    ctx.setLineDash([]);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (i < unlockedStage) {
      ctx.strokeStyle = "#e5c16c";
      ctx.lineWidth = 4;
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
// 5. 各ステージ拠点の紋章ノード
for (let i = 0; i < STAGES.length; i++) {
const s = STAGES[i];
const isUnlocked = i <= unlockedStage;
const isSelected = i === selectedStage;
if (isSelected) {
const pulseR = 23 + Math.sin(mapTime * 5) * 2.5;
ctx.strokeStyle = "rgba(254, 240, 138, 0.85)";
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.arc(s.x, s.y, pulseR, 0, Math.PI * 2);
ctx.stroke();
}
ctx.fillStyle = "#0f1117";
ctx.beginPath();
ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = isUnlocked ? "#e5c16c" : "#475569";
ctx.lineWidth = 2;
ctx.stroke();
if (!isUnlocked) {
ctx.fillStyle = "#334155";
} else if (i < unlockedStage) {
ctx.fillStyle = "#38bdf8";
} else {
ctx.fillStyle = s.isBoss ? "#facc15" : "#dc2626";
}
ctx.beginPath();
ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
ctx.fill();
if (!isUnlocked) {
ctx.fillStyle = "#cbd5e1";
ctx.fillRect(s.x - 5, s.y - 1, 10, 8);
ctx.strokeStyle = "#cbd5e1";
ctx.lineWidth = 1.6;
ctx.strokeRect(s.x - 3.5, s.y - 6, 7, 5);
ctx.lineWidth = 1;
}
}
// 6. プレイヤー（黒鋼の騎士）の歩行演出
const hop = Math.abs(Math.sin(mapTime * 6)) * 5;
ctx.drawImage(playerImg, 0, 0, FRAME_SIZE, FRAME_SIZE, mapBirdX - 16, mapBirdY - 44 - hop, 32, 32);
if (hasCrown) {
drawCrown(mapBirdX + 2, mapBirdY - 42 - hop);
}
// 7. 上下ダークファンタジー調UIフレーム（黒鉄＋鈍い金縁）
ctx.fillStyle = "#090a0f";
ctx.fillRect(0, 0, GAME_WIDTH, 40);
ctx.fillStyle = "#c8a45d";
ctx.fillRect(0, 39, GAME_WIDTH, 1.5);
ctx.fillStyle = "#f8fafc";
ctx.font = "700 18px 'Cinzel', Georgia, serif";
ctx.textAlign = "center";
ctx.fillText("WORLD MAP - 創造神への道  [DATA " + (activeSaveSlot + 1) + "]", GAME_WIDTH / 2, 26);
const cur = STAGES[selectedStage];
const goalText = cur.isBoss ? "目標：創造神を撃破せよ！" : "中ボス出現：" + cur.goal + "体撃破";
ctx.fillStyle = "#090a0f";
ctx.fillRect(0, 315, GAME_WIDTH, 45);
ctx.fillStyle = "#c8a45d";
ctx.fillRect(0, 315, GAME_WIDTH, 1.5);
ctx.fillStyle = "#fef08a";
ctx.font = "bold 13px sans-serif";
ctx.fillText(cur.name + "（" + goalText + "）", GAME_WIDTH / 2, 334);
ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
ctx.font = "11px sans-serif";
ctx.fillText("[WASD / クリック : 選択]   [Enter : 出発]   [T : タイトルへ戻る]", GAME_WIDTH / 2, 351);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}