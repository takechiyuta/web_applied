// ステージ4中ボス：紫雷の魔導騎士（HP50%以下覚醒・進化形態＆極太雷エネルギー5連続落下版）

let stage4MidBoss = null;
let s4LightningPillars = Array.of();
let s4MegaBeams = Array.of();
let s4ArcaneSlashes = Array.of();
let s4Afterimages = Array.of();
let s4AwakenOrbs = Array.of();

function resetStage4MidBoss() {
  stage4MidBoss = null;
  s4LightningPillars = Array.of();
  s4MegaBeams = Array.of();
  s4ArcaneSlashes = Array.of();
  s4Afterimages = Array.of();
  s4AwakenOrbs = Array.of();
}

function isStage4MidBossActive() {
  return stage4MidBoss !== null && stage4MidBoss.alive;
}

function isStage4MidBossCleared() {
  return stage4MidBoss !== null && !stage4MidBoss.alive;
}

function spawnStage4MidBoss() {
  midBossSpawned = true;
  s4LightningPillars = Array.of();
  s4MegaBeams = Array.of();
  s4ArcaneSlashes = Array.of();
  s4Afterimages = Array.of();
  s4AwakenOrbs = Array.of();

  if (typeof bars !== "undefined") {
    bars = Array.of();
  }

  triggerShake(0.35, 9);

  const w = 36;
  const h = 46;
  stage4MidBoss = {
    name: "紫雷の魔導騎士 ARCANE KNIGHT",
    x: GAME_WIDTH - 130,
    y: floor.y - h,
    w: w,
    h: h,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: 161,
    maxHp: 161,
    awakened: false,
    hitTimer: 0,
    animTime: 0,
    state: "idle",
    stateTimer: 0.75,
    attackIndex: 0,
    slashCount: 0,
    megaCount: 0,
    megaInterval: 0,
    dashHitDone: false,
    dyingTimer: 0,
    exploded: false,
    alive: true
  };
}

function initAwakenOrbs() {
  s4AwakenOrbs = Array.of();
  for (let i = 0; i < 26; i++) {
    s4AwakenOrbs.push({
      angle: (Math.PI * 2 * i) / 26,
      dist: 24 + (i % 4) * 11,
      speed: (i % 2 === 0 ? 1 : -1) * (2.6 + (i % 3) * 0.9),
      yOffset: ((i % 5) - 2) * 9,
      size: 2.0 + (i % 3) * 1.1,
      color: i % 3 === 0 ? "#f0abfc" : (i % 3 === 1 ? "#38bdf8" : "#fef08a")
    });
  }
}

function damageStage4MidBoss(amount = 1, hitPosX = null) {
  if (!stage4MidBoss || !stage4MidBoss.alive || stage4MidBoss.state === "dying" || stage4MidBoss.state === "awaken_charge") {
    return;
  }

  stage4MidBoss.hp = Math.max(0, stage4MidBoss.hp - amount);
  stage4MidBoss.hitTimer = 0.14;

  const cx = hitPosX !== null ? hitPosX : stage4MidBoss.x + stage4MidBoss.w / 2;
  const cy = stage4MidBoss.y + stage4MidBoss.h / 2;
  spawnSparks(cx, cy, 12, "#c084fc");
  spawnSparks(cx, cy, 6, "#38bdf8");

  if (stage4MidBoss.hp <= 0) {
    stage4MidBoss.state = "dying";
    stage4MidBoss.dyingTimer = 0;
    stage4MidBoss.exploded = false;
    s4LightningPillars = Array.of();
    s4MegaBeams = Array.of();
    s4ArcaneSlashes = Array.of();
    s4AwakenOrbs = Array.of();
    combo += 1;
    spawnHitEffect(cx, cy, "#e879f9");
    triggerShake(0.5, 12);
    return;
  }

  // HP50%以下で覚醒（第二形態へ進化）
  if (!stage4MidBoss.awakened && stage4MidBoss.hp <= stage4MidBoss.maxHp * 0.5) {
    stage4MidBoss.awakened = true;
    stage4MidBoss.name = "覚醒・四腕の紫雷魔導帝 OVERLORD";
    stage4MidBoss.state = "awaken_charge";
    stage4MidBoss.stateTimer = 1.45;
    stage4MidBoss.vx = 0;
    s4LightningPillars = Array.of();
    s4ArcaneSlashes = Array.of();
    initAwakenOrbs();
    triggerShake(0.6, 14);
    spawnSparks(cx, cy, 45, "#e879f9");
    spawnSparks(cx, cy, 35, "#38bdf8");
  }
}

