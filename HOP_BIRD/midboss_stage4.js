// ステージ4中ボス：紫雷の魔導騎士（横向き人間サイズ・豪華エフェクト版）

let stage4MidBoss = null;
let s4LightningPillars = Array.of();
let s4ArcaneSlashes = Array.of();
let s4Afterimages = Array.of();

function resetStage4MidBoss() {
  stage4MidBoss = null;
  s4LightningPillars = Array.of();
  s4ArcaneSlashes = Array.of();
  s4Afterimages = Array.of();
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
  s4ArcaneSlashes = Array.of();
  s4Afterimages = Array.of();

  if (typeof bars !== "undefined") {
    bars = Array.of();
  }

  triggerShake(0.35, 9);

  // プレイヤー(32x32)より一回り大きい普通の人間サイズ(36x46)
  const w = 36;
  const h = 46;
  stage4MidBoss = {
    name: "紫雷の魔導騎士 ARCANE KNIGHT",
    x: GAME_WIDTH - 130,
    y: -90,
    w: w,
    h: h,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: 45,
    maxHp: 45,
    hitTimer: 0,
    animTime: 0,
    state: "entering", // "entering" | "idle" | "dash_prep" | "dash_slash" | "lightning_cast" | "wave_combo" | "dying"
    stateTimer: 0,
    attackIndex: 0,
    slashCount: 0,
    slashHitDone: false,
    dashHitDone: false,
    dyingTimer: 0,
    exploded: false,
    alive: true
  };
}

function damageStage4MidBoss(amount = 1, hitPosX = null) {
  if (!stage4MidBoss || !stage4MidBoss.alive || stage4MidBoss.state === "dying" || stage4MidBoss.state === "entering") {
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
    s4ArcaneSlashes = Array.of();
    combo += 1;
    spawnHitEffect(cx, cy, "#e879f9");
    triggerShake(0.5, 12);
  }
}

