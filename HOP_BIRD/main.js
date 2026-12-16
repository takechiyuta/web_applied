const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 900;
const GAME_HEIGHT = 500;
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const floor = {
  y: GAME_HEIGHT - 60,
  h: 60
};

// ==========================================
// ゲーム状態管理
// ==========================================
// "title" | "save_select" | "option" | "map" | "playing" | "paused" | "clear" | "gameover"
let gameState = "title";
let currentStageIndex = 0;
let unlockedStage = 0;
let currentSaveSlot = 0;

// 画面遷移・ローディングアニメーション
let transitionState = "none"; // "none" | "fading_out" | "loading" | "fading_in"
let transitionAlpha = 0;
let loadingTimer = 0;
const LOADING_DURATION = 0.5;
let pendingTransitionAction = null;

// カメラシェイク
let shakeTime = 0;
let shakeIntensity = 0;

function triggerShake(duration, intensity) {
  shakeTime = Math.max(shakeTime, duration);
  shakeIntensity = Math.max(shakeIntensity, intensity);
}

// ==========================================
// セーブデータ管理 (localStorage)
// ==========================================
const SAVE_KEY_PREFIX = "hop_bird_save_slot_";

function getSaveData(slot) {
  try {
    const raw = localStorage.getItem(SAVE_KEY_PREFIX + slot);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function writeSaveData(slot, stageProgress) {
  try {
    const data = {
      unlockedStage: stageProgress,
      updatedAt: new Date().toLocaleDateString("ja-JP")
    };
    localStorage.setItem(SAVE_KEY_PREFIX + slot, JSON.stringify(data));
  } catch (e) {
    // ignore storage error
  }
}

function deleteAllSaveData() {
  try {
    for (let i = 0; i < 3; i++) {
      localStorage.removeItem(SAVE_KEY_PREFIX + i);
    }
  } catch (e) {
    // ignore storage error
  }
}

// ==========================================
// ユーティリティ：AABB衝突判定
// ==========================================
function aabb(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

// ==========================================
// 火花パーティクル
// ==========================================
let sparks = Array.of();

function spawnSparks(x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 80 + Math.random() * 240;
    sparks.push({
      x: x,
      y: y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 40,
      size: 2.5 + Math.random() * 3,
      color: color || "#fde047",
      life: 0.28 + Math.random() * 0.22,
      alive: true
    });
  }
}

function updateSparks(dt) {
  for (const s of sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 420 * dt;
    s.life -= dt;
    if (s.life <= 0) {
      s.alive = false;
    }
  }
  sparks = sparks.filter((s) => s.alive);
}

function drawSparks() {
  for (const s of sparks) {
    ctx.save();
    ctx.fillStyle = s.color;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 3));
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    ctx.restore();
  }
}

// ==========================================
// プレイヤー定義＆操作
// ==========================================
const player = {
  x: 110,
  y: floor.y - 42,
  w: 34,
  h: 42,
  vx: 0,
  vy: 0,
  speed: 250,
  jumpPower: -460,
  gravity: 1180,
  onGround: true,
  facing: 1, // 1: 右, -1: 左
  hp: 5,
  maxHp: 5,
  invulnTimer: 0,
  // 攻撃（左クリック：通常斬撃 / 右クリック：大攻撃・パリィ）
  attackTimer: 0,
  attackDuration: 0.22,
  attackType: "light", // "light" | "heavy"
  attackCooldown: 0,
  attackHitSet: new Set(),
  parryCheckedThisSwing: false
};

function resetPlayerForStage() {
  player.x = 110;
  player.y = floor.y - player.h;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.facing = 1;
  player.hp = player.maxHp;
  player.invulnTimer = 0;
  player.attackTimer = 0;
  player.attackCooldown = 0;
  player.attackHitSet.clear();
  player.parryCheckedThisSwing = false;
}

function damagePlayer(amount) {
  if (player.invulnTimer > 0 || gameState !== "playing") {
    return;
  }
  player.hp = Math.max(0, player.hp - amount);
  player.invulnTimer = 1.05;
  triggerShake(0.25, 10);
  spawnSparks(player.x + player.w / 2, player.y + player.h / 2, 18, "#ef4444");

  if (player.hp <= 0) {
    gameState = "gameover";
  }
}

