// 創造神ボス：高速移動・光の槍・撃破時の白目＆震え上昇＆大爆発ホワイトアウト演出

const BOSS_MAX_HP = 35;
const BOSS_HIT_TIME = 0.15;
const ORB_COUNT = 24;
const SPEAR_SPEED = 480;

let boss = null;
let bossBullets = [];
let bossOrbs = [];

function resetBoss() {
  boss = null;
  bossBullets = [];
  bossOrbs = [];
}

function spawnBoss() {
  boss = {
    x: GAME_WIDTH / 2 - 40,
    y: -130,
    targetY: 85,
    w: 80,
    h: 80,
    vx: 195,
    hp: BOSS_MAX_HP,
    maxHp: BOSS_MAX_HP,
    hitTimer: 0,
    wingTime: 0,
    state: "entering",         // "entering"（降臨） → "battle"（戦闘） → "dying"（撃破演出）
    enterTimer: 0,
    dyingTimer: 0,             // 撃破演出の経過時間
    whiteAlpha: 0,             // 画面が真っ白になる不透明度（0〜1）
    attackTimer: 1.2,
    volleyCount: 0,
    volleyInterval: 0,
    alive: true
  };
  bossBullets = [];

  bossOrbs = [];
  for (let i = 0; i < ORB_COUNT; i++) {
    bossOrbs.push({
      angle: (Math.PI * 2 * i) / ORB_COUNT,
      radiusX: 75 + (i % 3) * 18,
      radiusY: 45 + (i % 2) * 15,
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

  // 撃破演出中は羽ばたきが激しく痙攣する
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

  // ==========================================
  // 1. 神々しく上から降りてくる降臨フェーズ
  // ==========================================
  if (boss.state === "entering") {
    boss.enterTimer += dt;
    boss.y += (boss.targetY - boss.y) * 1.8 * dt;

    if (Math.random() < 0.6) {
      const bcx = boss.x + boss.w / 2 + (Math.random() - 0.5) * 150;
      const bcy = boss.y + boss.h / 2 + (Math.random() - 0.5) * 100;
      spawnSparks(bcx, bcy, 2, "#fef08a");
    }

    if (Math.abs(boss.y - boss.targetY) < 2) {
      boss.y = boss.targetY;
      boss.state = "battle";
      triggerShake(0.25, 6);
      spawnSparks(boss.x + boss.w / 2, boss.y + boss.h / 2, 24, "#ffffff");
    }
    return;
  }

  // ==========================================
  // 3. 撃破演出フェーズ（白目 → 中央で震えながら上昇 → まばゆい光＆大爆発で真っ白）
  // ==========================================
  if (boss.state === "dying") {
    boss.dyingTimer += dt;
    const t = boss.dyingTimer;

    // 画面の真ん中（x = 320）へ移動しつつ、ほんの少し上（y = 62）へゆっくり上昇
    const centerX = GAME_WIDTH / 2 - boss.w / 2;
    boss.x += (centerX - boss.x) * 4 * dt;
    if (t < 2.2) {
      boss.y -= 14 * dt; // ゆっくり上昇
    }

    // 画面を小刻みに揺らし続ける
    triggerShake(0.1, t < 2.2 ? 5 : 14);

    // 体からまばゆい光のスパークが次々と噴き出す
    if (Math.random() < 0.85) {
      const bcx = boss.x + boss.w / 2 + (Math.random() - 0.5) * 90;
      const bcy = boss.y + boss.h / 2 + (Math.random() - 0.5) * 70;
      spawnSparks(bcx, bcy, 4, "#ffffff");
    }

    // 2.2秒経過した瞬間に大爆発を起こす！
    if (t >= 2.2 && !boss.exploded) {
      boss.exploded = true;
      const bcx = boss.x + boss.w / 2;
      const bcy = boss.y + boss.h / 2;
      spawnSparks(bcx, bcy, 90, "#ffffff");
      spawnSparks(bcx, bcy, 60, "#fef08a");
      triggerShake(0.9, 18);
    }

    // 大爆発とともに画面がまばゆい光で真っ白に染まっていく
    if (t >= 2.0) {
      boss.whiteAlpha = Math.min(1, (t - 2.0) / 0.85);
    }

    // 3.1秒で完全に真っ白になり、ボス撃破完了！
    if (t >= 3.1) {
      boss.alive = false;
      bossOrbs = [];
      score += 10;
    }
    return;
  }

  // ==========================================
  // 2. 戦闘フェーズ（高速移動＆16本連続光の槍攻撃）
  // ==========================================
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

  spawnSparks(sx, sy, 4, "#ffffff");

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
  spawnSparks(cx, cy, 8, "#facc15");

  // HPが0になったら即消滅せず、撃破演出（白目・震え・上昇・大爆発）へ移行！
  if (boss.hp <= 0) {
    boss.state = "dying";
    boss.dyingTimer = 0;
    boss.whiteAlpha = 0;
    boss.exploded = false;
    bossBullets = [];
    combo += 1;
    spawnHitEffect(cx, cy, "#ffffff");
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

  const shield = shieldRect();
  if (boss.hitTimer <= 0 && aabb(shield, boss)) {
    damageBoss(1);
  }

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
    if (aabb(shield, hitbox)) {
      bb.alive = false;
      spawnSparks(bb.x, bb.y, 5, "#38bdf8");
      continue;
    }
    if (player.hitTimer <= 0 && aabb(player, hitbox)) {
      bb.alive = false;
      player.hp -= 1;
      player.hitTimer = HIT_TIME;
      combo = 0;
    }
  }
  bossBullets = bossBullets.filter((bb) => bb.alive);
}

function drawSeraphWing(cx, cy, dir, baseAngle, flap, length, curve, isHit) {
  ctx.save();
  ctx.translate(cx + dir * 24, cy);
  ctx.scale(dir, 1);
  ctx.rotate(baseAngle + flap);

  const ink = isHit ? "#eab308" : "#1e293b";
  const fillLight = isHit ? "#ffffff" : "#f8fafc";
  const fillMid = isHit ? "#fef08a" : "#cbd5e1";
  const fillDark = isHit ? "#fde047" : "#64748b";

  const featherCount = 14;
  for (let i = featherCount - 1; i >= 0; i--) {
    const t = i / (featherCount - 1);
    const fLen = length * (0.48 + 0.52 * Math.sin(t * Math.PI * 0.75 + 0.25));
    const fAngle = -0.35 + t * 0.85 + curve * t * 0.35;
    const rootX = t * 28;
    const rootY = t * 14 * curve;

    ctx.save();
    ctx.translate(rootX, rootY);
    ctx.rotate(fAngle);

    ctx.fillStyle = fillLight;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.quadraticCurveTo(fLen * 0.6, -4.5, fLen, 0);
    ctx.quadraticCurveTo(fLen * 0.6, 4.5, 0, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fillDark;
    ctx.beginPath();
    ctx.moveTo(4, 0.5);
    ctx.quadraticCurveTo(fLen * 0.55, 3.5, fLen - 4, 0.5);
    ctx.lineTo(4, 0.5);
    ctx.fill();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(fLen - 3, 0);
    ctx.stroke();

    ctx.restore();
  }

  for (let layer = 2; layer >= 0; layer--) {
    const count = 7 - layer;
    const rDist = 14 + layer * 13;
    for (let j = 0; j < count; j++) {
      const jt = j / Math.max(1, count - 1);
      const a = -0.3 + jt * 0.8 + curve * 0.15;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = layer === 0 ? fillLight : fillMid;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rDist, 0, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rDist - 4, -2);
      ctx.lineTo(rDist + 5, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawBossOrbs(cx, cy, behind) {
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
// 撃破演出中は「ぶるぶる震え」の横ズレを加える
const shiverX = boss.state === "dying" ? Math.sin(boss.dyingTimer * 85) * 6 : 0;
const shiverY = boss.state === "dying" ? Math.cos(boss.dyingTimer * 70) * 2 : 0;
const cx = boss.x + boss.w / 2 + shiverX;
const cy = boss.y + boss.h / 2 + shiverY;
const isHit = boss.hitTimer > 0 || (boss.state === "dying" && Math.floor(boss.dyingTimer * 20) % 2 === 0);
const t = boss.wingTime;
// 降臨演出中の天からの光の柱
if (boss.state === "entering") {
ctx.save();
const beamGrad = ctx.createLinearGradient(cx, 0, cx, floor.y);
beamGrad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
beamGrad.addColorStop(0.7, "rgba(254, 240, 138, 0.45)");
beamGrad.addColorStop(1, "rgba(254, 240, 138, 0.0)");
ctx.fillStyle = beamGrad;
ctx.fillRect(cx - 55, 0, 110, floor.y);
ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
ctx.fillRect(cx - 14, 0, 28, floor.y);
ctx.restore();
}
// 撃破演出中：体から溢れ出るまばゆい光線（放射線）
if (boss.state === "dying") {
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
const flapTop = Math.sin(t) * 0.22;
const flapMid = Math.sin(t - 0.6) * 0.18;
const flapBot = Math.sin(t - 1.2) * 0.16;
for (const dir of [-1, 1]) {
drawSeraphWing(cx, cy - 12, dir, -0.92, flapTop, 112, -0.35, isHit);
drawSeraphWing(cx, cy + 12, dir, 0.98, -flapBot, 102, 0.85, isHit);
}
for (const dir of [-1, 1]) {
drawSeraphWing(cx, cy, dir, -0.08, flapMid, 125, -0.15, isHit);
}
// 中央の球体
const radius = 33;
ctx.save();
ctx.beginPath();
ctx.arc(cx, cy, radius, 0, Math.PI * 2);
ctx.fillStyle = isHit ? "#fef08a" : "#ffffff";
ctx.fill();
ctx.clip();
ctx.strokeStyle = isHit ? "#eab308" : "#475569";
ctx.lineWidth = 1;
for (let y = cy - radius; y <= cy + radius; y += 3) {
const dy = Math.abs(y - cy) / radius;
if (dy > 0.32) {
ctx.beginPath();
ctx.moveTo(cx - radius, y);
ctx.lineTo(cx + radius, y);
ctx.stroke();
}
}
ctx.restore();
ctx.strokeStyle = "#1e293b";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(cx, cy, radius, 0, Math.PI * 2);
ctx.stroke();
// 単眼の描画（撃破演出中は白目になる！）
ctx.fillStyle = "#ffffff";
ctx.strokeStyle = "#0f172a";
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.moveTo(cx - 21, cy);
ctx.quadraticCurveTo(cx, cy - 14, cx + 21, cy);
ctx.quadraticCurveTo(cx, cy + 14, cx - 21, cy);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.lineWidth = 0.9;
ctx.beginPath();
ctx.moveTo(cx - 19, cy - 3);
ctx.quadraticCurveTo(cx, cy - 17, cx + 19, cy - 3);
ctx.stroke();
for (let i = -5; i <= 5; i++) {
const lx = cx + i * 3.2;
const curveY = Math.cos((i / 5) * (Math.PI / 2)) * 8;
ctx.beginPath();
ctx.moveTo(lx, cy - curveY - 1);
ctx.lineTo(lx + i * 0.7, cy - curveY - 6);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(lx, cy + curveY + 1);
ctx.lineTo(lx + i * 0.5, cy + curveY + 5);
ctx.stroke();
}
// 通常時のみ黒目を描画し、撃破演出（dying）中は真っ白な白目にする
if (boss.state !== "dying") {
const lookX = Math.max(-4, Math.min(4, (player.x - cx) * 0.02));
const lookY = Math.max(-2, Math.min(2, (player.y - cy) * 0.02));
const irisX = cx + lookX;
const irisY = cy + lookY;
ctx.save();
ctx.beginPath();
ctx.moveTo(cx - 21, cy);
ctx.quadraticCurveTo(cx, cy - 14, cx + 21, cy);
ctx.quadraticCurveTo(cx, cy + 14, cx - 21, cy);
ctx.clip();
ctx.fillStyle = "#334155";
ctx.beginPath();
ctx.arc(irisX, irisY, 8.5, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#0f172a";
ctx.stroke();
ctx.fillStyle = "#090d16";
ctx.beginPath();
ctx.arc(irisX, irisY, 4.2, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#ffffff";
ctx.beginPath();
ctx.arc(irisX - 2.5, irisY - 2.5, 2, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
} else {
// 白目になったとき、薄く震える光の輪郭だけを瞳の跡として残す
ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.arc(cx, cy - 2, 7.5, 0, Math.PI * 2);
ctx.stroke();
}
// 涙の描画
const tearDrop = Math.sin(t * 1.5) * 1.5;
ctx.fillStyle = "#e0f2fe";
ctx.strokeStyle = "#0f172a";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(cx - 17, cy + 2);
ctx.quadraticCurveTo(cx - 21, cy + 12 + tearDrop, cx - 18, cy + 17 + tearDrop);
ctx.quadraticCurveTo(cx - 15, cy + 12 + tearDrop, cx - 17, cy + 2);
ctx.fill();
ctx.stroke();
drawBossOrbs(cx, cy, false);
drawLightSpears();
// 戦闘中のみボスHPバーを表示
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
ctx.fillStyle = "#1e293b";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText("創造神 SERAPH", GAME_WIDTH / 2, 38);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
// 撃破演出のクライマックス：画面全体を覆うホワイトアウト光
if (boss.state === "dying" && boss.whiteAlpha > 0) {
ctx.save();
ctx.fillStyle = "rgba(255, 255, 255, " + boss.whiteAlpha + ")";
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
ctx.restore();
}
}