function updateStage4MidBoss(dt) {
  if (!stage4MidBoss || !stage4MidBoss.alive) {
    return;
  }

  const b = stage4MidBoss;
  b.animTime += dt;

  if (b.hitTimer > 0) {
    b.hitTimer = Math.max(0, b.hitTimer - dt);
  }

  // 残像フェード更新
  for (const af of s4Afterimages) {
    af.life -= dt;
  }
  s4Afterimages = s4Afterimages.filter((af) => af.life > 0);

  // 落雷ピラー更新
  for (const lp of s4LightningPillars) {
    if (lp.phase === "warn") {
      lp.timer -= dt;
      if (lp.timer <= 0) {
        lp.phase = "strike";
        lp.timer = 0.32;
        triggerShake(0.22, 10);
        spawnSparks(lp.x + lp.w / 2, floor.y - 6, 18, "#e879f9");
        spawnSparks(lp.x + lp.w / 2, floor.y - 6, 12, "#38bdf8");
      }
    } else {
      lp.timer -= dt;
      if (lp.timer <= 0) {
        lp.alive = false;
      }
    }
  }
  s4LightningPillars = s4LightningPillars.filter((lp) => lp.alive);

  // 紫電斬撃波更新
  for (const sl of s4ArcaneSlashes) {
    sl.x += sl.vx * dt;
    sl.y += sl.vy * dt;
    sl.life -= dt;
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
    b.dyingTimer += dt;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;

    if (b.dyingTimer < 1.3) {
      if (Math.random() < 0.75) {
        spawnSparks(
          b.x + Math.random() * b.w,
          b.y + Math.random() * b.h,
          5,
          Math.random() < 0.5 ? "#c084fc" : "#38bdf8"
        );
      }
    } else if (!b.exploded) {
      b.exploded = true;
      triggerShake(0.65, 16);
      spawnSparks(cx, cy, 55, "#e879f9");
      spawnSparks(cx, cy, 45, "#38bdf8");
      spawnSparks(cx, cy, 35, "#ffffff");
    }

    if (b.dyingTimer >= 1.9) {
      b.alive = false;
      score += 10;
    }
    return;
  }

  // 2. 紫雷降臨登場
  if (b.state === "entering") {
    b.stateTimer += dt;
    b.vy += 1900 * dt;
    b.y += b.vy * dt;
    if (Math.random() < 0.8) {
      spawnSparks(b.x + b.w / 2, b.y + b.h / 2, 3, "#c084fc");
    }
    if (b.y >= floor.y - b.h) {
      b.y = floor.y - b.h;
      b.vy = 0;
      b.state = "idle";
      b.stateTimer = 0.75;
      triggerShake(0.45, 14);
      spawnSparks(b.x + b.w / 2, floor.y - 4, 34, "#e879f9");
      spawnSparks(b.x + b.w / 2, floor.y - 4, 24, "#38bdf8");
    }
    return;
  }

  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
  const bcx = b.x + b.w / 2;
  const bcy = b.y + b.h / 2;

  // 3. 待機・間合い調整（地面を滑るように素早く移動）
  if (b.state === "idle") {
    b.facing = pcx < bcx ? -1 : 1;
    const desiredDist = 165;
    const dist = Math.abs(pcx - bcx);
    if (dist > desiredDist + 20) {
      b.x += b.facing * 170 * dt;
    } else if (dist < desiredDist - 35) {
      b.x -= b.facing * 140 * dt;
    }
    b.x = Math.max(24, Math.min(GAME_WIDTH - b.w - 24, b.x));
    b.y = floor.y - b.h;

    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      const pattern = b.attackIndex % 3;
      b.attackIndex += 1;

      if (pattern === 0) {
        // 技1：紫電一閃・残像突進斬り
        b.state = "dash_prep";
        b.stateTimer = 0.42;
        b.dashHitDone = false;
        triggerShake(0.12, 5);
      } else if (pattern === 1) {
        // 技2：魔導落雷陣（5本の紫雷柱）
        b.state = "lightning_cast";
        b.stateTimer = 0.95;
        spawnStage4LightningWave();
      } else {
        // 技3：次元紫電斬撃波（3連射）
        b.state = "wave_combo";
        b.stateTimer = 0.18;
        b.slashCount = 0;
      }
    }
    return;
  }

  // 4. 技1：紫電一閃の溜め
  if (b.state === "dash_prep") {
    b.facing = pcx < bcx ? -1 : 1;
    b.stateTimer -= dt;
    if (Math.random() < 0.7) {
      spawnSparks(bcx, bcy, 3, "#e879f9");
    }
    if (b.stateTimer <= 0) {
      b.state = "dash_slash";
      b.stateTimer = 0.24;
      b.vx = b.facing * 980;
      triggerShake(0.25, 11);
      spawnSparks(bcx, bcy, 24, "#38bdf8");
    }
    return;
  }

  // 5. 技1：超高速残像突進
  if (b.state === "dash_slash") {
    b.stateTimer -= dt;
    s4Afterimages.push({
      x: b.x,
      y: b.y,
      facing: b.facing,
      life: 0.24,
      maxLife: 0.24
    });

    b.x += b.vx * dt;
    b.x = Math.max(16, Math.min(GAME_WIDTH - b.w - 16, b.x));

    const slashBox = {
      x: b.facing === 1 ? b.x : b.x - 34,
      y: b.y - 4,
      w: b.w + 34,
      h: b.h + 4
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
      b.stateTimer = 0.85;
    }
    return;
  }

  // 6. 技2：魔導落雷陣の詠唱硬直
  if (b.state === "lightning_cast") {
    b.facing = pcx < bcx ? -1 : 1;
    b.stateTimer -= dt;
    if (Math.random() < 0.5) {
      spawnSparks(bcx, b.y - 6, 2, "#38bdf8");
    }
    if (b.stateTimer <= 0) {
      b.state = "idle";
      b.stateTimer = 0.8;
    }
    return;
  }

  // 7. 技3：次元紫電斬撃波（3連射）
  if (b.state === "wave_combo") {
    b.facing = pcx < bcx ? -1 : 1;
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      fireStage4ArcaneSlash(b.slashCount);
      b.slashCount += 1;
      if (b.slashCount >= 3) {
        b.state = "idle";
        b.stateTimer = 0.95;
      } else {
        b.stateTimer = 0.24;
      }
    }
  }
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
  const spd = 470;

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
  if (!stage4MidBoss || !stage4MidBoss.alive || stage4MidBoss.state === "dying" || stage4MidBoss.state === "entering") {
    return;
  }

  const b = stage4MidBoss;

  // 通常斬撃（水色斬撃）との当たり判定
  for (const bul of bullets) {
    if (!bul.alive) continue;
    if (aabb(bul, b)) {
      bul.alive = false;
      damageStage4MidBoss(1, bul.x + bul.w / 2);
    }
  }
  bullets = bullets.filter((bul) => bul.alive);

  // 本体接触＆踏みつけ判定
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

  // 落雷ピラーとの当たり判定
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

  // 紫電斬撃波との当たり判定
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
// 横向き紫雷の魔導騎士＆豪華エフェクト描画
// ==========================================
function drawStage4KnightSprite(cx, cy, facing, animTime, state, stateTimer, isHit) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(facing * 1.15, 1.15);

  const armorDark = isHit ? "#ffffff" : "#1e293b";
  const armorMid = isHit ? "#f3e8ff" : "#475569";
  const armorRim = isHit ? "#fef08a" : "#e2e8f0";
  const capeDark = isHit ? "#e9d5ff" : "#581c87";
  const capeLight = isHit ? "#ffffff" : "#9333ea";
  const eyeGlow = isHit ? "#ffffff" : "#f0abfc";

  const bob = state === "dash_slash" ? 2 : Math.sin(animTime * 6) * 1.4;
  const capeWave = Math.sin(animTime * 9) * 4;

  // 0. 背後の紫電オーラ（暗い背景から輪郭を浮かび上がらせる）
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
  aura.addColorStop(0, "rgba(192, 132, 252, 0.42)");
  aura.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();

  // 1. 背後になびく紫の大マント（横向きシルエット）
  ctx.fillStyle = capeDark;
  ctx.strokeStyle = "#c084fc";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-2, -13 + bob);
  ctx.quadraticCurveTo(-18, -15 + capeWave * 0.5, -28, -4 + capeWave);
  ctx.quadraticCurveTo(-24, 10 + capeWave * 0.8, -26, 20 + capeWave);
  ctx.lineTo(-10, 18 + bob);
  ctx.lineTo(-4, -4 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = capeLight;
  ctx.beginPath();
  ctx.moveTo(-3, -12 + bob);
  ctx.quadraticCurveTo(-15, -13 + capeWave * 0.4, -24, -5 + capeWave * 0.8);
  ctx.quadraticCurveTo(-14, -3 + capeWave * 0.5, -4, -6 + bob);
  ctx.closePath();
  ctx.fill();

  // 2. 奥側の脚（黒鋼のグリーヴ）
  ctx.fillStyle = armorDark;
  ctx.strokeStyle = armorRim;
  ctx.lineWidth = 1.0;
  ctx.fillRect(-5, 6 + bob * 0.4, 5, 16);
  ctx.strokeRect(-5, 6 + bob * 0.4, 5, 16);

  // 3. 胴体・胸甲＆腰の鋭角タセット（サイドアーマー）
  ctx.save();
  const lean = state === "dash_slash" ? 0.32 : (state === "dash_prep" ? -0.18 : 0.08);
  ctx.translate(0, bob);
  ctx.rotate(lean);

  // 胸甲
  ctx.fillStyle = armorDark;
  ctx.strokeStyle = armorRim;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-7, -11);
  ctx.lineTo(8, -11);
  ctx.lineTo(10, -2);
  ctx.lineTo(5, 7);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 胸甲の銀ハイライト
  ctx.fillStyle = armorMid;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7, -10);
  ctx.lineTo(8, -2);
  ctx.lineTo(2, 4);
  ctx.closePath();
  ctx.fill();

  // 首元の紫マフラー＆星型ブローチ
  ctx.fillStyle = capeLight;
  ctx.beginPath();
  ctx.ellipse(1, -11, 9, 4.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e9d5ff";
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // 星型シルバーブローチ
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(6, -13);
  ctx.lineTo(7.5, -10);
  ctx.lineTo(10, -10);
  ctx.lineTo(7.5, -8.5);
  ctx.lineTo(6, -6);
  ctx.lineTo(4.5, -8.5);
  ctx.lineTo(2, -10);
  ctx.lineTo(4.5, -10);
  ctx.closePath();
  ctx.fill();

  // 腰の鋭角サイドアーマー
  ctx.fillStyle = armorDark;
  ctx.strokeStyle = armorRim;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.lineTo(7, 4);
  ctx.lineTo(11, 13);
  ctx.lineTo(2, 11);
  ctx.lineTo(-8, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 4. 頭部・王冠状の3本角兜＆紫に光るスリットアイ（横向き）
  ctx.fillStyle = armorDark;
  ctx.strokeStyle = armorRim;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-6, -13);
  ctx.lineTo(-6, -21);
  ctx.lineTo(2, -23);
  ctx.lineTo(9, -18);
  ctx.lineTo(7, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 王冠状の鋭い角（前・中央・後）
  ctx.fillStyle = armorMid;
  ctx.beginPath();
  ctx.moveTo(-1, -22);
  ctx.lineTo(1, -33);
  ctx.lineTo(3, -21);
  ctx.moveTo(4, -20);
  ctx.lineTo(8, -28);
  ctx.lineTo(7, -18);
  ctx.moveTo(-5, -20);
  ctx.lineTo(-8, -27);
  ctx.lineTo(-3, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 紫に鋭く光るスリットアイ
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.moveTo(2, -17);
  ctx.lineTo(8, -16.5);
  ctx.lineTo(4, -15);
  ctx.closePath();
  ctx.fill();

  // 5. 手前側の腕・鋭角肩当て＆魔導剣
  let armRot = -0.25;
  if (state === "dash_prep") {
    armRot = -1.6;
  } else if (state === "dash_slash") {
    armRot = 0.85;
  } else if (state === "lightning_cast") {
    armRot = -1.9;
  } else if (state === "wave_combo") {
    armRot = -0.8 + Math.sin(stateTimer * 35) * 0.9;
  }

  ctx.save();
  ctx.translate(-1, -7);
  ctx.rotate(armRot);

  ctx.fillStyle = armorDark;
  ctx.strokeStyle = armorRim;
  ctx.lineWidth = 1.0;
  ctx.fillRect(-2, 0, 5, 13);
  ctx.strokeRect(-2, 0, 5, 13);

  // 魔導細剣（紫電のオーラ付き）
  ctx.save();
  ctx.translate(0, 12);
  ctx.rotate(-1.35);

  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(-4, -1, 8, 2.5);
  ctx.fillStyle = "#334155";
  ctx.fillRect(-1, -5, 2, 4);

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-2.0, 1.5);
  ctx.lineTo(2.0, 1.5);
  ctx.lineTo(0, 27);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#e879f9";
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, 28);
  ctx.stroke();
  ctx.restore();

  // 鋭角肩当て（ポールダロン）
  ctx.fillStyle = armorDark;
  ctx.strokeStyle = armorRim;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, -3);
  ctx.lineTo(5, -4);
  ctx.lineTo(7, 4);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // 腕の終了
  ctx.restore(); // 胴体の終了

  // 6. 手前側の脚＆膝の鋭角トゲ
  const stride = state === "dash_slash" ? 4 : Math.sin(animTime * 6) * 1.5;
  ctx.fillStyle = armorDark;
  ctx.strokeStyle = armorRim;
  ctx.lineWidth = 1.2;
  ctx.fillRect(1 + stride * 0.4, 6 + bob * 0.3, 6, 17);
  ctx.strokeRect(1 + stride * 0.4, 6 + bob * 0.3, 6, 17);

  ctx.fillStyle = armorMid;
  ctx.beginPath();
  ctx.moveTo(6 + stride * 0.4, 11);
  ctx.lineTo(11 + stride * 0.4, 8);
  ctx.lineTo(7 + stride * 0.4, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // 騎士全体の終了
}