function startPlayerAttack(type) {
  if (gameState !== "playing") return;
  if (player.attackTimer > 0 || player.attackCooldown > 0) return;

  player.attackType = type;
  player.attackDuration = type === "heavy" ? 0.26 : 0.18;
  player.attackTimer = player.attackDuration;
  player.attackCooldown = type === "heavy" ? 0.16 : 0.10;
  player.attackHitSet.clear();
  player.parryCheckedThisSwing = false;

  if (typeof playAttackSe === "function") {
    playAttackSe(type);
  }
}

function getPlayerAttackHitBox() {
  const reachW = player.attackType === "heavy" ? 72 : 52;
  const reachH = player.attackType === "heavy" ? 58 : 44;
  const hx = player.facing === 1
    ? player.x + player.w - 4
    : player.x - reachW + 4;
  const hy = player.y + player.h / 2 - reachH / 2;
  return { x: hx, y: hy, w: reachW, h: reachH };
}

// ==========================================
// 入力イベント
// ==========================================
const keys = {};
let titleMenuIndex = 0;
let saveSlotIndex = 0;
let isDraggingVolume = false;

window.addEventListener("keydown", (e) => {
  keys[e.code] = true;

  if (transitionState !== "none") return;

  if (gameState === "title") {
    if (e.code === "ArrowUp" || e.code === "KeyW") {
      titleMenuIndex = (titleMenuIndex + 2) % 3;
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      titleMenuIndex = (titleMenuIndex + 1) % 3;
    } else if (e.code === "Enter" || e.code === "Space") {
      handleTitleSelect(titleMenuIndex);
    }
    return;
  }

  if (gameState === "save_select") {
    if (e.code === "ArrowUp" || e.code === "KeyW") {
      saveSlotIndex = (saveSlotIndex + 2) % 3;
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      saveSlotIndex = (saveSlotIndex + 1) % 3;
    } else if (e.code === "Enter" || e.code === "Space") {
      selectSaveSlot(saveSlotIndex);
    } else if (e.code === "Escape") {
      gameState = "title";
    }
    return;
  }

  if (gameState === "option") {
    if (e.code === "Escape") {
      gameState = "title";
    }
    return;
  }

  if (gameState === "map") {
    if (typeof handleMapKeyDown === "function") {
      handleMapKeyDown(e.code);
    }
    return;
  }

  if (gameState === "playing") {
    if (e.code === "Escape" || e.code === "KeyP") {
      gameState = "paused";
      return;
    }
    if ((e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") && player.onGround) {
      player.vy = player.jumpPower;
      player.onGround = false;
    }
    if (e.code === "KeyJ" || e.code === "KeyZ") {
      startPlayerAttack("light");
    }
    if (e.code === "KeyK" || e.code === "KeyX") {
      startPlayerAttack("heavy");
    }
    return;
  }

  if (gameState === "paused") {
    if (e.code === "Escape" || e.code === "KeyP") {
      gameState = "playing";
    } else if (e.code === "KeyT") {
      startTransition(() => {
        gameState = "title";
        if (typeof playTitleBgm === "function") playTitleBgm();
      });
    }
    return;
  }

  if (gameState === "clear") {
    if (e.code === "Enter" || e.code === "Space") {
      proceedAfterClear();
    }
    return;
  }

  if (gameState === "gameover") {
    if (e.code === "Enter" || e.code === "Space") {
      startStage(currentStageIndex);
    } else if (e.code === "Escape") {
      startTransition(() => {
        gameState = "map";
        if (typeof playTitleBgm === "function") playTitleBgm();
      });
    }
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// 右クリックメニュー抑止
canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
});

function getCanvasMousePos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * GAME_WIDTH,
    y: ((e.clientY - rect.top) / rect.height) * GAME_HEIGHT
  };
}

