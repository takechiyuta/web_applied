// 創造神ボス：18秒の降臨ムービー（6枚の多層羽翼で目を隠して降下 → 翼をバサッと広げ咆哮＆画面揺れ）

const BOSS_MAX_HP = 35;
const BOSS_HIT_TIME = 0.15;
const ORB_COUNT = 24;
const SPEAR_SPEED = 480;

let boss = null;
let bossBullets = [];
let bossOrbs = [];
let roarWaves = [];

function resetBoss() {
  boss = null;
  bossBullets = [];
  bossOrbs = [];
  roarWaves = [];
}

function spawnBoss() {
  boss = {
    x: GAME_WIDTH / 2 - 40,
    y: -140,
    targetY: 95,
    w: 80,
    h: 80,
    vx: 195,
    hp: BOSS_MAX_HP,
    maxHp: BOSS_MAX_HP,
    hitTimer: 0,
    wingTime: 0,
    wingOpenRatio: 0,
    state: "entering", // "entering" | "battle" | "dying"
    enterTimer: 0,
    roared: false,
    dyingTimer: 0,
    whiteAlpha: 0,
    exploded: false,
    attackTimer: 1.0,
    volleyCount: 0,
    volleyInterval: 0,
    alive: true
  };
  bossBullets = [];
  roarWaves = [];

  bossOrbs = [];
  for (let i = 0; i < ORB_COUNT; i++) {
    bossOrbs.push({
      angle: (Math.PI * 2 * i) / ORB_COUNT,
      radiusX: 78 + (i % 3) * 18,
      radiusY: 46 + (i % 2) * 15,
      speed: 2.5 + (i % 3) * 0.4,
      size: 4 + (i % 3) * 1.5,
      cooldown: 0
    });
  }
}