function drawStage4MidBoss() {
  if (!stage4MidBoss || !stage4MidBoss.alive) {
    return;
  }

  const b = stage4MidBoss;
  const isDying = b.state === "dying";
  const isHit = b.hitTimer > 0;

  // 1. 残像描画（紫電の軌跡）
  for (const af of s4Afterimages) {
    const alpha = (af.life / af.maxLife) * 0.45;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawStage4KnightSprite(af.x + b.w / 2, af.y + b.h / 2, af.facing, b.animTime, "dash_slash", 0, true);
    ctx.restore();
  }

  // 2. 落雷ピラーの豪華描画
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

  // 3. 騎士本体描画
  if (!isDying || b.dyingTimer < 1.35) {
    ctx.save();
    if (isDying) {
      ctx.translate(Math.sin(b.dyingTimer * 70) * 4, Math.cos(b.dyingTimer * 60) * 2);
    }

    if (b.state === "dash_prep" || b.state === "lightning_cast") {
      const ringR = 26 + Math.sin(b.animTime * 25) * 4;
      ctx.strokeStyle = "rgba(232, 121, 249, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, floor.y - 2, ringR, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawStage4KnightSprite(
      b.x + b.w / 2,
      b.y + b.h / 2,
      b.facing,
      b.animTime,
      b.state,
      b.stateTimer,
      isHit
    );
    ctx.restore();
  }

  // 4. 突進斬りの巨大紫電スラッシュ弧
  if (b.state === "dash_slash") {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.scale(b.facing, 1);

    ctx.fillStyle = "rgba(217, 70, 239, 0.35)";
    ctx.beginPath();
    ctx.arc(8, 0, 38, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#f5d0fe";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, 0, 36, -Math.PI * 0.45, Math.PI * 0.45);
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

    ctx.fillStyle = "#e879f9";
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
const barW = 250;
const barX = GAME_WIDTH / 2 - barW / 2;
ctx.fillStyle = "#141024";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = "#c084fc";
ctx.fillRect(barX, 14, barW * (b.hp / b.maxHp), 11);
ctx.strokeStyle = "#e8eeff";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 11);
ctx.fillStyle = "#f5d0fe";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(b.name, GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}
}