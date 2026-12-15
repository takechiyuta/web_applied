// ワールドマップ：5つの世界をつなぐステージ選択画面 ＋ セーブデータ連携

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
  const dateStr = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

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

// 全ステージ共通：ステージ選択 → 画面＆音楽フェードアウト → ロード画面 → ステージ開始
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
  const sea = ctx.createLinearGradient(0, 0, GAME_WIDTH, 0);
  sea.addColorStop(0, "#0284c7");
  sea.addColorStop(0.75, "#1e3a8a");
  sea.addColorStop(1, "#fef08a");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.fillStyle = "#16a34a";
  ctx.fillRect(30, 55, 125, 250);
  ctx.fillStyle = "#65a30d";
  ctx.fillRect(155, 55, 110, 250);
  ctx.fillStyle = "#3f3f46";
  ctx.fillRect(265, 55, 110, 250);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(375, 55, 115, 250);
  ctx.fillStyle = "#fef9c3";
  ctx.fillRect(490, 55, 120, 250);

  ctx.fillStyle = "#14532d";
  ctx.beginPath();
  ctx.arc(75, 130, 24, 0, Math.PI * 2);
  ctx.arc(105, 145, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#57534e";
  ctx.fillRect(180, 215, 24, 55);
  ctx.fillRect(212, 230, 22, 40);

  ctx.fillStyle = "#78350f";
  ctx.fillRect(295, 125, 45, 30);

  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(410, 205, 20, 65);
  ctx.fillRect(438, 190, 24, 80);

  ctx.strokeStyle = "#eab308";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(555, 105, 26 + Math.sin(mapTime * 4) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;

  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  for (let i = 0; i < 4; i++) {
    const cx = ((mapTime * (15 + i * 5) + i * 170) % 680) - 20;
    const cy = 75 + i * 55;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.arc(cx + 16, cy + 4, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 0, GAME_WIDTH, 40);
  ctx.fillStyle = "#1e293b";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`WORLD MAP - 創造神への道  [DATA ${activeSaveSlot + 1}]`, GAME_WIDTH / 2, 27);

  for (let i = 0; i < STAGES.length - 1; i++) {
    const a = STAGES[i];
    const b = STAGES[i + 1];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (i < unlockedStage) {
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 10;
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 6]);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.lineWidth = 1;

  for (let i = 0; i < STAGES.length; i++) {
    const s = STAGES[i];
    const isUnlocked = i <= unlockedStage;

    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(s.x, s.y, 18, 0, Math.PI * 2);
    ctx.fill();

    if (!isUnlocked) {
      ctx.fillStyle = "#64748b";
    } else if (i < unlockedStage) {
      ctx.fillStyle = "#38bdf8";
    } else {
      ctx.fillStyle = s.isBoss ? "#eab308" : "#ef4444";
    }
    ctx.beginPath();
    ctx.arc(s.x, s.y, 12, 0, Math.PI * 2);
    ctx.fill();

    if (!isUnlocked) {
      ctx.fillStyle = "#facc15";
      ctx.fillRect(s.x - 6, s.y - 2, 12, 9);
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x - 4, s.y - 7, 8, 5);
      ctx.lineWidth = 1;
    }
  }

  const hop = Math.abs(Math.sin(mapTime * 6)) * 5;
  ctx.drawImage(playerImg, 0, 0, FRAME_SIZE, FRAME_SIZE, mapBirdX - 16, mapBirdY - 44 - hop, 32, 32);

  if (hasCrown) {
    drawCrown(mapBirdX + 2, mapBirdY - 42 - hop);
  }

  const cur = STAGES[selectedStage];
  const goalText = cur.isBoss ? "目標：創造神を撃破せよ！" : "中ボス出現：" + cur.goal + "体撃破";
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 315, GAME_WIDTH, 45);
  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px sans-serif";
  ctx.fillText(cur.name + "（" + goalText + "）  [WASD/クリック:選択・Enter:出発・T:タイトル]", GAME_WIDTH / 2, 343);
  ctx.textAlign = "left";
  ctx.font = "14px monospace";
}