function updateBoss(dt) {
  if (!boss || !boss.alive) {
    return;
  }

  const wingSpeed = boss.state === "dying" ? 18.0 : 5.2;
  boss.wingTime += dt * wingSpeed;

  if (boss.hitTimer > 0) {
    boss.hitTimer = Math.max(0, boss.hitTimer - dt);
  }

  for (const orb of bossOrbs) {
    orb.angle += orb.speed * dt;
    if (orb.cooldown > 0) {
      orb.cooldown = Math.max(0, orb.cooldown - dt);
    }
  }

  for (const rw of roarWaves) {
    rw.radius += 580 * dt;
    rw.alpha -= 1.15 * dt;
    if (rw.alpha <= 0) {
      rw.alive = false;
    }
  }
  roarWaves = roarWaves.filter((rw) => rw.alive);

  // ==========================================
  // 1. 18秒間の降臨ムービー演出
  // ==========================================
  if (boss.state === "entering") {
    boss.enterTimer += dt;
    const t = boss.enterTimer;

    if (t < 11.0) {
      const progress = t / 11.0;
      const ease = 1 - Math.pow(1 - progress, 2);
      boss.y = -140 + (boss.targetY - (-140)) * ease;
      boss.wingOpenRatio = 0;

      if (Math.random() < 0.45 && typeof spawnSparks === "function") {
        const bcx = boss.x + boss.w / 2 + (Math.random() - 0.5) * 120;
        const bcy = boss.y + boss.h / 2 + (Math.random() - 0.5) * 90;
        spawnSparks(bcx, bcy, 2, "#fef08a");
      }
    } else if (t < 15.5) {
      boss.y = boss.targetY + Math.sin(t * 25) * 1.5;
      boss.wingOpenRatio = 0.04 + Math.sin(t * 18) * 0.02;

      if (Math.random() < 0.7 && typeof spawnSparks === "function") {
        const bcx = boss.x + boss.w / 2 + (Math.random() - 0.5) * 160;
        const bcy = boss.y + boss.h / 2 + (Math.random() - 0.5) * 120;
        spawnSparks(bcx, bcy, 3, "#ffffff");
      }
    } else {
      boss.wingOpenRatio = Math.min(1, (t - 15.5) / 0.25);
      boss.y = boss.targetY;

      if (!boss.roared) {
        boss.roared = true;
        const bcx = boss.x + boss.w / 2;
        const bcy = boss.y + boss.h / 2;
        if (typeof triggerShake === "function") {
          triggerShake(1.6, 15);
        }
        if (typeof spawnSparks === "function") {
          spawnSparks(bcx, bcy, 55, "#ffffff");
          spawnSparks(bcx, bcy, 40, "#facc15");
        }
        roarWaves.push({ x: bcx, y: bcy, radius: 20, alpha: 1.0, alive: true });
      }

      if (t < 17.2 && Math.floor(t * 10) !== Math.floor((t - dt) * 10)) {
        const bcx = boss.x + boss.w / 2;
        const bcy = boss.y + boss.h / 2;
        roarWaves.push({ x: bcx, y: bcy, radius: 25, alpha: 0.85, alive: true });
      }
    }

    if (t >= 18.0) {
      boss.y = boss.targetY;
      boss.wingOpenRatio = 1;
      boss.state = "battle";
    }
    return;
  }

  // ==========================================
  // 3. 撃破演出フェーズ
  // ==========================================
  if (boss.state === "dying") {
    boss.dyingTimer += dt;
    const t = boss.dyingTimer;

    const centerX = GAME_WIDTH / 2 - boss.w / 2;
    boss.x += (centerX - boss.x) * 4 * dt;
    if (t < 2.2) {
      boss.y -= 14 * dt;
    }

    if (typeof triggerShake === "function") {
      triggerShake(0.1, t < 2.2 ? 5 : 14);
    }

    if (Math.random() < 0.85 && typeof spawnSparks === "function") {
      const bcx = boss.x + boss.w / 2 + (Math.random() - 0.5) * 90;
      const bcy = boss.y + boss.h / 2 + (Math.random() - 0.5) * 70;
      spawnSparks(bcx, bcy, 4, "#ffffff");
    }

    if (t >= 2.2 && !boss.exploded) {
      boss.exploded = true;
      const bcx = boss.x + boss.w / 2;
      const bcy = boss.y + boss.h / 2;
      if (typeof spawnSparks === "function") {
        spawnSparks(bcx, bcy, 90, "#ffffff");
        spawnSparks(bcx, bcy, 60, "#fef08a");
      }
      if (typeof triggerShake === "function") {
        triggerShake(0.9, 18);
      }
    }

    if (t >= 2.0) {
      boss.whiteAlpha = Math.min(1, (t - 2.0) / 0.85);
    }

    if (t >= 3.1) {
      boss.alive = false;
      bossOrbs = [];
      score += 10;
    }
    return;
  }

  // ==========================================
  // 2. 戦闘フェーズ
  // ==========================================
  boss.wingOpenRatio = 1;
  boss.x += boss.vx * dt;
  boss.y = boss.targetY + Math.sin(boss.wingTime) * 16;
  if (boss.x < 90) {
    boss.x = 90;
    boss.vx = Math.abs(boss.vx);
  }
  if (boss.x + boss.w > GAME_WIDTH - 90) {
    boss.x = GAME_WIDTH - 90 - boss.w;
    boss.vx = -Math.abs(boss.vx);
  }

  boss.attackTimer -= dt;
  if (boss.attackTimer <= 0 && boss.volleyCount <= 0) {
    boss.volleyCount = 16;
    boss.volleyInterval = 0;
    boss.attackTimer = 2.0;
  }

  if (boss.volleyCount > 0) {
    boss.volleyInterval -= dt;
    if (boss.volleyInterval <= 0) {
      launchLightSpear();
      boss.volleyCount -= 1;
      boss.volleyInterval = 0.06;
    }
  }

  for (const bb of bossBullets) {
    if (bb.chargeTimer > 0) {
      bb.chargeTimer -= dt;
      const pcx = player.x + player.w / 2;
      const pcy = player.y + player.h / 2;
      bb.angle = Math.atan2(pcy - bb.y, pcx - bb.x) + bb.spread;
      bb.vx = Math.cos(bb.angle) * SPEAR_SPEED;
      bb.vy = Math.sin(bb.angle) * SPEAR_SPEED;
    } else {
      bb.x += bb.vx * dt;
      bb.y += bb.vy * dt;
    }

    if (bb.x < -50 || bb.x > GAME_WIDTH + 50 || bb.y < -50 || bb.y > GAME_HEIGHT + 50) {
      bb.alive = false;
    }
  }
  bossBullets = bossBullets.filter((bb) => bb.alive);
}

