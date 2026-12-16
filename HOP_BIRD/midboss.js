// 中ボス：ステージごとの中ボス管理
// STAGE 1：呪われた大樹
// STAGE 2：泥濘の鋼鉄巨兵
// STAGE 3：深淵の紫竜 ABYSS WYVERN（極暗紫・落ち着いた重厚配色・上部飛翔・翼の爆風→空中ブレス連係・遠距離着地ブレス・斬撃カウンター暗転尾撃・撃破大爆発）

let midBoss = null;
let midBossSpawned = false;
let rootAttacks = Array.of();
let mechDebris = Array.of();
let dragonFlames = Array.of();
let dragonWindWaves = Array.of();
let dragonReflectedSlashes = Array.of();
let dragonExplosionParts = Array.of();
let dragonCounterFlashTimer = 0;

function resetMidBoss() {
  midBoss = null;
  midBossSpawned = false;
  rootAttacks = Array.of();
  mechDebris = Array.of();
  dragonFlames = Array.of();
  dragonWindWaves = Array.of();
  dragonReflectedSlashes = Array.of();
  dragonExplosionParts = Array.of();
  dragonCounterFlashTimer = 0;
}

function spawnMidBoss(stageIdx) {
  midBossSpawned = true;
  rootAttacks = Array.of();
  mechDebris = Array.of();
  dragonFlames = Array.of();
  dragonWindWaves = Array.of();
  dragonReflectedSlashes = Array.of();
  dragonExplosionParts = Array.of();
  dragonCounterFlashTimer = 0;

  if (typeof bars !== "undefined") {
    bars = Array.of();
  }

  triggerShake(0.3, 7);

  if (stageIdx === 0) {
    if (typeof transitionStage1ToMainBgm === "function") {
      transitionStage1ToMainBgm();
    }

    midBoss = {
      type: "treant",
      name: "呪われた大樹 TREANT",
      x: GAME_WIDTH + 20,
      targetX: GAME_WIDTH - 135,
      y: floor.y - 115,
      w: 96,
      h: 115,
      hp: 20,
      maxHp: 20,
      hitTimer: 0,
      animTime: 0,
      state: "entering",
      dyingTimer: 0,
      attackTimer: 1.5,
      alive: true
    };
  } else if (stageIdx === 1) {
    const footW = 160;
    const footH = 75;
    midBoss = {
      type: "mech",
      name: "泥濘の鋼鉄巨兵 COLOSSUS",
      w: footW,
      h: footH,
      y: -380,
      leftFootX: 10,
      rightFootX: GAME_WIDTH - footW - 10,
      crouchOffset: 0,
      hp: 30,
      maxHp: 30,
      hitTimer: 0,
      animTime: 0,
      state: "entering",
      stateTimer: 0,
      dropSePlayed: false,
      dyingTimer: 0,
      attackTimer: 1.2,
      beamProgress: 0,
      beamHitDone: false,
      alive: true
    };
  } else if (stageIdx === 2) {
    // ==========================================
    // STAGE 3 中ボス：深淵の紫竜（画面上部飛翔・落ち着いた極暗紫配色）
    // ==========================================
    midBoss = {
      type: "dragon",
      name: "深淵の紫竜 ABYSS WYVERN",
      x: GAME_WIDTH + 80,
      targetX: GAME_WIDTH - 210,
      baseY: 56,
      y: 48,
      w: 168,
      h: 130,
      hp: 30,
      maxHp: 30,
      hitTimer: 0,
      animTime: 0,
      wingPhase: 0,
      state: "entering", // "entering" | "hover" | "gust_windup" | "gust_blast" | "air_breath_charge" | "air_breath_fire" | "breath_land" | "breath_charge" | "breath_fire" | "breath_takeoff" | "counter_spin" | "dying"
      stateTimer: 0,
      attackCooldown: 1.7,
      counterCooldown: 0,
      spinAngle: 0,
      tailReach: 0,
      breathAngle: Math.PI,
      pendingCounterBullet: null,
      dyingTimer: 0,
      exploded: false,
      alive: true
    };
  } else {
    midBoss = {
      type: "treant",
      name: "STAGE " + (stageIdx + 1) + " GUARDIAN",
      x: GAME_WIDTH + 20,
      targetX: GAME_WIDTH - 135,
      y: floor.y - 115,
      w: 96,
      h: 115,
      hp: 24 + stageIdx * 4,
      maxHp: 24 + stageIdx * 4,
      hitTimer: 0,
      animTime: 0,
      state: "entering",
      dyingTimer: 0,
      attackTimer: 1.3,
      alive: true
    };
  }
}

function playDragonCounterSe() {
  if (typeof masterVolume !== "undefined" && masterVolume <= 0) {
    return;
  }
  const ctxAudio = typeof ensureSeAudioCtx === "function" ? ensureSeAudioCtx() : null;
  if (!ctxAudio) {
    return;
  }
  const now = ctxAudio.currentTime;
  const vol = (typeof masterVolume !== "undefined" ? masterVolume : 0.7) * 0.45;

  const osc1 = ctxAudio.createOscillator();
  const gain1 = ctxAudio.createGain();
  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(1180, now);
  osc1.frequency.exponentialRampToValueAtTime(2850, now + 0.08);
  osc1.frequency.exponentialRampToValueAtTime(1920, now + 0.24);

  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.linearRampToValueAtTime(vol, now + 0.02);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

  osc1.connect(gain1);
  gain1.connect(ctxAudio.destination);
  osc1.start(now);
  osc1.stop(now + 0.28);
}

function spawnGroundDebris(centerX, count) {
  for (let i = 0; i < count; i++) {
    const dir = (i % 2 === 0 ? -1 : 1);
    const speedX = dir * (90 + Math.random() * 240);
    const speedY = -(260 + Math.random() * 260);
    mechDebris.push({
      x: centerX + (Math.random() - 0.5) * 110,
      y: floor.y - 14,
      w: 12 + Math.random() * 8,
      h: 12 + Math.random() * 8,
      vx: speedX,
      vy: speedY,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 10,
      alive: true
    });
  }
}

function getMechFootRects() {
  return Array.of(
    { x: midBoss.leftFootX,  y: midBoss.y, w: midBoss.w, h: midBoss.h },
    { x: midBoss.rightFootX, y: midBoss.y, w: midBoss.w, h: midBoss.h }
  );
}

function isPlayerTrappedBetweenFeet() {
  const playerCenterX = player.x + player.w / 2;
  const innerLeft = midBoss.leftFootX + midBoss.w;
  const innerRight = midBoss.rightFootX;
  return playerCenterX >= innerLeft && playerCenterX <= innerRight;
}

