// ワールドマップ：ステージ選択・移動・描き方

// ステージの一覧（場所・名前・クリア条件・敵の数・ファイアバーの数・追いかける敵の数）
const STAGES = [
  { id: 0, name: "1-1 はじまりの草原",   x: 130, y: 250, goal: 5,  chasers: 0, bars: 0 },
  { id: 1, name: "1-2 回転の橋",         x: 260, y: 150, goal: 8,  chasers: 1, bars: 1 },
  { id: 2, name: "1-3 追跡者の森",       x: 400, y: 240, goal: 12, chasers: 2, bars: 1 },
  { id: 3, name: "1-4 炎と影の砦（BOSS）", x: 520, y: 120, goal: 16, chasers: 2, bars: 2 }
];

let unlockedStage = 0;   // どこまで進めるか（0 なら 1-1 まで）
let selectedStage = 0;   // 今カーソルが合っているステージ

// マップの最初の状態に戻す
function resetMap() {
  unlockedStage = 0;
  selectedStage = 0;
}

// 今のステージに合わせて敵・ギミックを配置する
function setupStageData(stageIndex) {
  const s = STAGES[stageIndex];

  // ファイアバーの数をステージごとに調整
  bars = [];
  if (s.bars >= 1) {
    bars.push(createBar(320, 190, 1.5));
  }
  if (s.bars >= 2) {
    bars.push(createBar(180, 150, -1.8));
    bars.push(createBar(460, 150, 1.8));
  }

  // 追いかける敵の数をステージごとに調整
  chasers = [];
  if (s.chasers >= 1) {
    chasers.push(createChaser(560, 180));
  }
  if (s.chasers >= 2) {
    chasers.push(createChaser(80, 140));
  }
}

// マップ上でのキー操作（左右で移動、Enter で決定）
document.addEventListener("keydown", (e) => {
  if (gameState !== "map") {
    return;
  }
  if (e.code === "ArrowRight" || e.code === "ArrowUp") {
    selectedStage = Math.min(unlockedStage, selectedStage + 1);
  }
  if (e.code === "ArrowLeft" || e.code === "ArrowDown") {
    selectedStage = Math.max(0, selectedStage - 1);
  }
  if (e.code === "Enter") {
    enterSelectedStage();
  }
});

// マップ上でのクリック操作（丸をクリックで移動、選択中なら決定）
canvas.addEventListener("pointerup", () => {
  if (gameState !== "map") {
    return;
  }
  for (let i = 0; i <= unlockedStage; i++) {
    const s = STAGES[i];
    const dist = Math.hypot(mouse.x - s.x, mouse.y - s.y);
    if (dist <= 24) {
      if (selectedStage === i) {
        enterSelectedStage();
      } else {
        selectedStage = i;
      }
      return;
    }
  }
});

// 選んだステージを開始する
function enterSelectedStage() {
  resetGame();
  setupStageData(selectedStage);
  gameState = "play";
}

// ワールドマップを描く
function drawMap() {
  // 海の背景
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 緑の島（角丸風の大きな地形）
  ctx.fillStyle = "#15803d";
  ctx.fillRect(50, 55, 540, 250);
  ctx.fillStyle = "#22c55e";
  ctx.fillRect(60, 65, 520, 230);

  // 上部のタイトル帯（画像風の黄色い枠）
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 0, canvas.width, 40);
  ctx.fillStyle = "#1e293b";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WORLD 1 : HOP FOREST", canvas.width / 2, 27);

  // ステージをつなぐ砂の道
  ctx.lineWidth = 14;
  ctx.strokeStyle = "#fde68a";
  ctx.beginPath();
  for (let i = 0; i < STAGES.length; i++) {
    const s = STAGES[i];
    if (i === 0) {
      ctx.moveTo(s.x, s.y);
    } else {
      ctx.lineTo(s.x, s.y);
    }
  }
  ctx.stroke();
  ctx.lineWidth = 1;

  // 各ステージの地点（丸と鍵マーク）
  for (let i = 0; i < STAGES.length; i++) {
    const s = STAGES[i];
    const isUnlocked = i <= unlockedStage;

    // 外枠
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(s.x, s.y, 18, 0, Math.PI * 2);
    ctx.fill();

    // 中の丸（開放済みは赤・クリア済みは青・未開放は灰色）
    if (!isUnlocked) {
      ctx.fillStyle = "#64748b";
    } else if (i < unlockedStage) {
      ctx.fillStyle = "#38bdf8";
    } else {
      ctx.fillStyle = "#ef4444";
    }
    ctx.beginPath();
    ctx.arc(s.x, s.y, 12, 0, Math.PI * 2);
    ctx.fill();

    // 未開放ステージには鍵マークを描く
    if (!isUnlocked) {
      ctx.fillStyle = "#facc15";
      ctx.fillRect(s.x - 6, s.y - 2, 12, 9);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x - 4, s.y - 7, 8, 5);
      ctx.lineWidth = 1;
    }
  }

  // 選択中のステージの上にプレイヤー（鳥）のアイコンを置く
  const cur = STAGES[selectedStage];
  ctx.drawImage(playerImg, 0, 0, FRAME_SIZE, FRAME_SIZE, cur.x - 16, cur.y - 44, 32, 32);

  // 下部のステージ情報バー
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 315, canvas.width, 45);
  ctx.fillStyle = "#e8eeff";
  ctx.font = "15px sans-serif";
  ctx.fillText(cur.name + " （目標：" + cur.goal + "体撃破）  [←→ / クリックで移動・Enterで出発]", canvas.width / 2, 343);
  ctx.textAlign = "left";
  ctx.font = "14px monospace";
}
