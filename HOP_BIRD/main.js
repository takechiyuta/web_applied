// 全体の流れ：ゲームの状態を見て、動かす・描く

let gameState = "title"; // "title" | "save_select" | "option" | "loading" | "map" | "play" | "pause" | "clear" | "gameover"
let score = 0;
let combo = 0;
let titleTime = 0;

// 画面全体のフェード遷移管理
const FADE_DURATION = 0.35;
let screenFadeAlpha = 1.0;
let fadeMode = "in";
let fadeTargetState = "";
let fadeUseLoading = false;
let fadeShouldStopBgm = false;

// ロード画面用状態
const LOADING_DURATION = 0.5;
let loadingTimer = 0;
let loadingNextState = "map";
let loadingKeepBgm = false;

// タイトル・メニュー用状態
let titleMenuStarted = false;
const TITLE_MENU_ITEMS = Array.of("NEW GAME", "CONTINUE", "OPTION");
let titleMenuIndex = 0;

let saveSelectMode = "new";
let saveSlotIndex = 0;
let confirmOverwrite = false;

let optionCursor = 0;
let isDraggingVolume = false;
let confirmDateReset = false;
let optionNoticeTimer = 0;
let optionNoticeText = "";

const titleEmbers = Array.from({ length: 28 }, () => ({
  x: Math.random() * 640,
  y: Math.random() * 360,
  vy: -(8 + Math.random() * 18),
  vx: (Math.random() - 0.5) * 10,
  size: 1 + Math.random() * 1.8,
  phase: Math.random() * Math.PI * 2
}));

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
  if (typeof resetStage4MidBoss === "function") {
    resetStage4MidBoss();
  }

  resetBoss();
  resetEffects();
  score = 0;
  combo = 0;
}

function requestTransition(nextState, withLoading = false, fadeBgm = withLoading) {
  if (fadeMode === "out" || gameState === "loading") {
    return;
  }
  isDraggingVolume = false;
  fadeMode = "out";
  fadeTargetState = nextState;
  fadeUseLoading = withLoading;
  fadeShouldStopBgm = fadeBgm;

  if (fadeBgm && typeof fadeOutBgm === "function") {
    fadeOutBgm(Math.round(FADE_DURATION * 1000));
  }
}

function applyStateImmediate(nextState) {
  resetEffects();
  confirmOverwrite = false;
  confirmDateReset = false;
  isDraggingVolume = false;

  if (nextState === "title") {
    isAdminMode = false;
    gameState = "title";
  } else if (nextState === "save_select") {
    saveSlotIndex = 0;
    gameState = "save_select";
  } else if (nextState === "option") {
    optionCursor = 0;
    gameState = "option";
  } else if (nextState === "map") {
    mapInputWait = 0.25;
    gameState = "map";
  } else if (nextState === "play") {
    resetGame();
    setupStageData(selectedStage);
    gameState = "play";
  }
}

function startLoadingTransition(nextState, fadeBgm = true) {
  requestTransition(nextState, true, fadeBgm);
}

function goToMap(withLoading = false, fadeBgm = withLoading) {
  requestTransition("map", withLoading, fadeBgm);
}

function returnToTitle(withLoading = false, fadeBgm = withLoading) {
  requestTransition("title", withLoading, fadeBgm);
}

function activateAdminStageJump(stageIdx) {
  isAdminMode = true;
  titleMenuStarted = true;
  unlockedStage = STAGES.length - 1;
  selectedStage = stageIdx;
  mapBirdX = STAGES[stageIdx].x;
  mapBirdY = STAGES[stageIdx].y;

  fadeMode = "in";
  screenFadeAlpha = 1.0;
  applyStateImmediate("play");

  adminNoticeText = "ADMIN MODE : " + STAGES[stageIdx].name + " へ移動（無敵ON）";
  adminNoticeTimer = 1.8;
}

function unlockTitleMenu() {
  if (titleMenuStarted) {
    return;
  }
  titleMenuStarted = true;
  titleMenuIndex = 0;
  if (typeof initAudio === "function") {
    initAudio();
  }
  if (typeof updateBgm === "function") {
    updateBgm("title", selectedStage);
  }
  if (typeof playSelectSe === "function") {
    playSelectSe();
  }
}

function executeTitleMenuSelection(idx) {
  titleMenuIndex = idx;
  if (typeof playSelectSe === "function") {
    playSelectSe();
  }
  if (idx === 0) {
    saveSelectMode = "new";
    requestTransition("save_select", false, false);
  } else if (idx === 1) {
    saveSelectMode = "continue";
    requestTransition("save_select", false, false);
  } else if (idx === 2) {
    requestTransition("option", false, false);
  }
}

function executeSaveSlotSelection(slotIdx) {
  saveSlotIndex = slotIdx;
  const slots = typeof loadAllSaveSlots === "function" ? loadAllSaveSlots() : Array.of(null, null, null);
  const hasData = slots[slotIdx] !== null;

  if (saveSelectMode === "new") {
    if (hasData && !confirmOverwrite) {
      if (typeof playSelectSe === "function") {
        playSelectSe();
      }
      confirmOverwrite = true;
      return;
    }
    if (typeof playSelectSe === "function") {
      playSelectSe();
    }
    confirmOverwrite = false;
    if (typeof startNewGameInSlot === "function") {
      startNewGameInSlot(slotIdx);
    }
    goToMap(true, false);
  } else {
    if (hasData && typeof loadGameFromSlot === "function") {
      if (typeof playSelectSe === "function") {
        playSelectSe();
      }
      loadGameFromSlot(slotIdx);
      goToMap(true, false);
    }
  }
}

function handleAdvanceScreen() {
  if (typeof initAudio === "function") {
    initAudio();
  }
  if (gameState === "clear") {
    if (typeof playSelectSe === "function") {
      playSelectSe();
    }
    if (selectedStage === STAGES.length - 1) {
      returnToTitle(true, true);
    } else {
      goToMap(true, true);
    }
  } else if (gameState === "gameover") {
    if (typeof playSelectSe === "function") {
      playSelectSe();
    }
    goToMap(false, false);
  }
}

