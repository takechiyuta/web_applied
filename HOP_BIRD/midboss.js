// 中ボス：ステージごとの中ボス管理（ダークファンタジー高ディテール描画）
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

  if (typeof bars !== "undefined") {
    bars = [];
  }

  triggerShake(0.3, 7);

  if (stageIdx === 0) {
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
        spawnSparks(midBoss.x + midBoss.w / 2, floor.y - 4, 2, "#65a30d");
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
          spawnSparks(r.x + r.w / 2, floor.y - 4, 6, "#65a30d");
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
const shield = shieldRect();
if (midBoss.hitTimer <= 0) {
for (const rect of hitRects) {
if (aabb(shield, rect)) {
damageMidBoss(1, shield.x + shield.w / 2);
break;
}
}
}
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
if (aabb(shield, d)) {
d.alive = false;
spawnSparks(d.x + d.w / 2, d.y + d.h / 2, 5, "#38bdf8");
continue;
}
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
// 描画処理（高ディテール・ダークファンタジー仕様）
// ==========================================
function drawWrigglingBranch(startX, startY, angle, length, thickness, waveOffset, isHit, witherRatio) {
ctx.save();
ctx.translate(startX, startY);
ctx.rotate(angle + witherRatio * 0.45);
const barkMain = isHit ? "#fef08a" : (witherRatio > 0 ? "#292524" : "#44403c");
const barkHighlight = isHit ? "#ffffff" : "#78716c";
const barkDark = isHit ? "#eab308" : "#0c0a09";
const segments = 6;
const segLen = (length * (1 - witherRatio * 0.35)) / segments;
let curX = 0;
let curY = 0;
for (let i = 0; i < segments; i++) {
const t = i / segments;
const wave = Math.sin(midBoss.animTime * 1.4 + waveOffset + i * 0.9) * (4 + i * 2.2) * (1 - witherRatio);
const nextX = curX + segLen;
const nextY = wave;
const w = thickness * (1 - t * 0.72) * (1 - witherRatio * 0.4);
// 外枠の黒影
ctx.strokeStyle = barkDark;
ctx.lineWidth = w + 3;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(curX, curY);
ctx.lineTo(nextX, nextY);
ctx.stroke();
// 樹皮本体
ctx.strokeStyle = barkMain;
ctx.lineWidth = w;
ctx.beginPath();
ctx.moveTo(curX, curY);
ctx.lineTo(nextX, nextY);
ctx.stroke();
// 樹皮のハイライト筋
ctx.strokeStyle = barkHighlight;
ctx.lineWidth = Math.max(0.8, w * 0.25);
ctx.beginPath();
ctx.moveTo(curX, curY - w * 0.2);
ctx.lineTo(nextX, nextY - w * 0.2);
ctx.stroke();
// 分岐する小枝・棘
if ((i === 2 || i === 4) && witherRatio < 0.7) {
const dir = i === 2 ? -1 : 1;
ctx.strokeStyle = barkDark;
ctx.lineWidth = w * 0.55 + 1;
ctx.beginPath();
ctx.moveTo(nextX, nextY);
ctx.lineTo(nextX + 11, nextY + dir * 13 + wave * 0.3);
ctx.stroke();
// 枯れ葉の房
if (!isHit) {
ctx.fillStyle = "#1a2e1a";
ctx.beginPath();
ctx.arc(nextX + 12, nextY + dir * 14, 4.5, 0, Math.PI * 2);
ctx.fill();
}
}
curX = nextX;
curY = nextY;
}
ctx.restore();
}
function drawFullMech(footY, footW, footH, isHit) {
const isDying = midBoss.state === "dying";
const fallRatio = isDying ? Math.min(1, midBoss.dyingTimer / 1.8) : 0;
// 重厚な黒鉄・鈍色装甲・錆びた真鍮パレット
const armorMain = isHit ? "#fef08a" : (isDying ? "#475569" : "#64748b");
const armorLight = isHit ? "#ffffff" : "#94a3b8";
const armorDark = isHit ? "#fde047" : "#334155";
const frameBlack = isHit ? "#eab308" : "#0f172a";
const mudColor = "rgba(63, 46, 26, 0.72)";
const rustColor = "rgba(124, 45, 18, 0.55)";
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
ctx.strokeStyle = "#090d16";
ctx.lineWidth = 2;
// 1. 両脚（油圧シリンダー＋重装甲膝当て＋リベット）
const feetXList = Array.of(leftX, rightX);
for (const fx of feetXList) {
const legW = footW * 0.58;
const legX = fx + (footW - legW) / 2;
// 内部の黒鉄フレーム＆油圧パイプ
ctx.fillStyle = frameBlack;
ctx.fillRect(legX + 8, footY - 135 + crouch, legW - 16, 145 - crouch);
ctx.fillStyle = "#475569";
ctx.fillRect(legX + 14, footY - 130 + crouch, 6, 130 - crouch);
ctx.fillRect(legX + legW - 20, footY - 130 + crouch, 6, 130 - crouch);
// 脛装甲プレート（面取り＆陰影）
ctx.fillStyle = armorMain;
ctx.fillRect(legX, footY - 115 + crouch, legW, 115 - crouch);
ctx.fillStyle = armorLight;
ctx.fillRect(legX + 4, footY - 112 + crouch, 10, 108 - crouch);
ctx.fillStyle = armorDark;
ctx.fillRect(legX + legW - 14, footY - 112 + crouch, 12, 108 - crouch);
ctx.strokeRect(legX, footY - 115 + crouch, legW, 115 - crouch);
// 装甲の分割線とリベット
ctx.beginPath();
ctx.moveTo(legX, footY - 60 + crouch * 0.6);
ctx.lineTo(legX + legW, footY - 60 + crouch * 0.6);
ctx.stroke();
// 膝の重厚な歯車関節
ctx.fillStyle = armorDark;
ctx.beginPath();
ctx.arc(fx + footW / 2, footY - 60 + crouch * 0.6, 24, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
ctx.fillStyle = "#b45309";
ctx.beginPath();
ctx.arc(fx + footW / 2, footY - 60 + crouch * 0.6, 10, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
}
// 2. 胴体・重装甲胸部ブロック（多重プレート・排気ダクト・魔導炉心）
const torsoY = footY - 228 + crouch;
const torsoW = 198;
const torsoH = 118;
const torsoX = bodyCenterX - torsoW / 2;
// 腰部フレーム＆動力ケーブル
ctx.fillStyle = frameBlack;
ctx.fillRect(bodyCenterX - 60, torsoY + torsoH - 14, 120, 28);
ctx.strokeStyle = "#78350f";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.moveTo(bodyCenterX - 45, torsoY + torsoH - 6);
ctx.quadraticCurveTo(bodyCenterX, torsoY + torsoH + 14, bodyCenterX + 45, torsoY + torsoH - 6);
ctx.stroke();
ctx.strokeStyle = "#090d16";
ctx.lineWidth = 2;
// 胸部メイン装甲
ctx.fillStyle = armorMain;
ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
ctx.fillStyle = armorLight;
ctx.fillRect(torsoX + 4, torsoY + 4, torsoW - 8, 12);
ctx.fillStyle = armorDark;
ctx.fillRect(torsoX + 4, torsoY + torsoH - 18, torsoW - 8, 14);
ctx.strokeRect(torsoX, torsoY, torsoW, torsoH);
// 装甲パネルライン＆リベット点描
ctx.fillStyle = "#090d16";
for (let rx = torsoX + 10; rx <= torsoX + torsoW - 10; rx += 22) {
ctx.fillRect(rx, torsoY + 8, 2.5, 2.5);
ctx.fillRect(rx,
torsoY + torsoH - 10, 2.5, 2.5);
}
// 左胸：炉心コア（スリット格子越しに赤熱）
ctx.fillStyle = frameBlack;
ctx.fillRect(torsoX + 18, torsoY + 24, 42, 56);
ctx.fillStyle = isDying ? "#1e293b" : (midBoss.state === "jump_charge" ? "#ef4444" : "#b45309");
ctx.fillRect(torsoX + 22, torsoY + 28, 34, 48);
ctx.strokeRect(torsoX + 18, torsoY + 24, 42, 56);
ctx.fillStyle = frameBlack;
for (let gy = torsoY + 34; gy < torsoY + 72; gy += 8) {
ctx.fillRect(torsoX + 20, gy, 38, 2.5);
}
// 中央：放熱フィン＆排気ダクト
ctx.fillStyle = frameBlack;
ctx.fillRect(torsoX + 70, torsoY + 22, 58, 64);
ctx.fillStyle = armorDark;
for (let fy = torsoY + 27; fy < torsoY + 80; fy += 8) {
ctx.fillRect(torsoX + 75, fy, 48, 4);
}
// 右胸：重装甲ハッチ＆泥錆ウェザリング
ctx.fillStyle = armorDark;
ctx.fillRect(torsoX + 138, torsoY + 24, 44, 56);
ctx.strokeRect(torsoX + 138, torsoY + 24, 44, 56);
ctx.fillStyle = isDying ? "#334155" : "#92400e";
ctx.beginPath();
ctx.arc(torsoX + 160, torsoY + 52, 14, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
if (!isHit) {
ctx.fillStyle = rustColor;
ctx.fillRect(torsoX + 12, torsoY + 82, 65, 16);
ctx.fillStyle = mudColor;
ctx.fillRect(torsoX + 115, torsoY + 86, 70, 14);
}
// 3. 左右の重肩アーマー（スパイク・多層装甲・マニピュレータ）
const armPull = crouch * 0.4 + fallRatio * 18;
const armDirs = Array.of(-1, 1);
for (const dir of armDirs) {
const shoulderX = dir === -1 ? torsoX - 48 - armPull : torsoX + torsoW + armPull;
// 二重肩アーマー
ctx.fillStyle = armorDark;
ctx.fillRect(shoulderX, torsoY - 8, 52, 48);
ctx.strokeRect(shoulderX, torsoY - 8, 52, 48);
ctx.fillStyle = armorMain;
ctx.fillRect(shoulderX + 4, torsoY - 4, 44, 34);
ctx.strokeRect(shoulderX + 4, torsoY - 4, 44, 34);
// 肩の角状排気筒
const hornX = dir === -1 ? shoulderX + 8 : shoulderX + 34;
ctx.fillStyle = frameBlack;
ctx.fillRect(hornX, torsoY - 22, 10, 16);
ctx.strokeRect(hornX, torsoY - 22, 10, 16);
// 上腕シリンダー＆重腕部
const armX = shoulderX + 10;
ctx.fillStyle = frameBlack;
ctx.fillRect(armX + 4, torsoY + 40, 24, 18);
ctx.fillStyle = armorDark;
ctx.fillRect(armX, torsoY + 54, 32, 74);
ctx.fillStyle = armorLight;
ctx.fillRect(armX + 3, torsoY + 56, 6, 68);
ctx.strokeRect(armX, torsoY + 54, 32, 74);
// 巨大な鉄爪（3本指）
ctx.fillStyle = frameBlack;
ctx.fillRect(armX + 2, torsoY + 128, 7, 20);
ctx.fillRect(armX + 12.5, torsoY + 128, 7, 22);
ctx.fillRect(armX + 23, torsoY + 128, 7, 20);
}
// 4. 重厚な鉄兜型の頭部（アンテナ・スリットバイザー・単眼カメラ）
const headW = 118;
const headH = 84;
const headX = bodyCenterX - headW / 2;
const headY = torsoY - headH - 6;
// 首の太い油圧束
ctx.fillStyle = frameBlack;
ctx.fillRect(bodyCenterX - 32, headY + headH - 4, 64, 18);
// 側頭部通信ポッド＆アンテナ
ctx.fillStyle = armorDark;
ctx.fillRect(headX - 18, headY + 22, 18, 36);
ctx.strokeRect(headX - 18, headY + 22, 18, 36);
ctx.fillRect(headX + headW, headY + 22, 18, 36);
ctx.strokeRect(headX + headW, headY + 22, 18, 36);
ctx.fillStyle = frameBlack;
ctx.fillRect(headX - 11, headY - 24, 5, 46);
ctx.fillRect(headX + headW + 6, headY - 24, 5, 46);
// 頭部装甲シェル
ctx.fillStyle = armorMain;
ctx.beginPath();
ctx.moveTo(headX + 14, headY);
ctx.lineTo(headX + headW - 14, headY);
ctx.lineTo(headX + headW, headY + 24);
ctx.lineTo(headX + headW - 8, headY + headH);
ctx.lineTo(headX + 8, headY + headH);
ctx.lineTo(headX, headY + 24);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 額のクレスト装甲
ctx.fillStyle = armorDark;
ctx.fillRect(bodyCenterX - 12, headY + 2, 24, 20);
ctx.strokeRect(bodyCenterX - 12, headY + 2, 24, 20);
// バイザー奥の暗部
ctx.fillStyle = "#05070c";
ctx.fillRect(headX + 12, headY + 26, headW - 24, 28);
const eyeOffsets = Array.of(-25, 25);
for (const eo of eyeOffsets) {
const ex = bodyCenterX + eo;
const ey = headY + 40;
ctx.fillStyle = "#334155";
ctx.beginPath();
ctx.arc(ex, ey, 13, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
if (isDying) {
ctx.fillStyle = "#090d16";
ctx.beginPath();
ctx.arc(ex, ey, 9, 0, Math.PI * 2);
ctx.fill();
} else {
const isAngryEye = midBoss.state === "jump_charge" || midBoss.state === "beam_attack";
ctx.fillStyle = isHit ? "#ffffff" : (isAngryEye ? "#dc2626" : "#ea580c");
ctx.beginPath();
ctx.arc(ex, ey, 9, 0, Math.PI * 2);
ctx.fill();
const lookX = Math.max(-3, Math.min(3, (player.x - bodyCenterX) * 0.01));
ctx.fillStyle = "#fef08a";
ctx.beginPath();
ctx.arc(ex + lookX, ey - 1, 3.5, 0, Math.PI * 2);
ctx.fill();
}
}
// 口部の重装甲マスクスリット
ctx.fillStyle = frameBlack;
ctx.fillRect(bodyCenterX - 24, headY + 60, 48, 4);
ctx.fillRect(bodyCenterX - 18, headY + 68, 36, 4);
// 5. 地面を踏み潰す巨足（泥汚れ・鉄爪・サスペンション）
const toeLift = fallRatio * 16;
for (const fx of feetXList) {
const topY = footY + footH * 0.22 - toeLift;
const botY = footY + footH;
ctx.fillStyle = armorMain;
ctx.beginPath();
ctx.moveTo(fx + 16, topY);
ctx.lineTo(fx + footW - 16, topY);
ctx.lineTo(fx + footW, botY - 10);
ctx.lineTo(fx + footW, botY);
ctx.lineTo(fx, botY);
ctx.lineTo(fx, botY - 10);
ctx.closePath();
ctx.fill();
ctx.stroke();
const toeW = footW / 3;
for (let i = 0; i < 3; i++) {
const tx = fx + i * toeW;
ctx.fillStyle = i === 1 ? armorMain : armorDark;
ctx.fillRect(tx + 3, topY + 16, toeW - 6, botY - topY - 16);
ctx.strokeRect(tx + 3, topY + 16, toeW - 6, botY - topY - 16);
// 接地爪
ctx.fillStyle = "#ca8a04";
ctx.fillRect(tx + 7, botY - 9, toeW - 14, 6);
}
// 泥濘の汚れ
if (!isHit) {
ctx.fillStyle = mudColor;
ctx.fillRect(fx + 4, botY - 16, footW - 8, 12);
ctx.fillStyle = rustColor;
ctx.fillRect(fx + 14, topY + 6, 28, 14);
}
}
// 6. 即死ビーム描画
if (midBoss.state === "beam_attack") {
const eyeY = headY + 40;
const targetLeft = midBoss.leftFootX + midBoss.w;
const targetRight = midBoss.rightFootX;
const targetCenter = (targetLeft + targetRight) / 2;
if (midBoss.beamProgress <= 0) {
for (const eo of eyeOffsets) {
const ex = bodyCenterX + eo;
ctx.fillStyle = "rgba(220, 38, 38, 0.75)";
ctx.beginPath();
ctx.arc(ex, eyeY, 18 + Math.sin(midBoss.stateTimer * 60) * 6, 0, Math.PI * 2);
ctx.fill();
}
} else {
const beamAlpha = midBoss.beamProgress;
ctx.fillStyle = "rgba(220, 38, 38, " + (0.78 * beamAlpha) + ")";
ctx.beginPath();
ctx.moveTo(bodyCenterX - 32, eyeY);
ctx.lineTo(bodyCenterX + 32, eyeY);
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
? (blink ? "rgba(220, 38, 38, 0.45)" : "rgba(255, 255, 255, 0.22)")
: "rgba(202, 138, 4, 0.2)";
ctx.fillRect(zoneX, 0, zoneW, floor.y);
ctx.strokeStyle = isLocked ? "#dc2626" : "#ca8a04";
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
// ==========================================
// STAGE 2：泥濘の鋼鉄巨兵の描画
// ==========================================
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
ctx.fillStyle = "#3f3b37";
ctx.strokeStyle = "#0c0a09";
ctx.lineWidth = 1.5;
ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
ctx.strokeRect(-d.w / 2, -d.h / 2, d.w, d.h);
ctx.fillStyle = "#29381d";
ctx.fillRect(-d.w / 2, -d.h / 2, d.w, 4);
ctx.restore();
}
if (midBoss.state !== "dying") {
const barW = 260;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#090d16";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = "#ea580c";
ctx.fillRect(barX, 14, barW * (midBoss.hp / midBoss.maxHp), 11);
ctx.strokeStyle = "#cbd5e1";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 11);
ctx.fillStyle = "#f8fafc";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(midBoss.name, GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
return;
}
// ==========================================
// STAGE 1：呪われた大樹の描画（高ディテール・ダークファンタジー仕様）
// ==========================================
for (const r of rootAttacks) {
const rcx = r.x + r.w / 2;
if (r.phase === "warn") {
const blink = Math.floor(r.warnTimer * 12) % 2 === 0;
ctx.fillStyle = blink ? "rgba(220, 38, 38, 0.5)" : "rgba(202, 138, 4, 0.35)";
ctx.fillRect(r.x, floor.y - 6, r.w, 6);
const warnY = floor.y - 26 + Math.sin(r.warnTimer * 18) * 3;
ctx.fillStyle = "#dc2626";
ctx.strokeStyle = "#fef08a";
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
ctx.fillStyle = "#292524";
ctx.strokeStyle = "#090807";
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
// 棘のハイライトと蔓
ctx.strokeStyle = "#57534e";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(rcx - 2, floor.y);
ctx.lineTo(rcx - 1, topY + 14);
ctx.moveTo(r.x + 3, topY + r.currentH * 0.45);
ctx.lineTo(r.x - 7, topY + r.currentH * 0.35);
ctx.moveTo(r.x + r.w - 3, topY + r.currentH * 0.6);
ctx.lineTo(r.x + r.w + 7, topY + r.currentH * 0.5);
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
// うねる8本の巨枝
drawWrigglingBranch(x + 24, y + 6,  -1.95, 52, 8, 0.0, isHit, witherRatio);
drawWrigglingBranch(x + 48, y + 4,  -1.45, 48, 7, 0.6, isHit, witherRatio);
drawWrigglingBranch(x + 72, y + 8,  -0.75, 48, 7, 1.5, isHit, witherRatio);
drawWrigglingBranch(x + 14, y + 48, -2.55, 62, 10, 0.8, isHit, witherRatio);
drawWrigglingBranch(x + 18, y + 72,  2.85, 48, 7, 2.2, isHit, witherRatio);
drawWrigglingBranch(x + w - 14, y + 46, -0.45, 60, 10, 1.2, isHit, witherRatio);
drawWrigglingBranch(x + w - 16, y + 68,  0.25, 46, 7, 2.9, isHit, witherRatio);
// 巨木の幹（ゴツゴツした節くれ・根張り）
ctx.fillStyle = isHit ? "#fef08a" : (isDying ? "#1c1917" : "#44403c");
ctx.strokeStyle = "#090807";
ctx.lineWidth = 2.4;
ctx.beginPath();
ctx.moveTo(x + 14, y + 8);
ctx.lineTo(x + 30, y + 14);
ctx.lineTo(x + w - 30, y + 14);
ctx.lineTo(x + w - 14, y + 8);
ctx.lineTo(x + w - 8, y + h - 26);
ctx.lineTo(x + w + 18, y + h);
ctx.lineTo(x + w - 18, y + h - 4);
ctx.lineTo(cx, y + h);
ctx.lineTo(x + 18, y + h - 4);
ctx.lineTo(x - 18, y + h);
ctx.lineTo(x + 8, y + h - 26);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 幹の陰影グラデーション（右側を暗く落とす）
if (!isHit) {
ctx.fillStyle = "rgba(12, 10, 9, 0.45)";
ctx.fillRect(cx + 8, y + 14, w / 2 - 22, h - 20);
}
// 苔の群生（暗緑色）
if (!isHit && !isDying) {
ctx.fillStyle = "#1e2e1a";
ctx.beginPath();
ctx.arc(x + 22, y + 26, 10, 0, Math.PI * 2);
ctx.arc(x + w - 24, y + 82, 12, 0, Math.PI * 2);
ctx.fill();
}
// 樹皮の深い縦裂け目
ctx.strokeStyle = "#090807";
ctx.lineWidth = 1.6;
const barkLines = Array.of(22, 32, 42, 54, 64, 74);
for (const bx of barkLines) {
ctx.beginPath();
ctx.moveTo(x + bx, y + 14);
ctx.lineTo(x + bx + (bx < 48 ? -5 : 5), y + h - 6);
ctx.stroke();
}
// 胸部の呪いの空洞（脈動する赤黒い呪核）
ctx.fillStyle = "#090807";
ctx.beginPath();
ctx.ellipse(cx, y + 88, 13, 16, 0, 0, Math.PI * 2);
ctx.fill();
if (!isDying) {
const corePulse = 0.7 + Math.sin(midBoss.animTime * 2.5) * 0.25;
ctx.fillStyle = "rgba(220, 38, 38, " + corePulse + ")";
ctx.beginPath();
ctx.ellipse(cx, y + 88, 7, 10, 0, 0, Math.PI * 2);
ctx.fill();
}
// 険しい眉の樹皮皺
ctx.strokeStyle = "#090807";
ctx.lineWidth = 2.8;
ctx.beginPath();
ctx.moveTo(cx - 24, y + 32);
ctx.lineTo(cx - 4, y + 43);
ctx.lineTo(cx + 4, y + 43);
ctx.lineTo(cx + 24, y + 32);
ctx.stroke();
// 呪われた双眸
const eyeOffsets = Array.of(-14, 14);
for (const eyeOffset of eyeOffsets) {
const ex = cx + eyeOffset;
const ey = y + 48;
ctx.fillStyle = "#090807";
ctx.beginPath();
ctx.arc(ex, ey, 9, 0, Math.PI * 2);
ctx.fill();
if (!isDying) {
ctx.fillStyle = "#dc2626";
ctx.beginPath();
ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#fef08a";
ctx.beginPath();
ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
ctx.fill();
}
}
// 歪んだ大口と木牙
ctx.fillStyle = "#090807";
ctx.beginPath();
ctx.moveTo(cx - 20, y + 68);
ctx.quadraticCurveTo(cx, y + 56, cx + 20, y + 68);
ctx.quadraticCurveTo(cx, y + 64, cx - 20, y + 68);
ctx.closePath();
ctx.fill();
ctx.fillStyle = isDying ? "#57534e" : "#d6d3d1";
ctx.fillRect(cx - 13, y + 62, 26, 4);
ctx.strokeStyle = "#090807";
ctx.lineWidth = 1;
for (let tx = cx - 9; tx <= cx + 9; tx += 4.5) {
ctx.beginPath();
ctx.moveTo(tx, y + 62);
ctx.lineTo(tx, y + 66);
ctx.stroke();
}
ctx.restore();
if (!isDying) {
const barW = 240;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#090d16";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = "#65a30d";
ctx.fillRect(barX, 14, barW * (midBoss.hp / midBoss.maxHp), 11);
ctx.strokeStyle = "#cbd5e1";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 11);
ctx.fillStyle = "#f8fafc";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(midBoss.name, GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
}