function updateStage4MidBoss(dt) {
  if (!stage4MidBoss || !stage4MidBoss.alive) {
    return;
  }

  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0.016;
  const b = stage4MidBoss;
  b.animTime += safeDt;

  if (!Number.isFinite(b.x)) b.x = GAME_WIDTH - 130;
  if (!Number.isFinite(b.y)) b.y = floor.y - b.h;
  if (!Number.isFinite(b.vx)) b.vx = 0;
  if (!Number.isFinite(b.vy)) b.vy = 0;

  if (b.hitTimer > 0) {
    b.hitTimer = Math.max(0, b.hitTimer - safeDt);
  }

  // 覚醒中の周回パーティクル更新＆大量スパーク放出
  if (b.awakened && b.state !== "dying") {
    for (const orb of s4AwakenOrbs) {
      orb.angle += orb.speed * safeDt;
    }
    if (Math.random() < 0.85) {
      const rx = b.x + b.w / 2 + (Math.random() - 0.5) * 68;
      const ry = b.y + b.h / 2 + (Math.random() - 0.5) * 64;
      spawnSparks(rx, ry, 2, Math.random() < 0.5 ? "#e879f9" : "#38bdf8");
    }
  }

  // 残像更新
  for (const af of s4Afterimages) {
    af.life -= safeDt;
  }
  s4Afterimages = s4Afterimages.filter((af) => af.life > 0);

  // 通常落雷ピラー更新
  for (const lp of s4LightningPillars) {
    if (lp.phase === "warn") {
      lp.timer -= safeDt;
      if (lp.timer <= 0) {
        lp.phase = "strike";
        lp.timer = 0.32;
        triggerShake(0.22, 10);
        spawnSparks(lp.x + lp.w / 2, floor.y - 6, 18, "#e879f9");
        spawnSparks(lp.x + lp.w / 2, floor.y - 6, 12, "#38bdf8");
      }
    } else {
      lp.timer -= safeDt;
      if (lp.timer <= 0) {
        lp.alive = false;
      }
    }
  }
  s4LightningPillars = s4LightningPillars.filter((lp) => lp.alive);

  // 覚醒大技：極太の雷エネルギー塊（5連続落下）更新
  for (const mb of s4MegaBeams) {
    if (mb.phase === "warn") {
      mb.timer -= safeDt;
      if (mb.timer <= 0) {
        mb.phase = "drop";
        mb.timer = 0.42;
        mb.headY = -40;
        triggerShake(0.32, 15);
        spawnSparks(mb.x + mb.w / 2, floor.y - 8, 34, "#f0abfc");
        spawnSparks(mb.x + mb.w / 2, floor.y - 8, 26, "#38bdf8");
        spawnSparks(mb.x + mb.w / 2, floor.y - 8, 18, "#ffffff");
      }
    } else {
      mb.timer -= safeDt;
      mb.headY = Math.min(floor.y, mb.headY + 3400 * safeDt);
      if (Math.random() < 0.8) {
        spawnSparks(mb.x + Math.random() * mb.w, floor.y - 6, 3, "#fef08a");
      }
      if (mb.timer <= 0) {
        mb.alive = false;
      }
    }
  }
  s4MegaBeams = s4MegaBeams.filter((mb) => mb.alive);

  // 次元紫電斬撃波更新
  for (const sl of s4ArcaneSlashes) {
    sl.x += sl.vx * safeDt;
    sl.y += sl.vy * safeDt;
    sl.life -= safeDt;
    if (Math.random() < 0.65) {
      spawnSparks(sl.x, sl.y, 2, "#c084fc");
    }
    if (sl.life <= 0 || sl.x < -60 || sl.x > GAME_WIDTH + 60 || sl.y < -60 || sl.y > GAME_HEIGHT + 60) {
      sl.alive = false;
    }
  }
  s4ArcaneSlashes = s4ArcaneSlashes.filter((sl) => sl.alive);

  // 1. 撃破演出
  if (b.state === "dying") {
    b.dyingTimer += safeDt;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;

    if (b.dyingTimer < 1.3) {
      if (Math.random() < 0.8) {
        spawnSparks(
          b.x + Math.random() * b.w,
          b.y + Math.random() * b.h,
          6,
          Math.random() < 0.5 ? "#c084fc" : "#38bdf8"
        );
      }
    } else if (!b.exploded) {
      b.exploded = true;
      triggerShake(0.65, 16);
      spawnSparks(cx, cy, 65, "#e879f9");
      spawnSparks(cx, cy, 50, "#38bdf8");
      spawnSparks(cx, cy, 40, "#ffffff");
    }

    if (b.dyingTimer >= 1.9) {
      b.alive = false;
      score += 10;
    }
    return;
  }

  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
  const bcx = b.x + b.w / 2;
  const bcy = b.y + b.h / 2;

  // 覚醒変身演出（ぐぐっと力を溜めて進化解放）
  if (b.state === "awaken_charge") {
    b.facing = pcx < bcx ? -1 : 1;
    b.stateTimer -= safeDt;
    if (Math.random() < 0.9) {
      spawnSparks(bcx + (Math.random() - 0.5) * 60, bcy + (Math.random() - 0.5) * 50, 4, "#f0abfc");
      spawnSparks(bcx, floor.y - 4, 3, "#38bdf8");
    }
    if (b.stateTimer <= 0) {
      triggerShake(0.55, 16);
      spawnSparks(bcx, bcy, 60, "#ffffff");
      spawnSparks(bcx, bcy, 45, "#e879f9");
      // 覚醒直後にそのまま「溜め解放→極太雷5連続落下」へ繋げる
      b.state = "mega_gather";
      b.stateTimer = 0.85;
    }
    return;
  }

  // 2. 待機・間合い調整
  if (b.state === "idle") {
    b.facing = pcx < bcx ? -1 : 1;
    const desiredDist = b.awakened ? 185 : 165;
    const moveSpd = b.awakened ? 210 : 170;
    const dist = Math.abs(pcx - bcx);
    if (dist > desiredDist + 20) {
      b.x += b.facing * moveSpd * safeDt;
    } else if (dist < desiredDist - 35) {
      b.x -= b.facing * (moveSpd * 0.85) * safeDt;
    }
    b.x = Math.max(24, Math.min(GAME_WIDTH - b.w - 24, b.x));
    b.y = floor.y - b.h;

    b.stateTimer -= safeDt;
    if (b.stateTimer <= 0) {
      const pattern = b.attackIndex % (b.awakened ? 4 : 3);
      b.attackIndex += 1;

      if (b.awakened && pattern === 0) {
        // 覚醒専用大技：ぐぐっと溜めてエネルギー開放→極太雷5連続落下
        b.state = "mega_gather";
        b.stateTimer = 0.85;
        triggerShake(0.2, 6);
      } else if (pattern === 1 || (!b.awakened && pattern === 0)) {
        b.state = "dash_prep";
        b.stateTimer = b.awakened ? 0.34 : 0.42;
        b.dashHitDone = false;
        triggerShake(0.12, 5);
      } else if (pattern === 2 || (!b.awakened && pattern === 1)) {
        b.state = "lightning_cast";
        b.stateTimer = 0.85;
        spawnStage4LightningWave();
      } else {
        b.state = "wave_combo";
        b.stateTimer = 0.16;
        b.slashCount = 0;
      }
    }
    return;
  }

  // 覚醒大技フェーズ1：ぐぐっと力を溜め込む
  if (b.state === "mega_gather") {
    b.facing = pcx < bcx ? -1 : 1;
    b.stateTimer -= safeDt;
    // 周囲からエネルギーが中心へ吸い込まれる火花
    if (Math.random() < 0.95) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 45 + Math.random() * 40;
      spawnSparks(bcx + Math.cos(ang) * dist, bcy + Math.sin(ang) * dist, 3, "#e879f9");
      spawnSparks(bcx + Math.cos(ang) * dist, bcy + Math.sin(ang) * dist, 2, "#38bdf8");
    }
    if (b.stateTimer <= 0) {
      // エネルギー解放！
      b.state = "mega_release";
      b.stateTimer = 1.95;
      b.megaCount = 0;
      b.megaInterval = 0;
      triggerShake(0.45, 16);
      spawnSparks(bcx, bcy, 55, "#ffffff");
      spawnSparks(bcx, bcy, 45, "#f0abfc");
      spawnSparks(bcx, bcy, 35, "#38bdf8");
    }
    return;
  }

  // 覚醒大技フェーズ2：プレイヤーに向けて極太の雷エネルギー塊を5回連続で落とす
  if (b.state === "mega_release") {
    b.facing = pcx < bcx ? -1 : 1;
    b.stateTimer -= safeDt;

    if (b.megaCount < 5) {
      b.megaInterval -= safeDt;
      if (b.megaInterval <= 0) {
        spawnStage4MegaThunder(b.megaCount);
        b.megaCount += 1;
        b.megaInterval = 0.34;
      }
    }

    if (b.stateTimer <= 0 && b.megaCount >= 5 && s4MegaBeams.length === 0) {
b.state = "idle";
b.stateTimer = 0.9;
}
return;
}
// 技1：紫電一閃の溜め
if (b.state === "dash_prep") {
b.facing = pcx < bcx ? -1 : 1;
b.stateTimer -= safeDt;
if (Math.random() < 0.75) {
spawnSparks(bcx, bcy, 3, "#e879f9");
}
if (b.stateTimer <= 0) {
b.state = "dash_slash";
b.stateTimer = 0.24;
b.vx = b.facing * (b.awakened ? 1120 : 980);
triggerShake(0.25, 11);
spawnSparks(bcx, bcy, 24, "#38bdf8");
}
return;
}
// 技1：超高速残像突進
if (b.state === "dash_slash") {
b.stateTimer -= safeDt;
s4Afterimages.push({
x: b.x,
y: b.y,
facing: b.facing,
life: 0.26,
maxLife: 0.26
});
b.x += b.vx * safeDt;
b.x = Math.max(16, Math.min(GAME_WIDTH - b.w - 16, b.x));
b.y = floor.y - b.h;
const slashBox = {
x: b.facing === 1 ? b.x : b.x - 42,
y: b.y - 6,
w: b.w + 42,
h: b.h + 6
};
if (!b.dashHitDone && aabb(player, slashBox)) {
b.dashHitDone = true;
if (player.hitTimer <= 0) {
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
}
spawnHitEffect(pcx, pcy, "#e879f9");
}
if (b.stateTimer <= 0) {
b.vx = 0;
b.state = "idle";
b.stateTimer = b.awakened ? 0.65 : 0.85;
}
return;
}
// 技2：魔導落雷陣の詠唱硬直
if (b.state === "lightning_cast") {
b.facing = pcx < bcx ? -1 : 1;
b.stateTimer -= safeDt;
if (Math.random() < 0.5) {
spawnSparks(bcx, b.y - 6, 2, "#38bdf8");
}
if (b.stateTimer <= 0) {
b.state = "idle";
b.stateTimer = b.awakened ? 0.6 : 0.8;
}
return;
}
// 技3：次元紫電斬撃波（覚醒時は4連射）
if (b.state === "wave_combo") {
b.facing = pcx < bcx ? -1 : 1;
b.stateTimer -= safeDt;
const maxShots = b.awakened ? 4 : 3;
if (b.stateTimer <= 0) {
fireStage4ArcaneSlash(b.slashCount);
b.slashCount += 1;
if (b.slashCount >= maxShots) {
b.state = "idle";
b.stateTimer = b.awakened ? 0.7 : 0.95;
} else {
b.stateTimer = b.awakened ? 0.18 : 0.24;
}
}
}
}
function spawnStage4MegaThunder(idx) {
const pcx = player.x + player.w / 2;
const beamW = 68;
const targetX = Math.max(12, Math.min(GAME_WIDTH - beamW - 12, pcx - beamW / 2));
triggerShake(0.16, 8);
spawnSparks(targetX + beamW / 2, 24, 18, "#f0abfc");
s4MegaBeams.push({
index: idx,
x: targetX,
w: beamW,
headY: 0,
phase: "warn",
timer: 0.44,
alive: true
});
}
function spawnStage4LightningWave() {
const pcx = player.x + player.w / 2;
const offsets = Array.of(-170, -85, 0, 85, 170);
for (let i = 0; i < offsets.length; i++) {
const lx = Math.max(20, Math.min(GAME_WIDTH - 46, pcx + offsets[i] - 13));
s4LightningPillars.push({
x: lx,
w: 26,
phase: "warn",
timer: 0.68 + i * 0.05,
alive: true
});
}
}
function fireStage4ArcaneSlash(shotIdx) {
const b = stage4MidBoss;
const sx = b.x + b.w / 2 + b.facing * 20;
const sy = b.y + b.h * 0.48;
const pcx = player.x + player.w / 2;
const pcy = player.y + player.h / 2;
const baseAng = Math.atan2(pcy - sy, pcx - sx);
const spread = (shotIdx - 1) * 0.14;
const ang = baseAng + spread;
const spd = b.awakened ? 540 : 470;
triggerShake(0.14, 7);
spawnSparks(sx, sy, 14, "#e879f9");
s4ArcaneSlashes.push({
x: sx,
y: sy,
vx: Math.cos(ang) * spd,
vy: Math.sin(ang) * spd,
angle: ang,
life: 2.0,
alive: true
});
}
function collideWithStage4MidBoss(prevBottom) {
if (!stage4MidBoss || !stage4MidBoss.alive || stage4MidBoss.state === "dying" || stage4MidBoss.state === "awaken_charge") {
return;
}
const b = stage4MidBoss;
for (const bul of bullets) {
if (!bul.alive) continue;
if (aabb(bul, b)) {
bul.alive = false;
damageStage4MidBoss(1, bul.x + bul.w / 2);
}
}
bullets = bullets.filter((bul) => bul.alive);
if (aabb(player, b)) {
const isStomping = player.vy > 0 && prevBottom <= b.y + 14;
if (isStomping) {
damageStage4MidBoss(2, player.x + player.w / 2);
player.vy = -JUMP_SPEED * 0.78;
} else if (player.hitTimer <= 0) {
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
}
}
// 通常落雷ピラーとの当たり判定
for (const lp of s4LightningPillars) {
if (lp.phase !== "strike") continue;
const strikeBox = { x: lp.x + 3, y: 0, w: lp.w - 6, h: floor.y };
if (player.hitTimer <= 0 && aabb(player, strikeBox)) {
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
spawnHitEffect(player.x + player.w / 2, player.y + player.h / 2, "#e879f9");
break;
}
}
// 覚醒大技：極太雷エネルギー塊との当たり判定
for (const mb of s4MegaBeams) {
if (mb.phase !== "drop") continue;
const beamBox = { x: mb.x + 8, y: 0, w: mb.w - 16, h: mb.headY };
if (player.hitTimer <= 0 && aabb(player, beamBox)) {
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
spawnHitEffect(player.x + player.w / 2, player.y + player.h / 2, "#fef08a");
break;
}
}
// 次元紫電斬撃波との当たり判定
for (const sl of s4ArcaneSlashes) {
if (!sl.alive) continue;
const slBox = { x: sl.x - 11, y: sl.y - 11, w: 22, h: 22 };
if (player.hitTimer <= 0 && aabb(player, slBox)) {
sl.alive = false;
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
spawnHitEffect(player.x + player.w / 2, player.y + player.h / 2, "#c084fc");
}
}
s4ArcaneSlashes = s4ArcaneSlashes.filter((sl) => sl.alive);
}
// ==========================================
// 描画処理（覚醒進化形態・大量浮遊エフェクト・極太雷エネルギー5連撃）
// ==========================================
function drawStage4MidBoss() {
if (!stage4MidBoss || !stage4MidBoss.alive) {
return;
}
const b = stage4MidBoss;
const isDying = b.state === "dying";
const isHit = b.hitTimer > 0;
const isAwakened = b.awakened;
const safeFacing = (b.facing === 1 || b.facing === -1) ? b.facing : -1;
// 1. 残像描画
for (const af of s4Afterimages) {
const alpha = Math.max(0, (af.life / af.maxLife) * 0.5);
ctx.save();
ctx.globalAlpha = alpha;
ctx.fillStyle = isAwakened ? "#f0abfc" : "#c084fc";
ctx.fillRect(af.x + 5, af.y + 3, b.w - 10, b.h - 3);
ctx.restore();
}
// 2. 通常落雷ピラーの描画
for (const lp of s4LightningPillars) {
const lcx = lp.x + lp.w / 2;
if (lp.phase === "warn") {
const blink = Math.floor(lp.timer * 24) % 2 === 0;
ctx.save();
ctx.fillStyle = blink ? "rgba(232, 121, 249, 0.25)" : "rgba(56, 189, 248, 0.16)";
ctx.fillRect(lp.x, 0, lp.w, floor.y);
ctx.strokeStyle = "#e879f9";
ctx.lineWidth = 1.5;
ctx.setLineDash(Array.of(6, 6));
ctx.beginPath();
ctx.moveTo(lcx, 0);
ctx.lineTo(lcx, floor.y);
ctx.stroke();
ctx.setLineDash(Array.of());
ctx.strokeStyle = "#38bdf8";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.ellipse(lcx, floor.y - 2, lp.w * 0.7, 4, 0, 0, Math.PI * 2);
ctx.stroke();
ctx.restore();
} else {
const ratio = Math.max(0, lp.timer / 0.32);
ctx.save();
const grad = ctx.createLinearGradient(lp.x, 0, lp.x + lp.w, 0);
grad.addColorStop(0.0, "rgba(168, 85, 247, 0)");
grad.addColorStop(0.25, "rgba(217, 70, 239, " + (0.85 * ratio) + ")");
grad.addColorStop(0.5, "rgba(255, 255, 255, " + ratio + ")");
grad.addColorStop(0.75, "rgba(56, 189, 248, " + (0.85 * ratio) + ")");
grad.addColorStop(1.0, "rgba(56, 189, 248, 0)");
ctx.fillStyle = grad;
ctx.fillRect(lp.x - 8, 0, lp.w + 16, floor.y);
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 2.5;
ctx.beginPath();
ctx.moveTo(lcx, 0);
for (let zy = 24; zy < floor.y; zy += 28) {
const zig = ((zy / 28) % 2 === 0 ? 1 : -1) * (5 + Math.random() * 5);
ctx.lineTo(lcx + zig, zy);
}
ctx.lineTo(lcx, floor.y);
ctx.stroke();
ctx.restore();
}
}
// 2.5 覚醒大技：極太の雷エネルギー塊（5連続落下）描画
for (const mb of s4MegaBeams) {
const mcx = mb.x + mb.w / 2;
if (mb.phase === "warn") {
const blink = Math.floor(mb.timer * 32) % 2 === 0;
ctx.save();
ctx.fillStyle = blink ? "rgba(240, 171, 252, 0.32)" : "rgba(56, 189, 248, 0.22)";
ctx.fillRect(mb.x, 0, mb.w, floor.y);
// 天空の雷雲渦巻きポータル
const portalGrad = ctx.createRadialGradient(mcx, 12, 4, mcx, 12, mb.w * 0.85);
portalGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
portalGrad.addColorStop(0.5, "rgba(217, 70, 239, 0.75)");
portalGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
ctx.fillStyle = portalGrad;
ctx.beginPath();
ctx.ellipse(mcx, 12, mb.w * 0.85, 14, 0, 0, Math.PI * 2);
ctx.fill();
// 床の二重魔法陣ロックオン
ctx.strokeStyle = "#fef08a";
ctx.lineWidth = 2.5;
ctx.beginPath();
ctx.ellipse(mcx, floor.y - 2, mb.w * 0.62, 6, 0, 0, Math.PI * 2);
ctx.stroke();
ctx.restore();
} else {
const ratio = Math.max(0, mb.timer / 0.42);
ctx.save();
// 外周の巨大紫電プラズマ柱
const megaGrad = ctx.createLinearGradient(mb.x - 16, 0, mb.x + mb.w + 16, 0);
megaGrad.addColorStop(0.0, "rgba(147, 51, 234, 0)");
megaGrad.addColorStop(0.2, "rgba(217, 70, 239, " + (0.85 * ratio) + ")");
megaGrad.addColorStop(0.38, "rgba(56, 189, 248, " + (0.95 * ratio) + ")");
megaGrad.addColorStop(0.5, "rgba(255, 255, 255, " + ratio + ")");
megaGrad.addColorStop(0.62, "rgba(56, 189, 248, " + (0.95 * ratio) + ")");
megaGrad.addColorStop(0.8, "rgba(217, 70, 239, " + (0.85 * ratio) + ")");
megaGrad.addColorStop(1.0, "rgba(147, 51, 234, 0)");
ctx.fillStyle = megaGrad;
ctx.fillRect(mb.x - 16, 0, mb.w + 32, mb.headY);
// 降り注ぐエネルギーの塊（先端の巨大プラズマ球）
const orbGrad = ctx.createRadialGradient(mcx, mb.headY - 16, 4, mcx, mb.headY - 16, mb.w * 0.72);
orbGrad.addColorStop(0.0, "rgba(255, 255, 255, " + ratio + ")");
orbGrad.addColorStop(0.45, "rgba(240, 171, 252, " + (0.9 * ratio) + ")");
orbGrad.addColorStop(0.8, "rgba(56, 189, 248, " + (0.65 * ratio) + ")");
orbGrad.addColorStop(1.0, "rgba(56, 189, 248, 0)");
ctx.fillStyle = orbGrad;
ctx.beginPath();
ctx.arc(mcx, mb.headY - 16, mb.w * 0.72, 0, Math.PI * 2);
ctx.fill();
// 複数の走る稲妻アーク
for (let bIdx = -1; bIdx <= 1; bIdx++) {
ctx.strokeStyle = bIdx === 0 ? "#ffffff" : "#fef08a";
ctx.lineWidth = bIdx === 0 ? 3.5 : 2.0;
ctx.beginPath();
ctx.moveTo(mcx + bIdx * 12, 0);
for (let zy = 20; zy < mb.headY; zy += 24) {
const zig = (Math.random() - 0.5) * 22;
ctx.lineTo(mcx + bIdx * 12 + zig, zy);
}
ctx.lineTo(mcx + bIdx * 8, mb.headY);
ctx.stroke();
}
// 地面着弾時の横広がり衝撃波リング
if (mb.headY >= floor.y - 10) {
const shockW = (1 - ratio) * 90 + mb.w * 0.7;
ctx.strokeStyle = "rgba(254, 240, 138, " + ratio + ")";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.ellipse(mcx, floor.y - 2, shockW, 9, 0, 0, Math.PI * 2);
ctx.stroke();
}
ctx.restore();
}
}
// 3. 紫雷の魔導騎士・本体描画（通常形態 ＆ 覚醒進化形態）
if (!isDying || b.dyingTimer < 1.35) {
ctx.save();
ctx.globalAlpha = 1.0;
const isGathering = b.state === "mega_gather" || b.state === "awaken_charge";
const shakeX = (isDying || isGathering) ? Math.sin(b.animTime * 80) * (isDying ? 4 : 2.5) : 0;
const shakeY = isDying ? Math.cos(b.dyingTimer * 60) * 2 : 0;
const cx = b.x + b.w / 2 + shakeX;
const cy = b.y + b.h / 2 + shakeY;
// 覚醒中：周囲を大量に漂う紫電＆蒼雷オーブ（背面側）
if (isAwakened && !isDying) {
for (const orb of s4AwakenOrbs) {
if (Math.sin(orb.angle) >= 0) continue;
const ox = cx + Math.cos(orb.angle) * orb.dist;
const oy = cy + orb.yOffset + Math.sin(orb.angle) * 8;
ctx.fillStyle = orb.color;
ctx.beginPath();
ctx.arc(ox, oy, orb.size, 0, Math.PI * 2);
ctx.fill();
}
}
// 溜め・詠唱・解放中の足元魔法陣
if (b.state === "dash_prep" || b.state === "lightning_cast" || isGathering || b.state === "mega_release") {
const baseR = (isGathering || b.state === "mega_release") ? 42 : 26;
const ringR = baseR + Math.sin(b.animTime * 28) * 5;
ctx.strokeStyle = (isGathering || b.state === "mega_release") ? "#fef08a" : "rgba(232, 121, 249, 0.9)";
ctx.lineWidth = (isGathering || b.state === "mega_release") ? 3 : 2;
ctx.beginPath();
ctx.ellipse(cx, floor.y - 2, ringR, 6, 0, 0, Math.PI * 2);
ctx.stroke();
}
// エネルギー解放瞬間の衝撃リング
if (b.state === "mega_release" && b.stateTimer > 1.55) {
const blastRatio = (1.95 - b.stateTimer) / 0.4;
const blastR = 20 + blastRatio * 130;
ctx.strokeStyle = "rgba(255, 255, 255, " + (1 - blastRatio) + ")";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.arc(cx, cy, blastR, 0, Math.PI * 2);
ctx.stroke();
}
ctx.translate(cx, cy);
const scaleMult = isAwakened ? 1.24 : 1.15;
ctx.scale(safeFacing * scaleMult, scaleMult);
// 覚醒時は背後に回転する魔導後光輪を展開
if (isAwakened && !isDying) {
ctx.save();
ctx.rotate(b.animTime * 1.8);
ctx.strokeStyle = "rgba(240, 171, 252, 0.75)";
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.arc(-2, -4, 26, 0, Math.PI * 2);
ctx.stroke();
for (let r = 0; r < 8; r++) {
const ra = (Math.PI * 2 * r) / 8;
ctx.beginPath();
ctx.moveTo(-2 + Math.cos(ra) * 22, -4 + Math.sin(ra) * 22);
ctx.lineTo(-2 + Math.cos(ra) * 30, -4 + Math.sin(ra) * 30);
ctx.stroke();
}
ctx.restore();
}
const armorDark = isHit ? "#ffffff" : (isAwakened ? "#181028" : "#1e293b");
const armorMid = isHit ? "#f3e8ff" : (isAwakened ? "#6b21a8" : "#475569");
const armorRim = isHit ? "#fef08a" : (isAwakened ? "#f0abfc" : "#e2e8f0");
const capeDark = isHit ? "#e9d5ff" : (isAwakened ? "#701a75" : "#581c87");
const capeLight = isHit ? "#ffffff" : (isAwakened ? "#d946ef" : "#9333ea");
const eyeGlow = isHit ? "#ffffff" : (isAwakened ? "#fef08a" : "#f0abfc");
const crouch = isGathering ? 4 : 0;
const bob = (b.state === "dash_slash" ? 2 : Math.sin(b.animTime * 6) * 1.4) + crouch;
const capeWave = Math.sin(b.animTime * (isAwakened ? 14 : 9)) * (isAwakened ? 6 : 4);
// 背後オーラ（覚醒時はさらに巨大・強烈）
const auraRadius = isAwakened ? 46 : 34;
const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
aura.addColorStop(0, isAwakened ? "rgba(232, 121, 249, 0.72)" : "rgba(192, 132, 252, 0.45)");
aura.addColorStop(0.6, isAwakened ? "rgba(56, 189, 248, 0.35)" : "rgba(56, 189, 248, 0.1)");
aura.addColorStop(1, "rgba(56, 189, 248, 0)");
ctx.fillStyle = aura;
ctx.beginPath();
ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
ctx.fill();
// 紫の大マント（覚醒時はさらに長く激しくなびく）
const capeTailX = isAwakened ? -36 : -28;
ctx.fillStyle = capeDark;
ctx.strokeStyle = isAwakened ? "#f0abfc" : "#c084fc";
ctx.lineWidth = 1.3;
ctx.beginPath();
ctx.moveTo(-2, -13 + bob);
ctx.quadraticCurveTo(-20, -16 + capeWave * 0.5, capeTailX, -5 + capeWave);
ctx.quadraticCurveTo(capeTailX + 4, 11 + capeWave * 0.8, capeTailX + 2, 21 + capeWave);
ctx.lineTo(-10, 18 + bob);
ctx.lineTo(-4, -4 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.fillStyle = capeLight;
ctx.beginPath();
ctx.moveTo(-3, -12 + bob);
ctx.quadraticCurveTo(-16, -13 + capeWave * 0.4, capeTailX + 4, -5 + capeWave * 0.8);
ctx.quadraticCurveTo(-14, -3 + capeWave * 0.5, -4, -6 + bob);
ctx.closePath();
ctx.fill();
// 覚醒進化：背面側の魔導副腕（2本の浮遊魔導腕）
if (isAwakened) {
const subWave = Math.sin(b.animTime * 8) * 3;
ctx.fillStyle = armorDark;
ctx.strokeStyle = "#38bdf8";
ctx.lineWidth = 1.2;
// 副腕1（上段）
ctx.beginPath();
ctx.moveTo(-4, -8 + bob);
ctx.lineTo(-16, -16 + bob + subWave);
ctx.lineTo(-22, -10 + bob + subWave);
ctx.lineTo(-12, -4 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 副腕2（下段）
ctx.beginPath();
ctx.moveTo(-4, 0 + bob);
ctx.lineTo(-18, -2 + bob - subWave);
ctx.lineTo(-23, 6 + bob - subWave);
ctx.lineTo(-11, 5 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
}
// 奥側の脚
ctx.fillStyle = armorDark;
ctx.strokeStyle = armorRim;
ctx.lineWidth = 1.0;
ctx.fillRect(-5, 6 + bob * 0.4, 5, 16 - crouch * 0.4);
ctx.strokeRect(-5, 6 + bob * 0.4, 5, 16 - crouch * 0.4);
// 胴体・胸甲
ctx.fillStyle = armorDark;
ctx.strokeStyle = armorRim;
ctx.lineWidth = 1.3;
ctx.beginPath();
ctx.moveTo(-7, -11 + bob);
ctx.lineTo(8, -11 + bob);
ctx.lineTo(10, -2 + bob);
ctx.lineTo(5, 7 + bob);
ctx.lineTo(-6, 7 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.fillStyle = armorMid;
ctx.beginPath();
ctx.moveTo(0, -10 + bob);
ctx.lineTo(7, -10 + bob);
ctx.lineTo(8, -2 + bob);
ctx.lineTo(2, 4 + bob);
ctx.closePath();
ctx.fill();
// 覚醒時は胸中央に蒼く輝く魔導コア出現
if (isAwakened) {
ctx.fillStyle = "#38bdf8";
ctx.beginPath();
ctx.arc(5, -3 + bob, 2.8, 0, Math.PI * 2);
ctx.fill();
}
// 紫マフラー＆星型ブローチ
ctx.fillStyle = capeLight;
ctx.beginPath();
ctx.ellipse(1, -11 + bob, 9, 4.5, -0.1, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#e9d5ff";
ctx.stroke();
ctx.fillStyle = "#ffffff";
ctx.beginPath();
ctx.moveTo(6, -13 + bob);
ctx.lineTo(7.5, -10 + bob);
ctx.lineTo(10, -10 + bob);
ctx.lineTo(7.5, -8.5 + bob);
ctx.lineTo(6, -6 + bob);
ctx.lineTo(4.5, -8.5 + bob);
ctx.lineTo(2, -10 + bob);
ctx.lineTo(4.5, -10 + bob);
ctx.closePath();
ctx.fill();
// 腰の鋭角タセット
ctx.fillStyle = armorDark;
ctx.strokeStyle = armorRim;
ctx.beginPath();
ctx.moveTo(-4, 4 + bob);
ctx.lineTo(7, 4 + bob);
ctx.lineTo(11, 13 + bob);
ctx.lineTo(2, 11 + bob);
ctx.lineTo(-8, 14 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 頭部・王冠状の3本角兜（覚醒時は角がさらに長く鋭く進化）
const hornBoost = isAwakened ? 6 : 0;
ctx.fillStyle = armorDark;
ctx.strokeStyle = armorRim;
ctx.beginPath();
ctx.moveTo(-6, -13 + bob);
ctx.lineTo(-6, -21 + bob);
ctx.lineTo(2, -23 + bob);
ctx.lineTo(9, -18 + bob);
ctx.lineTo(7, -12 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.fillStyle = armorMid;
ctx.beginPath();
ctx.moveTo(-1, -22 + bob);
ctx.lineTo(1, -33 - hornBoost + bob);
ctx.lineTo(3, -21 + bob);
ctx.moveTo(4, -20 + bob);
ctx.lineTo(8 + hornBoost * 0.5, -28 - hornBoost * 0.7 + bob);
ctx.lineTo(7, -18 + bob);
ctx.moveTo(-5, -20 + bob);
ctx.lineTo(-8 - hornBoost * 0.5, -27 - hornBoost * 0.7 + bob);
ctx.lineTo(-3, -20 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 紫/黄金に光るスリットアイ
ctx.fillStyle = eyeGlow;
ctx.beginPath();
ctx.moveTo(2, -17 + bob);
ctx.lineTo(8, -16.5 + bob);
ctx.lineTo(4, -15 + bob);
ctx.closePath();
ctx.fill();
// 腕＆魔導細剣（ぐぐっと溜め中は剣を天へ掲げ、解放で振り下ろす）
let armRot = -0.25;
if (isGathering) armRot = -2.45;
else if (b.state === "mega_release") armRot = 0.75;
else if (b.state === "dash_prep") armRot = -1.6;
else if (b.state === "dash_slash") armRot = 0.85;
else if (b.state === "lightning_cast") armRot = -1.9;
else if (b.state === "wave_combo") armRot = -0.8 + Math.sin(b.stateTimer * 35) * 0.9;
ctx.save();
ctx.translate(-1, -7 + bob);
ctx.rotate(armRot);
ctx.fillStyle = armorDark;
ctx.strokeStyle = armorRim;
ctx.fillRect(-2, 0, 5, 13);
ctx.strokeRect(-2, 0, 5, 13);
// 魔導細剣（覚醒時は刃が長大化＆蒼紫の二重オーラ）
const bladeLen = isAwakened ? 35 : 27;
ctx.translate(0, 12);
ctx.rotate(-1.35);
ctx.fillStyle = "#cbd5e1";
ctx.fillRect(-4, -1, 8, 2.5);
ctx.fillStyle = "#ffffff";
ctx.beginPath();
ctx.moveTo(-2.2, 1.5);
ctx.lineTo(2.2, 1.5);
ctx.lineTo(0, bladeLen);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = isAwakened ? "#38bdf8" : "#e879f9";
ctx.lineWidth = isAwakened ? 2.6 : 2.0;
ctx.beginPath();
ctx.moveTo(0, 2);
ctx.lineTo(0, bladeLen + 2);
ctx.stroke();
ctx.restore();
// 肩当て（覚醒時は鋭い肩トゲ追加）
ctx.fillStyle = armorDark;
ctx.strokeStyle = armorRim;
ctx.beginPath();
ctx.moveTo(-7, -10 + bob);
ctx.lineTo(4, -11 + bob);
ctx.lineTo(6, -3 + bob);
ctx.lineTo(-6, -2 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
if (isAwakened) {
ctx.fillStyle = armorMid;
ctx.beginPath();
ctx.moveTo(-6, -10 + bob);
ctx.lineTo(-11, -18 + bob);
ctx.lineTo(-2, -11 + bob);
ctx.closePath();
ctx.fill();
ctx.stroke();
}
// 手前側の脚＆膝トゲ
const stride = b.state === "dash_slash" ? 4 : Math.sin(b.animTime * 6) * 1.5;
ctx.fillStyle = armorDark;
ctx.strokeStyle = armorRim;
ctx.fillRect(1 + stride * 0.4, 6 + bob * 0.3, 6, 17 - crouch * 0.4);
ctx.strokeRect(1 + stride * 0.4, 6 + bob * 0.3, 6, 17 - crouch * 0.4);
ctx.fillStyle = armorMid;
ctx.beginPath();
ctx.moveTo(6 + stride * 0.4, 11 + crouch * 0.4);
ctx.lineTo(11 + stride * 0.4, 8 + crouch * 0.4);
ctx.lineTo(7 + stride * 0.4, 15 + crouch * 0.4);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.restore();
// 覚醒中：周囲を大量に漂う紫電＆蒼雷オーブ（前面側）
if (isAwakened && !isDying) {
for (const orb of s4AwakenOrbs) {
if (Math.sin(orb.angle) < 0) continue;
const ox = cx + Math.cos(orb.angle) * orb.dist;
const oy = cy + orb.yOffset + Math.sin(orb.angle) * 8;
ctx.fillStyle = orb.color;
ctx.beginPath();
ctx.arc(ox, oy, orb.size, 0, Math.PI * 2);
ctx.fill();
}
}
}
// 4. 突進斬りの巨大紫電スラッシュ弧
if (b.state === "dash_slash") {
ctx.save();
ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
ctx.scale(safeFacing, 1);
ctx.fillStyle = isAwakened ? "rgba(56, 189, 248, 0.38)" : "rgba(217, 70, 239, 0.35)";
ctx.beginPath();
ctx.arc(8, 0, isAwakened ? 46 : 38, -Math.PI * 0.45, Math.PI * 0.45);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = "#f5d0fe";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.arc(8, 0, isAwakened ? 44 : 36, -Math.PI * 0.45, Math.PI * 0.45);
ctx.stroke();
ctx.restore();
}
// 5. 次元紫電斬撃波の描画
for (const sl of s4ArcaneSlashes) {
ctx.save();
ctx.translate(sl.x, sl.y);
ctx.rotate(sl.angle);
ctx.fillStyle = "rgba(192, 132, 252, 0.4)";
ctx.beginPath();
ctx.moveTo(15, 0);
ctx.quadraticCurveTo(4, -20, -12, -22);
ctx.quadraticCurveTo(0, 0, -12, 22);
ctx.quadraticCurveTo(4, 20, 15, 0);
ctx.closePath();
ctx.fill();
ctx.fillStyle = isAwakened ? "#38bdf8" : "#e879f9";
ctx.beginPath();
ctx.moveTo(11, 0);
ctx.quadraticCurveTo(2, -15, -9, -16);
ctx.quadraticCurveTo(1, 0, -9, 16);
ctx.quadraticCurveTo(2, 15, 11, 0);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.moveTo(-6, -13);
ctx.quadraticCurveTo(4, 0, -6, 13);
ctx.stroke();
ctx.restore();
}
// 6. 上部HPバー
if (!isDying) {
const barW = 260;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#141024";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = isAwakened ? "#e879f9" : "#c084fc";
ctx.fillRect(barX, 14, barW * (b.hp / b.maxHp), 11);
ctx.strokeStyle = isAwakened ? "#fef08a" : "#e8eeff";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 11);
ctx.fillStyle = isAwakened ? "#fef08a" : "#f5d0fe";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(b.name, GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
}