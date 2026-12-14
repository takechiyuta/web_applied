// 全体の流れ：ゲームの状態を見て、動かす・描く

let gameState = "title";
let score = 0;
let combo = 0;
let titleTime = 0;

let isAdminMode = false;
let adminNoticeTimer = 0;
let adminNoticeText = "";

function resetGame() {
  resetPlayer();
  resetEnemies();
  resetShield();
  resetBars();
  resetBullets();
  resetChasers();
  resetMidBoss();
  resetBoss();
  resetEffects();
  score = 0;
  combo = 0;
}

function goToMap() {
  resetEffects();
  mapInputWait = 0.25;
  gameState = "map";
}

function returnToTitle() {
  resetEffects();
  resetMap();
  isAdminMode = false;
  gameState = "title";
}

function activateAdminStageJump(stageIdx) {
  isAdminMode = true;
  unlockedStage = STAGES.length - 1;
  selectedStage = stageIdx;
  mapBirdX = STAGES[stageIdx].x;
  mapBirdY = STAGES[stageIdx].y;

  enterSelectedStage();

  adminNoticeText = "ADMIN MODE : " + STAGES[stageIdx].name + " へ移動（無敵ON）";
  adminNoticeTimer = 1.8;
}

function handleAdvanceScreen() {
  initAudio();
  if (gameState === "title") {
    resetMap();
    goToMap();
  } else if (gameState === "clear") {
    if (selectedStage === STAGES.length - 1) {
      returnToTitle();
    } else {
      goToMap();
    }
  } else if (gameState === "gameover") {
    goToMap();
  }
}

document.addEventListener("keydown", (e) => {
  initAudio();

  if (e.ctrlKey && e.shiftKey && e.altKey) {
    const digitMap = {
      Digit1: 0,
      Digit2: 1,
      Digit3: 2,
      Digit4: 3,
      Digit5: 4
    };
    if (e.code in digitMap) {
      e.preventDefault();
      activateAdminStageJump(digitMap[e.code]);
      return;
    }
  }

  if (e.code === "Enter") {
    handleAdvanceScreen();
  }
  if (e.code === "KeyP") {
    if (gameState === "play") {
      gameState = "pause";
    } else if (gameState === "pause") {
      gameState = "play";
    }
  }
  // ポーズ中に T キーを押すとタイトル画面へ戻る
  if (e.code === "KeyT" && gameState === "pause") {
    returnToTitle();
  }
});

canvas.addEventListener("pointerdown", () => {
  initAudio();
  if (gameState === "title" || gameState === "clear" || gameState === "gameover") {
    handleAdvanceScreen();
  }
});

function update(dt) {
  // 現在の画面・ステージに合わせたBGMを自動再生・切り替え
  if (typeof updateBgm === "function") {
    updateBgm(gameState, selectedStage);
  }

  if (adminNoticeTimer > 0) {
    adminNoticeTimer = Math.max(0, adminNoticeTimer - dt);
  }

  if (gameState === "title") {
    titleTime += dt;
    return;
  }

  if (gameState === "map") {
    updateMap(dt);
    return;
  }
  if (gameState !== "play") {
    return;
  }
  const prevBottom = player.y + player.h;
  updatePlayer(dt);

  const curStage = STAGES[selectedStage];
  const isBossDying = boss && boss.state === "dying";

  if (!curStage.isBoss && !midBossSpawned && score >= curStage.goal) {
    spawnMidBoss(selectedStage);
  }

  const isMidBossActive = midBoss && midBoss.alive;
  if (!isBossDying && !isMidBossActive) {
    spawnEnemies(dt);
    spawnChasers(dt);
  }

  updateEnemies(dt);
  collideWithEnemies(prevBottom);
  updateShield(dt);
  collideShieldWithEnemies();
  updateBars(dt);
  collideWithBars();
  updateBullets(dt);
  collideBullets();
  updateChasers(dt);
  collideWithChasers(prevBottom);
  updateMidBoss(dt);
  collideWithMidBoss(prevBottom);
  updateBoss(dt);
  collideWithBoss(prevBottom);
  updateEffects(dt);

  if (isAdminMode) {
    player.hp = MAX_HP;
  }

  const isCleared = curStage.isBoss
    ? (boss && !boss.alive)
    : (midBossSpawned && midBoss && !midBoss.alive);

  if (isCleared) {
    if (selectedStage === STAGES.length - 1) {
      hasCrown = true;
    } else if (selectedStage === unlockedStage && unlockedStage < STAGES.length - 1) {
      unlockedStage = unlockedStage + 1;
    }
    resetEffects();
    gameState = "clear";
    return;
  }

  if (player.hp <= 0) {
    resetEffects();
    gameState = "gameover";
  }
}

