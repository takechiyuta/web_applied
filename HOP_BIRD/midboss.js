// 中ボス：ステージごとの中ボス管理
// STAGE 1：呪われた大樹（撃破演出：枯れて干からびて崩れる）
// STAGE 2：泥濘の鋼鉄巨兵（撃破演出：目の光が消え、後方へ重々しく倒れる）

let midBoss = null;
let midBossSpawned = false;
let rootAttacks = Array.of();
let mechDebris = Array.of();

function resetMidBoss() {
  midBoss = null;
  midBossSpawned = false;
  rootAttacks = Array.of();
  mechDebris = Array.of();
}

function spawnMidBoss(stageIdx) {
  midBossSpawned = true;
  rootAttacks = Array.of();
  mechDebris = Array.of();

  // どのステージでも中ボス出現と同時にファイアバーを消去する
  if (typeof bars !== "undefined") {
    bars = Array.of();
  }

  triggerShake(0.3, 7);

  if (stageIdx === 0) {
    if (typeof transitionStage1ToMainBgm === "function") {
      transitionStage1ToMainBgm();
    }

    // ==========================================
    // STAGE 1 中ボス：呪われた大樹
    // ==========================================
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
    // ==========================================
    // STAGE 2 中ボス：泥濘の鋼鉄巨兵
    // ==========================================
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
function damageMidBoss(amount = 1, hitPosX = null) {
if (!midBoss || !midBoss.alive || midBoss.state === "dying") {
return;
}
if (midBoss.type === "treant" && midBoss.state === "entering") {
return;
}
midBoss.hp = Math.max(0, midBoss.hp - amount);
midBoss.hitTimer = 0.14;
const cx = hitPosX !== null
? hitPosX
: (midBoss.type === "mech" ? (midBoss.leftFootX + midBoss.rightFootX + midBoss.w) / 2 : midBoss.x + midBoss.w / 2);
const cy = Math.max(50, midBoss.y + midBoss.h / 2);
const sparkColor = midBoss.type === "mech" ? "#38bdf8" : "#a3e635";
spawnSparks(cx, cy, 8, sparkColor);
if (midBoss.hp <= 0) {
midBoss.state = "dying";
midBoss.dyingTimer = 0;
midBoss.crashed = false;
rootAttacks = Array.of();
mechDebris = Array.of();
combo += 1;
spawnHitEffect(cx, cy, "#facc15");
triggerShake(0.45, 10);
}
}
function collideWithMidBoss(prevBottom) {
if (!midBoss || !midBoss.alive || midBoss.state === "dying") {
return;
}
if (midBoss.type === "treant" && midBoss.state === "entering") {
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
damageMidBoss(1, b.x + b.w / 2);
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
damageMidBoss(2, player.x + player.w / 2);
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
// 高精細描画処理（中ボス2種）
// ==========================================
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
// 外枠（影）
ctx.strokeStyle = barkDark;
ctx.lineWidth = w + 2.8;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(curX, curY);
ctx.lineTo(nextX, nextY);
ctx.stroke();
// 樹皮メイン
ctx.strokeStyle = barkMain;
ctx.lineWidth = w;
ctx.beginPath();
ctx.moveTo(curX, curY);
ctx.lineTo(nextX, nextY);
ctx.stroke();
// 上辺のハイライト筋
ctx.strokeStyle = barkHighlight;
ctx.lineWidth = Math.max(1, w * 0.28);
ctx.beginPath();
ctx.moveTo(curX, curY - w * 0.22);
ctx.lineTo(nextX, nextY - w * 0.22);
ctx.stroke();
// 節（こぶ）と小枝・葉・垂れ蔦
if (i === 2 && witherRatio < 0.7) {
ctx.fillStyle = barkDark;
ctx.beginPath();
ctx.arc(nextX, nextY, w * 0.55, 0, Math.PI * 2);
ctx.fill();
// 派生する小枝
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
// 呪われた葉の房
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
// 垂れ下がる細い蔦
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
// ------------------------------------------
// 1. 脚部・油圧シリンダー・膝装甲
// ------------------------------------------
const feetXList = Array.of(leftX, rightX);
for (const fx of feetXList) {
const legW = footW * 0.56;
const legX = fx + (footW - legW) / 2;
const legTop = footY - 125 + crouch;
const legH = 135 - crouch;
// 内部フレームと油圧シリンダー
ctx.fillStyle = jointDark;
ctx.fillRect(legX + 10, legTop, legW - 20, legH);
ctx.fillStyle = "#94a3b8";
ctx.fillRect(legX + 16, legTop + 8, 6, legH - 16);
ctx.fillRect(legX + legW - 22, legTop + 8, 6, legH - 16);
// 脛装甲（立体グラデーション）
const legGrad = ctx.createLinearGradient(legX, 0, legX + legW, 0);
legGrad.addColorStop(0, armorGray);
legGrad.addColorStop(0.35, armorLight);
legGrad.addColorStop(0.8, armorWhite);
legGrad.addColorStop(1, armorGray);
ctx.fillStyle = legGrad;
ctx.fillRect(legX, footY - 112 + crouch, legW, 112 - crouch);
ctx.strokeRect(legX, footY - 112 + crouch, legW, 112 - crouch);
// 装甲スリットとリベット
ctx.fillStyle = jointDark;
ctx.fillRect(legX + 12, footY - 96 + crouch * 0.8, legW - 24, 5);
drawRivets(legX + 6, footY - 106 + crouch, legX + legW - 6, footY - 106 + crouch, 4);
// 泥跳ね汚れ
if (!isHit) {
ctx.fillStyle = mudDark;
ctx.fillRect(legX + 2, footY - 26, legW - 4, 24);
ctx.fillStyle = mudMoss;
ctx.fillRect(legX + 8, footY - 32, 24, 10);
}
// 重厚な多層膝当てシールド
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
// ------------------------------------------
// 2. 胴体・腰部ギア・動力炉・放熱ダクト
// ------------------------------------------
const torsoY = footY - 228 + crouch;
const torsoW = 196;
const torsoH = 118;
const torsoX = bodyCenterX - torsoW / 2;
// 腰部フレーム＆ギア歯
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 62, torsoY + torsoH - 14, 124, 28);
ctx.fillStyle = armorGray;
for (let gx = bodyCenterX - 52; gx <= bodyCenterX + 44; gx += 16) {
ctx.fillRect(gx, torsoY + torsoH - 8, 10, 18);
ctx.strokeRect(gx, torsoY + torsoH - 8, 10, 18);
}
// 主装甲（台形シルエット＋グラデーション）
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
// 胸部パネル分割線とリベット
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
// 左胸：炉心ハッチ（発光ガラス＆保護格子）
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
// 中央：大型冷却ラジエーターフィン
ctx.fillStyle = jointDark;
ctx.fillRect(torsoX + 70, torsoY + 20, 56, 66);
ctx.strokeRect(torsoX + 70, torsoY + 20, 56, 66);
for (let fy = torsoY + 25; fy < torsoY + 82; fy += 8) {
ctx.fillStyle = armorGray;
ctx.fillRect(torsoX + 74, fy, 48, 3);
ctx.fillStyle = armorLight;
ctx.fillRect(torsoX + 74, fy, 48, 1.2);
}
// 右胸：重装センサーレンズ＆照準刻印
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
// 錆び・苔汚れ（胴体下部）
if (!isHit) {
ctx.fillStyle = rustColor;
ctx.fillRect(torsoX + 12, torsoY + 94, 42, 18);
ctx.fillStyle = mudMoss;
ctx.fillRect(torsoX + 142, torsoY + 95, 36, 15);
}
// ------------------------------------------
// 3. 両腕・重装甲ショルダー＆マニピュレータ
// ------------------------------------------
const armPull = crouch * 0.4 + fallRatio * 18;
const armDirs = Array.of(-1, 1);
for (const dir of armDirs) {
const shoulderX = dir === -1 ? torsoX - 46 - armPull : torsoX + torsoW - 6 + armPull;
// 肩アーマー（2段構造）
ctx.fillStyle = armorWhite;
ctx.fillRect(shoulderX, torsoY - 6, 52, 46);
ctx.strokeRect(shoulderX, torsoY - 6, 52, 46);
ctx.fillStyle = armorGray;
ctx.fillRect(shoulderX + 4, torsoY + 26, 44, 14);
ctx.strokeRect(shoulderX + 4, torsoY + 26, 44, 14);
drawRivets(shoulderX + 8, torsoY + 2, shoulderX + 44, torsoY + 2, 4);
// 上腕・前腕ブロック
const armX = shoulderX + 9;
ctx.fillStyle = jointDark;
ctx.fillRect(armX + 4, torsoY + 40, 26, 14);
ctx.fillStyle = armorWhite;
ctx.fillRect(armX, torsoY + 52, 34, 76);
ctx.strokeRect(armX, torsoY + 52, 34, 76);
// 前腕の装甲スリット＆ピストン
ctx.fillStyle = armorGray;
ctx.fillRect(armX + 5, torsoY + 60, 24, 58);
ctx.strokeRect(armX + 5, torsoY + 60, 24, 58);
ctx.fillStyle = jointDark;
ctx.fillRect(armX + 9, torsoY + 72, 16, 4);
ctx.fillRect(armX + 9, torsoY + 86, 16, 4);
ctx.fillRect(armX + 9, torsoY + 100, 16, 4);
// 3本指マニピュレータ（爪）
ctx.fillStyle = jointDark;
ctx.fillRect(armX + 3, torsoY + 128, 7, 20);
ctx.fillRect(armX + 13.5, torsoY + 128, 7, 22);
ctx.fillRect(armX + 24, torsoY + 128, 7, 20);
}
// ------------------------------------------
// 4. 頭部・アンテナ・デュアルアイバイザー
// ------------------------------------------
const headW = 118;
const headH = 84;
const headX = bodyCenterX - headW / 2;
const headY = torsoY - headH - 6;
// 首の太い油圧パイプ
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 30, headY + headH - 4, 60, 18);
ctx.fillStyle = armorGray;
ctx.fillRect(bodyCenterX - 20, headY + headH - 2, 8, 14);
ctx.fillRect(bodyCenterX + 12, headY + headH - 2, 8, 14);
// 耳部センサーポッド＆通信アンテナ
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
// 頭部メイン装甲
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
// 額の装甲プレートとリベット
ctx.fillStyle = armorGray;
ctx.fillRect(headX + 24, headY + 4, headW - 48, 12);
ctx.strokeRect(headX + 24, headY + 4, headW - 48, 12);
drawRivets(headX + 28, headY + 10, headX + headW - 28, headY + 10, 4);
// バイザー奥の暗部
ctx.fillStyle = "#090d16";
ctx.fillRect(headX + 12, headY + 23, headW - 24, 30);
ctx.strokeRect(headX + 12, headY + 23, headW - 24, 30);
// 複眼カメラアイ（レンズリング＋瞳孔）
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
// 口元の排気スリット（3連ダクト）
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 24, headY + 58, 48, 3.5);
ctx.fillRect(bodyCenterX - 20, headY + 64, 40, 3.5);
ctx.fillRect(bodyCenterX - 16, headY + 70, 32, 3.5);
// ------------------------------------------
// 5. 巨大3本爪の足部・踏みつけ用スパイク＆泥濘
// ------------------------------------------
const toeLift = fallRatio * 16;
for (const fx of feetXList) {
const topY = footY + footH * 0.22 - toeLift;
const botY = footY + footH;
// 足甲の重装甲ブロック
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
// 3本の独立可動式つま先装甲
const toeW = footW / 3;
for (let i = 0; i < 3; i++) {
const tx = fx + i * toeW;
ctx.fillStyle = i === 1 ? armorLight : armorGray;
ctx.fillRect(tx + 3, topY + 16, toeW - 6, botY - topY - 16);
ctx.strokeRect(tx + 3, topY + 16, toeW - 6, botY - topY - 16);
// つま先の装甲スリット
ctx.fillStyle = jointDark;
ctx.fillRect(tx + 8, topY + 24, toeW - 16, 4);
// 接地部の警戒ストライプ＆金属爪
ctx.fillStyle = "#eab308";
ctx.fillRect(tx + 6, botY - 11, toeW - 12, 7);
ctx.fillStyle = jointDark;
ctx.fillRect(tx + 12, botY - 11, 5, 7);
ctx.fillRect(tx + toeW - 17, botY - 11, 5, 7);
}
// 泥濘の汚れ・苔・錆び跡
if (!isHit) {
ctx.fillStyle = mudDark;
ctx.fillRect(fx + 4, botY - 18, footW - 8, 16);
ctx.fillStyle = mudMoss;
ctx.fillRect(fx + 14, topY + 10, 32, 12);
ctx.fillStyle = rustColor;
ctx.fillRect(fx + footW - 44, topY + 8, 26, 14);
}
}
// ------------------------------------------
// 6. 処刑用レーザービーム演出
// ------------------------------------------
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
// 根の繊維ラインと棘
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
// 背後からうねる6本の古木の枝
drawWrigglingBranch(x + 28, y + 6,  -1.85, 48, 8, 0.0, isHit, witherRatio);
drawWrigglingBranch(x + 68, y + 8,  -0.75, 44, 7, 1.5, isHit, witherRatio);
drawWrigglingBranch(x + 14, y + 52, -2.55, 62, 10, 0.8, isHit, witherRatio);
drawWrigglingBranch(x + 18, y + 72,  2.85, 46, 7, 2.2, isHit, witherRatio);
drawWrigglingBranch(x + w - 14, y + 48, -0.45, 60, 10, 1.2, isHit, witherRatio);
drawWrigglingBranch(x + w - 16, y + 68,  0.25, 44, 7, 2.9, isHit, witherRatio);
// 巨木の幹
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
// 頭頂部の切り株断面と年輪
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
// 樹皮の深い亀裂・節目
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
// 幹にこびりつく苔と呪いの菌糸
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
// 根元の張り出し線
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 1.5;
for (let rx = x + 16; rx <= x + w - 16; rx += 8) {
ctx.beginPath();
ctx.moveTo(rx, y + 76);
ctx.lineTo(rx + (rx - cx) * 0.28, y + h);
ctx.stroke();
}
// 険しい眉間のシワと眉骨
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
// 窪んだ眼窩と燃える呪いの瞳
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
// 裂けた大口と不揃いな木片の牙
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
// 上顎の牙
const upperFangs = Array.of(-12, -4, 4, 12);
for (const fx of upperFangs) {
ctx.beginPath();
ctx.moveTo(cx + fx - 2.5, y + 63);
ctx.lineTo(cx + fx + 2.5, y + 63);
ctx.lineTo(cx + fx, y + 68);
ctx.closePath();
ctx.fill();
}
// 下顎の牙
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