// ==========================================
// キーボード入力処理
// ==========================================
document.addEventListener("keydown", (e) => {
  if (typeof initAudio === "function") {
    initAudio();
  }

  if (gameState === "loading" || fadeMode === "out") {
    return;
  }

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

  if (gameState === "title") {
    if (!titleMenuStarted) {
      if (e.code === "Enter" || e.code === "Space") {
        unlockTitleMenu();
      }
      return;
    }

    if (e.code === "ArrowUp" || e.code === "KeyW") {
      titleMenuIndex = (titleMenuIndex + TITLE_MENU_ITEMS.length - 1) % TITLE_MENU_ITEMS.length;
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      titleMenuIndex = (titleMenuIndex + 1) % TITLE_MENU_ITEMS.length;
    } else if (e.code === "Enter" || e.code === "Space") {
      executeTitleMenuSelection(titleMenuIndex);
    }
    return;
  }

  if (gameState === "save_select") {
    if (confirmOverwrite) {
      if (e.code === "Enter" || e.code === "Space") {
        executeSaveSlotSelection(saveSlotIndex);
      } else if (e.code === "Escape" || e.code === "Backspace") {
        if (typeof playSelectSe === "function") {
          playSelectSe();
        }
        confirmOverwrite = false;
      }
      return;
    }

    if (e.code === "ArrowUp" || e.code === "KeyW") {
      saveSlotIndex = (saveSlotIndex + 3) % 4;
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      saveSlotIndex = (saveSlotIndex + 1) % 4;
    } else if (e.code === "Enter" || e.code === "Space") {
      if (saveSlotIndex === 3) {
        if (typeof playSelectSe === "function") {
          playSelectSe();
        }
        returnToTitle(false, false);
      } else {
        executeSaveSlotSelection(saveSlotIndex);
      }
    } else if (e.code === "Escape" || e.code === "Backspace") {
      if (typeof playSelectSe === "function") {
        playSelectSe();
      }
      returnToTitle(false, false);
    }
    return;
  }

  if (gameState === "option") {
    const curVol = typeof masterVolume !== "undefined" ? masterVolume : 0.7;

    if (confirmDateReset) {
      if (e.code === "Enter" || e.code === "Space") {
        if (typeof playSelectSe === "function") {
          playSelectSe();
        }
        if (typeof deleteAllSaveSlots === "function") {
          deleteAllSaveSlots();
        }
        confirmDateReset = false;
        optionNoticeText = "ALL SAVE DATA DELETED";
        optionNoticeTimer = 1.8;
      } else if (e.code === "Escape" || e.code === "Backspace") {
        if (typeof playSelectSe === "function") {
          playSelectSe();
        }
        confirmDateReset = false;
      }
      return;
    }

    if (e.code === "ArrowUp" || e.code === "KeyW") {
      optionCursor = (optionCursor + 2) % 3;
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      optionCursor = (optionCursor + 1) % 3;
    } else if (optionCursor === 0 && (e.code === "ArrowLeft" || e.code === "KeyA")) {
      if (typeof setMasterVolume === "function") {
        setMasterVolume(Math.round((curVol - 0.05) * 100) / 100);
      }
    } else if (optionCursor === 0 && (e.code === "ArrowRight" || e.code === "KeyD")) {
      if (typeof setMasterVolume === "function") {
        setMasterVolume(Math.round((curVol + 0.05) * 100) / 100);
      }
    } else if (e.code === "Enter" || e.code === "Space") {
      if (optionCursor === 1) {
        if (typeof playSelectSe === "function") {
          playSelectSe();
        }
        confirmDateReset = true;
      } else if (optionCursor === 2) {
        if (typeof playSelectSe === "function") {
          playSelectSe();
        }
        returnToTitle(false, false);
      }
    } else if (e.code === "Escape" || e.code === "Backspace") {
      if (typeof playSelectSe === "function") {
        playSelectSe();
      }
      returnToTitle(false, false);
    }
    return;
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
  if (e.code === "KeyT" && gameState === "pause") {
    if (typeof playSelectSe === "function") {
      playSelectSe();
    }
    returnToTitle(true, true);
  }
});

// ==========================================
// マウス操作
// ==========================================
function updateVolumeFromMouseX(mx) {
const barX = 230;
const barW = 220;
const ratio = Math.max(0, Math.min(1, (mx - barX) / barW));
if (typeof setMasterVolume === "function") {
setMasterVolume(Math.round(ratio * 100) / 100);
}
}
canvas.addEventListener("pointermove", () => {
if (gameState === "loading" || fadeMode === "out") {
return;
}
if (gameState === "title") {
if (!titleMenuStarted) {
return;
}
for (let i = 0; i < TITLE_MENU_ITEMS.length; i++) {
const itemY = 266 + i * 26;
if (mouse.x >= 210 && mouse.x <= 430 && mouse.y >= itemY - 13 && mouse.y <= itemY + 9) {
titleMenuIndex = i;
}
}
} else if (gameState === "save_select" && !confirmOverwrite) {
for (let i = 0; i < 3; i++) {
const boxY = 92 + i * 64;
if (mouse.x >= 130 && mouse.x <= 510 && mouse.y >= boxY && mouse.y <= boxY + 52) {
saveSlotIndex = i;
}
}
if (mouse.x >= 250 && mouse.x <= 390 && mouse.y >= 295 && mouse.y <= 325) {
saveSlotIndex = 3;
}
} else if (gameState === "option" && !confirmDateReset) {
if (isDraggingVolume) {
updateVolumeFromMouseX(mouse.x);
} else {
if (mouse.x >= 215 && mouse.x <= 465 && mouse.y >= 115 && mouse.y <= 155) {
optionCursor = 0;
} else if (mouse.x >= 220 && mouse.x <= 420 && mouse.y >= 188 && mouse.y <= 224) {
optionCursor = 1;
} else if (mouse.x >= 250 && mouse.x <= 390 && mouse.y >= 265 && mouse.y <= 298) {
optionCursor = 2;
}
}
}
});
canvas.addEventListener("pointerdown", () => {
if (typeof initAudio === "function") {
initAudio();
}
if (gameState === "loading" || fadeMode === "out") {
return;
}
if (gameState === "title") {
if (!titleMenuStarted) {
const startY = 286;
if (mouse.x >= 200 && mouse.x <= 440 && mouse.y >= startY - 18 && mouse.y <= startY + 12) {
unlockTitleMenu();
}
return;
}
for (let i = 0; i < TITLE_MENU_ITEMS.length; i++) {
const itemY = 266 + i * 26;
if (mouse.x >= 210 && mouse.x <= 430 && mouse.y >= itemY - 13 && mouse.y <= itemY + 9) {
executeTitleMenuSelection(i);
return;
}
}
return;
}
if (gameState === "save_select") {
if (confirmOverwrite) {
if (mouse.x >= 195 && mouse.x <= 305 && mouse.y >= 195 && mouse.y <= 227) {
executeSaveSlotSelection(saveSlotIndex);
} else if (mouse.x >= 335 && mouse.x <= 445 && mouse.y >= 195 && mouse.y <= 227) {
if (typeof playSelectSe === "function") {
playSelectSe();
}
confirmOverwrite = false;
}
return;
}
for (let i = 0; i < 3; i++) {
const boxY = 92 + i * 64;
if (mouse.x >= 130 && mouse.x <= 510 && mouse.y >= boxY && mouse.y <= boxY + 52) {
executeSaveSlotSelection(i);
return;
}
}
if (mouse.x >= 250 && mouse.x <= 390 && mouse.y >= 295 && mouse.y <= 325) {
if (typeof playSelectSe === "function") {
playSelectSe();
}
returnToTitle(false, false);
}
return;
}
if (gameState === "option") {
if (confirmDateReset) {
if (mouse.x >= 195 && mouse.x <= 305 && mouse.y >= 195 && mouse.y <= 227) {
if (typeof playSelectSe === "function") {
playSelectSe();
}
if (typeof deleteAllSaveSlots === "function") {
deleteAllSaveSlots();
}
confirmDateReset = false;
optionNoticeText = "ALL SAVE DATA DELETED";
optionNoticeTimer = 1.8;
} else if (mouse.x >= 335 && mouse.x <= 445 && mouse.y >= 195 && mouse.y <= 227) {
if (typeof playSelectSe === "function") {
playSelectSe();
}
confirmDateReset = false;
}
return;
}
if (mouse.x >= 215 && mouse.x <= 465 && mouse.y >= 115 && mouse.y <= 155) {
optionCursor = 0;
isDraggingVolume = true;
updateVolumeFromMouseX(mouse.x);
return;
}
if (mouse.x >= 220 && mouse.x <= 420 && mouse.y >= 188 && mouse.y <= 224) {
if (typeof playSelectSe === "function") {
playSelectSe();
}
optionCursor = 1;
confirmDateReset = true;
return;
}
if (mouse.x >= 250 && mouse.x <= 390 && mouse.y >= 265 && mouse.y <= 298) {
if (typeof playSelectSe === "function") {
playSelectSe();
}
optionCursor = 2;
returnToTitle(false, false);
return;
}
return;
}
if (gameState === "clear" || gameState === "gameover") {
handleAdvanceScreen();
}
});
window.addEventListener("pointerup", () => {
isDraggingVolume = false;
});
// ==========================================
// 更新処理
// ==========================================
function update(dt) {
if (typeof updateBgm === "function") {
updateBgm(gameState, selectedStage);
}
if (fadeMode === "out") {
screenFadeAlpha = Math.min(1, screenFadeAlpha + dt / FADE_DURATION);
if (screenFadeAlpha >= 1) {
if (fadeUseLoading) {
if (fadeShouldStopBgm && typeof stopBgm === "function") {
stopBgm();
}
loadingKeepBgm = !fadeShouldStopBgm;
loadingTimer = 0;
loadingNextState = fadeTargetState;
gameState = "loading";
fadeMode = "none";
screenFadeAlpha = 0;
} else {
applyStateImmediate(fadeTargetState);
fadeMode = "in";
}
}
return;
} else if (fadeMode === "in") {
screenFadeAlpha = Math.max(0, screenFadeAlpha - dt / FADE_DURATION);
if (screenFadeAlpha <= 0) {
fadeMode = "none";
}
}
if (adminNoticeTimer > 0) {
adminNoticeTimer = Math.max(0, adminNoticeTimer - dt);
}
if (optionNoticeTimer > 0) {
optionNoticeTimer = Math.max(0, optionNoticeTimer - dt);
}
if (gameState === "loading") {
titleTime += dt;
loadingTimer += dt;
if (loadingTimer >= LOADING_DURATION) {
loadingTimer = LOADING_DURATION;
if (!loadingKeepBgm && typeof stopBgm === "function") {
stopBgm();
}
loadingKeepBgm = false;
applyStateImmediate(loadingNextState);
screenFadeAlpha = 1.0;
fadeMode = "in";
}
return;
}
if (gameState === "title" || gameState === "save_select" || gameState === "option") {
titleTime += dt;
for (const eb of titleEmbers) {
eb.y += eb.vy * dt;
eb.x += (eb.vx + Math.sin(titleTime * 2 + eb.phase) * 6) * dt;
if (eb.y < -10) {
eb.y = GAME_HEIGHT + 10;
eb.x = Math.random() * GAME_WIDTH;
}
}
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
    if (selectedStage === 3 && typeof spawnStage4MidBoss === "function") {
      spawnStage4MidBoss();
    } else {
      spawnMidBoss(selectedStage);
    }
  }

  const isS4Active = typeof isStage4MidBossActive === "function" && isStage4MidBossActive();
  const isMidBossActive = (midBoss && midBoss.alive) || isS4Active;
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
  if (typeof updateStage4MidBoss === "function") {
    updateStage4MidBoss(dt);
  }
  if (typeof collideWithStage4MidBoss === "function") {
    collideWithStage4MidBoss(prevBottom);
  }
  updateBoss(dt);

collideWithBoss(prevBottom);
updateEffects(dt);
if (isAdminMode) {
player.hp = MAX_HP;
}
const isS4Cleared = selectedStage === 3 && typeof isStage4MidBossCleared === "function" && isStage4MidBossCleared();
  const isCleared = curStage.isBoss
    ? (boss && !boss.alive)
    : (midBossSpawned && ((midBoss && !midBoss.alive) || isS4Cleared));
if (isCleared) {
if (selectedStage === STAGES.length - 1) {
hasCrown = true;
} else if (selectedStage === unlockedStage && unlockedStage < STAGES.length - 1) {
unlockedStage = unlockedStage + 1;
}
if (!isAdminMode && typeof writeSaveSlot === "function" && typeof activeSaveSlot !== "undefined") {
writeSaveSlot(activeSaveSlot);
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
// 幾何学ロゴマーク（背景紋章）の描画
// ==========================================
function drawGeometricLogoEmblem(cx, cy, scale, alphaScale, staticBright = false) {
ctx.save();
ctx.translate(cx, cy);
ctx.scale(scale, scale);
const pulse = staticBright ? 1.0 : (0.85 + Math.sin(titleTime * 1.6) * 0.12);
ctx.globalAlpha = pulse * alphaScale;
const lineGold = staticBright ? "#e5c16c" : "#c8a45d";
const lineSoft = "rgba(215, 182, 110, 0.75)";
const fillAccent = "rgba(215, 182, 110, 0.28)";
ctx.strokeStyle = lineGold;
ctx.shadowColor = "rgba(218, 178, 92, 0.55)";
ctx.shadowBlur = staticBright ? 12 : 8;
ctx.lineJoin = "miter";
const triPoints = (topY, botY) => {
const h = botY - topY;
const halfBase = h / Math.sqrt(3);
return {
top: { x: 0, y: topY },
left: { x: -halfBase, y: botY },
right: { x: halfBase, y: botY }
};
};
const strokeTri = (pts, lw) => {
ctx.lineWidth = lw;
ctx.beginPath();
ctx.moveTo(pts.top.x, pts.top.y);
ctx.lineTo(pts.right.x, pts.right.y);
ctx.lineTo(pts.left.x, pts.left.y);
ctx.closePath();
ctx.stroke();
};
const outerTri = triPoints(-105, 58);
const midTri   = triPoints(-82, 46);
const innerTri = triPoints(-56, 33);
strokeTri(outerTri, 2.0);
strokeTri(midTri, 1.5);
strokeTri(innerTri, 1.5);
ctx.fillStyle = fillAccent;
ctx.beginPath();
ctx.moveTo(0, -56);
ctx.lineTo(13, -34);
ctx.lineTo(-13, -34);
ctx.closePath();
ctx.fill();
ctx.beginPath();
ctx.moveTo(-70, 46);
ctx.lineTo(-42, 46);
ctx.lineTo(-56, 22);
ctx.closePath();
ctx.fill();
ctx.beginPath();
ctx.moveTo(70, 46);
ctx.lineTo(42, 46);
ctx.lineTo(56, 22);
ctx.closePath();
ctx.fill();
const invOuterTopY = -34;
const invOuterBotY = 104;
const invOuterHalf = (invOuterBotY - invOuterTopY) / Math.sqrt(3);
ctx.strokeStyle = lineGold;
ctx.lineWidth = 1.7;
ctx.beginPath();
ctx.moveTo(-invOuterHalf, invOuterTopY);
ctx.lineTo(invOuterHalf, invOuterTopY);
ctx.lineTo(0, invOuterBotY);
ctx.closePath();
ctx.stroke();
const invInnerTopY = -18;
const invInnerBotY = 72;
const invInnerHalf = (invInnerBotY - invInnerTopY) / Math.sqrt(3);
ctx.strokeStyle = lineSoft;
ctx.lineWidth = 1.3;
ctx.beginPath();
ctx.moveTo(-invInnerHalf, invInnerTopY);
ctx.lineTo(invInnerHalf, invInnerTopY);
ctx.lineTo(0, invInnerBotY);
ctx.closePath();
ctx.stroke();
ctx.fillStyle = fillAccent;
ctx.beginPath();
ctx.moveTo(-12, -18);
ctx.lineTo(12, -18);
ctx.lineTo(0, 3);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = lineGold;
ctx.lineWidth = 1.7;
const circles = Array.of(
{ x: -46, y: -26, r: 14 },
{ x: 46,  y: -26, r: 14 },
{ x: 0,   y: 52,  r: 14 }
);
for (const c of circles) {
ctx.beginPath();
ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
ctx.stroke();
}
const baseBars = Array.of(
{ y: 69, halfW: 78, lw: 1.8 },
{ y: 78, halfW: 60, lw: 1.6 },
{ y: 87, halfW: 42, lw: 1.5 },
{ y: 96, halfW: 22, lw: 1.4 }
);
for (const bar of baseBars) {
ctx.lineWidth = bar.lw;
ctx.beginPath();
ctx.moveTo(-bar.halfW, bar.y);
ctx.lineTo(bar.halfW, bar.y);
ctx.stroke();
}
ctx.restore();
}
// ==========================================
// 0.5秒ロード画面
// ==========================================
function drawLoadingScreen() {
ctx.fillStyle = "#040406";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
const progress = Math.max(0, Math.min(1, loadingTimer / LOADING_DURATION));
const logoCx = GAME_WIDTH - 48;
const logoCy = GAME_HEIGHT - 44;
const logoScale = 0.24;
const topBound = logoCy - 112 * logoScale;
const botBound = logoCy + 110 * logoScale;
const totalHeight = botBound - topBound;
const revealedHeight = totalHeight * progress;
const clipTopY = botBound - revealedHeight;
drawGeometricLogoEmblem(logoCx, logoCy, logoScale, 0.14, true);
ctx.save();
ctx.beginPath();
ctx.rect(logoCx - 45, clipTopY, 90, revealedHeight + 4);
ctx.clip();
drawGeometricLogoEmblem(logoCx, logoCy, logoScale, 1.0, true);
ctx.restore();
ctx.save();
ctx.textAlign = "right";
ctx.font = "600 11px 'Cinzel', Georgia, serif";
ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
ctx.fillText("NOW LOADING...", logoCx - 34, GAME_HEIGHT - 22);
ctx.restore();
}
function drawSoulsBackgroundCrest(alphaScale = 1) {
ctx.fillStyle = "#040406";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
const cx = GAME_WIDTH / 2;
const cy = 148;
const pulse = 0.78 + Math.sin(titleTime * 1.6) * 0.14;
const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 165);
aura.addColorStop(0, "rgba(180, 140, 65, " + (0.18 * pulse * alphaScale) + ")");
aura.addColorStop(0.55, "rgba(110, 80, 30, " + (0.07 * pulse * alphaScale) + ")");
aura.addColorStop(1, "rgba(4, 4, 6, 0)");
ctx.fillStyle = aura;
ctx.beginPath();
ctx.arc(cx, cy, 165, 0, Math.PI * 2);
ctx.fill();
drawGeometricLogoEmblem(cx, cy, 1.05, alphaScale, false);
for (const eb of titleEmbers) {
const a = (0.25 + Math.sin(titleTime * 3 + eb.phase) * 0.2) * alphaScale;
ctx.fillStyle = "rgba(218, 178, 92, " + Math.max(0, a) + ")";
ctx.fillRect(eb.x, eb.y, eb.size, eb.size);
}
}
function drawSoulsTitleLogo(text, centerX, baseY, fontSize) {
ctx.save();
ctx.textAlign = "center";
ctx.shadowColor = "rgba(0, 0, 0, 0.98)";
ctx.shadowBlur = 14;
ctx.shadowOffsetY = 3;
const firstChar = text.charAt(0);
const middleStr = text.slice(1, -1);
const lastChar = text.charAt(text.length - 1);
const bigFont = "700 " + Math.round(fontSize * 1.18) + "px 'Cinzel', Georgia, 'Times New Roman', serif";
const midFont = "700 " + fontSize + "px 'Cinzel', Georgia, 'Times New Roman', serif";
ctx.font = bigFont;
const wFirst = ctx.measureText(firstChar).width;
const wLast = ctx.measureText(lastChar).width;
ctx.font = midFont;
const wMid = ctx.measureText(middleStr).width;
const spacing = 3;
const totalW = wFirst + wMid + wLast + spacing * 2;
let curX = centerX - totalW / 2;
ctx.fillStyle = "#ffffff";
ctx.textAlign = "left";
ctx.font = bigFont;
ctx.fillText(firstChar, curX, baseY + 3);
curX += wFirst + spacing;
ctx.font = midFont;
ctx.fillText(middleStr, curX, baseY);
curX += wMid + spacing;
ctx.font = bigFont;
ctx.fillText(lastChar, curX, baseY + 3);
const lineGrad = ctx.createLinearGradient(centerX - 230, 0, centerX + 230, 0);
lineGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
lineGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.45)");
lineGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
ctx.fillStyle = lineGrad;
ctx.fillRect(centerX - 230, baseY + 12, 460, 1);
ctx.restore();
}
function drawSoulsTitleScreen() {
drawSoulsBackgroundCrest(1.0);
drawSoulsTitleLogo("GOD'S JUDGMENT", GAME_WIDTH / 2, 162, 38);
if (typeof hasCrown !== "undefined" && hasCrown) {
drawCrown(GAME_WIDTH / 2, 30, 1.3);
}
ctx.save();
ctx.textAlign = "center";
if (!titleMenuStarted) {
const startY = 286;
const isHovered = mouse.x >= 200 && mouse.x <= 440 && mouse.y >= startY - 18 && mouse.y <= startY + 12;
const pulseAlpha = isHovered ? 1.0 : (0.7 + Math.sin(titleTime * 3.2) * 0.25);
const selGrad = ctx.createLinearGradient(GAME_WIDTH / 2 - 145, 0, GAME_WIDTH / 2 + 145, 0);
selGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
selGrad.addColorStop(0.5, isHovered ? "rgba(218, 178, 92, 0.34)" : "rgba(218, 178, 92, 0.18)");
selGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
ctx.fillStyle = selGrad;
ctx.fillRect(GAME_WIDTH / 2 - 145, startY - 15, 290, 22);
ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
ctx.fillRect(GAME_WIDTH / 2 - 110, startY - 15, 220, 0.8);
ctx.fillRect(GAME_WIDTH / 2 - 110, startY + 6, 220, 0.8);
ctx.font = "700 16px 'Cinzel', Georgia, serif";
ctx.fillStyle = "rgba(255, 255, 255, " + pulseAlpha + ")";
ctx.fillText("GAME PLAY", GAME_WIDTH / 2, startY);
ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
ctx.font = "10px 'Cinzel', sans-serif";
ctx.fillText("PRESS ENTER OR CLICK TO START", GAME_WIDTH / 2, 352);
ctx.restore();
return;
}
for (let i = 0; i < TITLE_MENU_ITEMS.length; i++) {
const itemY = 266 + i * 26;
const isSelected = i === titleMenuIndex;
if (isSelected) {
const selGrad = ctx.createLinearGradient(GAME_WIDTH / 2 - 135, 0, GAME_WIDTH / 2 + 135, 0);
selGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
selGrad.addColorStop(0.5, "rgba(218, 178, 92, 0.24)");
selGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
ctx.fillStyle = selGrad;
ctx.fillRect(GAME_WIDTH / 2 - 135, itemY - 13, 270, 19);
ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
ctx.fillRect(GAME_WIDTH / 2 - 105, itemY - 13, 210, 0.8);
ctx.fillRect(GAME_WIDTH / 2 - 105, itemY + 5, 210, 0.8);
}
ctx.font = "600 14px 'Cinzel', Georgia, serif";
ctx.fillStyle = isSelected ? "#ffffff" : "rgba(255, 255, 255, 0.58)";
ctx.fillText(TITLE_MENU_ITEMS[i], GAME_WIDTH / 2, itemY);
}
ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(GAME_WIDTH / 2 - 6, 333);
ctx.lineTo(GAME_WIDTH / 2, 339);
ctx.lineTo(GAME_WIDTH / 2 + 6, 333);
ctx.stroke();
ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
ctx.font = "10px 'Cinzel', sans-serif";
ctx.fillText("UP/DOWN : SELECT    ENTER / CLICK : DECIDE", GAME_WIDTH / 2, 352);
ctx.restore();
}
function drawSaveSelectScreen() {
drawSoulsBackgroundCrest(0.32);
const slots = typeof loadAllSaveSlots === "function" ? loadAllSaveSlots() : Array.of(null, null, null);
const headerTitle = saveSelectMode === "new"
? "NEW GAME - SELECT SAVE SLOT"
: "CONTINUE - LOAD SAVE DATA";
ctx.save();
ctx.textAlign = "center";
ctx.font = "700 20px 'Cinzel', Georgia, serif";
ctx.fillStyle = "#ffffff";
ctx.fillText(headerTitle, GAME_WIDTH / 2, 48);
ctx.fillStyle = "rgba(218, 178, 92, 0.45)";
ctx.fillRect(130, 60, 380, 1);
for (let i = 0; i < 3; i++) {
const boxX = 130;
const boxY = 92 + i * 64;
const boxW = 380;
const boxH = 52;
const isSelected = saveSlotIndex === i;
const data = slots[i];
const isDisabled = saveSelectMode === "continue" && !data;
ctx.fillStyle = isSelected
? "rgba(218, 178, 92, 0.16)"
: "rgba(15, 16, 22, 0.82)";
ctx.fillRect(boxX, boxY, boxW, boxH);
ctx.strokeStyle = isSelected
? "#e5c16c"
: "rgba(255, 255, 255, 0.22)";
ctx.lineWidth = isSelected ? 1.5 : 1;
ctx.strokeRect(boxX, boxY, boxW, boxH);
ctx.textAlign = "left";
ctx.font = "700 14px 'Cinzel', Georgia, serif";
ctx.fillStyle = isDisabled ? "rgba(255, 255, 255, 0.35)" : "#ffffff";
ctx.fillText("DATA " + (i + 1), boxX + 18, boxY + 23);
if (data) {
const stageLabel = data.hasCrown
? "ALL STAGES CLEARED"
: STAGES[Math.min(STAGES.length - 1, data.unlockedStage || 0)].name;
ctx.font = "12px sans-serif";
ctx.fillStyle = data.hasCrown ? "#fde047" : "#cbd5e1";
ctx.fillText(stageLabel, boxX + 18, boxY + 42);
ctx.textAlign = "right";
ctx.font = "11px monospace";
ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
ctx.fillText(data.updatedAt || "", boxX + boxW - 16, boxY + 42);
if (data.hasCrown) {
drawCrown(boxX + boxW - 26, boxY + 22, 1.1);
}
} else {
ctx.font = "600 12px 'Cinzel', Georgia, serif";
ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
ctx.fillText("NO DATA", boxX + 18, boxY + 42);
}
}
const backSelected = saveSlotIndex === 3;
ctx.textAlign = "center";
ctx.font = "600 14px 'Cinzel', Georgia, serif";
ctx.fillStyle = backSelected ? "#ffffff" : "rgba(255, 255, 255, 0.55)";
if (backSelected) {
ctx.fillStyle = "rgba(218, 178, 92, 0.22)";
ctx.fillRect(250, 297, 140, 24);
ctx.fillStyle = "#ffffff";
}
ctx.fillText("BACK", GAME_WIDTH / 2, 314);
if (confirmOverwrite) {
ctx.fillStyle = "rgba(4, 4, 6, 0.88)";
ctx.fillRect(150, 125, 340, 118);
ctx.strokeStyle = "#e5c16c";
ctx.lineWidth = 1.5;
ctx.strokeRect(150, 125, 340, 118);
ctx.fillStyle = "#ffffff";
ctx.font = "700 14px 'Cinzel', Georgia, serif";
ctx.fillText("OVERWRITE DATA " + (saveSlotIndex + 1) + "?", GAME_WIDTH / 2, 162);
ctx.fillStyle = "rgba(218, 178, 92, 0.25)";
ctx.fillRect(195, 195, 110, 32);
ctx.strokeRect(195, 195, 110, 32);
ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
ctx.fillRect(335, 195, 110, 32);
ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
ctx.strokeRect(335, 195, 110, 32);
ctx.fillStyle = "#ffffff";
ctx.font = "600 13px 'Cinzel', Georgia, serif";
ctx.fillText("YES", 250, 216);
ctx.fillText("NO", 390, 216);
}
ctx.restore();
}
function drawOptionScreen() {
drawSoulsBackgroundCrest(0.32);
const curVol = typeof masterVolume !== "undefined" ? masterVolume : 0.7;
ctx.save();
ctx.textAlign = "center";
ctx.font = "700 22px 'Cinzel', Georgia, serif";
ctx.fillStyle = "#ffffff";
ctx.fillText("OPTION", GAME_WIDTH / 2, 54);
ctx.fillStyle = "rgba(218, 178, 92, 0.45)";
ctx.fillRect(140, 68, 360, 1);
const volSelected = optionCursor === 0;
ctx.textAlign = "left";
ctx.font = "600 14px 'Cinzel', Georgia, serif";
ctx.fillStyle = volSelected ? "#ffffff" : "rgba(255, 255, 255, 0.65)";
ctx.fillText("VOLUME", 130, 140);
const barX = 230;
const barY = 132;
const barW = 220;
const barH = 8;
ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
ctx.fillRect(barX, barY, barW, barH);
ctx.fillStyle = volSelected ? "#e5c16c" : "#94a3b8";
ctx.fillRect(barX, barY, barW * curVol, barH);
ctx.strokeStyle = volSelected ? "#ffffff" : "rgba(255, 255, 255, 0.4)";
ctx.lineWidth = 1;
ctx.strokeRect(barX, barY, barW, barH);
const knobX = barX + barW * curVol;
const knobY = barY + barH / 2;
ctx.fillStyle = "#ffffff";
ctx.beginPath();
ctx.arc(knobX, knobY, 8, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#040406";
ctx.lineWidth = 1.5;
ctx.stroke();
ctx.textAlign = "right";
ctx.font = "600 14px 'Cinzel', monospace";
ctx.fillStyle = "#ffffff";
ctx.fillText(Math.round(curVol * 100) + "%", 510, 140);
const resetSelected = optionCursor === 1;
ctx.textAlign = "center";
ctx.fillStyle = resetSelected
? "rgba(220, 38, 38, 0.28)"
: "rgba(15, 16, 22, 0.85)";
ctx.fillRect(220, 188, 200, 36);
ctx.strokeStyle = resetSelected ? "#f87171" : "rgba(255, 255, 255, 0.35)";
ctx.lineWidth = resetSelected ? 1.5 : 1;
ctx.strokeRect(220, 188, 200, 36);
ctx.font = "700 14px 'Cinzel', Georgia, serif";
ctx.fillStyle = resetSelected ? "#ffffff" : "rgba(255, 255, 255, 0.78)";
ctx.fillText("DATE RESET", GAME_WIDTH / 2, 211);
const backSelected = optionCursor === 2;
if (backSelected) {
ctx.fillStyle = "rgba(218, 178, 92, 0.22)";
ctx.fillRect(250, 267, 140, 26);
}
ctx.font = "600 14px 'Cinzel', Georgia, serif";
ctx.fillStyle = backSelected ? "#ffffff" : "rgba(255, 255, 255, 0.58)";
ctx.fillText("BACK", GAME_WIDTH / 2, 285);
if (optionNoticeTimer > 0) {
ctx.fillStyle = "#fde047";
ctx.font = "600 12px 'Cinzel', Georgia, serif";
ctx.fillText(optionNoticeText, GAME_WIDTH / 2, 248);
}
if (confirmDateReset) {
ctx.fillStyle = "rgba(4, 4, 6, 0.92)";
ctx.fillRect(140, 120, 360, 125);
ctx.strokeStyle = "#f87171";
ctx.lineWidth = 1.5;
ctx.strokeRect(140, 120, 360, 125);
ctx.fillStyle = "#ffffff";
ctx.font = "700 14px 'Cinzel', Georgia, serif";
ctx.fillText("DELETE ALL SAVE DATA?", GAME_WIDTH / 2, 160);
ctx.fillStyle = "rgba(220, 38, 38, 0.32)";
ctx.fillRect(195, 195, 110, 32);
ctx.strokeRect(195, 195, 110, 32);
ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
ctx.fillRect(335, 195, 110, 32);
ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
ctx.strokeRect(335, 195, 110, 32);
ctx.fillStyle = "#ffffff";
ctx.font = "600 13px 'Cinzel', Georgia, serif";
ctx.fillText("YES", 250, 216);
ctx.fillText("NO", 390, 216);
}
ctx.restore();
}
// ==========================================
// クリア / ゲームオーバー / ポーズ演出バナー
// ==========================================
function drawMessage(text, sub, theme = "gold") {
const centerX = GAME_WIDTH / 2;
const bandY = 108;
const bandH = 126;
ctx.save();
// 1. 画面横幅いっぱいに広がる漆黒グラデーション帯（灰色の箱を廃止）
const bgGrad = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
bgGrad.addColorStop(0.0, "rgba(4, 4, 6, 0.0)");
bgGrad.addColorStop(0.18, "rgba(4, 4, 6, 0.88)");
bgGrad.addColorStop(0.82, "rgba(4, 4, 6, 0.88)");
bgGrad.addColorStop(1.0, "rgba(4, 4, 6, 0.0)");
ctx.fillStyle = bgGrad;
ctx.fillRect(0, bandY, GAME_WIDTH, bandH);
// テーマカラー（クリア＝黄金、ゲームオーバー＝深紅、ポーズ＝白銀）
const lineMain = theme === "crimson"
? "rgba(220, 38, 38, 0.85)"
: (theme === "silver" ? "rgba(203, 213, 225, 0.7)" : "rgba(229, 193, 108, 0.88)");
const glowColor = theme === "crimson"
? "rgba(239, 68, 68, 0.55)"
: (theme === "silver" ? "rgba(226, 232, 240, 0.35)" : "rgba(250, 204, 21, 0.55)");
const titleColor = theme === "crimson" ? "#fca5a5" : "#ffffff";
// 2. 上下の装飾ラインと中央ダイヤ紋章
const drawOrnamentLine = (lineY) => {
const lineGrad = ctx.createLinearGradient(centerX - 250, 0, centerX + 250, 0);
lineGrad.addColorStop(0.0, "rgba(255, 255, 255, 0)");
lineGrad.addColorStop(0.25, lineMain);
lineGrad.addColorStop(0.75, lineMain);
lineGrad.addColorStop(1.0, "rgba(255, 255, 255, 0)");
ctx.fillStyle = lineGrad;
ctx.fillRect(centerX - 250, lineY, 500, 1.2);
ctx.fillStyle = lineMain;
ctx.beginPath();
ctx.moveTo(centerX, lineY - 4);
ctx.lineTo(centerX + 5, lineY + 0.6);
ctx.lineTo(centerX, lineY + 5.2);
ctx.lineTo(centerX - 5, lineY + 0.6);
ctx.closePath();
ctx.fill();
};
drawOrnamentLine(bandY + 18);
drawOrnamentLine(bandY + bandH - 18);
// 3. メイン見出し（先頭・末尾文字を大きくした Cinzel セリフ体）
ctx.shadowColor = glowColor;
ctx.shadowBlur = 14;
ctx.shadowOffsetY = 0;
const fontSize = 27;
const firstChar = text.charAt(0);
const middleStr = text.slice(1, -1);
const lastChar = text.charAt(text.length - 1);
const bigFont = "700 " + Math.round(fontSize * 1.16) + "px 'Cinzel', Georgia, 'Times New Roman', serif";
const midFont = "700 " + fontSize + "px 'Cinzel', Georgia, 'Times New Roman', serif";
ctx.font = bigFont;
const wFirst = ctx.measureText(firstChar).width;
const wLast = ctx.measureText(lastChar).width;
ctx.font = midFont;
const wMid = ctx.measureText(middleStr).width;
const spacing = 2.5;
const totalW = wFirst + wMid + wLast + spacing * 2;
let curX = centerX - totalW / 2;
ctx.fillStyle = titleColor;
ctx.textAlign = "left";
ctx.font = bigFont;
ctx.fillText(firstChar, curX, bandY + 58);
curX += wFirst + spacing;
ctx.font = midFont;
ctx.fillText(middleStr, curX, bandY + 56);
curX += wMid + spacing;
ctx.font = bigFont;
ctx.fillText(lastChar, curX, bandY + 58);
// 4. サブテキスト（明朝体）
ctx.shadowColor = "rgba(0, 0, 0, 0.95)";
ctx.shadowBlur = 6;
ctx.textAlign = "center";
ctx.fillStyle = theme === "crimson" ? "#fecaca" : "#fef08a";
ctx.font = "600 14px 'Shippori Mincho', 'Yu Mincho', 'Hiragino Mincho ProN', Georgia, serif";
ctx.fillText(sub, centerX, bandY + 88);
ctx.restore();
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
function drawHud() {
const curStage = STAGES[selectedStage];
const isLightBg = selectedStage === 4;
ctx.fillStyle = isLightBg ? "#1e293b" : "#e8eeff";
ctx.font = "bold 14px sans-serif";
ctx.textAlign = "right";
if (curStage.isBoss) {
ctx.fillText("FINAL STAGE", GAME_WIDTH - 16, 22);
} else {
ctx.fillText("STAGE " + (selectedStage + 1), GAME_WIDTH - 16, 22);
}
ctx.textAlign = "left";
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
function drawScreenFadeOverlay() {
if (screenFadeAlpha <= 0) {
return;
}
ctx.save();
ctx.fillStyle = "rgba(4, 4, 6, " + screenFadeAlpha + ")";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
ctx.restore();
}
function draw() {
resizeCanvas();
ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
ctx.save();
if (gameState === "play") {
applyScreenShake();
}
if (gameState === "loading") {
drawLoadingScreen();
drawScreenFadeOverlay();
ctx.restore();
return;
}
if (gameState === "title") {
drawSoulsTitleScreen();
drawAdminNotice();
drawAim();
drawScreenFadeOverlay();
ctx.restore();
return;
}
if (gameState === "save_select") {
drawSaveSelectScreen();
drawAdminNotice();
drawAim();
drawScreenFadeOverlay();
ctx.restore();
return;
}
if (gameState === "option") {
drawOptionScreen();
drawAdminNotice();
drawAim();
drawScreenFadeOverlay();
ctx.restore();
return;
}
if (gameState === "map") {
drawMap();
drawAdminNotice();
drawAim();
drawScreenFadeOverlay();
ctx.restore();
return;
}
  drawStage();
  drawBars();
  drawEnemies();
  drawChasers();
  drawMidBoss();
  if (typeof drawStage4MidBoss === "function") {
    drawStage4MidBoss();
  }
  drawBoss();

drawPlayer();
drawShield();
drawBullets();
drawEffects();
drawHud();
drawAdminNotice();
if (gameState === "pause") {
drawMessage("PAUSE", "P ： 戦線へ復帰   /   T ： タイトルへ戻る", "silver");
}
if (gameState === "clear") {
if (selectedStage === STAGES.length - 1) {
const holyGrad = ctx.createRadialGradient(GAME_WIDTH / 2, GAME_HEIGHT / 2, 20, GAME_WIDTH / 2, GAME_HEIGHT / 2, 360);
holyGrad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
holyGrad.addColorStop(0.6, "rgba(254, 240, 138, 0.78)");
holyGrad.addColorStop(1, "rgba(218, 178, 92, 0.65)");
ctx.fillStyle = holyGrad;
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
drawMessage("ALL STAGES CLEAR", "神の裁きは、彼に届かなかった  ― Enter / Click ―", "gold");
} else {
drawMessage("STAGE CLEAR", "守護者を討ち果たした  ― Enter / Click で次へ ―", "gold");
}
}
if (gameState === "gameover") {
drawMessage("YOU DIED", "力尽きた  ― Enter / Click でマップへ戻る ―", "crimson");
}
drawAim();
drawScreenFadeOverlay();
ctx.restore
();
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