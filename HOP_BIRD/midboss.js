// 中ボス：ステージごとの中ボス管理
// STAGE 1：呪われた大樹（撃破演出：枯れて干からびて崩れる）
// STAGE 2：泥濘の鋼鉄巨兵（撃破演出：目の光が消え、後方へ重々しく倒れる）
// STAGE 3：深淵の紫竜 ABYSS WYVERN（極暗紫・紅蓮炎脈・封魔鎖・上空飛翔・着地火炎ブレス・キュインSE＆暗転回転尾撃必中跳ね返し・右クリック大攻撃のみ有効・撃破大爆発）

let midBoss = null;
let midBossSpawned = false;
let rootAttacks = Array.of();
let mechDebris = Array.of();
let dragonFlames = Array.of();
let dragonCounterSlashes = Array.of();
let dragonExplosionParts = Array.of();

function resetMidBoss() {
  midBoss = null;
  midBossSpawned = false;
  rootAttacks = Array.of();
  mechDebris = Array.of();
  dragonFlames = Array.of();
  dragonCounterSlashes = Array.of();
  dragonExplosionParts = Array.of();
}

function spawnMidBoss(stageIdx) {
  midBossSpawned = true;
  rootAttacks = Array.of();
  mechDebris = Array.of();
  dragonFlames = Array.of();
  dragonCounterSlashes = Array.of();
  dragonExplosionParts = Array.of();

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
    // STAGE 3 中ボス：深淵の紫竜 ABYSS WYVERN
    // ==========================================
    midBoss = {
      type: "dragon",
      name: "深淵の紫竜 ABYSS WYVERN",
      x: GAME_WIDTH + 90,
      targetX: GAME_WIDTH - 220,
      skyBaseY: 64,
      y: 52,
      w: 176,
      h: 142,
      vx: -95,
      facing: -1, // -1: 左向き, 1: 右向き
      hp: 30,
      maxHp: 30,
      hitTimer: 0,
      animTime: 0,
      wingPhase: 0,
      state: "entering", // "entering" | "fly_patrol" | "landing" | "grounded_charge" | "grounded_fire" | "takeoff" | "counter_spin" | "dying"
      stateTimer: 0,
      attackCooldown: 1.8,
      counterBlackout: 0,
      spinAngle: 0,
      tailWhipProgress: 0,
      reflectedShotDone: false,
      breathAngle: Math.PI,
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

function triggerDragonCounter(slashX, slashY) {
  if (!midBoss || midBoss.type !== "dragon" || midBoss.state === "dying" || midBoss.state === "counter_spin") {
    return;
  }
  const dcx = midBoss.x + midBoss.w / 2;
  midBoss.facing = (player.x + player.w / 2) < dcx ? -1 : 1;
  midBoss.state = "counter_spin";
  midBoss.stateTimer = 0;
  midBoss.counterBlackout = 0.28;
  midBoss.spinAngle = 0;
  midBoss.tailWhipProgress = 0;
  midBoss.reflectedShotDone = false;
  midBoss.counterOriginX = slashX;
  midBoss.counterOriginY = slashY;

  if (typeof playDragonCounterSe === "function") {
    playDragonCounterSe();
  }
  triggerShake(0.22, 9);
  spawnSparks(slashX, slashY, 18, "#f43f5e");
  spawnSparks(slashX, slashY, 14, "#c084fc");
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
    const isGroundedState = (midBoss.state === "grounded_charge" || midBoss.state === "grounded_fire");
    const flapSpeed = midBoss.state === "dying"
      ? 14.0
      : (isGroundedState ? 2.4 : (midBoss.state === "counter_spin" ? 11.0 : 6.8));
    midBoss.wingPhase += dt * flapSpeed;

    if (midBoss.counterBlackout > 0) {
      midBoss.counterBlackout = Math.max(0, midBoss.counterBlackout - dt);
    }

    // 火炎ブレス粒子の更新
    for (const f of dragonFlames) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.size += 28 * dt;
      f.life -= dt;
      if (f.life <= 0 || f.x < -50 || f.x > GAME_WIDTH + 50 || f.y > floor.y + 10) {
        f.alive = false;
      }
    }
    dragonFlames = dragonFlames.filter((f) => f.alive);

    // 尻尾で跳ね返された高速追尾斬撃（プレイヤーが移動していても必ず当たる・視認可能な高速弾）
    for (const cs of dragonCounterSlashes) {
      if (!cs.alive) continue;
      const pcx = player.x + player.w / 2;
      const pcy = player.y + player.h / 2;
      const dx = pcx - cs.x;
      const dy = pcy - cs.y;
      const dist = Math.hypot(dx, dy);

      cs.speed = Math.min(860, cs.speed + 420 * dt);
      if (dist > 0) {
        cs.angle = Math.atan2(dy, dx);
        cs.x += (dx / dist) * cs.speed * dt;
        cs.y += (dy / dist) * cs.speed * dt;
      }

      // プレイヤーに到達したら確実にヒット
      if (dist <= 18) {
        cs.alive = false;
        player.hp = Math.max(0, player.hp - 1);
        player.hitTimer = HIT_TIME;
        combo = 0;
        triggerShake(0.26, 11);
        spawnHitEffect(pcx, pcy, "#f43f5e");
        spawnSparks(pcx, pcy, 20, "#c084fc");
      }
    }
    dragonCounterSlashes = dragonCounterSlashes.filter((cs) => cs.alive);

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
        if (Math.random() < 0.78) {
          const sx = midBoss.x + 20 + Math.random() * (midBoss.w - 40);
          const sy = midBoss.y + 20 + Math.random() * (midBoss.h - 40);
          spawnSparks(sx, sy, 4, Math.random() < 0.5 ? "#c084fc" : "#f43f5e");
          triggerShake(0.08, 6);
        }
      }

      if (t >= 1.35 && !midBoss.exploded) {
        midBoss.exploded = true;
        triggerShake(0.8, 18);
        spawnSparks(cx, cy, 80, "#e879f9");
        spawnSparks(cx, cy, 60, "#f43f5e");
        spawnSparks(cx, cy, 45, "#facc15");

        for (let i = 0; i < 48; i++) {
          const ang = (Math.PI * 2 * i) / 48 + (Math.random() - 0.5) * 0.25;
          const spd = 120 + Math.random() * 350;
          dragonExplosionParts.push({
            x: cx + (Math.random() - 0.5) * 40,
            y: cy + (Math.random() - 0.5) * 30,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 65,
            size: 8 + Math.random() * 14,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 12,
            color: i % 3 === 0 ? "#a855f7" : (i % 3 === 1 ? "#f43f5e" : "#fde047"),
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

    // 2. 画面上部へ飛来登場
    if (midBoss.state === "entering") {
      midBoss.x -= 165 * dt;
      midBoss.y = midBoss.skyBaseY + Math.sin(midBoss.wingPhase) * 10;
      if (midBoss.x <= midBoss.targetX) {
        midBoss.x = midBoss.targetX;
        midBoss.state = "fly_patrol";
        midBoss.stateTimer = 0;
        triggerShake(0.25, 6);
      }
      return;
    }

    // 3. 基本状態：画面の上の方で飛び回る
    if (midBoss.state === "fly_patrol") {
      midBoss.stateTimer += dt;
      midBoss.x += midBoss.vx * dt;
      midBoss.y = midBoss.skyBaseY + Math.sin(midBoss.wingPhase * 0.85) * 14;

      if (midBoss.x < 65) {
        midBoss.x = 65;
        midBoss.vx = Math.abs(midBoss.vx);
        midBoss.facing = 1;
      } else if (midBoss.x + midBoss.w > GAME_WIDTH - 65) {
        midBoss.x = GAME_WIDTH - 65 - midBoss.w;
midBoss.vx = -Math.abs(midBoss.vx);
midBoss.facing = -1;
}
// プレイヤーが通常斬撃を飛ばしてきたら即座にカウンター態勢へ
if (typeof bullets !== "undefined") {
const incoming = bullets.find((b) => b.alive && Math.hypot((b.x + b.w / 2) - (midBoss.x + midBoss.w / 2), (b.y + b.h / 2) - (midBoss.y + midBoss.h / 2)) < 175);
if (incoming) {
const sx = incoming.x + incoming.w / 2;
const sy = incoming.y + incoming.h / 2;
incoming.alive = false;
bullets = bullets.filter((b) => b.alive);
triggerDragonCounter(sx, sy);
return;
}
}
midBoss.attackCooldown -= dt;
if (midBoss.attackCooldown <= 0) {
// 火を噴く前に地面へ着地する動作へ移行
midBoss.state = "landing";
midBoss.stateTimer = 0;
midBoss.facing = (player.x + player.w / 2) < (midBoss.x + midBoss.w / 2) ? -1 : 1;
}
return;
}
// 4. 地面へ降下・着地
if (midBoss.state === "landing") {
const groundY = floor.y - midBoss.h + 6;
midBoss.y += 340 * dt;
midBoss.facing = (player.x + player.w / 2) < (midBoss.x + midBoss.w / 2) ? -1 : 1;
if (midBoss.y >= groundY) {
midBoss.y = groundY;
midBoss.state = "grounded_charge";
midBoss.stateTimer = 0;
triggerShake(0.32, 9);
spawnSparks(midBoss.x + midBoss.w / 2, floor.y - 4, 22, "#a855f7");
}
return;
}
// 5. 地面に着地した状態で火炎ブレスを溜める
if (midBoss.state === "grounded_charge") {
midBoss.stateTimer += dt;
midBoss.y = floor.y - midBoss.h + 6;
midBoss.facing = (player.x + player.w / 2) < (midBoss.x + midBoss.w / 2) ? -1 : 1;
const mouthX = midBoss.facing === -1 ? midBoss.x + 24 : midBoss.x + midBoss.w - 24;
const mouthY = midBoss.y + 42;
if (Math.random() < 0.7) {
spawnSparks(mouthX, mouthY, 2, "#f43f5e");
}
if (midBoss.stateTimer >= 0.55) {
midBoss.state = "grounded_fire";
midBoss.stateTimer = 0;
midBoss.breathAngle = midBoss.facing === -1 ? Math.PI - 0.08 : 0.08;
triggerShake(0.35, 7);
}
return;
}
// 6. 地面に着地した状態で火を噴く攻撃
if (midBoss.state === "grounded_fire") {
midBoss.stateTimer += dt;
midBoss.y = floor.y - midBoss.h + 6;
const mouthX = midBoss.facing === -1 ? midBoss.x + 20 : midBoss.x + midBoss.w - 20;
const mouthY = midBoss.y + 48;
for (let i = 0; i < 2; i++) {
const spread = (Math.random() - 0.5) * 0.22;
const baseDir = midBoss.facing === -1 ? Math.PI : 0;
const ang = baseDir + (midBoss.facing === -1 ? -0.06 : 0.06) + spread;
const spd = 350 + Math.random() * 90;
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
if (midBoss.stateTimer >= 1.15) {
midBoss.state = "takeoff";
midBoss.stateTimer = 0;
triggerShake(0.2, 6);
spawnSparks(midBoss.x + midBoss.w / 2, floor.y - 4, 16, "#c084fc");
}
return;
}
// 7. 再び画面上部へ飛び上がる
if (midBoss.state === "takeoff") {
midBoss.y -= 310 * dt;
if (midBoss.y <= midBoss.skyBaseY) {
midBoss.y = midBoss.skyBaseY;
midBoss.state = "fly_patrol";
midBoss.stateTimer = 0;
midBoss.attackCooldown = 2.2;
}
return;
}
// 8. カウンター回転＋尻尾で斬撃跳ね返し（必中高速斬撃発射）
if (midBoss.state === "counter_spin") {
midBoss.stateTimer += dt;
const prog = Math.min(1, midBoss.stateTimer / 0.34);
midBoss.spinAngle = prog * Math.PI * 2 * (midBoss.facing === -1 ? -1 : 1);
midBoss.tailWhipProgress = Math.sin(prog * Math.PI);
// 回転の頂点で尻尾から必中の高速斬撃を射出
if (prog >= 0.45 && !midBoss.reflectedShotDone) {
midBoss.reflectedShotDone = true;
const ox = midBoss.counterOriginX || (midBoss.x + midBoss.w / 2);
const oy = midBoss.counterOriginY || (midBoss.y + midBoss.h / 2);
const pcx = player.x + player.w / 2;
const pcy = player.y + player.h / 2;
const ang = Math.atan2(pcy - oy, pcx - ox);
dragonCounterSlashes.push({
x: ox,
y: oy,
angle: ang,
speed: 580,
alive: true
});
spawnSparks(ox, oy, 22, "#f43f5e");
triggerShake(0.22, 10);
}
if (midBoss.stateTimer >= 0.42) {
midBoss.spinAngle = 0;
midBoss.tailWhipProgress = 0;
midBoss.state = "takeoff";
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
triggerDragonCounter(cx, cy);
return;
}
midBoss.hp = Math.max(0, midBoss.hp - amount);
midBoss.hitTimer = 0.15;
const cx = hitPosX !== null
? hitPosX
: (midBoss.type === "mech" ? (midBoss.leftFootX + midBoss.rightFootX + midBoss.w) / 2 : midBoss.x + midBoss.w / 2);
const cy = Math.max(50, midBoss.y + midBoss.h / 2);
const sparkColor = midBoss.type === "dragon"
? "#e879f9"
: (midBoss.type === "mech" ? "#38bdf8" : "#a3e635");
spawnSparks(cx, cy, 12, sparkColor);
if (midBoss.hp <= 0) {
midBoss.state = "dying";
midBoss.dyingTimer = 0;
midBoss.crashed = false;
midBoss.exploded = false;
midBoss.counterBlackout = 0;
rootAttacks = Array.of();
mechDebris = Array.of();
dragonFlames = Array.of();
dragonCounterSlashes = Array.of();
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
// 深淵の紫竜の当たり判定（斬撃は無効＆カウンター跳ね返し発動）
// ==========================================
if (midBoss.type === "dragon") {
const bodyBox = {
x: midBoss.x + 24,
y: midBoss.y + 20,
w: midBoss.w - 48,
h: midBoss.h - 32
};
for (const b of bullets) {
if (!b.alive) continue;
if (aabb(b, bodyBox)) {
const bx = b.x + b.w / 2;
const by = b.y + b.h / 2;
b.alive = false;
triggerDragonCounter(bx, by);
}
}
bullets = bullets.filter((b) => b.alive);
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
for (const f of dragonFlames) {
if (!f.alive) continue;
const flameBox = {
x: f.x - f.size * 0.36,
y: f.y - f.size * 0.36,
w: f.size * 0.72,
h: f.size * 0.72
};
if (player.hitTimer <= 0 && aabb(player, flameBox)) {
f.alive = false;
player.hp -= 1;
player.hitTimer = HIT_TIME;
combo = 0;
spawnHitEffect(player.x + player.w / 2, player.y + player.h / 2, "#f43f5e");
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
// 高精細描画処理（深淵の紫竜：参考画像1準拠ディテール）
// ==========================================
function drawDragonWingDetailed(shoulderX, shoulderY, wingSpan, flapSin, isBackWing, isHit, state) {
ctx.save();
ctx.translate(shoulderX, shoulderY);
let baseRot = isBackWing ? 0.32 : -0.22;
if (state === "grounded_charge" || state === "grounded_fire") {
baseRot += 0.36;
} else if (state === "counter_spin") {
baseRot -= 0.3;
}
const flapAngle = flapSin * (isBackWing ? 0.38 : 0.54);
ctx.rotate(baseRot + flapAngle);
const scaleFactor = isBackWing ? 0.76 : 1.0;
ctx.scale(scaleFactor, scaleFactor);
// 極暗紫＋紅蓮エッジグラデーション翼膜
const memGrad = ctx.createLinearGradient(0, -25, wingSpan, 62);
if (isHit) {
memGrad.addColorStop(0, "#ffffff");
memGrad.addColorStop(1, "#f0abfc");
} else if (isBackWing) {
memGrad.addColorStop(0, "#0f0518");
memGrad.addColorStop(0.65, "#230c36");
memGrad.addColorStop(1, "#4c0519");
} else {
memGrad.addColorStop(0, "#160724");
memGrad.addColorStop(0.55, "#2d1047");
memGrad.addColorStop(0.88, "#581c5c");
memGrad.addColorStop(1, "#881337");
}
const bendY = flapSin * 26;
const tipX = wingSpan;
const tipY = -32 + bendY;
ctx.fillStyle = memGrad;
ctx.strokeStyle = isHit ? "#ffffff" : "#07020c";
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.quadraticCurveTo(wingSpan * 0.44, -38 + bendY * 0.4, tipX, tipY);
ctx.quadraticCurveTo(wingSpan * 0.84, 14 + bendY * 0.8, wingSpan * 0.72, 52 + bendY * 0.68);
ctx.quadraticCurveTo(wingSpan * 0.56, 36 + bendY * 0.52, wingSpan * 0.42, 62 + bendY * 0.48);
ctx.quadraticCurveTo(wingSpan * 0.25, 44 + bendY * 0.32, 6, 56);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 翼膜内の蒼白い稲妻状のエネルギー脈（参考画像1）
if (!isHit) {
ctx.strokeStyle = "rgba(192, 132, 252, 0.38)";
ctx.lineWidth = 1.1;
ctx.beginPath();
ctx.moveTo(wingSpan * 0.22, 8);
ctx.lineTo(wingSpan * 0.42, 18 + bendY * 0.3);
ctx.lineTo(wingSpan * 0.62, 12 + bendY * 0.5);
  ctx.moveTo(wingSpan * 0.35, 28 + bendY * 0.3);
  ctx.lineTo(wingSpan * 0.56, 36 + bendY * 0.5);
  ctx.stroke();

  // 翼下縁の灼熱オーラ縁取り
  ctx.strokeStyle = "rgba(244, 63, 94, 0.55)";
  ctx.lineWidth = 1.6;

ctx.beginPath();
ctx.moveTo(tipX, tipY);
ctx.quadraticCurveTo(wingSpan * 0.84, 14 + bendY * 0.8, wingSpan * 0.72, 52 + bendY * 0.68);
ctx.stroke();
}
// 主翼骨
ctx.strokeStyle = isHit ? "#fef08a" : "#0c0414";
ctx.lineWidth = 4.6;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.quadraticCurveTo(wingSpan * 0.44, -38 + bendY * 0.4, tipX, tipY);
ctx.stroke();
// 翼関節の紅蓮クリスタル爪
const jointX = wingSpan * 0.46;
const jointY = -21 + bendY * 0.4;
ctx.fillStyle = isHit ? "#ffffff" : "#e11d48";
ctx.strokeStyle = "#09030f";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(jointX - 3, jointY);
ctx.lineTo(jointX + 2, jointY - 15);
ctx.lineTo(jointX + 7, jointY + 2);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 指骨リブ
ctx.strokeStyle = isHit ? "#f5d0fe" : "#180829";
ctx.lineWidth = 2.1;
ctx.beginPath();
ctx.moveTo(jointX, jointY + 2);
ctx.lineTo(wingSpan * 0.72, 52 + bendY * 0.68);
ctx.moveTo(jointX, jointY + 2);
ctx.lineTo(wingSpan * 0.42, 62 + bendY * 0.48);
ctx.stroke();
ctx.restore();
}
function drawAbyssDragon() {
const isDying = midBoss.state === "dying";
const isHit = midBoss.hitTimer > 0;
const flapSin = Math.sin(midBoss.wingPhase);
const state = midBoss.state;
// 撃破爆発後の破片フェード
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
// 撃破直前の激しい振動と紫電膨張
if (isDying) {
const shakeX = Math.sin(midBoss.dyingTimer * 75) * 6;
const shakeY = Math.cos(midBoss.dyingTimer * 65) * 4;
const swell = 1 + (midBoss.dyingTimer / 1.35) * 0.14;
ctx.translate(cx + shakeX, cy + shakeY);
ctx.scale(swell, swell);
ctx.translate(-cx, -cy);
}
// カウンター回転アニメーション
if (state === "counter_spin") {
ctx.translate(cx, cy);
ctx.rotate(midBoss.spinAngle);
ctx.translate(-cx, -cy);
}
// 向き反転（デフォルトは左向き -1）
ctx.translate(cx, cy);
ctx.scale(midBoss.facing === 1 ? -1 : 1, 1);
ctx.translate(-cx, -cy);
const x = midBoss.x;
const y = midBoss.y;
const bodyDark = isHit ? "#ffffff" : "#11051c";
const bodyMid = isHit ? "#f5d0fe" : "#220b38";
const scaleLight = isHit ? "#fde047" : "#3b175c";
const bellySteel = isHit ? "#fef08a" : "#4c4359";
const crimsonGlow = isHit ? "#ffffff" : "#e11d48";
const crimsonBright = isHit ? "#ffffff" : "#fb7185";
const cyanGem = isHit ? "#ffffff" : "#22d3ee";
// 1. 奥側の翼
drawDragonWingDetailed(x + 92, y + 48, 116, flapSin, true, isHit, state);
// 2. 鉄鎖と長い尻尾（カウンター回転時は巨大な紫紅の尾撃アークを描く）
ctx.save();
const tailBaseX = x + 122;
const tailBaseY = y + 90;
const wave = Math.sin(midBoss.wingPhase * 0.85) * 14;
const whipExtend = midBoss.tailWhipProgress * 120;
const tailTipX = state === "counter_spin" ? (x - 45 - whipExtend) : (x + 165 + wave * 0.5);
const tailTipY = state === "counter_spin" ? (y + 52) : (y + 34 + wave);
const cp1X = state === "counter_spin" ? (x + 60) : (x + 162);
const cp1Y = state === "counter_spin" ? (y + 142) : (y + 132 + wave * 0.6);
ctx.strokeStyle = "#07020c";
ctx.lineWidth = 15;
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
// 尾の紅蓮クラックライン
ctx.strokeStyle = crimsonGlow;
ctx.lineWidth = 2.2;
ctx.beginPath();
ctx.moveTo(tailBaseX + 3, tailBaseY + 3);
ctx.quadraticCurveTo(cp1X, cp1Y + 4, tailTipX, tailTipY + 1);
ctx.stroke();
// カウンター時の尾撃斬閃エフェクト
if (state === "counter_spin" && midBoss.tailWhipProgress > 0.1) {
ctx.strokeStyle = "rgba(244, 63, 94, 0.85)";
ctx.lineWidth = 5;
ctx.beginPath();
ctx.arc(x + 65, y + 72, 95, Math.PI * 0.65, Math.PI * 1.45);
ctx.stroke();
}
// 尾先の紅蓮ブレード
const tailDirAngle = Math.atan2(tailTipY - cp1Y, tailTipX - cp1X);
ctx.save();
ctx.translate(tailTipX, tailTipY);
ctx.rotate(tailDirAngle);
ctx.fillStyle = crimsonGlow;
ctx.strokeStyle = "#09030f";
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.moveTo(20, 0);
ctx.lineTo(-8, -9);
ctx.lineTo(-3, 0);
ctx.lineTo(-8, 9);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.restore();
ctx.restore();
// 3. 胴体・胸部蛇腹・紅蓮の炎脈クラック（参考画像1）
const bodyGrad = ctx.createLinearGradient(x + 32, y + 26, x + 130, y + 110);
bodyGrad.addColorStop(0, bodyMid);
bodyGrad.addColorStop(1, bodyDark);
ctx.fillStyle = bodyGrad;
ctx.strokeStyle = "#06020b";
ctx.lineWidth = 2.2;
ctx.beginPath();
ctx.moveTo(x + 42, y + 36);
ctx.quadraticCurveTo(x + 78, y + 32, x + 120, y + 74);
ctx.quadraticCurveTo(x + 132, y + 96, x + 106, y + 106);
ctx.quadraticCurveTo(x + 68, y + 108, x + 46, y + 78);
ctx.quadraticCurveTo(x + 32, y + 58, x + 42, y + 36);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 胸部の重厚な蛇腹装甲（画像1のグレー紫腹甲）
ctx.fillStyle = bellySteel;
ctx.beginPath();
ctx.moveTo(x + 42, y + 48);
ctx.quadraticCurveTo(x + 56, y + 86, x + 96, y + 98);
ctx.quadraticCurveTo(x + 74, y + 105, x + 48, y + 82);
ctx.quadraticCurveTo(x + 35, y + 65, x + 42, y + 48);
ctx.closePath();
ctx.fill();
// 蛇腹の節ライン
ctx.strokeStyle = "#180a26";
ctx.lineWidth = 1.2;
for (let s = 0; s < 5; s++) {
const sy = y + 58 + s * 7.5;
const sx = x + 42 + s * 4.5;
ctx.beginPath();
ctx.moveTo(sx, sy);
ctx.quadraticCurveTo(sx + 10, sy + 4, sx + 22, sy + 1);
ctx.stroke();
}
// 胸〜脇腹に走る深紅の炎脈クラック＆発光（参考画像1の最大の特徴）
if (!isHit) {
ctx.save();
ctx.shadowColor = "#f43f5e";
ctx.shadowBlur = 8;
ctx.strokeStyle = crimsonBright;
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.moveTo(x + 48, y + 52);
ctx.lineTo(x + 56, y + 66);
ctx.lineTo(x + 52, y + 76);
ctx.lineTo(x + 68, y + 88);
ctx.lineTo(x + 86, y + 94);
ctx.moveTo(x + 56, y + 66);
ctx.lineTo(x + 68, y + 68);
ctx.lineTo(x + 78, y + 80);
ctx.stroke();
ctx.restore();
}
// 首元の封魔鎖と蒼い宝玉ペンダント（参考画像1）
ctx.strokeStyle = "#1e293b";
ctx.lineWidth = 2.4;
ctx.beginPath();
ctx.moveTo(x + 38, y + 42);
ctx.quadraticCurveTo(x + 48, y + 52, x + 56, y + 44);
ctx.stroke();
ctx.fillStyle = cyanGem;
ctx.strokeStyle = "#0f172a";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.arc(x + 45, y + 50, 4.2, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
// 肩の紅蓮結晶スパイク群（参考画像1）
ctx.fillStyle = crimsonGlow;
ctx.strokeStyle = "#09030f";
ctx.lineWidth = 1.2;
const shoulderSpikes = [
{ sx: x + 64, sy: y + 56, ang: -0.95, len: 18 },
{ sx: x + 70, sy: y + 54, ang: -0.55, len: 21 },
{ sx: x + 76, sy: y + 57, ang: -0.15, len: 17 }
];
for (const sp of shoulderSpikes) {
ctx.save();
ctx.translate(sp.sx, sp.sy);
ctx.rotate(sp.ang);
ctx.beginPath();
ctx.moveTo(0, -sp.len);
ctx.lineTo(4.5, 2);
ctx.lineTo(-4.5, 2);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.restore();
}
// 背中の紅紫スパイン
ctx.fillStyle = crimsonGlow;
const spinePositions = [
{ sx: x + 66, sy: y + 40, ang: -0.9 },
{ sx: x + 80, sy: y + 46, ang: -0.75 },
{ sx: x + 94, sy: y + 54, ang: -0.6 },
{ sx: x + 106, sy: y + 64, ang: -0.45 }
];
for (const sp of spinePositions) {
ctx.save();
ctx.translate(sp.sx, sp.sy);
ctx.rotate(sp.ang);
ctx.beginPath();
ctx.moveTo(0, -11);
ctx.lineTo(5, 2);
ctx.lineTo(-4, 2);
ctx.closePath();
ctx.fill();
ctx.restore();
}
// 4. 鋭い紅蓮鉤爪を持つ前脚・後脚
const isGrounded = (state === "grounded_charge" || state === "grounded_fire");
const legOffset = isGrounded ? 10 : Math.sin(midBoss.wingPhase) * 4;
// 前腕と3本の紅蓮鉤爪（参考画像1）
ctx.fillStyle = scaleLight;
ctx.strokeStyle = "#07020d";
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.moveTo(x + 56, y + 70);
ctx.lineTo(x + 36, y + 86 + legOffset * 0.5);
ctx.lineTo(x + 42, y + 95 + legOffset * 0.5);
ctx.lineTo(x + 66, y + 78);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 3本の赤い鉤爪
ctx.fillStyle = crimsonGlow;
for (let c = 0; c < 3; c++) {
const cxClaw = x + 36 - c * 3;
const cyClaw = y + 87 + c * 4 + legOffset * 0.5;
ctx.beginPath();
ctx.moveTo(cxClaw, cyClaw);
ctx.lineTo(cxClaw - 11, cyClaw + 4);
ctx.lineTo(cxClaw - 2, cyClaw + 6);
ctx.closePath();
ctx.fill();
}
// 後脚
ctx.fillStyle = bodyDark;
ctx.beginPath();
ctx.moveTo(x + 98, y + 90);
ctx.lineTo(x + 86, y + 120 - legOffset * 0.3);
ctx.lineTo(x + 68, y + 128 - legOffset * 0.3);
ctx.lineTo(x + 82, y + 132 - legOffset * 0.3);
ctx.lineTo(x + 110, y + 100);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 5. 頭部・4本の紅蓮角・咆哮する顎・蒼い瞳（参考画像1）
ctx.save();
const headX = x + 36;
const headY = y + 36;
const headTilt = (state === "grounded_charge" || state === "grounded_fire") ? -0.12 : 0.04;
ctx.translate(headX, headY);
ctx.rotate(headTilt);
// 4本の紅蓮＋黒鋼の角
ctx.fillStyle = crimsonGlow;
ctx.strokeStyle = "#07020d";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(2, -7);
ctx.lineTo(28, -26);
ctx.lineTo(12, -5);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.beginPath();
ctx.moveTo(7, -3);
ctx.lineTo(26, -15);
ctx.lineTo(13, 1);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 額の角
ctx.beginPath();
ctx.moveTo(-10, -6);
ctx.lineTo(-2, -20);
ctx.lineTo(-4, -5);
ctx.closePath();
ctx.fill();
// 上顎・鋭い鼻先
ctx.fillStyle = bodyMid;
ctx.strokeStyle = "#07020d";
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.moveTo(10, -8);
ctx.lineTo(-24, -4);
ctx.lineTo(-28, 4);
ctx.lineTo(8, 6);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 鋭い牙（上顎）
ctx.fillStyle = "#f8fafc";
for (let tx = -22; tx <= -6; tx += 5) {
ctx.beginPath();
ctx.moveTo(tx, 4);
ctx.lineTo(tx + 2, 9);
ctx.lineTo(tx + 4, 4);
ctx.closePath();
ctx.fill();
}
// 下顎（火を噴くときは大きく開く）
const jawOpen = (state === "grounded_fire") ? 0.54 : (state === "grounded_charge" ? 0.36 : 0.16);
ctx.save();
ctx.translate(4, 5);
ctx.rotate(-jawOpen);
ctx.fillStyle = bodyDark;
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(-25, 2);
ctx.lineTo(-21, 9);
ctx.lineTo(4, 7);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 紅蓮の頬ヒレ
ctx.fillStyle = crimsonGlow;
ctx.beginPath();
ctx.moveTo(0, 4);
ctx.lineTo(10, 13);
ctx.lineTo(4, 3);
ctx.closePath();
ctx.fill();
ctx.restore();
// 口腔内の灼熱炎球（参考画像1の口元の火球）
if (state === "grounded_charge" || state === "grounded_fire") {
ctx.fillStyle = state === "grounded_fire" ? "#fef08a" : "#fb7185";
ctx.beginPath();
ctx.arc(-16, 6, state === "grounded_fire" ? 9 : 6, 0, Math.PI * 2);
ctx.fill();
}
// 蒼白く光る鋭い龍眼（参考画像1）
ctx.fillStyle = cyanGem;
ctx.beginPath();
ctx.moveTo(-8, -3);
ctx.lineTo(-15, -1);
ctx.lineTo(-8, 1);
ctx.closePath();
ctx.fill();
ctx.restore();
// 6. 手前側の巨大翼
drawDragonWingDetailed(x + 78, y + 54, 134, flapSin, false, isHit, state);
// 撃破直前の紫紅雷光亀裂
if (isDying) {
ctx.strokeStyle = "#f43f5e";
ctx.lineWidth = 2.8;
ctx.beginPath();
ctx.moveTo(x + 55, y + 40);
ctx.lineTo(x + 88, y + 68);
ctx.lineTo(x + 72, y + 98);
ctx.moveTo(x + 98, y + 48);
ctx.lineTo(x + 68, y + 74);
ctx.stroke();
}
ctx.restore();
// 7. 地上火炎ブレス粒子の描画
for (const f of dragonFlames) {
const ratio = Math.max(0, f.life / f.maxLife);
ctx.save();
const grad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.size);
grad.addColorStop(0.0, "rgba(255, 255, 224, " + (0.95 * ratio) + ")");
grad.addColorStop(0.35, "rgba(244, 63, 94, " + (0.85 * ratio) + ")");
grad.addColorStop(0.75, "rgba(190, 18, 60, " + (0.55 * ratio) + ")");
grad.addColorStop(1.0, "rgba(76, 5, 25, 0)");
ctx.fillStyle = grad;
ctx.beginPath();
ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}
// 8. 尻尾で跳ね返された必中高速斬撃の描画（視認性の高い紅蓮・紫電の三日月斬撃）
for (const cs of dragonCounterSlashes) {
ctx.save();
ctx.translate(cs.x, cs.y);
ctx.rotate(cs.angle);
// 外側の紅蓮オーラ
ctx.fillStyle = "rgba(244, 63, 94, 0.45)";
ctx.beginPath();
ctx.moveTo(16, 0);
ctx.quadraticCurveTo(4, -22, -16, -24);
ctx.quadraticCurveTo(-2, 0, -16, 24);
ctx.quadraticCurveTo(4, 22, 16, 0);
ctx.closePath();
ctx.fill();
// 本体の紫紅斬撃刃
ctx.fillStyle = "#e11d48";
ctx.beginPath();
ctx.moveTo(13, 0);
ctx.quadraticCurveTo(2, -17, -12, -19);
ctx.quadraticCurveTo(0, 0, -12, 19);
ctx.quadraticCurveTo(2, 17, 13, 0);
ctx.closePath();
ctx.fill();
// 中心の白銀ハイライト刃
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 2.2;
ctx.beginPath();
ctx.moveTo(-9, -15);
ctx.quadraticCurveTo(5, 0, -9, 15);
ctx.stroke();
ctx.restore();
}
// 9. カウンター発動時の一瞬暗転演出
if (midBoss.counterBlackout > 0) {
const darkAlpha = Math.min(0.78, (midBoss.counterBlackout / 0.28) * 0.78);
ctx.save();
ctx.fillStyle = "rgba(5, 2, 12, " + darkAlpha + ")";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
// 閃光スラッシュライン
if (midBoss.counterOriginX !== undefined) {
ctx.strokeStyle = "rgba(255, 255, 255, " + (darkAlpha * 1.1) + ")";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.moveTo(midBoss.counterOriginX - 45, midBoss.counterOriginY + 35);
ctx.lineTo(midBoss.counterOriginX + 45, midBoss.counterOriginY - 35);
ctx.stroke();
}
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
// STAGE 3：深淵の紫竜
if (midBoss.type === "dragon") {
drawAbyssDragon();
if (midBoss.state !== "dying") {
const barW = 260;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#1e1b2e";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = "#be123c";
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
// STAGE 2：泥濘の鋼鉄巨兵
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
// STAGE 1：呪われた大樹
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
}