canvas.addEventListener("mousedown", (e) => {
  if (typeof ensureSeAudioCtx === "function") {
    ensureSeAudioCtx();
  }
  const pos = getCanvasMousePos(e);

  if (transitionState !== "none") return;

  if (gameState === "playing") {
    if (e.button === 0) {
      startPlayerAttack("light");
    } else if (e.button === 2) {
      // 右クリック：大攻撃（ドラゴンの爪3連撃パリィ対応）
      startPlayerAttack("heavy");
    }
    return;
  }

  if (gameState === "title") {
    const itemsY = Array.of(275, 325, 375);
    for (let i = 0; i < 3; i++) {
      if (Math.abs(pos.x - GAME_WIDTH / 2) < 120 && Math.abs(pos.y - itemsY[i]) < 20) {
        titleMenuIndex = i;
        handleTitleSelect(i);
        return;
      }
    }
    return;
  }

  if (gameState === "save_select") {
    for (let i = 0; i < 3; i++) {
      const sy = 165 + i * 82;
      if (Math.abs(pos.x - GAME_WIDTH / 2) < 210 && pos.y >= sy && pos.y <= sy + 64) {
        saveSlotIndex = i;
        selectSaveSlot(i);
        return;
      }
    }
    if (Math.abs(pos.x - GAME_WIDTH / 2) < 90 && pos.y >= 425 && pos.y <= 460) {
      gameState = "title";
    }
    return;
  }

  if (gameState === "option") {
    const sliderX = GAME_WIDTH / 2 - 140;
    const sliderW = 280;
    const sliderY = 215;
    if (pos.x >= sliderX - 15 && pos.x <= sliderX + sliderW + 15 && Math.abs(pos.y - sliderY) < 24) {
      isDraggingVolume = true;
      updateVolumeFromMouseX(pos.x, sliderX, sliderW);
      return;
    }
    // DATE RESET ボタン
    if (Math.abs(pos.x - GAME_WIDTH / 2) < 110 && pos.y >= 290 && pos.y <= 332) {
      deleteAllSaveData();
      unlockedStage = 0;
      triggerShake(0.2, 6);
      return;
    }
    // BACK ボタン
    if (Math.abs(pos.x - GAME_WIDTH / 2) < 90 && pos.y >= 380 && pos.y <= 420) {
      gameState = "title";
    }
    return;
  }

  if (gameState === "map") {
if (typeof handleMapClick === "function") {
handleMapClick(pos.x, pos.y);
}
return;
}
if (gameState === "clear") {
proceedAfterClear();
}
});
canvas.addEventListener("mousemove", (e) => {
if (!isDraggingVolume || gameState !== "option") return;
const pos = getCanvasMousePos(e);
const sliderX = GAME_WIDTH / 2 - 140;
const sliderW = 280;
updateVolumeFromMouseX(pos.x, sliderX, sliderW);
});
window.addEventListener("mouseup", () => {
isDraggingVolume = false;
});
function updateVolumeFromMouseX(mx, sliderX, sliderW) {
const ratio = Math.max(0, Math.min(1, (mx - sliderX) / sliderW));
if (typeof setMasterVolume === "function") {
setMasterVolume(ratio);
} else if (typeof masterVolume !== "undefined") {
masterVolume = ratio;
}
}
// ==========================================
// 画面遷移・ステージ開始・クリア進行
// ==========================================
function startTransition(onMidpoint) {
if (transitionState !== "none") return;
transitionState = "fading_out";
transitionAlpha = 0;
pendingTransitionAction = onMidpoint;
if (typeof fadeOutBgmToSilence === "function") {
fadeOutBgmToSilence(0.35);
}
}
function handleTitleSelect(idx) {
if (typeof playTitleBgm === "function") {
playTitleBgm();
}
if (idx === 0) {
// NEW GAME
gameState = "save_select";
saveSlotIndex = 0;
window._isNewGameMode = true;
} else if (idx === 1) {
// CONTINUE
gameState = "save_select";
saveSlotIndex = 0;
window._isNewGameMode = false;
} else if (idx === 2) {
// OPTION
gameState = "option";
}
}
function selectSaveSlot(slot) {
currentSaveSlot = slot;
if (window._isNewGameMode) {
unlockedStage = 0;
writeSaveData(slot, 0);
} else {
const data = getSaveData(slot);
unlockedStage = data ? (data.unlockedStage || 0) : 0;
}
startTransition(() => {
gameState = "map";
if (typeof playTitleBgm === "function") {
playTitleBgm();
}
});
}
function startStage(stageIdx) {
currentStageIndex = stageIdx;
startTransition(() => {
resetPlayerForStage();
if (typeof resetMidBoss === "function") resetMidBoss();
if (typeof resetBoss === "function") resetBoss();
if (typeof initStage === "function") {
initStage(stageIdx);
}
gameState = "playing";
if (typeof playStageBgm === "function") {
playStageBgm(stageIdx);
}
});
}
function proceedAfterClear() {
const nextUnlocked = Math.max(unlockedStage, currentStageIndex + 1);
unlockedStage = Math.min(4, nextUnlocked);
writeSaveData(currentSaveSlot, unlockedStage);
if (currentStageIndex >= 4) {
// 最終ステージクリア後はタイトルへ戻る
startTransition(() => {
gameState = "title";
if (typeof playTitleBgm === "function") {
playTitleBgm();
}
});
} else {
startTransition(() => {
gameState = "map";
if (typeof playTitleBgm === "function") {
playTitleBgm();
}
});
}
}
// ==========================================
// プレイヤー攻撃＆中ボスへのダメージ・パリィ判定
// ==========================================
function updatePlayer(dt) {
if (player.invulnTimer > 0) {
player.invulnTimer = Math.max(0, player.invulnTimer - dt);
}
if (player.attackCooldown > 0) {
player.attackCooldown = Math.max(0, player.attackCooldown - dt);
}
let moveDir = 0;
if (keys["KeyA"] || keys["ArrowLeft"]) moveDir -= 1;
if (keys["KeyD"] || keys["ArrowRight"]) moveDir += 1;
player.vx = moveDir * player.speed;
if (moveDir !== 0 && player.attackTimer <= 0) {
player.facing = moveDir;
}
player.x += player.vx * dt;
player.x = Math.max(8, Math.min(GAME_WIDTH - player.w - 8, player.x));
player.vy += player.gravity * dt;
player.y += player.vy * dt;
if (player.y + player.h >= floor.y) {
player.y = floor.y - player.h;
player.vy = 0;
player.onGround = true;
}
// 攻撃中の当たり判定処理
if (player.attackTimer > 0) {
player.attackTimer = Math.max(0, player.attackTimer - dt);
const atkBox = getPlayerAttackHitBox();
// 1. 右クリック大攻撃によるステージ3ドラゴンの爪パリィ判定（最優先）
if (
player.attackType === "heavy" &&
!player.parryCheckedThisSwing &&
typeof tryParryDragonClaw === "function"
) {
if (tryParryDragonClaw(atkBox)) {
player.parryCheckedThisSwing = true;
player.attackHitSet.add("midboss");
}
}
// 2. 中ボスへのダメージ判定
if (typeof midBoss !== "undefined" && midBoss && midBoss.alive && !player.attackHitSet.has("midboss")) {
let hitMidBoss = false;
if (midBoss.type === "mech" && typeof getMechFootRects === "function") {
const feet = getMechFootRects();
hitMidBoss = aabb(atkBox, feet[0]) || aabb(atkBox, feet[1]);
} else {
hitMidBoss = aabb(atkBox, midBoss);
}
if (hitMidBoss) {
player.attackHitSet.add("midboss");
// ドラゴンが画面外離脱・画面外突進などの無敵状態ならダメージ無効
const isInvuln =
midBoss.type === "dragon" &&
typeof isDragonInvulnerable === "function" &&
isDragonInvulnerable();
if (isInvuln) {
spawnSparks(atkBox.x + atkBox.w / 2, atkBox.y + atkBox.h / 2, 10, "#94a3b8");
} else if (midBoss.state !== "dying") {
const dmg = player.attackType === "heavy" ? 2 : 1;
midBoss.hp = Math.max(0, midBoss.hp - dmg);
midBoss.hitTimer = 0.12;
triggerShake(0.12, player.attackType === "heavy" ? 7 : 4);
spawnSparks(
atkBox.x + atkBox.w / 2,
atkBox.y + atkBox.h / 2,
player.attackType === "heavy" ? 18 : 10,
"#fde047"
);
if (midBoss.hp <= 0) {
midBoss.state = "dying";
midBoss.dyingTimer = 0;
}
}
}
}
// 3. 通常敵・ステージギミックへの攻撃判定（stage.js側）
if (typeof handlePlayerAttackOnStage === "function") {
handlePlayerAttackOnStage(atkBox, player.attackType, player.attackHitSet);
}
// 4. ボスへの攻撃判定（boss.js側）
if (typeof handlePlayerAttackOnBoss === "function") {
handlePlayerAttackOnBoss(atkBox, player.attackType, player.attackHitSet);
}
}
}
// ==========================================
// プレイヤー描画＆ステージHUD
// ==========================================
function drawPlayer() {
  ctx.save();

  // 無敵時間中の点滅
  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;

  // 体（ひよこ騎士シルエット）
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, player.w * 0.46, player.h * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // 頭
  ctx.beginPath();
  ctx.arc(cx, player.y + 11, 12, 0, Math.PI * 2);
  ctx.fill();

  // マント（ダークファンタジー調の深紅）
  ctx.fillStyle = "#7f1d1d";
  ctx.beginPath();
  ctx.moveTo(cx - player.facing * 4, player.y + 18);
  ctx.lineTo(cx - player.facing * 20, player.y + player.h - 2);
  ctx.lineTo(cx - player.facing * 2, player.y + player.h - 4);
  ctx.closePath();
  ctx.fill();

  // 目とくちばし
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(cx + player.facing * 5, player.y + 9, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(cx + player.facing * 10, player.y + 10);
  ctx.lineTo(cx + player.facing * 18, player.y + 13);
  ctx.lineTo(cx + player.facing * 10, player.y + 16);
  ctx.closePath();
  ctx.fill();

  // 剣の斬撃エフェクト
  if (player.attackTimer > 0) {
    const atkBox = getPlayerAttackHitBox();
    const progress = 1 - player.attackTimer / player.attackDuration;

    ctx.save();
    if (player.attackType === "heavy") {
      // 右クリック大攻撃（パリィ対応・黄金と蒼白の重厚な弧）
      ctx.strokeStyle = "rgba(254, 240, 138, 0.92)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      const startAng = player.facing === 1 ? -Math.PI * 0.45 : Math.PI * 1.45;
      const endAng = player.facing === 1 ? Math.PI * 0.45 : Math.PI * 0.55;
      ctx.arc(
        cx,
        cy,
        46,
        startAng,
        startAng + (endAng - startAng) * Math.min(1, progress * 1.3),
        player.facing === -1
      );
      ctx.stroke();

      ctx.fillStyle = "rgba(254, 240, 138, 0.18)";
      ctx.fillRect(atkBox.x, atkBox.y, atkBox.w, atkBox.h);
    } else {
      // 左クリック通常斬撃
      ctx.strokeStyle = "rgba(226, 232, 240, 0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      const startAng = player.facing === 1 ? -Math.PI * 0.35 : Math.PI * 1.35;
      const endAng = player.facing === 1 ? Math.PI * 0.35 : Math.PI * 0.65;
      ctx.arc(
        cx,
        cy,
        34,
        startAng,
        startAng + (endAng - startAng) * Math.min(1, progress * 1.3),
        player.facing === -1
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawPlayerHud() {
  ctx.save();
  // 左上HPゲージ
  for (let i = 0; i < player.maxHp; i++) {
    const hx = 18 + i * 24;
    const hy = 18;
    ctx.fillStyle = i < player.hp ? "#dc2626" : "rgba(30, 41, 59, 0.75)";
    ctx.fillRect(hx, hy, 18, 12);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(hx, hy, 18, 12);
  }

  // 右クリックパリィ操作ヒント（ステージ3ドラゴン戦中）
  if (
    typeof midBoss !== "undefined" &&
    midBoss &&
    midBoss.alive &&
    midBoss.type === "dragon" &&
    midBoss.phase2
  ) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(18, 38, 255, 22);
    ctx.fillStyle = "#fef08a";
    ctx.font = "12px 'Shippori Mincho', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      "爪3連撃：右クリックで3回連続パリィ (" + midBoss.parrySuccessCount + "/3)",
      24,
      53
    );
  }

  ctx.restore();
}

// ==========================================
// タイトル・セーブ選択・オプション画面描画
// ==========================================
function drawTitleLogo(centerX, centerY, scale) {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);

  // ダークファンタジー紋章（幾何学ダイヤモンド＆翼ライン）
  ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(32, 0);
  ctx.lineTo(0, 44);
  ctx.lineTo(-32, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-110, 0);
  ctx.lineTo(-38, 0);
  ctx.moveTo(38, 0);
  ctx.lineTo(110, 0);
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 42px 'Cinzel', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("HOP BIRD", 0, -2);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "12px 'Cinzel', serif";
  ctx.fillText("ASHES OF THE CROWN", 0, 28);

  ctx.restore();
}

function drawTitleScreen() {
  const bg = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  bg.addColorStop(0, "#05070c");
  bg.addColorStop(1, "#111827");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawTitleLogo(GAME_WIDTH / 2, 145, 1.0);

  const items = Array.of("NEW GAME", "CONTINUE", "OPTION");
  const itemsY = Array.of(275, 325, 375);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < items.length; i++) {
    const selected = i === titleMenuIndex;
    ctx.fillStyle = selected ? "#ffffff" : "#64748b";
    ctx.font = selected ? "700 22px 'Cinzel', serif" : "20px 'Cinzel', serif";
    ctx.fillText(items[i], GAME_WIDTH / 2, itemsY[i]);

    if (selected) {
      ctx.fillStyle = "#d4af37";
      ctx.fillText("◆", GAME_WIDTH / 2 - 105, itemsY[i]);
      ctx.fillText("◆", GAME_WIDTH / 2 + 105, itemsY[i]);
    }
  }
  ctx.restore();
}

function drawSaveSelectScreen() {
  ctx.fillStyle = "#07090f";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.save();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 26px 'Cinzel', serif";
  ctx.textAlign = "center";
  ctx.fillText(
    window._isNewGameMode ? "SELECT SLOT - NEW GAME" : "SELECT SLOT - CONTINUE",
    GAME_WIDTH / 2,
    95
  );

  for (let i = 0; i < 3; i++) {
    const sy = 165 + i * 82;
    const selected = i === saveSlotIndex;
    const data = getSaveData(i);

    ctx.fillStyle = selected ? "rgba(30, 41, 59, 0.9)" : "rgba(15, 23, 42, 0.7)";
    ctx.fillRect(GAME_WIDTH / 2 - 210, sy, 420, 64);
    ctx.strokeStyle = selected ? "#d4af37" : "#334155";
    ctx.lineWidth = selected ? 2 : 1;
    ctx.strokeRect(GAME_WIDTH / 2 - 210, sy, 420, 64);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 18px 'Cinzel', serif";
    ctx.textAlign = "left";
    ctx.fillText("SLOT " + (i + 1), GAME_WIDTH / 2 - 188, sy + 28);

    ctx.fillStyle = data ? "#cbd5e1" : "#64748b";
    ctx.font = "14px 'Shippori Mincho', sans-serif";
    ctx.fillText(
      data ? "進行度：STAGE " + (data.unlockedStage + 1) + " (" + data.updatedAt + ")" : "NO DATA",
      GAME_WIDTH / 2 - 188,
      sy + 50
    );
  }

  ctx.fillStyle = "#94a3b8";
  ctx.font = "16px 'Cinzel', serif";
  ctx.textAlign = "center";
  ctx.fillText("BACK (ESC)", GAME_WIDTH / 2, 445);
  ctx.restore();
}

function drawOptionScreen() {
  ctx.fillStyle = "#07090f";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.save();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 28px 'Cinzel', serif";
  ctx.textAlign = "center";
  ctx.fillText("OPTION", GAME_WIDTH / 2, 110);

  const vol = typeof masterVolume !== "undefined" ? masterVolume : 0.7;
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "16px 'Cinzel', serif";
  ctx.fillText("MASTER VOLUME : " + Math.round(vol * 100) + "%", GAME_WIDTH / 2, 180);

  const sliderX = GAME_WIDTH / 2 - 140;
  const sliderW = 280;
  const sliderY = 215;

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(sliderX, sliderY - 4, sliderW, 8);
  ctx.fillStyle = "#d4af37";
  ctx.fillRect(sliderX, sliderY - 4, sliderW * vol, 8);

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(sliderX + sliderW * vol, sliderY, 9, 0, Math.PI * 2);
  ctx.fill();

  // DATE RESET ボタン
  ctx.fillStyle = "rgba(127, 29, 29, 0.75)";
  ctx.fillRect(GAME_WIDTH / 2 - 110, 290, 220, 42);
  ctx.strokeStyle = "#f87171";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(GAME_WIDTH / 2 - 110, 290, 220, 42);

  ctx.fillStyle = "#fef2f2";
  ctx.font = "700 16px 'Cinzel', serif";
  ctx.fillText("DATE RESET", GAME_WIDTH / 2, 316);

  // BACK
  ctx.fillStyle = "#94a3b8";
  ctx.font = "16px 'Cinzel', serif";
  ctx.fillText("BACK (ESC)", GAME_WIDTH / 2, 405);
  ctx.restore();
}

// ==========================================
// クリア・ポーズ・ゲームオーバー装飾メッセージ
// ==========================================
function drawMessage(titleText, subText, isFinalClear) {
  ctx.save();

  if (isFinalClear) {
    const rad = ctx.createRadialGradient(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      20,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      360
    );
    rad.addColorStop(0, "rgba(212, 175, 55, 0.25)");
    rad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  // ダークグラデーション帯
  const bandY = GAME_HEIGHT / 2 - 68;
  const bandH = 136;
  const bandGrad = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
  bandGrad.addColorStop(0, "rgba(5, 7, 12, 0)");
  bandGrad.addColorStop(0.2, "rgba(5, 7, 12, 0.88)");
  bandGrad.addColorStop(0.8, "rgba(5, 7, 12, 0.88)");
  bandGrad.addColorStop(1, "rgba(5, 7, 12, 0)");
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, bandY, GAME_WIDTH, bandH);

  // 上下装飾ラインと中央ダイヤ紋章
  ctx.strokeStyle = isFinalClear ? "rgba(250, 204, 21, 0.8)" : "rgba(212, 175, 55, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(GAME_WIDTH * 0.18, bandY + 18);
  ctx.lineTo(GAME_WIDTH * 0.82, bandY + 18);
  ctx.moveTo(GAME_WIDTH * 0.18, bandY + bandH - 18);
  ctx.lineTo(GAME_WIDTH * 0.82, bandY + bandH - 18);
  ctx.stroke();

  ctx.fillStyle = "#d4af37";
  ctx.beginPath();
  ctx.moveTo(GAME_WIDTH / 2, bandY + 12);
  ctx.lineTo(GAME_WIDTH / 2 + 6, bandY + 18);
  ctx.lineTo(GAME_WIDTH / 2, bandY + 24);
  ctx.lineTo(GAME_WIDTH / 2 - 6, bandY + 18);
  ctx.closePath();
  ctx.fill();

  // Cinzel 見出し
  ctx.fillStyle = isFinalClear ? "#fde047" : "#f8fafc";
  ctx.font = "700 34px 'Cinzel', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(titleText, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 10);

  // 明朝サブテキスト
  ctx.fillStyle = "#cbd5e1";
ctx.font = "15px 'Shippori Mincho', serif";
ctx.fillText(subText, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 26);
ctx.restore();
}
// ==========================================
// 画面遷移・右下ロゴ下端クリップローディング描画
// ==========================================
function updateTransition(dt) {
if (transitionState === "none") return;
if (transitionState === "fading_out") {
transitionAlpha = Math.min(1, transitionAlpha + dt * 3.2);
if (transitionAlpha >= 1) {
if (pendingTransitionAction) {
pendingTransitionAction();
pendingTransitionAction = null;
}
transitionState = "loading";
loadingTimer = 0;
}
} else if (transitionState === "loading") {
loadingTimer += dt;
if (loadingTimer >= LOADING_DURATION) {
transitionState = "fading_in";
}
} else if (transitionState === "fading_in") {
transitionAlpha = Math.max(0, transitionAlpha - dt * 3.2);
if (transitionAlpha <= 0) {
transitionState = "none";
}
}
}
function drawTransitionOverlay() {
if (transitionState === "none") return;
ctx.save();
ctx.fillStyle = "rgba(0, 0, 0, " + transitionAlpha + ")";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
if (transitionState === "loading") {
const progress = Math.min(1, loadingTimer / LOADING_DURATION);
const logoW = 190;
const logoH = 70;
const lx = GAME_WIDTH - logoW - 24;
const ly = GAME_HEIGHT - logoH - 20;
ctx.save();
ctx.beginPath();
const visibleH = logoH * progress;
ctx.rect(lx, ly + (logoH - visibleH), logoW, visibleH);
ctx.clip();
drawTitleLogo(lx + logoW / 2, ly + logoH / 2, 0.48);
ctx.restore();
}
ctx.restore();
}
// ==========================================
// メインゲームループ (update / draw)
// ==========================================
let lastTimestamp = 0;
function update(dt) {
updateTransition(dt);
if (shakeTime > 0) {
shakeTime = Math.max(0, shakeTime - dt);
}
if (gameState === "playing" && transitionState === "none") {
updatePlayer(dt);
if (typeof updateStage === "function") updateStage(dt);
if (typeof updateMidBoss === "function") updateMidBoss(dt);
if (typeof updateBoss === "function") updateBoss(dt);
updateSparks(dt);
}
}
function draw() {
ctx.save();
if (shakeTime > 0) {
const ox = (Math.random() - 0.5) * shakeIntensity * 2;
const oy = (Math.random() - 0.5) * shakeIntensity * 2;
ctx.translate(ox, oy);
}
if (gameState === "title") {
drawTitleScreen();
} else if (gameState === "save_select") {
drawSaveSelectScreen();
} else if (gameState === "option") {
drawOptionScreen();
} else if (gameState === "map") {
if (typeof drawMapScreen === "function") {
drawMapScreen();
}
} else if (
gameState === "playing" ||
gameState === "paused" ||
gameState === "clear" ||
gameState === "gameover"
) {
if (typeof drawStage === "function") drawStage();
if (typeof drawMidBoss === "function") drawMidBoss();
if (typeof drawBoss === "function") drawBoss();
drawPlayer();
drawSparks();
drawPlayerHud();
// ドラゴン爪パリィ成功時の閃光フラッシュ
if (typeof dragonCounterFlashTimer !== "undefined" && dragonCounterFlashTimer > 0) {
ctx.fillStyle = "rgba(254, 240, 138, " + Math.min(0.35, dragonCounterFlashTimer * 2.2) + ")";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}
if (gameState === "paused") {
drawMessage("PAUSED", "ESC / P で再開　|　T でタイトルへ戻る", false);
} else if (gameState === "clear") {
const isFinal = currentStageIndex >= 4;
drawMessage(
isFinal ? "LORD VANQUISHED" : "STAGE CLEARED",
isFinal ? "クリックまたは ENTER でタイトルへ戻る" : "クリックまたは ENTER でマップへ進む",
isFinal
);
} else if (gameState === "gameover") {
drawMessage("YOU DIED", "ENTER で再挑戦　|　ESC でステージ選択へ戻る", false);
}
}
ctx.restore();
drawTransitionOverlay();
}
function gameLoop(timestamp) {
if (!lastTimestamp) lastTimestamp = timestamp;
const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
lastTimestamp = timestamp;
update(dt);
draw();
requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);