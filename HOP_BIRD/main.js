// 全体の流れ：ゲームの状態を見て、動かす・描く（全クリ王冠＆タイトル帰還対応）

let gameState = "title";
let score = 0;
let combo = 0;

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

// 全ステージクリア後に進行をリセットしてタイトルへ戻る
function returnToTitleAfterClear() {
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
  if (gameState === "title") {
    resetMap();
    goToMap();
  } else if (gameState === "clear") {
    if (selectedStage === STAGES.length - 1) {
      returnToTitleAfterClear();
    } else {
      goToMap();
    }
  } else if (gameState === "gameover") {
    goToMap();
  }
}

document.addEventListener("keydown", (e) => {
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
});

canvas.addEventListener("pointerdown", () => {
  if (gameState === "title" || gameState === "clear" || gameState === "gameover") {
    handleAdvanceScreen();
  }
});

function update(dt) {
  if (adminNoticeTimer > 0) {
    adminNoticeTimer = Math.max(0, adminNoticeTimer - dt);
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

  const isBossDying = boss && boss.state === "dying";
  if (!isBossDying) {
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
  updateBoss(dt);
  collideWithBoss(prevBottom);
  updateEffects(dt);

  if (isAdminMode) {
    player.hp = MAX_HP;
  }

  const curStage = STAGES[selectedStage];
  const isCleared = curStage.isBoss ? (boss && !boss.alive) : (score >= curStage.goal);

  if (isCleared) {
    if (selectedStage === STAGES.length - 1) {
      hasCrown = true; // 全ステージクリアの証「王冠」を付与！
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

function drawMessage(text, sub) {
  ctx.fillStyle = "rgba(11, 16, 32, 0.82)";
  ctx.fillRect(50, 105, GAME_WIDTH - 100, 115);
  ctx.fillStyle = "#e8eeff";
  ctx.textAlign = "center";
  ctx.font = "28px sans-serif";
  ctx.fillText(text, GAME_WIDTH / 2, 150);
  ctx.font = "15px sans-serif";
  ctx.fillText(sub, GAME_WIDTH / 2, 190);
  ctx.textAlign = "left";
  ctx.font = "14px monospace";
}

function drawHud() {
  const curStage = STAGES[selectedStage];
  ctx.fillStyle = selectedStage === 4 ? "#1e293b" : "#e8eeff";
  if (curStage.isBoss) {
    ctx.fillText("FINAL STAGE", 495, 20);
  } else {
    ctx.fillText("STAGE " + (selectedStage + 1) + "  " + score + " / " + curStage.goal, 470, 20);
  }

  ctx.strokeStyle = selectedStage === 4 ? "#1e293b" : "#e8eeff";
  ctx.strokeRect(500, 30, 120, 12);
  ctx.fillStyle = isAdminMode ? "#facc15" : "#7ef5e1";
  ctx.fillRect(500, 30, 120 * Math.max(0, player.hp) / MAX_HP, 12);

  if (combo >= 2) {
    ctx.fillStyle = "#f59e0b";
    ctx.fillText(combo + "COMBO!", 500, 62);
  }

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
    drawStage();
    drawMessage("HOP BIRD", "Enter かクリックでワールドマップへ");
    // 全クリ済みならタイトル画面のメッセージ枠の上にも王冠を表示
    if (hasCrown) {
      drawCrown(GAME_WIDTH / 2, 102);
    }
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
  drawBoss();
  drawPlayer();
  drawShield();
  drawBullets();
  drawEffects();
  drawHud();
  drawAdminNotice();

  if (gameState === "pause") {
    drawMessage("PAUSE", "P でつづける");
  }
  if (gameState === "clear") {
    if (selectedStage === STAGES.length - 1) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      drawMessage("ALL STAGES CLEAR!", "創造神を超え、新たな世界が幕を開けた！ (Enter/クリックでタイトルへ)");
    } else {
      drawMessage("STAGE CLEAR!", "次のエリアへの道が開いた！ Enter/クリックでマップへ");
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