// ==========================================
// かわいらしいひよこのドアップ・タイトル画面描画
// ==========================================
function drawCuteTitleScreen() {
  // パステル調のあたたかい空と草原の背景
  const sky = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  sky.addColorStop(0, "#bae6fd");
  sky.addColorStop(0.65, "#fef9c3");
  sky.addColorStop(1, "#bbf7d0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // ふわふわ浮かぶ白い雲
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  const cloudPositions = Array.of(
    { x: 95 + Math.sin(titleTime * 0.7) * 12, y: 72, r: 34 },
    { x: 128 + Math.sin(titleTime * 0.7) * 12, y: 78, r: 26 },
    { x: 520 + Math.cos(titleTime * 0.6) * 14, y: 85, r: 38 },
    { x: 555 + Math.cos(titleTime * 0.6) * 14, y: 92, r: 28 }
  );
  for (const cp of cloudPositions) {
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, cp.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 足元のやわらかい緑の丘
  ctx.fillStyle = "#86efac";
  ctx.beginPath();
  ctx.ellipse(GAME_WIDTH / 2, 365, 380, 75, 0, Math.PI, 0);
  ctx.fill();

  // 小さな花飾り
  const flowers = Array.of(130, 195, 445, 510);
  for (const fx of flowers) {
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.arc(fx, 322, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(fx, 322, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // ひよこの後ろでキラキラ回る光の輪とハート・星
  const birdCenterX = GAME_WIDTH / 2;
  const bounceY = Math.sin(titleTime * 4.5) * 6;
  const birdCenterY = 212 + bounceY;

  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  ctx.beginPath();
  ctx.arc(birdCenterX, birdCenterY, 82, 0, Math.PI * 2);
  ctx.fill();

  // ドット絵のひよこ（32×32）を4.5倍（144×144）にドアップ描画（imageSmoothingEnabled=false でくっきり！）
  const zoomSize = 144;
  const frameIdx = Math.floor(titleTime * 4) % 2;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    playerImg,
    frameIdx * FRAME_SIZE,
    0,
    FRAME_SIZE,
    FRAME_SIZE,
    birdCenterX - zoomSize / 2,
    birdCenterY - zoomSize / 2,
    zoomSize,
    zoomSize
  );
  ctx.restore();

  // ほっぺたのピンク色のチーク（かわいらしさアップ）
  ctx.fillStyle = "rgba(244, 114, 182, 0.45)";
  ctx.beginPath();
  ctx.ellipse(birdCenterX + 18, birdCenterY + 6, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 全クリ済みならドアップのひよこの頭にも大きな王冠を乗せる
  if (hasCrown) {
    drawCrown(birdCenterX + 6, birdCenterY - zoomSize / 2 + 12, 3.0);
  }

  // 周囲に舞う小さな星とハート
  for (let i = 0; i < 6; i++) {
    const ang = titleTime * 1.2 + (Math.PI * 2 * i) / 6;
    const sx = birdCenterX + Math.cos(ang) * 115;
    const sy = birdCenterY + Math.sin(ang) * 68;
    ctx.fillStyle = i % 2 === 0 ? "#facc15" : "#fb7185";
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // かわいらしい丸文字のタイトルロゴ「HOP BIRD」
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "800 54px 'Fredoka', 'M PLUS Rounded 1c', 'Comic Sans MS', sans-serif";
  // ふんわりした茶色の縁取り
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#78350f";
  ctx.strokeText("HOP BIRD", GAME_WIDTH / 2, 86);
  // 明るいクリームイエローの文字
  ctx.fillStyle = "#fde047";
  ctx.fillText("HOP BIRD", GAME_WIDTH / 2, 86);
  ctx.restore();

  // 点滅するスタート案内ボタン風バッジ
  const pulse = 0.85 + Math.sin(titleTime * 5) * 0.15;
  ctx.save();
  ctx.translate(GAME_WIDTH / 2, 326);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#fb7185";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-145, -18, 290, 36, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 15px 'M PLUS Rounded 1c', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("▶ Enter か クリック でスタート！", 0, 6);
  ctx.restore();
}

function drawMessage(text, sub) {
  ctx.fillStyle = "rgba(11, 16, 32, 0.84)";
  ctx.fillRect(50, 105, GAME_WIDTH - 100, 115);
  ctx.fillStyle = "#e8eeff";
  ctx.textAlign = "center";
  ctx.font = "bold 26px 'M PLUS Rounded 1c', sans-serif";
  ctx.fillText(text, GAME_WIDTH / 2, 150);
  ctx.font = "bold 15px 'M PLUS Rounded 1c', sans-serif";
  ctx.fillText(sub, GAME_WIDTH / 2, 190);
  ctx.textAlign = "left";
  ctx.font = "14px monospace";
}

// 画面右上のHUD（ステージとHPバーのみを表示し、余計な数値はすべて非表示）
function drawHud() {
  const curStage = STAGES[selectedStage];
  const isLightBg = selectedStage === 4;
  ctx.fillStyle = isLightBg ? "#1e293b" : "#e8eeff";
  ctx.font = "bold 14px 'M PLUS Rounded 1c', sans-serif";
  ctx.textAlign = "right";

  if (curStage.isBoss) {
    ctx.fillText("FINAL STAGE", GAME_WIDTH - 16, 22);
  } else {
    ctx.fillText("STAGE " + (selectedStage + 1), GAME_WIDTH - 16, 22);
  }
  ctx.textAlign = "left";

  // HPバーのみ表示
  ctx.strokeStyle = isLightBg ? "#1e293b" : "#e8eeff";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(GAME_WIDTH - 136, 30, 120, 12);
  ctx.fillStyle = isAdminMode ? "#facc15" : "#7ef5e1";
  ctx.fillRect(GAME_WIDTH - 136, 30, 120 * Math.max(0, player.hp) / MAX_HP, 12);
  ctx.lineWidth = 1;

  if (isAdminMode) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
    ctx.fillRect(10, GAME_HEIGHT - 28, 175, 20);
    ctx.fillStyle = "#facc15";
    ctx.font = "bold 12px monospace";
    ctx.fillText("ADMIN MODE [Ctrl+Shift+Alt+1~5]", 16, GAME_HEIGHT - 14);
    ctx.font = "14px monospace";
  }
}

function drawAdminNotice() {
  if (adminNoticeTimer <= 0) {
    return;
  }
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 2;
  ctx.fillRect(120, 65, GAME_WIDTH - 240, 34);
  ctx.strokeRect(120, 65, GAME_WIDTH - 240, 34);

  ctx.fillStyle = "#facc15";
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(adminNoticeText, GAME_WIDTH / 2, 87);
  ctx.restore();
}

function draw() {
  resizeCanvas();
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.save();
  if (gameState === "play") {
    applyScreenShake();
  }

  if (gameState === "title") {
    drawCuteTitleScreen();
    drawAdminNotice();
    drawAim();
    ctx.restore();
    return;
  }

  if (gameState === "map") {
    drawMap();
    drawAdminNotice();
    drawAim();
    ctx.restore();
    return;
  }

  drawStage();
  drawBars();
  drawEnemies();
  drawChasers();
  drawMidBoss();
drawBoss();
drawPlayer();
drawShield();
drawBullets();
drawEffects();
drawHud();
drawAdminNotice();
if (gameState === "pause") {
drawMessage("PAUSE", "P でつづける  /  T でタイトルへ戻る");
}
if (gameState === "clear") {
if (selectedStage === STAGES.length - 1) {
ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
drawMessage("ALL STAGES CLEAR!", "創造神を超え、新たな世界が幕を開けた！ (Enter/クリックでタイトルへ)");
} else {
drawMessage("STAGE CLEAR!", "中ボスを撃破した！ Enter/クリックでマップへ");
}
}
if (gameState === "gameover") {
drawMessage("GAME OVER", "Enter かクリックでマップへ戻る");
}
drawAim();
ctx.restore();
}
let last = performance.now();
function loop(now) {
const dt = Math.min((now - last) / 1000, 0.033);
last = now;
update(dt);
draw();
requestAnimationFrame(loop);
}
requestAnimationFrame(loop);