function updateMidBoss(dt) {
  if (!midBoss || !midBoss.alive) {
    return;
  }

  const animSpeed = (midBoss.type === "treant" && midBoss.state === "dying") ? 0.4 : 3.5;
  midBoss.animTime += dt * animSpeed;

  if (midBoss.hitTimer > 0) {
    midBoss.hitTimer = Math.max(0, midBoss.hitTimer - dt);
  }

  // ------------------------------------------
  // STAGE 3：深淵の紫竜の更新処理
  // ------------------------------------------
  if (midBoss.type === "dragon") {
    const flapSpeed = midBoss.state === "dying"
      ? 14.0
      : (midBoss.state === "gust_windup" || midBoss.state === "gust_blast" ? 13.0 : 6.4);
    midBoss.wingPhase += dt * flapSpeed;

    if (midBoss.counterCooldown > 0) {
      midBoss.counterCooldown = Math.max(0, midBoss.counterCooldown - dt);
    }
    if (dragonCounterFlashTimer > 0) {
      dragonCounterFlashTimer = Math.max(0, dragonCounterFlashTimer - dt);
    }

    // 火炎ブレス粒子の更新
    for (const f of dragonFlames) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.size += 24 * dt;
      f.life -= dt;
      if (f.life <= 0 || f.x < -50 || f.y > floor.y + 15) {
        f.alive = false;
      }
    }
    dragonFlames = dragonFlames.filter((f) => f.alive);

    // 翼の爆風衝撃波リングの更新
    for (const wv of dragonWindWaves) {
      wv.x += wv.vx * dt;
      wv.y += wv.vy * dt;
      wv.radius += 260 * dt;
      wv.life -= dt;
      if (wv.life <= 0) {
        wv.alive = false;
      }
    }
    dragonWindWaves = dragonWindWaves.filter((wv) => wv.alive);

    // 尻尾で跳ね返された斬撃（プレイヤーが移動していても必ず追尾命中する高速弾）
    for (const rs of dragonReflectedSlashes) {
      const pcx = player.x + player.w / 2;
      const pcy = player.y + player.h / 2;
      const ang = Math.atan2(pcy - rs.y, pcx - rs.x);
      rs.angle = ang;
      rs.vx = Math.cos(ang) * rs.speed;
      rs.vy = Math.sin(ang) * rs.speed;
      rs.x += rs.vx * dt;
      rs.y += rs.vy * dt;
      rs.life -= dt;
      if (rs.life <= 0) {
        rs.alive = false;
      }
    }
    dragonReflectedSlashes = dragonReflectedSlashes.filter((rs) => rs.alive);

    // 撃破爆発パーティクルの更新
    for (const ep of dragonExplosionParts) {
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      ep.vx *= 0.94;
      ep.vy = ep.vy * 0.94 + 180 * dt;
      ep.rot += ep.rotSpeed * dt;
      ep.life -= dt;
    }
    dragonExplosionParts = dragonExplosionParts.filter((ep) => ep.life > 0);

    // 1. 撃破時大爆発アニメーション
    if (midBoss.state === "dying") {
      midBoss.dyingTimer += dt;
      const t = midBoss.dyingTimer;
      const cx = midBoss.x + midBoss.w / 2;
      const cy = midBoss.y + midBoss.h / 2;

      if (t < 1.35) {
        midBoss.y += 14 * dt;
        if (Math.random() < 0.75) {
          const sx = midBoss.x + 20 + Math.random() * (midBoss.w - 40);
          const sy = midBoss.y + 20 + Math.random() * (midBoss.h - 40);
          spawnSparks(sx, sy, 4, Math.random() < 0.5 ? "#9333ea" : "#ea580c");
          triggerShake(0.08, 6);
        }
      }

      if (t >= 1.35 && !midBoss.exploded) {
        midBoss.exploded = true;
        triggerShake(0.75, 18);
        spawnSparks(cx, cy, 70, "#a855f7");
        spawnSparks(cx, cy, 55, "#facc15");
        spawnSparks(cx, cy, 45, "#dc2626");

        for (let i = 0; i < 42; i++) {
          const ang = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
          const spd = 110 + Math.random() * 340;
          dragonExplosionParts.push({
            x: cx + (Math.random() - 0.5) * 40,
            y: cy + (Math.random() - 0.5) * 30,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            size: 8 + Math.random() * 14,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 12,
            color: i % 3 === 0 ? "#7e22ce" : (i % 3 === 1 ? "#ea580c" : "#eab308"),
            life: 0.65 + Math.random() * 0.45,
            maxLife: 1.1
          });
        }
      }

      if (t >= 2.35) {
        midBoss.alive = false;
        score += 10;
      }
      return;
    }

    // 2. 上空からの飛来登場
    if (midBoss.state === "entering") {
      midBoss.x -= 165 * dt;
      midBoss.y = midBoss.baseY + Math.sin(midBoss.wingPhase) * 10;
      if (midBoss.x <= midBoss.targetX) {
        midBoss.x = midBoss.targetX;
        midBoss.state = "hover";
        midBoss.stateTimer = 0;
        triggerShake(0.25, 6);
      }
      return;
    }

    // 3. 基本状態：画面上部をバサバサと飛び回る
    if (midBoss.state === "hover") {
      midBoss.stateTimer += dt;
      midBoss.spinAngle = 0;
      midBoss.tailReach = Math.max(0, midBoss.tailReach - 4 * dt);

      midBoss.x = midBoss.targetX - 35 + Math.cos(midBoss.animTime * 0.65) * 65;
midBoss.y = midBoss.baseY + Math.sin(midBoss.wingPhase) * 11;
midBoss.attackCooldown -= dt;
if (midBoss.attackCooldown <= 0) {
const distX = (midBoss.x + 40) - (player.x + player.w / 2);
if (distX < 235) {
// プレイヤーが近い：翼で爆風を起こして画面左端へ吹き飛ばす
midBoss.state = "gust_windup";
midBoss.stateTimer = 0;
} else {
// プレイヤーが遠い：地面に着地してから火を噴く
midBoss.state = "breath_land";
midBoss.stateTimer = 0;
}
}
return;
}
// 4A. 近距離時：翼の爆風・予備動作
if (midBoss.state === "gust_windup") {
midBoss.stateTimer += dt;
midBoss.y = midBoss.baseY - 12 + Math.sin(midBoss.wingPhase) * 6;
if (midBoss.stateTimer >= 0.36) {
midBoss.state = "gust_blast";
midBoss.stateTimer = 0;
triggerShake(0.45, 13);
const wx = midBoss.x + 40;
const wy = midBoss.y + 65;
for (let i = 0; i < 4; i++) {
dragonWindWaves.push({
x: wx - i * 18,
y: wy + i * 14,
vx: -480,
vy: 140,
radius: 28 + i * 12,
life: 0.65,
maxLife: 0.65,
alive: true
});
}
spawnSparks(wx, wy, 24, "#cbd5e1");
}
return;
}
// 4B. 近距離時：翼の爆風発生（プレイヤーを画面左端へ強制ノックバックし、必ず次の空中ブレスへ繋ぐ）
if (midBoss.state === "gust_blast") {
midBoss.stateTimer += dt;
if (player.x > 16) {
player.x = Math.max(12, player.x - 760 * dt);
player.facing = 1;
}
if (midBoss.stateTimer >= 0.48) {
// 爆風で画面端へ追いやった直後、必ず空中にいるまま火を噴く
midBoss.state = "air_breath_charge";
midBoss.stateTimer = 0;
const mouthX = midBoss.x + 22;
const mouthY = midBoss.y + 42;
midBoss.breathAngle = Math.atan2((player.y + player.h / 2) - mouthY, (player.x + player.w / 2) - mouthX);
}
return;
}
// 4C. 爆風直後の空中火炎ブレス（溜め）
if (midBoss.state === "air_breath_charge") {
midBoss.stateTimer += dt;
midBoss.y = midBoss.baseY + Math.sin(midBoss.wingPhase) * 8;
if (Math.random() < 0.6) {
spawnSparks(midBoss.x + 22, midBoss.y + 42, 2, "#ea580c");
}
if (midBoss.stateTimer >= 0.42) {
midBoss.state = "air_breath_fire";
midBoss.stateTimer = 0;
triggerShake(0.35, 8);
}
return;
}
// 4D. 爆風直後の空中火炎ブレス（空中に留まったまま放射）
if (midBoss.state === "air_breath_fire") {
midBoss.stateTimer += dt;
midBoss.y = midBoss.baseY + Math.sin(midBoss.wingPhase) * 7;
const mouthX = midBoss.x + 18;
const mouthY = midBoss.y + 44;
const desiredAngle = Math.atan2((player.y + player.h / 2) - mouthY, (player.x + player.w / 2) - mouthX);
midBoss.breathAngle += (desiredAngle - midBoss.breathAngle) * 2.2 * dt;
for (let i = 0; i < 2; i++) {
const spread = (Math.random() - 0.5) * 0.2;
const ang = midBoss.breathAngle + spread;
const spd = 380 + Math.random() * 90;
dragonFlames.push({
x: mouthX,
y: mouthY,
vx: Math.cos(ang) * spd,
vy: Math.sin(ang) * spd,
size: 11 + Math.random() * 6,
life: 1.05,
maxLife: 1.05,
alive: true
});
}
if (midBoss.stateTimer >= 1.05) {
midBoss.state = "hover";
midBoss.stateTimer = 0;
midBoss.attackCooldown = 2.0;
}
return;
}
// 5A. 遠距離時：地面に着地する降下動作
if (midBoss.state === "breath_land") {
midBoss.stateTimer += dt;
const landY = floor.y - midBoss.h + 4;
midBoss.y += (landY - midBoss.y) * 9 * dt;
if (Math.abs(landY - midBoss.y) < 5 || midBoss.stateTimer >= 0.55) {
midBoss.y = landY;
midBoss.state = "breath_charge";
midBoss.stateTimer = 0;
triggerShake(0.28, 9);
spawnSparks(midBoss.x + midBoss.w / 2, floor.y - 4, 16, "#78716c");
}
return;
}
// 5B. 遠距離時：地面に着地した状態で火を溜める
if (midBoss.state === "breath_charge") {
midBoss.stateTimer += dt;
midBoss.y = floor.y - midBoss.h + 4;
const mouthX = midBoss.x + 20;
const mouthY = midBoss.y + 42;
if (Math.random() < 0.65) {
spawnSparks(mouthX, mouthY, 2, "#ea580c");
}
if (midBoss.stateTimer >= 0.5) {
midBoss.state = "breath_fire";
midBoss.stateTimer = 0;
const targetY = Math.max(180, Math.min(floor.y - 12, player.y + player.h / 2));
midBoss.breathAngle = Math.atan2(targetY - mouthY, (player.x + player.w / 2) - mouthX);
triggerShake(0.35, 8);
}
return;
}
// 5C. 遠距離時：地面に着地した状態で火炎ブレス放射
if (midBoss.state === "breath_fire") {
midBoss.stateTimer += dt;
midBoss.y = floor.y - midBoss.h + 4;
const mouthX = midBoss.x + 18;
const mouthY = midBoss.y + 44;
const desiredAngle = Math.atan2((player.y + player.h / 2) - mouthY, (player.x + player.w / 2) - mouthX);
midBoss.breathAngle += (desiredAngle - midBoss.breathAngle) * 1.9 * dt;
for (let i = 0; i < 2; i++) {
const spread = (Math.random() - 0.5) * 0.2;
const ang = midBoss.breathAngle + spread;
const spd = 350 + Math.random() * 90;
dragonFlames.push({
x: mouthX,
y: mouthY,
vx: Math.cos(ang) * spd,
vy: Math.sin(ang) * spd,
size: 11 + Math.random() * 6,
life: 1.0,
maxLife: 1.0,
alive: true
});
}
if (midBoss.stateTimer >= 1.1) {
midBoss.state = "breath_takeoff";
midBoss.stateTimer = 0;
}
return;
}
// 5D. ブレス後の再浮上（画面上部へ戻る）
if (midBoss.state === "breath_takeoff") {
midBoss.stateTimer += dt;
midBoss.y += (midBoss.baseY - midBoss.y) * 7 * dt;
if (Math.abs(midBoss.y - midBoss.baseY) < 8 || midBoss.stateTimer >= 0.65) {
midBoss.y = midBoss.baseY;
midBoss.state = "hover";
midBoss.stateTimer = 0;
midBoss.attackCooldown = 2.0;
}
return;
}
// 6. 通常斬撃カウンター：回転して尻尾で斬撃を跳ね返す
if (midBoss.state === "counter_spin") {
midBoss.stateTimer += dt;
const prog = Math.min(1, midBoss.stateTimer / 0.32);
midBoss.spinAngle = prog * Math.PI * 2;
midBoss.tailReach = Math.sin(prog * Math.PI);
if (prog >= 0.45 && midBoss.pendingCounterBullet) {
const startX = midBoss.x + 24;
const startY = midBoss.y + midBoss.h * 0.65;
const pcx = player.x + player.w / 2;
const pcy = player.y + player.h / 2;
const ang = Math.atan2(pcy - startY, pcx - startX);
// 視認できる程度に速く、プレイヤーが移動していても必ず追尾命中する反射斬撃
dragonReflectedSlashes.push({
x: startX,
y: startY,
vx: Math.cos(ang) * 430,
vy: Math.sin(ang) * 430,
speed: 430,
angle: ang,
life: 2.2,
alive: true
});
spawnSparks(startX, startY, 18, "#a855f7");
triggerShake(0.25, 10);
midBoss.pendingCounterBullet = null;
}
if (midBoss.stateTimer >= 0.36) {
midBoss.spinAngle = 0;
midBoss.tailReach = 0;
midBoss.state = "hover";
midBoss.stateTimer = 0;
}
return;
}
return;
}
// ------------------------------------------
// STAGE 1：呪われた大樹の更新処理
// ------------------------------------------
if (midBoss.type === "treant") {
if (midBoss.state === "dying") {
midBoss.dyingTimer += dt;
if (Math.random() < 0.75) {
const sx = midBoss.x + Math.random() * midBoss.w;
const sy = midBoss.y + Math.random() * midBoss.h;
spawnSparks(sx, sy, 2, "#78716c");
}
if (midBoss.dyingTimer >= 2.2) {
midBoss.alive = false;
score += 5;
}
return;
}
if (midBoss.state === "entering") {
midBoss.x -= 65 * dt;
if (Math.random() < 0.4) {
spawnSparks(midBoss.x + midBoss.w / 2, floor.y - 4, 2, "#84cc16");
}
if (midBoss.x <= midBoss.targetX) {
midBoss.x = midBoss.targetX;
midBoss.state = "battle";
triggerShake(0.25, 6);
}
return;
}
midBoss.attackTimer -= dt;
if (midBoss.attackTimer <= 0) {
const count = 16;
for (let i = 0; i < count; i++) {
const rx = 15 + Math.random() * (midBoss.x - 45);
rootAttacks.push({
x: rx,
w: 22,
maxH: 95 + Math.random() * 35,
currentH: 0,
warnTimer: 1.0,
activeTimer: 0.75,
phase: "warn",
alive: true
});
}
midBoss.attackTimer = 2.6;
}
for (const r of rootAttacks) {
if (r.phase === "warn") {
r.warnTimer -= dt;
if (r.warnTimer <= 0) {
r.phase = "grow";
triggerShake(0.15, 5);
spawnSparks(r.x + r.w / 2, floor.y - 4, 6, "#84cc16");
}
} else if (r.phase === "grow") {
r.currentH = Math.min(r.maxH, r.currentH + 680 * dt);
r.activeTimer -= dt;
if (r.activeTimer <= 0) {
r.phase = "shrink";
}
} else if (r.phase === "shrink") {
r.currentH -= 350 * dt;
if (r.currentH <= 0) {
r.alive = false;
}
}
}
rootAttacks = rootAttacks.filter((r) => r.alive);
return;
}
// ------------------------------------------
// STAGE 2：泥濘の鋼鉄巨兵の更新処理
// ------------------------------------------
if (midBoss.type === "mech") {
for (const d of mechDebris) {
d.vy += 980 * dt;
d.x += d.vx * dt;
d.y += d.vy * dt;
d.rot += d.rotSpeed * dt;
if (d.y > floor.y + 20 || d.x < -40 || d.x > GAME_WIDTH + 40) {
d.alive = false;
}
}
mechDebris = mechDebris.filter((d) => d.alive);
if (midBoss.state === "dying") {
midBoss.dyingTimer += dt;
const t = midBoss.dyingTimer;
if (t < 1.8 && Math.random() < 0.7) {
const bodyCenterX = (midBoss.leftFootX + midBoss.rightFootX + midBoss.w) / 2;
spawnSparks(bodyCenterX + (Math.random() - 0.5) * 140, floor.y - 90 + (Math.random() - 0.5) * 60, 3, "#f97316");
}
if (t >= 1.8 && !midBoss.crashed) {
midBoss.crashed = true;
const bodyCenterX = (midBoss.leftFootX + midBoss.rightFootX + midBoss.w) / 2;
triggerShake(0.65, 16);
spawnSparks(bodyCenterX - 60, floor.y - 10, 25, "#a8a29e");
spawnSparks(bodyCenterX + 60, floor.y - 10, 25, "#facc15");
}
if (t >= 2.5) {
midBoss.alive = false;
score += 8;
}
return;
}
if (midBoss.state === "entering") {
midBoss.stateTimer += dt;
midBoss.crouchOffset = 0;
if (!midBoss.dropSePlayed && midBoss.stateTimer >= 0.9) {
midBoss.dropSePlayed = true;
if (typeof playMechDropSe === "function") {
playMechDropSe();
}
}
if (midBoss.stateTimer < 0.9) {
midBoss.y = -380 + (midBoss.stateTimer / 0.9) * 160;
} else {
midBoss.y += 1250 * dt;
if (midBoss.y >= floor.y - midBoss.h) {
midBoss.y = floor.y - midBoss.h;
midBoss.state = "stomp_recover";
midBoss.stateTimer = 0;
triggerShake(0.65, 16);
spawnSparks(midBoss.leftFootX + midBoss.w / 2, floor.y - 4, 20, "#facc15");
spawnSparks(midBoss.rightFootX + midBoss.w / 2, floor.y - 4, 20, "#a8a29e");
spawnGroundDebris(midBoss.leftFootX + midBoss.w / 2, 5);
spawnGroundDebris(midBoss.rightFootX + midBoss.w / 2, 5);
}
}
return;
}
if (midBoss.state === "battle") {
midBoss.crouchOffset = 0;
midBoss.attackTimer -= dt;
if (midBoss.attackTimer <= 0) {
midBoss.state = "jump_charge";
midBoss.stateTimer = 0;
}
return;
}
if (midBoss.state === "jump_charge") {
midBoss.stateTimer += dt;
const ratio = Math.min(1, midBoss.stateTimer / 0.55);
midBoss.crouchOffset = Math.sin(ratio * (Math.PI / 2)) * 36;
if (Math.random() < 0.5) {
const sparkX = (Math.random() < 0.5 ? midBoss.leftFootX : midBoss.rightFootX) + midBoss.w / 2;
spawnSparks(sparkX, floor.y - 10, 2, "#f97316");
}
if (midBoss.stateTimer >= 0.55) {
midBoss.state = "jump_up";
midBoss.stateTimer = 0;
midBoss.crouchOffset = 0;
triggerShake(0.22, 7);
spawnSparks(midBoss.leftFootX + midBoss.w / 2, floor.y - 4, 15, "#facc15");
spawnSparks(midBoss.rightFootX + midBoss.w / 2, floor.y - 4, 15, "#facc15");
}
return;
}
if (midBoss.state === "jump_up") {
midBoss.y -= 1150 * dt;
if (midBoss.y <= -400) {
midBoss.y = -400;
midBoss.state = "stomp_aim";
midBoss.stateTimer = 0;
}
return;
}
if (midBoss.state === "stomp_aim") {
midBoss.stateTimer += dt;
const playerCenter = player.x + player.w / 2;
const gap = 58;
const totalSpan = midBoss.w * 2 + gap;
const desiredLeft = playerCenter - totalSpan / 2;
const clampedLeft = Math.max(45, Math.min(GAME_WIDTH - totalSpan - 45, desiredLeft));
midBoss.leftFootX += (clampedLeft - midBoss.leftFootX) * 9 * dt;
midBoss.rightFootX = midBoss.leftFootX + midBoss.w + gap;
if (midBoss.stateTimer >= 0.55) {
midBoss.state = "stomp_lock";
midBoss.stateTimer = 0;
midBoss.dropSePlayed = false;
}
return;
}
if (midBoss.state === "stomp_lock") {
midBoss.stateTimer += dt;
if (!midBoss.dropSePlayed && midBoss.stateTimer >= 0.82) {
midBoss.dropSePlayed = true;
if (typeof playMechDropSe === "function") {
playMechDropSe();
}
}
if (midBoss.stateTimer >= 0.82) {
midBoss.state = "stomp_drop";
}
return;
}
if (midBoss.state === "stomp_drop") {
midBoss.y += 1500 * dt;
if (midBoss.y >= floor.y - midBoss.h) {
midBoss.y = floor.y - midBoss.h;
midBoss.stateTimer = 0;
triggerShake(0.6, 16);
spawnSparks(midBoss.leftFootX + midBoss.w / 2, floor.y - 4, 18, "#facc15");
spawnSparks(midBoss.rightFootX + midBoss.w / 2, floor.y - 4, 18, "#a8a29e");
spawnGroundDebris(midBoss.leftFootX + midBoss.w / 2, 5);
spawnGroundDebris(midBoss.rightFootX + midBoss.w / 2, 5);
if (isPlayerTrappedBetweenFeet()) {
midBoss.state = "beam_attack";
midBoss.beamProgress = 0;
midBoss.beamHitDone = false;
} else {
midBoss.state = "stomp_recover";
}
}
return;
}
if (midBoss.state === "beam_attack") {
midBoss.stateTimer += dt;
if (midBoss.stateTimer >= 0.22) {
midBoss.beamProgress = Math.min(1, (midBoss.stateTimer - 0.22) / 0.15);
triggerShake(0.15, 14);
if (!midBoss.beamHitDone && midBoss.beamProgress >= 0.5) {
midBoss.beamHitDone = true;
if (isPlayerTrappedBetweenFeet()) {
player.hp = Math.max(0, player.hp - 100);
player.hitTimer = HIT_TIME;
combo = 0;
spawnHitEffect(player.x + player.w / 2, player.y + player.h / 2, "#ef4444");
}
}
}
if (midBoss.stateTimer >= 0.95) {
midBoss.state = "stomp_recover";
midBoss.stateTimer = 0;
}
return;
}
if (midBoss.state === "stomp_recover") {
midBoss.stateTimer += dt;
if (midBoss.stateTimer >= 1.45) {
midBoss.state = "battle";
midBoss.attackTimer = 0.5;
}
}
}
}
function damageMidBoss(amount = 1, hitPosX = null, isHeavyAttack = false) {
if (!midBoss || !midBoss.alive || midBoss.state === "dying") {
return;
}
if ((midBoss.type === "treant" || midBoss.type === "dragon") && midBoss.state === "entering") {
return;
}
// 深淵の紫竜は右クリック溜め攻撃（isHeavyAttack === true）しかダメージが通らない
if (midBoss.type === "dragon" && !isHeavyAttack) {
const cx = hitPosX !== null ? hitPosX : midBoss.x + midBoss.w / 2;
const cy = midBoss.y + midBoss.h / 2;
spawnSparks(cx, cy, 6, "#94a3b8");
return;
}
midBoss.hp = Math.max(0, midBoss.hp - amount);
midBoss.hitTimer = 0.15;
const cx = hitPosX !== null
? hitPosX
: (midBoss.type === "mech" ? (midBoss.leftFootX + midBoss.rightFootX + midBoss.w) / 2 : midBoss.x + midBoss.w / 2);
const cy = Math.max(50, midBoss.y + midBoss.h / 2);
const sparkColor = midBoss.type === "dragon"
? "#a855f7"
: (midBoss.type === "mech" ? "#38bdf8" : "#a3e635");
spawnSparks(cx, cy, 10, sparkColor);
if (midBoss.hp <= 0) {
midBoss.state = "dying";
midBoss.dyingTimer = 0;
midBoss.crashed = false;
midBoss.exploded = false;
rootAttacks = Array.of();
mechDebris = Array.of();
dragonFlames = Array.of();
dragonWindWaves = Array.of();
dragonReflectedSlashes = Array.of();
combo += 1;
spawnHitEffect(cx, cy, "#facc15");
triggerShake(0.45, 10);
}
}
function collideWithMidBoss(prevBottom) {
if (!midBoss || !midBoss.alive || midBoss.state === "dying") {
return;
}
if ((midBoss.type === "treant" || midBoss.type === "dragon") && midBoss.state === "entering") {
return;
}
// ==========================================
// 深淵の紫竜の当たり判定
// ==========================================
if (midBoss.type === "dragon") {
const bodyBox = {
x: midBoss.x + 28,
y: midBoss.y + 24,
w: midBoss.w - 48,
h: midBoss.h - 38
};
// 通常斬撃（水色斬撃）が当たると、キュインッSE＋一瞬暗転＋回転尾撃で斬撃を反射
for (const b of bullets) {
if (!b.alive) continue;
if (aabb(b, bodyBox)) {
b.alive = false;
spawnSparks(b.x + b.w / 2, b.y + b.h / 2, 10, "#e2e8f0");
if (midBoss.state !== "counter_spin") {
playDragonCounterSe();
dragonCounterFlashTimer = 0.24;
midBoss.state = "counter_spin";
midBoss.stateTimer = 0;
midBoss.spinAngle = 0;
midBoss.pendingCounterBullet = true;
}
}
}
bullets = bullets.filter((b) => b.alive);
// 跳ね返された斬撃（必ず追尾命中する）
for (const rs of dragonReflectedSlashes) {
if (!rs.alive) continue;
const rsBox = { x: rs.x - 9, y: rs.y - 9, w: 18, h: 18 };
if (aabb(player, rsBox)) {
rs.alive = false;
if (player.hitTimer <= 0) {
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
}
spawnHitEffect(player.x + player.w / 2, player.y + player.h / 2, "#a855f7");
}
}
dragonReflectedSlashes = dragonReflectedSlashes.filter((rs) => rs.alive);
// 本体接触（踏みつけも無効）
if (aabb(player, bodyBox)) {
const isStomping = player.vy > 0 && prevBottom <= bodyBox.y + 20;
if (isStomping) {
player.vy = -JUMP_SPEED * 0.72;
spawnSparks(player.x + player.w / 2, bodyBox.y, 6, "#cbd5e1");
} else if (player.hitTimer <= 0) {
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
}
}
// 火炎ブレス粒子との当たり判定
for (const f of dragonFlames) {
if (!f.alive) continue;
const flameBox = {
x: f.x - f.size * 0.38,
y: f.y - f.size * 0.38,
w: f.size * 0.76,
h: f.size * 0.76
};
if (player.hitTimer <= 0 && aabb(player, flameBox)) {
f.alive = false;
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
spawnHitEffect(player.x + player.w / 2, player.y + player.h / 2, "#ea580c");
break;
}
}
dragonFlames = dragonFlames.filter((f) => f.alive);
return;
}
const hitRects = midBoss.type === "mech"
? getMechFootRects()
: Array.of({ x: midBoss.x, y: midBoss.y, w: midBoss.w, h: midBoss.h });
for (const b of bullets) {
if (!b.alive) continue;
for (const rect of hitRects) {
if (aabb(b, rect)) {
b.alive = false;
damageMidBoss(1, b.x + b.w / 2, false);
break;
}
}
}
bullets = bullets.filter((b) => b.alive);
const isFallingCrush = midBoss.type === "mech" && (midBoss.state === "stomp_drop" || midBoss.state === "entering");
for (const rect of hitRects) {
if (aabb(player, rect)) {
const isStomping = !isFallingCrush && player.vy > 0 && prevBottom <= rect.y + 22;
if (isStomping) {
damageMidBoss(2, player.x + player.w / 2, false);
player.vy = -JUMP_SPEED * 0.75;
} else if (player.hitTimer <= 0) {
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
}
break;
}
}
for (const d of mechDebris) {
if (!d.alive) continue;
if (player.hitTimer <= 0 && aabb(player, d)) {
d.alive = false;
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
}
}
mechDebris = mechDebris.filter((d) => d.alive);
for (const r of rootAttacks) {
if (r.phase === "warn" || r.currentH <= 8) {
continue;
}
const treeBox = {
x: r.x + 3,
y: floor.y - r.currentH,
w: r.w - 6,
h: r.currentH
};
if (player.hitTimer <= 0 && aabb(player, treeBox)) {
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
}
}
}
// ==========================================
// 高精細描画処理（深淵の紫竜・泥濘の鋼鉄巨兵・呪われた大樹）
// ==========================================
function drawDragonWing(shoulderX, shoulderY, wingSpan, flapSin, isBackWing, isHit, state) {
ctx.save();
ctx.translate(shoulderX, shoulderY);
let baseRot = isBackWing ? 0.35 : -0.18;
if (state === "breath_charge" || state === "breath_fire" || state === "air_breath_charge" || state === "air_breath_fire") {
baseRot += 0.36;
} else if (state === "gust_windup" || state === "gust_blast") {
baseRot -= 0.25;
}
const flapAngle = flapSin * (isBackWing ? 0.44 : 0.58);
ctx.rotate(baseRot + flapAngle);
const scaleFactor = isBackWing ? 0.78 : 1.0;
ctx.scale(scaleFactor, scaleFactor);
// 落ち着いた極暗紫・黒紫スレートグラデーション（派手さを抑えた重厚な配色）
const memGrad = ctx.createLinearGradient(0, -20, wingSpan, 55);
if (isHit) {
memGrad.addColorStop(0, "#ffffff");
memGrad.addColorStop(1, "#e9d5ff");
} else if (isBackWing) {
memGrad.addColorStop(0, "#0b0612");
memGrad.addColorStop(0.6, "#170d24");
memGrad.addColorStop(1, "#261638");
} else {
memGrad.addColorStop(0, "#12091d");
memGrad.addColorStop(0.55, "#211233");
memGrad.addColorStop(1, "#351e4a");
}
const bendY = flapSin * 28;
const tipX = wingSpan;
const tipY = -28 + bendY;
ctx.fillStyle = memGrad;
ctx.strokeStyle = isHit ? "#ffffff" : "#07030c";
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.quadraticCurveTo(wingSpan * 0.42, -34 + bendY * 0.4, tipX, tipY);
ctx.quadraticCurveTo(wingSpan * 0.82, 12 + bendY * 0.8, wingSpan * 0.68, 46 + bendY * 0.65);
ctx.quadraticCurveTo(wingSpan * 0.52, 34 + bendY * 0.5, wingSpan * 0.38, 56 + bendY * 0.45);
ctx.quadraticCurveTo(wingSpan * 0.22, 42 + bendY * 0.3, 8, 52);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 翼膜の脈絡ライン（控えめな暗紫スレート）
ctx.strokeStyle = isHit ? "#f3e8ff" : "rgba(107, 70, 145, 0.32)";
ctx.lineWidth = 1.0;
ctx.beginPath();
ctx.moveTo(wingSpan * 0.25, 8);
ctx.lineTo(wingSpan * 0.58, 22 + bendY * 0.5);
ctx.moveTo(wingSpan * 0.35, 28 + bendY * 0.3);
ctx.lineTo(wingSpan * 0.56, 36 + bendY * 0.5);
ctx.stroke();
// 翼の骨組み
ctx.strokeStyle = isHit ? "#fef08a" : "#0e0717";
ctx.lineWidth = 4.2;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.quadraticCurveTo(wingSpan * 0.42, -34 + bendY * 0.4, tipX, tipY);
ctx.stroke();
// 翼爪スパイク（鈍い銀紫）
ctx.fillStyle = isHit ? "#ffffff" : "#64748b";
ctx.beginPath();
ctx.moveTo(wingSpan * 0.44, -20 + bendY * 0.4);
ctx.lineTo(wingSpan * 0.48, -31 + bendY * 0.4);
ctx.lineTo(wingSpan * 0.52, -18 + bendY * 0.4);
ctx.closePath();
ctx.fill();
// 指骨リブ
ctx.strokeStyle = isHit ? "#f5d0fe" : "#160b24";
ctx.lineWidth = 2.0;
ctx.beginPath();
ctx.moveTo(wingSpan * 0.44, -18 + bendY * 0.4);
ctx.lineTo(wingSpan * 0.68, 46 + bendY * 0.65);
ctx.moveTo(wingSpan * 0.44, -18 + bendY * 0.4);
ctx.lineTo(wingSpan * 0.38, 56 + bendY * 0.45);
ctx.stroke();
ctx.restore();
}
function drawAbyssDragon() {
const isDying = midBoss.state === "dying";
const isHit = midBoss.hitTimer > 0;
const flapSin = Math.sin(midBoss.wingPhase);
const state = midBoss.state;
// カウンター発生時の一瞬暗転オーバーレイ
if (dragonCounterFlashTimer > 0) {
const darkAlpha = Math.min(0.68, (dragonCounterFlashTimer / 0.24) * 0.68);
ctx.save();
ctx.fillStyle = "rgba(4, 3, 8, " + darkAlpha + ")";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
ctx.restore();
}
if (isDying && midBoss.dyingTimer >= 1.45) {
for (const ep of dragonExplosionParts) {
const alpha = Math.max(0, ep.life / ep.maxLife);
ctx.save();
ctx.globalAlpha = alpha;
ctx.translate(ep.x, ep.y);
ctx.rotate(ep.rot);
ctx.fillStyle = ep.color;
ctx.fillRect(-ep.size / 2, -ep.size / 2, ep.size, ep.size);
ctx.restore();
}
return;
}
ctx.save();
const cx = midBoss.x + midBoss.w / 2;
const cy = midBoss.y + midBoss.h / 2;
if (state === "counter_spin" && midBoss.spinAngle !== 0) {
ctx.translate(cx, cy);
ctx.rotate(-midBoss.spinAngle);
ctx.translate(-cx, -cy);
}
if (isDying) {
const shakeX = Math.sin(midBoss.dyingTimer * 75) * 6;
const shakeY = Math.cos(midBoss.dyingTimer * 65) * 4;
const swell = 1 + (midBoss.dyingTimer / 1.35) * 0.14;
ctx.translate(cx + shakeX, cy + shakeY);
ctx.scale(swell, swell);
ctx.translate(-cx, -cy);
}
const x = midBoss.x;
const y = midBoss.y;
// 派手さを抑えた重厚ダークパープル・黒鉄配色
const bodyDark = isHit ? "#ffffff" : "#0e0717";
const bodyMid = isHit ? "#f3e8ff" : "#1b0f2b";
const bellyColor = isHit ? "#fde047" : "#2e1a42";
const hornColor = isHit ? "#ffffff" : "#6b5b8c";
const spineColor = isHit ? "#fef08a" : "#4c3d69";
// 1. 奥側の翼
drawDragonWing(x + 88, y + 48, 108, flapSin, true, isHit, state);
// 2. 長くしなやかな尻尾
ctx.save();
const tailBaseX = x + 118;
const tailBaseY = y + 86;
const whipExtend = midBoss.tailReach * 110;
const wave = Math.sin(midBoss.wingPhase * 0.85) * 14;
const tailTipX = state === "counter_spin" ? (x - 45 - whipExtend) : (x + 158 + wave * 0.5);
const tailTipY = state === "counter_spin" ? (y + 72) : (y + 38 + wave);
const cp1X = state === "counter_spin" ? (x + 40) : (x + 155);
const cp1Y = y + 126 + wave * 0.6;
ctx.strokeStyle = "#06030a";
ctx.lineWidth = 14.5;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(tailBaseX, tailBaseY);
ctx.quadraticCurveTo(cp1X, cp1Y, tailTipX, tailTipY);
ctx.stroke();
ctx.strokeStyle = bodyDark;
ctx.lineWidth = 11;
ctx.beginPath();
ctx.moveTo(tailBaseX, tailBaseY);
ctx.quadraticCurveTo(cp1X, cp1Y, tailTipX, tailTipY);
ctx.stroke();
// 尾の下側の控えめな鈍紫ライン
ctx.strokeStyle = spineColor;
ctx.lineWidth = 2.0;
ctx.beginPath();
ctx.moveTo(tailBaseX + 4, tailBaseY + 4);
ctx.quadraticCurveTo(cp1X, cp1Y + 5, tailTipX, tailTipY + 2);
ctx.stroke();
// 尾先の鋭いブレード
const tailDirAngle = Math.atan2(tailTipY - cp1Y, tailTipX - cp1X);
ctx.save();
ctx.translate(tailTipX, tailTipY);
ctx.rotate(tailDirAngle);
ctx.fillStyle = isHit ? "#ffffff" : "#261438";
ctx.strokeStyle = hornColor;
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(16, 0);
ctx.lineTo(-8, -8);
ctx.lineTo(-3, 0);
ctx.lineTo(-8, 8);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.restore();
ctx.restore();
// 3. 胴体・首・胸部鱗
const bodyGrad = ctx.createLinearGradient(x + 30, y + 25, x + 125, y + 105);
bodyGrad.addColorStop(0, bodyMid);
bodyGrad.addColorStop(1, bodyDark);
ctx.fillStyle = bodyGrad;
ctx.strokeStyle = "#06030a";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(x + 42, y + 36);
ctx.quadraticCurveTo(x + 76, y + 34, x + 116, y + 72);
ctx.quadraticCurveTo(x + 128, y + 92, x + 104, y + 102);
ctx.quadraticCurveTo(x + 68, y + 104, x + 46, y + 76);
ctx.quadraticCurveTo(x + 32, y + 58, x + 42, y + 36);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 腹部の暗紫蛇腹プレート
ctx.fillStyle = bellyColor;
ctx.beginPath();
ctx.moveTo(x + 44, y + 48);
ctx.quadraticCurveTo(x + 56, y + 84, x + 94, y + 96);
ctx.quadraticCurveTo(x + 74, y + 102, x + 48, y + 80);
ctx.quadraticCurveTo(x + 36, y + 64, x + 44, y + 48);
ctx.closePath();
ctx.fill();
// 背中の背びれ棘（落ち着いたスレート紫）
ctx.fillStyle = spineColor;
const spinePositions = Array.of(
{ sx: x + 64, sy: y + 40, ang: -0.9 },
{ sx: x + 78, sy: y + 46, ang: -0.75 },
{ sx: x + 92, sy: y + 54, ang: -0.6 },
{ sx: x + 104, sy: y + 64, ang: -0.45 }
);
for (const sp of spinePositions) {
ctx.save();
ctx.translate(sp.sx, sp.sy);
ctx.rotate(sp.ang);
ctx.beginPath();
ctx.moveTo(0, -9);
ctx.lineTo(4.5, 2);
ctx.lineTo(-3.5, 2);
ctx.closePath();
ctx.fill();
ctx.restore();
}
// 4. 鉤爪を持つ前脚・後脚
const legSwing = Math.sin(midBoss.wingPhase) * 4;
ctx.fillStyle = bodyDark;
ctx.strokeStyle = "#06030a";
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.moveTo(x + 54, y + 74);
ctx.lineTo(x + 38, y + 88 + legSwing);
ctx.lineTo(x + 26, y + 86 + legSwing);
ctx.lineTo(x + 36, y + 96 + legSwing);
ctx.lineTo(x + 62, y + 82);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.beginPath();
ctx.moveTo(x + 96, y + 88);
ctx.lineTo(x + 86, y + 114 - legSwing);
ctx.lineTo(x + 70, y + 120 - legSwing);
ctx.lineTo(x + 82, y + 124 - legSwing);
ctx.lineTo(x + 108, y + 98);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 5. 頭部・角・咆哮する顎
ctx.save();
const headX = x + 36;
const headY = y + 36;
const isBreathing = state === "breath_charge" || state === "breath_fire" || state === "air_breath_charge" || state === "air_breath_fire";
const headTilt = isBreathing ? -0.18 : 0.05;
ctx.translate(headX, headY);
ctx.rotate(headTilt);
// 後頭部の角（落ち着いた銀紫・骨色）
ctx.fillStyle = hornColor;
ctx.beginPath();
ctx.moveTo(4, -6);
ctx.lineTo(26, -21);
ctx.lineTo(14, -4);
ctx.closePath();
ctx.fill();
ctx.fillStyle = spineColor;
ctx.beginPath();
ctx.moveTo(8, -2);
ctx.lineTo(24, -11);
ctx.lineTo(14, 2);
ctx.closePath();
ctx.fill();
// 上顎・頭蓋
ctx.fillStyle = bodyMid;
ctx.strokeStyle = "#06030a";
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.moveTo(10, -8);
ctx.lineTo(-22, -4);
ctx.lineTo(-26, 4);
ctx.lineTo(8, 6);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 下顎
const jawOpen = (state === "breath_fire" || state === "air_breath_fire")
? 0.52
: ((state === "breath_charge" || state === "air_breath_charge") ? 0.35 : 0.14);
ctx.save();
ctx.translate(4, 5);
ctx.rotate(-jawOpen);
ctx.fillStyle = bodyDark;
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(-24, 2);
ctx.lineTo(-20, 8);
ctx.lineTo(4, 6);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.restore();
// 口腔内の灼熱光
if (isBreathing) {
ctx.fillStyle = (state === "breath_fire" || state === "air_breath_fire") ? "#fde047" : "#ea580c";
ctx.beginPath();
ctx.arc(-14, 5, (state === "breath_fire" || state === "air_breath_fire") ? 8 : 5, 0, Math.PI * 2);
ctx.fill();
}
// 鋭い深紅の瞳
ctx.fillStyle = isBreathing ? "#f59e0b" : "#be123c";
ctx.beginPath();
ctx.moveTo(-8, -3);
ctx.lineTo(-14, -1);
ctx.lineTo(-8, 1);
ctx.closePath();
ctx.fill();
ctx.restore();
// 6. 手前側の巨大翼
drawDragonWing(x + 76, y + 54, 128, flapSin, false, isHit, state);
// 撃破直前の紫電亀裂
if (isDying) {
ctx.strokeStyle = "#c084fc";
ctx.lineWidth = 2.2;
ctx.beginPath();
ctx.moveTo(x + 55, y + 40);
ctx.lineTo(x + 85, y + 68);
ctx.lineTo(x + 72, y + 95);
ctx.moveTo(x + 95, y + 48);
ctx.lineTo(x + 68, y + 74);
ctx.stroke();
}
ctx.restore();
// 7. 翼の爆風エフェクト描画
for (const wv of dragonWindWaves) {
const ratio = Math.max(0, wv.life / wv.maxLife);
ctx.save();
ctx.strokeStyle = "rgba(226, 232, 240, " + (0.72 * ratio) + ")";
ctx.lineWidth = 3.5;
ctx.beginPath();
ctx.arc(wv.x, wv.y, wv.radius, Math.PI * 0.65, Math.PI * 1.35);
ctx.stroke();
ctx.restore();
}
// 8. 尻尾で跳ね返された追尾カウンター斬撃の描画
for (const rs of dragonReflectedSlashes) {
ctx.save();
ctx.translate(rs.x, rs.y);
ctx.rotate(rs.angle);
ctx.fillStyle = "rgba(168, 85, 247, 0.45)";
ctx.beginPath();
ctx.moveTo(13, 0);
ctx.quadraticCurveTo(4, -17, -11, -18);
ctx.quadraticCurveTo(0, 0, -11, 18);
ctx.quadraticCurveTo(4, 17, 13, 0);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#c084fc";
ctx.beginPath();
ctx.moveTo(10, 0);
ctx.quadraticCurveTo(2, -13, -8, -14);
ctx.quadraticCurveTo(1, 0, -8, 14);
ctx.quadraticCurveTo(2, 13, 10, 0);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.moveTo(-6, -11);
ctx.quadraticCurveTo(4, 0, -6, 11);
ctx.stroke();
ctx.restore();
}
// 9. 火炎ブレス粒子の描画
for (const f of dragonFlames) {
const ratio = Math.max(0, f.life / f.maxLife);
ctx.save();
const grad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.size);
grad.addColorStop(0.0, "rgba(255, 251, 235, " + (0.95 * ratio) + ")");
grad.addColorStop(0.35, "rgba(234, 88, 12, " + (0.85 * ratio) + ")");
grad.addColorStop(0.75, "rgba(185, 28, 28, " + (0.55 * ratio) + ")");
grad.addColorStop(1.0, "rgba(59, 7, 100, 0)");
ctx.fillStyle = grad;
ctx.beginPath();
ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}
}
function drawRivets(x1, y1, x2, y2, count) {
ctx.fillStyle = "#1e293b";
for (let i = 0; i < count; i++) {
const t = count === 1 ? 0.5 : i / (count - 1);
const rx = x1 + (x2 - x1) * t;
const ry = y1 + (y2 - y1) * t;
ctx.beginPath();
ctx.arc(rx, ry, 1.4, 0, Math.PI * 2);
ctx.fill();
}
}
function drawWrigglingBranch(startX, startY, angle, length, thickness, waveOffset, isHit, witherRatio) {
ctx.save();
ctx.translate(startX, startY);
ctx.rotate(angle + witherRatio * 0.45);
const barkMain = isHit ? "#fef08a" : (witherRatio > 0 ? "#44403c" : "#685d54");
const barkHighlight = isHit ? "#ffffff" : (witherRatio > 0 ? "#57534e" : "#9a8c80");
const barkDark = isHit ? "#eab308" : "#1c1917";
const leafColor = isHit ? "#fef08a" : "#365314";
const leafBright = isHit ? "#ffffff" : "#65a30d";
const segments = 6;
const segLen = (length * (1 - witherRatio * 0.35)) / segments;
let curX = 0;
let curY = 0;
for (let i = 0; i < segments; i++) {
const t = i / segments;
const wave = Math.sin(midBoss.animTime * 1.4 + waveOffset + i * 0.9) * (4 + i * 2.2) * (1 - witherRatio);
const nextX = curX + segLen;
const nextY = wave;
const w = thickness * (1 - t * 0.74) * (1 - witherRatio * 0.4);
ctx.strokeStyle = barkDark;
ctx.lineWidth = w + 2.8;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(curX, curY);
ctx.lineTo(nextX, nextY);
ctx.stroke();
ctx.strokeStyle = barkMain;
ctx.lineWidth = w;
ctx.beginPath();
ctx.moveTo(curX, curY);
ctx.lineTo(nextX, nextY);
ctx.stroke();
ctx.strokeStyle = barkHighlight;
ctx.lineWidth = Math.max(1, w * 0.28);
ctx.beginPath();
ctx.moveTo(curX, curY - w * 0.22);
ctx.lineTo(nextX, nextY - w * 0.22);
ctx.stroke();
if (i === 2 && witherRatio < 0.7) {
ctx.fillStyle = barkDark;
ctx.beginPath();
ctx.arc(nextX, nextY, w * 0.55, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = barkDark;
ctx.lineWidth = w * 0.55 + 1.5;
ctx.beginPath();
ctx.moveTo(nextX, nextY);
ctx.lineTo(nextX + 14, nextY - 16 + wave * 0.4);
ctx.stroke();
ctx.strokeStyle = barkMain;
ctx.lineWidth = w * 0.55;
ctx.beginPath();
ctx.moveTo(nextX, nextY);
ctx.lineTo(nextX + 14, nextY - 16 + wave * 0.4);
ctx.stroke();
if (witherRatio < 0.35) {
ctx.fillStyle = leafColor;
ctx.beginPath();
ctx.ellipse(nextX + 16, nextY - 18 + wave * 0.4, 7, 3.5, -0.5, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = leafBright;
ctx.beginPath();
ctx.ellipse(nextX + 15, nextY - 19 + wave * 0.4, 4, 2, -0.5, 0, Math.PI * 2);
ctx.fill();
}
}
if (i === 4 && witherRatio < 0.4) {
ctx.strokeStyle = "#1a2e05";
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.moveTo(nextX, nextY);
ctx.quadraticCurveTo(nextX + 4, nextY + 12, nextX - 2, nextY + 22);
ctx.stroke();
}
curX = nextX;
curY = nextY;
}
ctx.restore();
}
function drawFullMech(footY, footW, footH, isHit) {
const isDying = midBoss.state === "dying";
const fallRatio = isDying ? Math.min(1, midBoss.dyingTimer / 1.8) : 0;
const armorLight = isHit ? "#ffffff" : (isDying ? "#cbd5e1" : "#f1f5f9");
const armorWhite = isHit ? "#fef08a" : (isDying ? "#94a3b8" : "#cbd5e1");
const armorGray = isHit ? "#fde047" : "#64748b";
const jointDark = isHit ? "#eab308" : "#1e293b";
const mudDark = "rgba(41, 37, 36, 0.72)";
const mudMoss = "rgba(63, 98, 18, 0.55)";
const rustColor = "rgba(154, 52, 18, 0.42)";
const leftX = midBoss.leftFootX;
const rightX = midBoss.rightFootX;
const bodyCenterX = (leftX + rightX + footW) / 2;
const crouch = midBoss.crouchOffset || 0;
ctx.save();
if (isDying) {
const easeFall = fallRatio * fallRatio;
const pivotX = bodyCenterX;
const pivotY = floor.y;
const shakeX = fallRatio < 1 ? Math.sin(midBoss.dyingTimer * 50) * 4 * (1 - fallRatio) : 0;
const scaleX = 1 - easeFall * 0.25;
const scaleY = 1 - easeFall * 0.76;
const fadeAlpha = midBoss.dyingTimer > 1.8 ? Math.max(0, 1 - (midBoss.dyingTimer - 1.8) / 0.7) : 1;
ctx.globalAlpha = fadeAlpha;
ctx.translate(pivotX + shakeX, pivotY);
ctx.scale(scaleX, scaleY);
ctx.translate(-pivotX, -pivotY);
}
ctx.strokeStyle = "#0f172a";
ctx.lineWidth = 1.8;
const feetXList = Array.of(leftX, rightX);
for (const fx of feetXList) {
const legW = footW * 0.56;
const legX = fx + (footW - legW) / 2;
const legTop = footY - 125 + crouch;
const legH = 135 - crouch;
ctx.fillStyle = jointDark;
ctx.fillRect(legX + 10, legTop, legW - 20, legH);
ctx.fillStyle = "#94a3b8";
ctx.fillRect(legX + 16, legTop + 8, 6, legH - 16);
ctx.fillRect(legX + legW - 22, legTop + 8, 6, legH - 16);
const legGrad = ctx.createLinearGradient(legX, 0, legX + legW, 0);
legGrad.addColorStop(0, armorGray);
legGrad.addColorStop(0.35, armorLight);
legGrad.addColorStop(0.8, armorWhite);
legGrad.addColorStop(1, armorGray);
ctx.fillStyle = legGrad;
ctx.fillRect(legX, footY - 112 + crouch, legW, 112 - crouch);
ctx.strokeRect(legX, footY - 112 + crouch, legW, 112 - crouch);
ctx.fillStyle = jointDark;
ctx.fillRect(legX + 12, footY - 96 + crouch * 0.8, legW - 24, 5);
drawRivets(legX + 6, footY - 106 + crouch, legX + legW - 6, footY - 106 + crouch, 4);
if (!isHit) {
ctx.fillStyle = mudDark;
ctx.fillRect(legX + 2, footY - 26, legW - 4, 24);
ctx.fillStyle = mudMoss;
ctx.fillRect(legX + 8, footY - 32, 24, 10);
}
const kneeX = fx + footW / 2;
const kneeY = footY - 58 + crouch * 0.6;
ctx.fillStyle = armorGray;
ctx.beginPath();
ctx.arc(kneeX, kneeY, 24, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
ctx.fillStyle = armorLight;
ctx.beginPath();
ctx.arc(kneeX - 2, kneeY - 2, 16, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
ctx.fillStyle = jointDark;
ctx.beginPath();
ctx.arc(kneeX, kneeY, 6, 0, Math.PI * 2);
ctx.fill();
}
const torsoY = footY - 228 + crouch;
const torsoW = 196;
const torsoH = 118;
const torsoX = bodyCenterX - torsoW / 2;
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 62, torsoY + torsoH - 14, 124, 28);
ctx.fillStyle = armorGray;
for (let gx = bodyCenterX - 52; gx <= bodyCenterX + 44; gx += 16) {
ctx.fillRect(gx, torsoY + torsoH - 8, 10, 18);
ctx.strokeRect(gx, torsoY + torsoH - 8, 10, 18);
}
const torsoGrad = ctx.createLinearGradient(torsoX, torsoY, torsoX + torsoW, torsoY + torsoH);
torsoGrad.addColorStop(0, armorLight);
torsoGrad.addColorStop(0.5, armorWhite);
torsoGrad.addColorStop(1, armorGray);
ctx.fillStyle = torsoGrad;
ctx.beginPath();
ctx.moveTo(torsoX + 10, torsoY);
ctx.lineTo(torsoX + torsoW - 10, torsoY);
ctx.lineTo(torsoX + torsoW, torsoY + 26);
ctx.lineTo(torsoX + torsoW - 8, torsoY + torsoH);
ctx.lineTo(torsoX + 8, torsoY + torsoH);
ctx.lineTo(torsoX, torsoY + 26);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.strokeStyle = "#334155";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(torsoX + 62, torsoY);
ctx.lineTo(torsoX + 62, torsoY + torsoH);
ctx.moveTo(torsoX + 134, torsoY);
ctx.lineTo(torsoX + 134, torsoY + torsoH);
ctx.moveTo(torsoX + 6, torsoY + 92);
ctx.lineTo(torsoX + torsoW - 6, torsoY + 92);
ctx.stroke();
ctx.strokeStyle = "#0f172a";
ctx.lineWidth = 1.8;
drawRivets(torsoX + 16, torsoY + 8, torsoX + torsoW - 16, torsoY + 8, 8);
drawRivets(torsoX + 16, torsoY + 106, torsoX + torsoW - 16, torsoY + 106, 8);
ctx.fillStyle = jointDark;
ctx.fillRect(torsoX + 18, torsoY + 24, 36, 56);
ctx.strokeRect(torsoX + 18, torsoY + 24, 36, 56);
ctx.fillStyle = isDying ? "#334155" : (midBoss.state === "jump_charge" ? "#ef4444" : "#f59e0b");
ctx.fillRect(torsoX + 22, torsoY + 28, 28, 48);
if (!isDying && !isHit) {
ctx.fillStyle = "#fef08a";
ctx.fillRect(torsoX + 26, torsoY + 34, 8, 36);
}
ctx.fillStyle = jointDark;
ctx.fillRect(torsoX + 18, torsoY + 42, 36, 4);
ctx.fillRect(torsoX + 18, torsoY + 60, 36, 4);
ctx.fillStyle = jointDark;
ctx.fillRect(torsoX + 70, torsoY + 20, 56, 66);
ctx.strokeRect(torsoX + 70, torsoY + 20, 56, 66);
for (let fy = torsoY + 25; fy < torsoY + 82; fy += 8) {
ctx.fillStyle = armorGray;
ctx.fillRect(torsoX + 74, fy, 48, 3);
ctx.fillStyle = armorLight;
ctx.fillRect(torsoX + 74, fy, 48, 1.2);
}
ctx.fillStyle = jointDark;
ctx.beginPath();
ctx.arc(torsoX + 162, torsoY + 48, 17, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
ctx.fillStyle = isDying ? "#475569" : "#d97706";
ctx.beginPath();
ctx.arc(torsoX + 162, torsoY + 48, 12, 0, Math.PI * 2);
ctx.fill();
if (!isDying) {
ctx.fillStyle = "#fef08a";
ctx.beginPath();
ctx.arc(torsoX + 158, torsoY + 44, 3.5, 0, Math.PI * 2);
ctx.fill();
}
if (!isHit) {
ctx.fillStyle = rustColor;
ctx.fillRect(torsoX + 12, torsoY + 94, 42, 18);
ctx.fillStyle = mudMoss;
ctx.fillRect(torsoX + 142, torsoY + 95, 36, 15);
}
const armPull = crouch * 0.4 + fallRatio * 18;
const armDirs = Array.of(-1, 1);
for (const dir of armDirs) {
const shoulderX = dir === -1 ? torsoX - 46 - armPull : torsoX + torsoW - 6 + armPull;
ctx.fillStyle = armorWhite;
ctx.fillRect(shoulderX, torsoY - 6, 52, 46);
ctx.strokeRect(shoulderX, torsoY - 6, 52, 46);
ctx.fillStyle = armorGray;
ctx.fillRect(shoulderX + 4, torsoY + 26, 44, 14);
ctx.strokeRect(shoulderX + 4, torsoY + 26, 44, 14);
drawRivets(shoulderX + 8, torsoY + 2, shoulderX + 44, torsoY + 2, 4);
const armX = shoulderX + 9;
ctx.fillStyle = jointDark;
ctx.fillRect(armX + 4, torsoY + 40, 26, 14);
ctx.fillStyle = armorWhite;
ctx.fillRect(armX, torsoY + 52, 34, 76);
ctx.strokeRect(armX, torsoY + 52, 34, 76);
ctx.fillStyle = armorGray;
ctx.fillRect(armX + 5, torsoY + 60, 24, 58);
ctx.strokeRect(armX + 5, torsoY + 60, 24, 58);
ctx.fillStyle = jointDark;
ctx.fillRect(armX + 9, torsoY + 72, 16, 4);
ctx.fillRect(armX + 9, torsoY + 86, 16, 4);
ctx.fillRect(armX + 9, torsoY + 100, 16, 4);
ctx.fillStyle = jointDark;
ctx.fillRect(armX + 3, torsoY + 128, 7, 20);
ctx.fillRect(armX + 13.5, torsoY + 128, 7, 22);
ctx.fillRect(armX + 24, torsoY + 128, 7, 20);
}
const headW = 118;
const headH = 84;
const headX = bodyCenterX - headW / 2;
const headY = torsoY - headH - 6;
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 30, headY + headH - 4, 60, 18);
ctx.fillStyle = armorGray;
ctx.fillRect(bodyCenterX - 20, headY + headH - 2, 8, 14);
ctx.fillRect(bodyCenterX + 12, headY + headH - 2, 8, 14);
ctx.fillStyle = armorGray;
ctx.fillRect(headX - 18, headY + 22, 18, 36);
ctx.strokeRect(headX - 18, headY + 22, 18, 36);
ctx.fillRect(headX + headW, headY + 22, 18, 36);
ctx.strokeRect(headX + headW, headY + 22, 18, 36);
ctx.fillStyle = jointDark;
ctx.fillRect(headX - 11, headY - 22, 5, 44);
ctx.fillRect(headX + headW + 6, headY - 22, 5, 44);
ctx.fillStyle = isDying ? "#475569" : "#ef4444";
ctx.fillRect(headX - 11, headY - 25, 5, 4);
ctx.fillRect(headX + headW + 6, headY - 25, 5, 4);
const headGrad = ctx.createLinearGradient(headX, headY, headX + headW, headY + headH);
headGrad.addColorStop(0, armorLight);
headGrad.addColorStop(0.5, armorWhite);
headGrad.addColorStop(1, armorGray);
ctx.fillStyle = headGrad;
ctx.beginPath();
ctx.moveTo(headX + 14, headY);
ctx.lineTo(headX + headW - 14, headY);
ctx.lineTo(headX + headW, headY + 22);
ctx.lineTo(headX + headW - 6, headY + headH);
ctx.lineTo(headX + 6, headY + headH);
ctx.lineTo(headX, headY + 22);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.fillStyle = armorGray;
ctx.fillRect(headX + 24, headY + 4, headW - 48, 12);
ctx.strokeRect(headX + 24, headY + 4, headW - 48, 12);
drawRivets(headX + 28, headY + 10, headX + headW - 28, headY + 10, 4);
ctx.fillStyle = "#090d16";
ctx.fillRect(headX + 12, headY + 23, headW - 24, 30);
ctx.strokeRect(headX + 12, headY + 23, headW - 24, 30);
const eyeOffsets = Array.of(-25, 25);
for (const eo of eyeOffsets) {
const ex = bodyCenterX + eo;
const ey = headY + 38;
ctx.fillStyle = "#334155";
ctx.beginPath();
ctx.arc(ex, ey, 14, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
if (isDying) {
ctx.fillStyle = "#0f172a";
ctx.beginPath();
ctx.arc(ex, ey, 9.5, 0, Math.PI * 2);
ctx.fill();
} else {
const isAngryEye = midBoss.state === "jump_charge" || midBoss.state === "beam_attack";
ctx.fillStyle = isHit ? "#ffffff" : (isAngryEye ? "#ef4444" : "#f97316");
ctx.beginPath();
ctx.arc(ex, ey, 9.5, 0, Math.PI * 2);
ctx.fill();
const lookX = Math.max(-3, Math.min(3, (player.x - bodyCenterX) * 0.01));
ctx.fillStyle = "#fef08a";
ctx.beginPath();
ctx.arc(ex + lookX, ey - 1, 3.8, 0, Math.PI * 2);
ctx.fill();
}
}
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 24, headY + 58, 48, 3.5);
ctx.fillRect(bodyCenterX - 20, headY + 64, 40, 3.5);
ctx.fillRect(bodyCenterX - 16, headY + 70, 32, 3.5);
const toeLift = fallRatio * 16;
for (const fx of feetXList) {
const topY = footY + footH * 0.22 - toeLift;
const botY = footY + footH;
ctx.fillStyle = armorWhite;
ctx.beginPath();
ctx.moveTo(fx + 16, topY);
ctx.lineTo(fx + footW - 16, topY);
ctx.lineTo(fx + footW, botY - 12);
ctx.lineTo(fx + footW, botY);
ctx.lineTo(fx, botY);
ctx.lineTo(fx, botY - 12);
ctx.closePath();
ctx.fill();
ctx.stroke();
drawRivets(fx + 22, topY + 6, fx + footW - 22, topY + 6, 6);
const toeW = footW / 3;
for (let i = 0; i < 3; i++) {
const tx = fx + i * toeW;
ctx.fillStyle = i === 1 ? armorLight : armorGray;
ctx.fillRect(tx + 3, topY + 16, toeW - 6, botY - topY - 16);
ctx.strokeRect(tx + 3, topY + 16, toeW - 6, botY - topY - 16);
ctx.fillStyle = jointDark;
ctx.fillRect(tx + 8, topY + 24, toeW - 16, 4);
ctx.fillStyle = "#eab308";
ctx.fillRect(tx + 6, botY - 11, toeW - 12, 7);
ctx.fillStyle = jointDark;
ctx.fillRect(tx + 12, botY - 11, 5, 7);
ctx.fillRect(tx + toeW - 17, botY - 11, 5, 7);
}
if (!isHit) {
ctx.fillStyle = mudDark;
ctx.fillRect(fx + 4, botY - 18, footW - 8, 16);
ctx.fillStyle = mudMoss;
ctx.fillRect(fx + 14, topY + 10, 32, 12);
ctx.fillStyle = rustColor;
ctx.fillRect(fx + footW - 44, topY + 8, 26, 14);
}
}
if (midBoss.state === "beam_attack") {
const eyeY = headY + 38;
const targetLeft = midBoss.leftFootX + midBoss.w;
const targetRight = midBoss.rightFootX;
const targetCenter = (targetLeft + targetRight) / 2;
if (midBoss.beamProgress <= 0) {
for (const eo of eyeOffsets) {
const ex = bodyCenterX + eo;
ctx.fillStyle = "rgba(239, 68, 68, 0.75)";
ctx.beginPath();
ctx.arc(ex, eyeY, 18 + Math.sin(midBoss.stateTimer * 60) * 6, 0, Math.PI * 2);
ctx.fill();
}
} else {
const beamAlpha = midBoss.beamProgress;
ctx.fillStyle = "rgba(239, 68, 68, " + (0.78 * beamAlpha) + ")";
ctx.beginPath();
ctx.moveTo(bodyCenterX - 34, eyeY);
ctx.lineTo(bodyCenterX + 34, eyeY);
ctx.lineTo(targetRight + 10, floor.y);
ctx.lineTo(targetLeft - 10, floor.y);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "rgba(255, 255, 255, " + (0.95 * beamAlpha) + ")";
ctx.beginPath();
ctx.moveTo(bodyCenterX - 14, eyeY);
ctx.lineTo(bodyCenterX + 14, eyeY);
ctx.lineTo(targetCenter + 18, floor.y);
ctx.lineTo(targetCenter - 18, floor.y);
ctx.closePath();
ctx.fill();
}
}
ctx.restore();
}
function drawMechDangerZone(zoneX, zoneW, timerVal, isLocked) {
const blinkRate = isLocked ? 28 : 12;
const blink = Math.floor(timerVal * blinkRate) % 2 === 0;
ctx.fillStyle = isLocked
? (blink ? "rgba(239, 68, 68, 0.48)" : "rgba(255, 255, 255, 0.28)")
: "rgba(250, 204, 21, 0.22)";
ctx.fillRect(zoneX, 0, zoneW, floor.y);
ctx.strokeStyle = isLocked ? "#ef4444" : "#facc15";
ctx.lineWidth = isLocked ? 3 : 2;
ctx.strokeRect(zoneX, floor.y - 12, zoneW, 12);
ctx.lineWidth = 1;
ctx.fillStyle = isLocked ? "#ef4444" : "#facc15";
ctx.font = "bold 14px sans-serif";
ctx.textAlign = "center";
ctx.fillText(isLocked ? "⚠ LOCK ON! ⚠" : "TARGETING...", zoneX + zoneW / 2, floor.y - 20);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
function drawMidBoss() {
if (!midBoss || !midBoss.alive) {
return;
}
// ------------------------------------------
// STAGE 3：深淵の紫竜
// ------------------------------------------
if (midBoss.type === "dragon") {
drawAbyssDragon();
if (midBoss.state !== "dying") {
const barW = 260;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#181326";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = "#7e22ce";
ctx.fillRect(barX, 14, barW * (midBoss.hp / midBoss.maxHp), 11);
ctx.strokeStyle = "#e8eeff";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 11);
ctx.fillStyle = "#f3e8ff";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(midBoss.name + "（弱点：右クリック大攻撃）", GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
return;
}
// ------------------------------------------
// STAGE 2：泥濘の鋼鉄巨兵
// ------------------------------------------
if (midBoss.type === "mech") {
const isHit = midBoss.hitTimer > 0;
if (midBoss.state === "entering" || midBoss.state === "stomp_lock") {
drawMechDangerZone(midBoss.leftFootX, midBoss.w, midBoss.stateTimer, true);
drawMechDangerZone(midBoss.rightFootX, midBoss.w, midBoss.stateTimer, true);
} else if (midBoss.state === "stomp_aim") {
drawMechDangerZone(midBoss.leftFootX, midBoss.w, midBoss.stateTimer, false);
drawMechDangerZone(midBoss.rightFootX, midBoss.w, midBoss.stateTimer, false);
}
drawFullMech(midBoss.y, midBoss.w, midBoss.h, isHit);
for (const d of mechDebris) {
ctx.save();
ctx.translate(d.x + d.w / 2, d.y + d.h / 2);
ctx.rotate(d.rot);
ctx.fillStyle = "#57534e";
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 1.5;
ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
ctx.strokeRect(-d.w / 2, -d.h / 2, d.w, d.h);
ctx.fillStyle = "#4d7c0f";
ctx.fillRect(-d.w / 2, -d.h / 2, d.w, 4);
ctx.restore();
}
if (midBoss.state !== "dying") {
const barW = 260;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#1e293b";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = "#f97316";
ctx.fillRect(barX, 14, barW * (midBoss.hp / midBoss.maxHp), 11);
ctx.strokeStyle = "#e8eeff";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 11);
ctx.fillStyle = "#e8eeff";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(midBoss.name, GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
return;
}
// ------------------------------------------
// STAGE 1：呪われた大樹
// ------------------------------------------
for (const r of rootAttacks) {
const rcx = r.x + r.w / 2;
if (r.phase === "warn") {
const blink = Math.floor(r.warnTimer * 12) % 2 === 0;
ctx.fillStyle = blink ? "rgba(239, 68, 68, 0.45)" : "rgba(250, 204, 21, 0.35)";
ctx.fillRect(r.x, floor.y - 6, r.w, 6);
const warnY = floor.y - 26 + Math.sin(r.warnTimer * 18) * 3;
ctx.fillStyle = "#ef4444";
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(rcx, warnY - 14);
ctx.lineTo(rcx + 10, warnY + 6);
ctx.lineTo(rcx - 10, warnY + 6);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.fillStyle = "#ffffff";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText("!", rcx, warnY + 4);
ctx.textAlign = "left";
ctx.font = "14px monospace";
} else if (r.currentH > 0) {
const topY = floor.y - r.currentH;
const rootGrad = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
rootGrad.addColorStop(0, "#78716c");
rootGrad.addColorStop(0.5, "#57534e");
rootGrad.addColorStop(1, "#292524");
ctx.fillStyle = rootGrad;
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(r.x, floor.y);
ctx.lineTo(r.x + 3, topY + 14);
ctx.lineTo(rcx, topY);
ctx.lineTo(r.x + r.w - 3, topY + 14);
ctx.lineTo(r.x + r.w, floor.y);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.beginPath();
ctx.moveTo(rcx - 2, floor.y);
ctx.lineTo(rcx - 1, topY + 18);
ctx.moveTo(r.x + 3, topY + r.currentH * 0.45);
ctx.lineTo(r.x - 6, topY + r.currentH * 0.35);
ctx.moveTo(r.x + r.w - 3, topY + r.currentH * 0.6);
ctx.lineTo(r.x + r.w + 6, topY + r.currentH * 0.5);
ctx.stroke();
}
}
const isDying = midBoss.state === "dying";
const witherRatio = isDying ? Math.min(1, midBoss.dyingTimer / 2.2) : 0;
ctx.save();
if (isDying) {
const pivotX = midBoss.x + midBoss.w / 2;
const pivotY = floor.y;
const scaleX = 1 - witherRatio * 0.35;
const scaleY = 1 - witherRatio * 0.55;
ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (witherRatio - 0.6) / 0.4));
ctx.translate(pivotX, pivotY);
ctx.scale(scaleX, scaleY);
ctx.translate(-pivotX, -pivotY);
}
const x = midBoss.x;
const y = midBoss.y;
const w = midBoss.w;
const h = midBoss.h;
const cx = x + w / 2;
const isHit = midBoss.hitTimer > 0;
drawWrigglingBranch(x + 28, y + 6,  -1.85, 48, 8, 0.0, isHit, witherRatio);
drawWrigglingBranch(x + 68, y + 8,  -0.75, 44, 7, 1.5, isHit, witherRatio);
drawWrigglingBranch(x + 14, y + 52, -2.55, 62, 10, 0.8, isHit, witherRatio);
drawWrigglingBranch(x + 18, y + 72,  2.85, 46, 7, 2.2, isHit, witherRatio);
drawWrigglingBranch(x + w - 14, y + 48, -0.45, 60, 10, 1.2, isHit, witherRatio);
drawWrigglingBranch(x + w - 16, y + 68,  0.25, 44, 7, 2.9, isHit, witherRatio);
const trunkGrad = ctx.createLinearGradient(x, 0, x + w, 0);
if (isHit) {
trunkGrad.addColorStop(0, "#fef08a");
trunkGrad.addColorStop(1, "#eab308");
} else if (isDying) {
trunkGrad.addColorStop(0, "#57534e");
trunkGrad.addColorStop(1, "#292524");
} else {
trunkGrad.addColorStop(0, "#8c7f73");
trunkGrad.addColorStop(0.45, "#685d54");
trunkGrad.addColorStop(1, "#3f3832");
}
ctx.fillStyle = trunkGrad;
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 2.2;
ctx.beginPath();
ctx.moveTo(x + 16, y + 8);
ctx.lineTo(x + w - 16, y + 8);
ctx.lineTo(x + w - 10, y + h - 22);
ctx.lineTo(x + w + 14, y + h);
ctx.lineTo(x - 14, y + h);
ctx.lineTo(x + 10, y + h - 22);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.fillStyle = isHit ? "#eab308" : (isDying ? "#1c1917" : "#451a03");
ctx.beginPath();
ctx.ellipse(cx, y + 8, w / 2 - 16, 6.5, 0, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
if (!isHit) {
ctx.strokeStyle = "#78350f";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.ellipse(cx, y + 8, w / 2 - 23, 4, 0, 0, Math.PI * 2);
ctx.stroke();
ctx.beginPath();
ctx.ellipse(cx, y + 8, w / 2 - 30, 2, 0, 0, Math.PI * 2);
ctx.stroke();
}
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 1.5;
const barkLines = Array.of(22, 33, 63, 74);
for (const bx of barkLines) {
ctx.beginPath();
ctx.moveTo(x + bx, y + 14);
ctx.lineTo(x + bx + (bx < 48 ? -3 : 3), y + 48);
ctx.lineTo(x + bx + (bx < 48 ? -5 : 5), y + h - 4);
ctx.stroke();
}
if (!isHit && witherRatio < 0.6) {
ctx.fillStyle = "#365314";
ctx.beginPath();
ctx.arc(x + 20, y + 26, 8, 0, Math.PI * 2);
ctx.arc(x + 28, y + 29, 6, 0, Math.PI * 2);
ctx.arc(x + w - 18, y + h - 18, 9, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#65a30d";
ctx.beginPath();
ctx.arc(x + 22, y + 25, 4, 0, Math.PI * 2);
ctx.arc(x + w - 19, y + h - 19, 4.5, 0, Math.PI * 2);
ctx.fill();
}
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 1.5;
for (let rx = x + 16; rx <= x + w - 16; rx += 8) {
ctx.beginPath();
ctx.moveTo(rx, y + 76);
ctx.lineTo(rx + (rx - cx) * 0.28, y + h);
ctx.stroke();
}
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 2.8;
ctx.beginPath();
ctx.moveTo(cx - 24, y + 32);
ctx.lineTo(cx - 4, y + 43);
ctx.lineTo(cx + 4, y + 43);
ctx.lineTo(cx + 24, y + 32);
ctx.stroke();
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(cx - 3, y + 31);
ctx.lineTo(cx - 3, y + 41);
ctx.moveTo(cx + 3, y + 31);
ctx.lineTo(cx + 3, y + 41);
ctx.stroke();
const eyeOffsets = Array.of(-14, 14);
for (const eyeOffset of eyeOffsets) {
const ex = cx + eyeOffset;
const ey = y + 48;
ctx.fillStyle = "#1c1917";
ctx.beginPath();
ctx.arc(ex, ey, 9.5, 0, Math.PI * 2);
ctx.fill();
if (!isDying) {
ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
ctx.beginPath();
ctx.arc(ex, ey, 11, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#ef4444";
ctx.beginPath();
ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#fef08a";
ctx.beginPath();
ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
ctx.fill();
}
}
ctx.fillStyle = "#0c0a09";
ctx.beginPath();
ctx.moveTo(cx - 20, y + 70);
ctx.quadraticCurveTo(cx, y + 56, cx + 20, y + 70);
ctx.quadraticCurveTo(cx, y + 74, cx - 20, y + 70);
ctx.closePath();
ctx.fill();
ctx.stroke();
const fangColor = isDying ? "#78716c" : "#e7e5e4";
ctx.fillStyle = fangColor;
const upperFangs = Array.of(-12, -4, 4, 12);
for (const fx of upperFangs) {
ctx.beginPath();
ctx.moveTo(cx + fx - 2.5, y + 63);
ctx.lineTo(cx + fx + 2.5, y + 63);
ctx.lineTo(cx + fx, y + 68);
ctx.closePath();
ctx.fill();
}
const lowerFangs = Array.of(-8, 0, 8);
for (const fx of lowerFangs) {
ctx.beginPath();
ctx.moveTo(cx + fx - 2, y + 71);
ctx.lineTo(cx + fx + 2, y + 71);
ctx.lineTo(cx + fx, y + 66.5);
ctx.closePath();
ctx.fill();
}
ctx.restore();
if (!isDying) {
const barW = 240;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#1e293b";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = "#84cc16";
ctx.fillRect(barX, 14, barW * (midBoss.hp / midBoss.maxHp), 11);
ctx.strokeStyle = "#e8eeff";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 11);
ctx.fillStyle = "#e8eeff";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(midBoss.name, GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
}