function launchLightSpear() {
  if (!boss || bossOrbs.length === 0) {
    return;
  }
  const bcx = boss.x + boss.w / 2;
  const bcy = boss.y + boss.h / 2;

  const readyOrbs = bossOrbs.filter((o) => o.cooldown <= 0);
  const orb = readyOrbs.length > 0
    ? readyOrbs[Math.floor(Math.random() * readyOrbs.length)]
    : bossOrbs[Math.floor(Math.random() * bossOrbs.length)];

  orb.cooldown = 0.8;

  const sx = bcx + Math.cos(orb.angle) * orb.radiusX;
  const sy = bcy + Math.sin(orb.angle) * orb.radiusY;
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
  const spread = (Math.random() - 0.5) * 0.28;
  const angle = Math.atan2(pcy - sy, pcx - sx) + spread;

  if (typeof spawnSparks === "function") {
    spawnSparks(sx, sy, 4, "#ffffff");
  }

  bossBullets.push({
    x: sx,
    y: sy,
    w: 10,
    h: 10,
    angle: angle,
    spread: spread,
    vx: Math.cos(angle) * SPEAR_SPEED,
    vy: Math.sin(angle) * SPEAR_SPEED,
    chargeTimer: 0.14,
    alive: true
  });
}

function damageBoss(amount = 1) {
  if (!boss || !boss.alive || boss.state !== "battle") {
    return;
  }
  boss.hp = Math.max(0, boss.hp - amount);
  boss.hitTimer = BOSS_HIT_TIME;
  const cx = boss.x + boss.w / 2;
  const cy = boss.y + boss.h / 2;
  if (typeof spawnSparks === "function") {
    spawnSparks(cx, cy, 8, "#facc15");
  }

  if (boss.hp <= 0) {
    boss.state = "dying";
    boss.dyingTimer = 0;
    boss.whiteAlpha = 0;
    boss.exploded = false;
    bossBullets = [];
    combo += 1;
    if (typeof spawnHitEffect === "function") {
      spawnHitEffect(cx, cy, "#ffffff");
    }
  }
}

function collideWithBoss(prevBottom) {
  if (!boss || !boss.alive || boss.state !== "battle") {
    return;
  }

  for (const b of bullets) {
    if (b.alive && aabb(b, boss)) {
      b.alive = false;
      damageBoss(1);
    }
  }
  bullets = bullets.filter((b) => b.alive);

  if (aabb(player, boss)) {
    const isStomping = player.vy > 0 && prevBottom <= boss.y + 20;
    if (isStomping) {
      damageBoss(2);
      player.vy = -JUMP_SPEED * 0.75;
    } else if (player.hitTimer <= 0) {
      player.hp -= 1;
      player.hitTimer = HIT_TIME;
      combo = 0;
    }
  }

  for (const bb of bossBullets) {
    if (!bb.alive || bb.chargeTimer > 0) {
      continue;
    }
    const hitbox = { x: bb.x - 5, y: bb.y - 5, w: 10, h: 10 };
    if (player.hitTimer <= 0 && aabb(player, hitbox)) {
      bb.alive = false;
      player.hp -= 1;
      player.hitTimer = HIT_TIME;
      combo = 0;
    }
  }
  bossBullets = bossBullets.filter((bb) => bb.alive);
}

