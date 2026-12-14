// 中ボス：ステージごとの中ボス管理
// STAGE 1：呪われた大樹（撃破演出：枯れて干からびて崩れる）
// STAGE 2：超巨大廃墟ロボ（撃破演出：目の光が消え、後方へ重々しく倒れる）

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
    bars = [];
  }

  triggerShake(0.3, 7);

  if (stageIdx === 0) {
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
      state: "entering",     // "entering" → "battle" → "dying"（枯れる演出）
      dyingTimer: 0,
      attackTimer: 1.5,
      alive: true
    };
  } else if (stageIdx === 1) {
    // ==========================================
    // STAGE 2 中ボス：超巨大廃墟ロボ
    // ==========================================
    const footW = 160;
    const footH = 75;
    midBoss = {
      type: "mech",
      name: "超巨大廃墟ロボ COLOSSUS",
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
      state: "entering",     // 最後は "dying"（後方へ倒れる演出）
      stateTimer: 0,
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

  // 枯死演出中は枝の動きをゆっくり止めていく
  const animSpeed = (midBoss.type === "treant" && midBoss.state === "dying") ? 0.4 : 3.5;
  midBoss.animTime += dt * animSpeed;

  if (midBoss.hitTimer > 0) {
    midBoss.hitTimer = Math.max(0, midBoss.hitTimer - dt);
  }

  // ------------------------------------------
  // STAGE 1：呪われた大樹の更新処理
  // ------------------------------------------
  if (midBoss.type === "treant") {
    // 撃破演出：枯れて干からびながら縮んで崩れる（2.2秒間）
    if (midBoss.state === "dying") {
      midBoss.dyingTimer += dt;
      // パラパラと枯れ葉・灰の粒が散る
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
  // STAGE 2：超巨大廃墟ロボの更新処理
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

    // 撃破演出：後方（画面奥側）へ重々しくのけぞって倒れる（2.5秒間）
    if (midBoss.state === "dying") {
      midBoss.dyingTimer += dt;
      const t = midBoss.dyingTimer;

      // 倒れていく途中で関節から火花が噴き出す
      if (t < 1.8 && Math.random() < 0.7) {
        const bodyCenterX = (midBoss.leftFootX + midBoss.rightFootX + midBoss.w) / 2;
        spawnSparks(bodyCenterX + (Math.random() - 0.5) * 140, floor.y - 90 + (Math.random() - 0.5) * 60, 3, "#f97316");
      }

      // 1.8秒時点で背中から地面に叩きつけられ、大地震＆砂煙！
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

    // 1. 登場シーン
    if (midBoss.state === "entering") {
      midBoss.stateTimer += dt;
      midBoss.crouchOffset = 0;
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

    // 2. 戦闘待機
    if (midBoss.state === "battle") {
      midBoss.crouchOffset = 0;
      midBoss.attackTimer -= dt;
      if (midBoss.attackTimer <= 0) {
        midBoss.state = "jump_charge";
        midBoss.stateTimer = 0;
      }
      return;
    }

    // 3. 飛ぶ前の「ぐぐっと溜め」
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

    // 4. 大ジャンプ上昇
    if (midBoss.state === "jump_up") {
      midBoss.y -= 1150 * dt;
      if (midBoss.y <= -400) {
        midBoss.y = -400;
        midBoss.state = "stomp_aim";
        midBoss.stateTimer = 0;
      }
      return;
    }

    // 5. 上空追尾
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
      }
      return;
    }

    // 6. 着地位置確定後のディレイ
    if (midBoss.state === "stomp_lock") {
      midBoss.stateTimer += dt;
      if (midBoss.stateTimer >= 0.82) {
        midBoss.state = "stomp_drop";
      }
      return;
    }

    // 7. 急降下・着地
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
// 8. 初見殺し即死ビーム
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
// 9. 着地後の硬直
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
// HPが0になったら、即消滅せずそれぞれの専用撃破演出（dying）へ移行！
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
// 撃破演出（dying）中は当たり判定をなくす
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
// 描画処理
// ==========================================
function drawWrigglingBranch(startX, startY, angle, length, thickness, waveOffset, isHit, witherRatio) {
ctx.save();
ctx.translate(startX, startY);
// 枯死演出中は枝が力なく下へ垂れ下がる
ctx.rotate(angle + witherRatio * 0.45);
const barkMain = isHit ? "#fef08a" : (witherRatio > 0 ? "#44403c" : "#78716c");
const barkDark = isHit ? "#eab308" : "#1c1917";
const segments = 5;
const segLen = (length * (1 - witherRatio * 0.35)) / segments;
let curX = 0;
let curY = 0;
for (let i = 0; i < segments; i++) {
const t = i / segments;
const wave = Math.sin(midBoss.animTime * 1.4 + waveOffset + i * 0.9) * (4 + i * 2.2) * (1 - witherRatio);
const nextX = curX + segLen;
const nextY = wave;
const w = thickness * (1 - t * 0.72) * (1 - witherRatio * 0.4);
ctx.strokeStyle = barkDark;
ctx.lineWidth = w + 2.5;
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
if (i === 2 && witherRatio < 0.7) {
ctx.beginPath();
ctx.moveTo(nextX, nextY);
ctx.lineTo(nextX + 12, nextY - 14 + wave * 0.4);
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
const armorWhite = isHit ? "#fef08a" : (isDying ? "#cbd5e1" : "#e2e8f0");
const armorGray = isHit ? "#fde047" : "#94a3b8";
const jointDark = isHit ? "#eab308" : "#334155";
const rustColor = "rgba(180, 83, 9, 0.35)";
const leftX = midBoss.leftFootX;
const rightX = midBoss.rightFootX;
const bodyCenterX = (leftX + rightX + footW) / 2;
const crouch = midBoss.crouchOffset || 0;
ctx.save();
// ==========================================
// 撃破演出：ロボから見て後ろ（画面の奥側）へ倒れていく遠近変換
// ==========================================
if (isDying) {
// 1.8秒かけて後ろへ倒れ込み（Y方向に圧縮され、奥へ遠ざかるように縮小する）
const easeFall = fallRatio * fallRatio; // 最初はゆっくり、後半一気に倒れる重力加速
const pivotX = bodyCenterX;
const pivotY = floor.y;
// 倒れる途中の横揺れガタつき
const shakeX = fallRatio < 1 ? Math.sin(midBoss.dyingTimer * 50) * 4 * (1 - fallRatio) : 0;
const scaleX = 1 - easeFall * 0.25;      // 奥へ倒れるので少し細くなる
const scaleY = 1 - easeFall * 0.76;      // 後ろに倒れるため縦の長さがグッと縮む
const fadeAlpha = midBoss.dyingTimer > 1.8 ? Math.max(0, 1 - (midBoss.dyingTimer - 1.8) / 0.7) : 1;
ctx.globalAlpha = fadeAlpha;
ctx.translate(pivotX + shakeX, pivotY);
ctx.scale(scaleX, scaleY);
ctx.translate(-pivotX, -pivotY);
}
ctx.strokeStyle = "#1e293b";
ctx.lineWidth = 2;
// 1. 両脚
const feetXList = Array.of(leftX, rightX);
for (const fx of feetXList) {
const legW = footW * 0.56;
const legX = fx + (footW - legW) / 2;
ctx.fillStyle = jointDark;
ctx.fillRect(legX + 10, footY - 130 + crouch, legW - 20, 140 - crouch);
ctx.fillStyle = armorWhite;
ctx.fillRect(legX, footY - 115 + crouch, legW, 115 - crouch);
ctx.strokeRect(legX, footY - 115 + crouch, legW, 115 - crouch);
ctx.fillStyle = armorGray;
ctx.beginPath();
ctx.arc(fx + footW / 2, footY - 60 + crouch * 0.6, 22, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
}
// 2. 胴体・胸部ブロック
const torsoY = footY - 225 + crouch;
const torsoW = 190;
const torsoH = 115;
const torsoX = bodyCenterX - torsoW / 2;
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 55, torsoY + torsoH - 12, 110, 26);
ctx.fillStyle = armorWhite;
ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
ctx.strokeRect(torsoX, torsoY, torsoW, torsoH);
// 撃破演出中は胸コアの灯りも消える
ctx.fillStyle = isDying ? "#475569" : (midBoss.state === "jump_charge" ? "#ef4444" : "#d97706");
ctx.fillRect(torsoX + 20, torsoY + 26, 36, 52);
ctx.strokeRect(torsoX + 20, torsoY + 26, 36, 52);
ctx.fillStyle = jointDark;
ctx.fillRect(torsoX + 68, torsoY + 22, 54, 62);
ctx.fillStyle = armorGray;
for (let fy = torsoY + 28; fy < torsoY + 78; fy += 9) {
ctx.fillRect(torsoX + 74, fy, 42, 4);
}
ctx.fillStyle = isDying ? "#475569" : "#b45309";
ctx.beginPath();
ctx.arc(torsoX + 154, torsoY + 46, 14, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
// 3. 左右の肩アーマーと腕（倒れるときは腕が少し外に開く）
const armPull = crouch * 0.4 + fallRatio * 18;
const armDirs = Array.of(-1, 1);
for (const dir of armDirs) {
const shoulderX = dir === -1 ? torsoX - 42 - armPull : torsoX + torsoW - 6 + armPull;
ctx.fillStyle = armorWhite;
ctx.fillRect(shoulderX, torsoY - 4, 48, 44);
ctx.strokeRect(shoulderX, torsoY - 4, 48, 44);
const armX = shoulderX + 8;
ctx.fillStyle = armorGray;
ctx.fillRect(armX, torsoY + 40, 32, 85);
ctx.strokeRect(armX, torsoY + 40, 32, 85);
ctx.fillStyle = jointDark;
ctx.fillRect(armX + 4, torsoY + 125, 8, 18);
ctx.fillRect(armX + 20, torsoY + 125, 8, 18);
}
// 4. 大きめの頭部
const headW = 114;
const headH = 82;
const headX = bodyCenterX - headW / 2;
const headY = torsoY - headH - 6;
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 28, headY + headH - 4, 56, 16);
ctx.fillStyle = armorGray;
ctx.fillRect(headX - 16, headY + 24, 16, 32);
ctx.strokeRect(headX - 16, headY + 24, 16, 32);
ctx.fillRect(headX + headW, headY + 24, 16, 32);
ctx.strokeRect(headX + headW, headY + 24, 16, 32);
ctx.fillStyle = jointDark;
ctx.fillRect(headX - 10, headY - 18, 5, 42);
ctx.fillRect(headX + headW + 5, headY - 18, 5, 42);
ctx.fillStyle = armorWhite;
ctx.beginPath();
ctx.moveTo(headX + 12, headY);
ctx.lineTo(headX + headW - 12, headY);
ctx.lineTo(headX + headW, headY + 22);
ctx.lineTo(headX + headW - 6, headY + headH);
ctx.lineTo(headX + 6, headY + headH);
ctx.lineTo(headX, headY + 22);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.fillStyle = "#1e293b";
ctx.fillRect(headX + 12, headY + 24, headW - 24, 28);
const eyeOffsets = Array.of(-24, 24);
for (const eo of eyeOffsets) {
const ex = bodyCenterX + eo;
const ey = headY + 38;
ctx.fillStyle = "#475569";
ctx.beginPath();
ctx.arc(ex, ey, 13, 0, Math.PI * 2);
ctx.fill();
// 撃破演出中はカメラアイの光が消えて真っ暗になる
if (isDying) {
ctx.fillStyle = "#0f172a";
ctx.beginPath();
ctx.arc(ex, ey, 9, 0, Math.PI * 2);
ctx.fill();
} else {
const isAngryEye = midBoss.state === "jump_charge" || midBoss.state === "beam_attack";
ctx.fillStyle = isHit ? "#ffffff" : (isAngryEye ? "#ef4444" : "#f97316");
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
ctx.fillStyle = jointDark;
ctx.fillRect(bodyCenterX - 20, headY + 58, 40, 4);
ctx.fillRect(bodyCenterX - 16, headY + 65, 32, 4);
// 5. 地面を踏み潰す二本足パーツ（後ろに倒れるときはつま先が少し浮き上がる）
const toeLift = fallRatio * 16;
for (const fx of feetXList) {
const topY = footY + footH * 0.25 - toeLift;
const botY = footY + footH;
ctx.fillStyle = armorWhite;
ctx.beginPath();
ctx.moveTo(fx + 18, topY);
ctx.lineTo(fx + footW - 18, topY);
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
ctx.fillStyle = i === 1 ? armorWhite : armorGray;
ctx.fillRect(tx + 3, topY + 18, toeW - 6, botY - topY - 18);
ctx.strokeRect(tx + 3, topY + 18, toeW - 6, botY - topY - 18);
ctx.fillStyle = "#facc15";
ctx.fillRect(tx + 8, botY - 10, toeW - 16, 6);
}
if (!isHit) {
ctx.fillStyle = rustColor;
ctx.fillRect(fx + 14, topY + 8, 24, 14);
}
}
// 6. 即死ビーム描画
if (midBoss.state === "beam_attack") {
const eyeY = headY + 38;
const targetLeft = midBoss.leftFootX + midBoss.w;
const targetRight = midBoss.rightFootX;
const targetCenter = (targetLeft + targetRight) / 2;
if (midBoss.beamProgress <= 0) {
for (const eo of eyeOffsets) {
const ex = bodyCenterX + eo;
ctx.fillStyle = "rgba(239, 68, 68, 0.7)";
ctx.beginPath();
ctx.arc(ex, eyeY, 18 + Math.sin(midBoss.stateTimer * 60) * 6, 0, Math.PI * 2);
ctx.fill();
}
} else {
const beamAlpha = midBoss.beamProgress;
ctx.fillStyle = "rgba(239, 68, 68, " + (0.75 * beamAlpha) + ")";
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
// ==========================================
// STAGE 2：超巨大廃墟ロボの描画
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
ctx.fillStyle = "#57534e";
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 1.5;
ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
ctx.strokeRect(-d.w / 2, -d.h / 2, d.w, d.h);
ctx.fillStyle = "#4d7c0f";
ctx.fillRect(-d.w / 2, -d.h / 2, d.w, 4);
ctx.restore();
}
// 撃破演出中はHPバーを隠す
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
ctx.fillStyle = "#1e293b";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(midBoss.name, GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
return;
}
// ==========================================
// STAGE 1：呪われた大樹の描画（枯死演出対応）
// ==========================================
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
ctx.fillStyle = "#57534e";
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
// 枯れて干からびて縮みながら、最後は消えていく変換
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
drawWrigglingBranch(x + 28, y + 6,  -1.85, 46, 7, 0.0, isHit, witherRatio);
drawWrigglingBranch(x + 68, y + 8,  -0.75, 42, 6, 1.5, isHit, witherRatio);
drawWrigglingBranch(x + 14, y + 52, -2.55, 58, 9, 0.8, isHit, witherRatio);
drawWrigglingBranch(x + 18, y + 72,  2.85, 44, 6, 2.2, isHit, witherRatio);
drawWrigglingBranch(x + w - 14, y + 48, -0.45, 56, 9, 1.2, isHit, witherRatio);
drawWrigglingBranch(x + w - 16, y + 68,  0.25, 42, 6, 2.9, isHit, witherRatio);
// 枯死演出中は幹の色が黒っぽく干からびる
ctx.fillStyle = isHit ? "#fef08a" : (isDying ? "#44403c" : "#78716c");
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 2.2;
ctx.beginPath();
ctx.moveTo(x + 16, y + 8);
ctx.lineTo(x + w - 16, y + 8);
ctx.lineTo(x + w - 10, y + h - 22);
ctx.lineTo(x + w + 12, y + h);
ctx.lineTo(x - 12, y + h);
ctx.lineTo(x + 10, y + h - 22);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.fillStyle = isHit ? "#eab308" : (isDying ? "#1c1917" : "#451a03");
ctx.beginPath();
ctx.ellipse(cx, y + 8, w / 2 - 16, 6, 0, 0, Math.PI * 2);
ctx.fill();
ctx.stroke();
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 1.4;
const barkLines = Array.of(24, 34, 62, 72);
for (const bx of barkLines) {
ctx.beginPath();
ctx.moveTo(x + bx, y + 14);
ctx.lineTo(x + bx + (bx < 48 ? -4 : 4), y + h - 4);
ctx.stroke();
}
for (let rx = x + 18; rx <= x + w - 18; rx += 9) {
ctx.beginPath();
ctx.moveTo(rx, y + 76);
ctx.lineTo(rx + (rx - cx) * 0.25, y + h);
ctx.stroke();
}
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 2.5;
ctx.beginPath();
ctx.moveTo(cx - 22, y + 34);
ctx.lineTo(cx - 4, y + 43);
ctx.lineTo(cx + 4, y + 43);
ctx.lineTo(cx + 22, y + 34);
ctx.stroke();
const eyeOffsets = Array.of(-13, 13);
for (const eyeOffset of eyeOffsets) {
const ex = cx + eyeOffset;
const ey = y + 48;
ctx.fillStyle = "#1c1917";
ctx.beginPath();
ctx.arc(ex, ey, 8.5, 0, Math.PI * 2);
ctx.fill();
// 枯死演出中は赤い瞳の光が消えて暗い空洞になる
if (!isDying) {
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
ctx.fillStyle = "#1c1917";
ctx.beginPath();
ctx.moveTo(cx - 18, y + 69);
ctx.quadraticCurveTo(cx, y + 58, cx + 18, y + 69);
ctx.quadraticCurveTo(cx, y + 65, cx - 18, y + 69);
ctx.closePath();
ctx.fill();
ctx.fillStyle = isDying ? "#78716c" : "#f5f5f4";
ctx.fillRect(cx - 12, y + 63, 24, 4);
ctx.strokeStyle = "#1c1917";
ctx.lineWidth = 1;
for (let tx = cx - 8; tx <= cx + 8; tx += 4) {
ctx.beginPath();
ctx.moveTo(tx, y + 63);
ctx.lineTo(tx, y + 67);
ctx.stroke();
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