// ==========================================
// 緻密なセラフの6枚翼描画（初列風切羽・雨覆羽・金縁・羽軸の細部描写）
// ==========================================
function drawSeraphWing(cx, cy, dir, baseAngle, flap, length, curve, isHit, openRatio) {
  ctx.save();
  const offsetX = dir * (4 + 22 * openRatio);
  ctx.translate(cx + offsetX, cy);
  ctx.scale(dir, 1);

  const foldedAngle = 2.95 + baseAngle * 0.18;
  const currentAngle = foldedAngle + (baseAngle - foldedAngle) * openRatio + flap * openRatio;
  ctx.rotate(currentAngle);

  const ink = isHit ? "#eab308" : "#1e293b";
  const fillLight = isHit ? "#ffffff" : "#f8fafc";
  const fillMid = isHit ? "#fef08a" : "#cbd5e1";
  const fillDark = isHit ? "#fde047" : "#64748b";
  const goldTrim = isHit ? "#ffffff" : "#eab308";

  const effectiveLen = length * (0.68 + 0.32 * openRatio);
  const featherCount = 16;

  // 1. 長い初列・次列風切羽（1枚ずつ羽軸・陰影・切れ込みを描画）
  for (let i = featherCount - 1; i >= 0; i--) {
    const t = i / (featherCount - 1);
    const fLen = effectiveLen * (0.46 + 0.54 * Math.sin(t * Math.PI * 0.78 + 0.22));
const spreadFactor = 0.25 + 0.75 * openRatio;
const fAngle = (-0.36 + t * 0.88 + curve * t * 0.35) * spreadFactor;
const rootX = t * 30 * openRatio;
const rootY = t * 15 * curve * openRatio;
ctx.save();
ctx.translate(rootX, rootY);
ctx.rotate(fAngle);
// 羽弁の外形
ctx.fillStyle = fillLight;
ctx.strokeStyle = ink;
ctx.lineWidth = 1.05;
ctx.beginPath();
ctx.moveTo(0, -3.6);
ctx.quadraticCurveTo(fLen * 0.58, -4.8, fLen, 0);
ctx.quadraticCurveTo(fLen * 0.58, 4.8, 0, 3.6);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 羽の下半分の影（立体感）
ctx.fillStyle = fillDark;
ctx.beginPath();
ctx.moveTo(3, 0.4);
ctx.quadraticCurveTo(fLen * 0.55, 3.8, fLen - 3, 0.4);
ctx.lineTo(3, 0.4);
ctx.fill();
// 羽先の黄金の縁取り（神々しい装飾）
if (i % 3 === 0) {
ctx.strokeStyle = goldTrim;
ctx.lineWidth = 0.9;
ctx.beginPath();
ctx.moveTo(fLen * 0.72, -1.8);
ctx.lineTo(fLen - 1, 0);
ctx.lineTo(fLen * 0.72, 1.8);
ctx.stroke();
}
// 中央の羽軸（シャフト）
ctx.strokeStyle = ink;
ctx.lineWidth = 0.65;
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(fLen - 2, 0);
ctx.stroke();
ctx.restore();
}
// 2. 翼の付け根を覆う3層の雨覆羽（うろこ状の重なり）
for (let layer = 2; layer >= 0; layer--) {
const count = 8 - layer;
const rDist = (13 + layer * 13) * (0.7 + 0.3 * openRatio);
for (let j = 0; j < count; j++) {
const jt = j / Math.max(1, count - 1);
const spreadFactor = 0.25 + 0.75 * openRatio;
const a = (-0.32 + jt * 0.82 + curve * 0.16) * spreadFactor;
ctx.save();
ctx.rotate(a);
ctx.fillStyle = layer === 0 ? fillLight : (layer === 1 ? fillMid : fillDark);
ctx.strokeStyle = ink;
ctx.lineWidth = 0.95;
ctx.beginPath();
ctx.ellipse(rDist, 0, 11.5, 4.6, 0, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
// 羽軸のディテール
ctx.beginPath();
ctx.moveTo(rDist - 5, -1.5);
ctx.lineTo(rDist + 6, 0);
ctx.stroke();
ctx.restore();
}
}
ctx.restore();
}
function drawBossOrbs(cx, cy, behind) {
if (boss.state === "entering" && boss.wingOpenRatio < 0.5) {
return;
}
for (const orb of bossOrbs) {
if (orb.cooldown > 0) {
continue;
}
const sinVal = Math.sin(orb.angle);
if (behind && sinVal >= 0) continue;
if (!behind && sinVal < 0) continue;
const ox = cx + Math.cos(orb.angle) * orb.radiusX;
const oy = cy + sinVal * orb.radiusY;
ctx.save();
const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, orb.size * 3.2);
grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
grad.addColorStop(0.4, "rgba(254, 240, 138, 0.65)");
grad.addColorStop(1, "rgba(234, 179, 8, 0)");
ctx.fillStyle = grad;
ctx.beginPath();
ctx.arc(ox, oy, orb.size * 3.2, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(ox - orb.size * 2, oy);
ctx.lineTo(ox + orb.size * 2, oy);
ctx.moveTo(ox, oy - orb.size * 2);
ctx.lineTo(ox, oy + orb.size * 2);
ctx.stroke();
ctx.restore();
}
}
function drawLightSpears() {
for (const bb of bossBullets) {
ctx.save();
ctx.translate(bb.x, bb.y);
ctx.rotate(bb.angle);
const scale = bb.chargeTimer > 0 ? 1.25 : 1.0;
ctx.scale(scale, scale);
const trailGrad = ctx.createLinearGradient(-42, 0, 18, 0);
trailGrad.addColorStop(0, "rgba(254, 240, 138, 0)");
trailGrad.addColorStop(0.6, "rgba(250, 204, 21, 0.6)");
trailGrad.addColorStop(1, "rgba(255, 255, 255, 0.95)");
ctx.fillStyle = trailGrad;
ctx.beginPath();
ctx.moveTo(-42, 0);
ctx.lineTo(8, -5);
ctx.lineTo(22, 0);
ctx.lineTo(8, 5);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#ffffff";
ctx.strokeStyle = "#eab308";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(24, 0);
ctx.lineTo(6, -4.5);
ctx.lineTo(10, 0);
ctx.lineTo(-26, 0);
ctx.lineTo(10, 0);
ctx.lineTo(6, 4.5);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(6, -7);
ctx.lineTo(6, 7);
ctx.stroke();
ctx.restore();
}
}
function drawBoss() {
if (!boss || !boss.alive) {
return;
}
const isEntering = boss.state === "entering";
const isDying = boss.state === "dying";
const openRatio = boss.wingOpenRatio !== undefined ? boss.wingOpenRatio : 1;
let shiverX = 0;
let shiverY = 0;
if (isDying) {
shiverX = Math.sin(boss.dyingTimer * 85) * 6;
shiverY = Math.cos(boss.dyingTimer * 70) * 2;
} else if (isEntering && boss.enterTimer >= 11.0 && boss.enterTimer < 15.5) {
shiverX = Math.sin(boss.enterTimer * 65) * 2.5;
}
const cx = boss.x + boss.w / 2 + shiverX;
const cy = boss.y + boss.h / 2 + shiverY;
const isHit = boss.hitTimer > 0 || (isDying && Math.floor(boss.dyingTimer * 20) % 2 === 0);
const t = boss.wingTime;
// 降臨ムービー中の天からの光の柱
if (isEntering) {
ctx.save();
const beamAlpha = boss.enterTimer < 15.5 ? 0.85 : Math.max(0, 1 - (boss.enterTimer - 15.5) / 1.5);
const beamGrad = ctx.createLinearGradient(cx, 0, cx, floor.y);
beamGrad.addColorStop(0, "rgba(255, 255, 255, " + beamAlpha + ")");
beamGrad.addColorStop(0.7, "rgba(254, 240, 138, " + (0.45 * beamAlpha) + ")");
beamGrad.addColorStop(1, "rgba(254, 240, 138, 0.0)");
ctx.fillStyle = beamGrad;
ctx.fillRect(cx - 55, 0, 110, floor.y);
ctx.restore();
}
// 撃破演出中の光線
if (isDying) {
ctx.save();
const rayCount = 12;
const maxLen = 60 + boss.dyingTimer * 180;
for (let i = 0; i < rayCount; i++) {
const ang = (Math.PI * 2 * i) / rayCount + boss.dyingTimer * 1.4;
ctx.strokeStyle = i % 2 === 0 ? "rgba(255, 255, 255, 0.9)" : "rgba(254, 240, 138, 0.8)";
ctx.lineWidth = 4 + boss.dyingTimer * 4;
ctx.beginPath();
ctx.moveTo(cx, cy);
ctx.lineTo(cx + Math.cos(ang) * maxLen, cy + Math.sin(ang) * maxLen);
ctx.stroke();
}
ctx.restore();
}
drawBossOrbs(cx, cy, true);
// ==========================================
// 1. 回転する黄金の神聖幾何学リング（背面装飾）
// ==========================================
if (openRatio > 0.2) {
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(t * 0.22);
ctx.globalAlpha = openRatio * 0.85;
ctx.strokeStyle = isHit ? "#ffffff" : "#eab308";
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.arc(0, 0, 44, 0, Math.PI * 2);
ctx.stroke();
ctx.beginPath();
ctx.arc(0, 0, 49, 0, Math.PI * 2);
ctx.stroke();
// リング上の12個の小さな黄金の星芒
for (let i = 0; i < 12; i++) {
const a = (Math.PI * 2 * i) / 12;
const rx = Math.cos(a) * 46.5;
const ry = Math.sin(a) * 46.5;
ctx.fillStyle = "#fef08a";
ctx.beginPath();
ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
ctx.fill();
}
ctx.restore();
}
// ==========================================
// 2. 中央の球体コアと単眼（精緻な彫り込み・血管・虹彩・睫毛）
// ==========================================
const radius = 34;
ctx.save();
ctx.beginPath();
ctx.arc(cx, cy, radius, 0, Math.PI * 2);
ctx.fillStyle = isHit ? "#fef08a" : "#ffffff";
ctx.fill();
ctx.clip();
// 球体の上下に刻まれた彫刻ハッチング
ctx.strokeStyle = isHit ? "#eab308" : "#475569";
ctx.lineWidth = 1;
for (let y = cy - radius; y <= cy + radius; y += 3) {
const dy = Math.abs(y - cy) / radius;
if (dy > 0.34) {
ctx.beginPath();
ctx.moveTo(cx - radius, y);
ctx.lineTo(cx + radius, y);
ctx.stroke();
}
}
// 黄金の十字ライン装飾
ctx.strokeStyle = isHit ? "#ffffff" : "rgba(234, 179, 8, 0.55)";
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(cx, cy - radius);
ctx.lineTo(cx, cy + radius);
ctx.stroke();
ctx.restore();
// 外周の二重枠線
ctx.strokeStyle = "#1e293b";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(cx, cy, radius, 0, Math.PI * 2);
ctx.stroke();
ctx.strokeStyle = isHit ? "#ffffff" : "#eab308";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.arc(cx, cy, radius - 2.5, 0, Math.PI * 2);
ctx.stroke();
// 単眼の輪郭・二重瞼・睫毛
ctx.fillStyle = "#ffffff";
ctx.strokeStyle = "#0f172a";
ctx.lineWidth = 1.7;
ctx.beginPath();
ctx.moveTo(cx - 22, cy);
ctx.quadraticCurveTo(cx, cy - 15, cx + 22, cy);
ctx.quadraticCurveTo(cx, cy + 15, cx - 22, cy);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.lineWidth = 0.9;
ctx.beginPath();
ctx.moveTo(cx - 20, cy - 3.5);
ctx.quadraticCurveTo(cx, cy - 18, cx + 20, cy - 3.5);
ctx.stroke();
for (let i = -6; i <= 6; i++) {
const lx = cx + i * 3.0;
const curveY = Math.cos((i / 6) * (Math.PI / 2)) * 8.5;
ctx.beginPath();
ctx.moveTo(lx, cy - curveY - 1);
ctx.lineTo(lx + i * 0.7, cy - curveY - 6.5);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(lx, cy + curveY + 1);
ctx.lineTo(lx + i * 0.5, cy + curveY + 5.5);
ctx.stroke();
}
// 虹彩と瞳孔
if (!isDying) {
const lookX = Math.max(-4, Math.min(4, (player.x - cx) * 0.02));
const lookY = Math.max(-2, Math.min(2, (player.y - cy) * 0.02));
const irisX = cx + lookX;
const irisY = cy + lookY;
ctx.save();
ctx.beginPath();
ctx.moveTo(cx - 22, cy);
ctx.quadraticCurveTo(cx, cy - 15, cx + 22, cy);
ctx.quadraticCurveTo(cx, cy + 15, cx - 22, cy);
ctx.clip();
ctx.fillStyle = (isEntering && boss.roared) ? "#eab308" : "#334155";
ctx.beginPath();
ctx.arc(irisX, irisY, 9, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#0f172a";
ctx.stroke();
// 虹彩の放射状模様
ctx.strokeStyle = "#94a3b8";
ctx.lineWidth = 0.7;
for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
ctx.beginPath();
ctx.moveTo(irisX + Math.cos(a) * 4.5, irisY + Math.sin(a) * 4.5);
ctx.lineTo(irisX + Math.cos(a) * 8.5, irisY + Math.sin(a) * 8.5);
ctx.stroke();
}
ctx.fillStyle = "#090d16";
ctx.beginPath();
ctx.arc(irisX, irisY, 4.3, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#ffffff";
ctx.beginPath();
ctx.arc(irisX - 2.6, irisY - 2.6, 2.1, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
} else {
ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.arc(cx, cy - 2, 7.5, 0, Math.PI * 2);
ctx.stroke();
}
// 聖なる涙
const tearDrop = Math.sin(t * 1.5) * 1.5;
ctx.fillStyle = "#e0f2fe";
ctx.strokeStyle = "#0f172a";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(cx - 18, cy + 2);
ctx.quadraticCurveTo(cx - 22, cy + 12 + tearDrop, cx - 19, cy + 18 + tearDrop);
ctx.quadraticCurveTo(cx - 16, cy + 12 + tearDrop, cx - 18, cy + 2);
ctx.fill();
ctx.stroke();
// ==========================================
// 3. 6枚の多層羽翼（openRatio=0の時は中心の目を覆い隠す）
// ==========================================
const flapTop = Math.sin(t) * 0.22;
const flapMid = Math.sin(t - 0.6) * 0.18;
const flapBot = Math.sin(t - 1.2) * 0.16;
const dirs = [-1, 1];
for (const dir of dirs) {
drawSeraphWing(cx, cy - 12, dir, -0.92, flapTop, 114, -0.35, isHit, openRatio);
drawSeraphWing(cx, cy + 12, dir, 0.98, -flapBot, 104, 0.85, isHit, openRatio);
}
for (const dir of dirs) {
drawSeraphWing(cx, cy, dir, -0.08, flapMid, 128, -0.15, isHit, openRatio);
}
// 覚醒直前の光の亀裂
if (isEntering && boss.enterTimer >= 11.0 && boss.enterTimer < 15.6) {
const glow = Math.min(1, (boss.enterTimer - 11.0) / 3.5);
ctx.save();
ctx.strokeStyle = "rgba(255, 255, 255, " + glow + ")";
ctx.lineWidth = 2 + glow * 3;
ctx.beginPath();
ctx.moveTo(cx, cy - 36);
ctx.lineTo(cx, cy + 36);
ctx.stroke();
ctx.restore();
}
// 咆哮の衝撃波リング
for (const rw of roarWaves) {
ctx.save();
ctx.strokeStyle = "rgba(254, 240, 138, " + rw.alpha + ")";
ctx.lineWidth = 5;
ctx.beginPath();
ctx.arc(rw.x, rw.y, rw.radius, 0, Math.PI * 2);
ctx.stroke();
ctx.strokeStyle = "rgba(255, 255, 255, " + rw.alpha + ")";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(rw.x, rw.y, rw.radius * 0.85, 0, Math.PI * 2);
ctx.stroke();
ctx.restore();
}
drawBossOrbs(cx, cy, false);
drawLightSpears();
// シネマスコープ＆テロップ
if (isEntering) {
const barH = boss.enterTimer > 17.3 ? 34 * (1 - (boss.enterTimer - 17.3) / 0.7) : 34;
ctx.fillStyle = "#090d16";
ctx.fillRect(0, 0, GAME_WIDTH, barH);
ctx.fillRect(0, GAME_HEIGHT - barH, GAME_WIDTH, barH);
if (boss.enterTimer >= 15.6 && boss.enterTimer < 17.8) {
ctx.fillStyle = "#fef08a";
ctx.font = "bold 18px 'Cinzel', serif";
ctx.textAlign = "center";
ctx.fillText("— 創造神 SERAPH —", GAME_WIDTH / 2, GAME_HEIGHT - 48);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
}
// ボスHPバー
if (boss.state === "battle") {
const barW = 280;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#1e293b";
ctx.fillRect(barX, 14, barW, 12);
ctx.fillStyle = "#eab308";
ctx.fillRect(barX, 14, barW * (boss.hp / boss.maxHp), 12);
ctx.strokeStyle = "#78350f";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 12);
ctx.fillStyle = "#fef08a";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText("創造神 SERAPH", GAME_WIDTH / 2, 38);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
// 撃破ホワイトアウト
if (isDying && boss.whiteAlpha > 0) {
ctx.save();
ctx.fillStyle = "rgba(255, 255, 255, " + boss.whiteAlpha + ")";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
ctx.restore();
}
}