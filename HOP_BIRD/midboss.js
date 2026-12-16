// 中ボス：ステージごとの中ボス管理
// STAGE 1：呪われた大樹
// STAGE 2：泥濘の鋼鉄巨兵
// STAGE 3：深淵の紫竜 ABYSS WYVERN（HP半分で第二形態：画面外超高速突進＆接近爪3連撃パリィ・ひるみ）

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
      phase2: false,
      facing: -1, // -1: 左向き, 1: 右向き
      state: "entering",
      stateTimer: 0,
      attackCooldown: 1.7,
      counterCooldown: 0,
      spinAngle: 0,
      tailReach: 0,
      breathAngle: Math.PI,
      pendingCounterBullet: null,
      // 第二形態：画面外突進＆爪3連撃パリィ用パラメータ
      dashStartX: 0,
      dashStartY: 0,
      dashVx: 0,
      dashVy: 0,
      dashHitDone: false,
      nextP2Attack: "dash", // "dash" | "claw"
      clawComboCount: 0,
      parrySuccessCount: 0,
      clawWindupProgress: 0,
      clawSlashProgress: 0,
      clawHitDone: false,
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

function playDragonParryClashSe() {
  if (typeof masterVolume !== "undefined" && masterVolume <= 0) {
    return;
  }
  const ctxAudio = typeof ensureSeAudioCtx === "function" ? ensureSeAudioCtx() : null;
  if (!ctxAudio) {
    return;
  }
  const now = ctxAudio.currentTime;
  const vol = (typeof masterVolume !== "undefined" ? masterVolume : 0.7) * 0.55;

  // 金属が激しく弾き合う高音クラッシュ
  const osc1 = ctxAudio.createOscillator();
  const gain1 = ctxAudio.createGain();
  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(1480, now);
  osc1.frequency.exponentialRampToValueAtTime(3600, now + 0.05);
  osc1.frequency.exponentialRampToValueAtTime(1850, now + 0.28);

  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.linearRampToValueAtTime(vol, now + 0.015);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

  osc1.connect(gain1);
  gain1.connect(ctxAudio.destination);
  osc1.start(now);
  osc1.stop(now + 0.32);

  // 重厚な衝撃低音
  const osc2 = ctxAudio.createOscillator();
  const gain2 = ctxAudio.createGain();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(180, now);
  osc2.frequency.exponentialRampToValueAtTime(48, now + 0.25);

  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.linearRampToValueAtTime(vol * 0.9, now + 0.02);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

  osc2.connect(gain2);
  gain2.connect(ctxAudio.destination);
  osc2.start(now);
  osc2.stop(now + 0.29);
}

// ドラゴンのダメージ無効状態判定（登場中・画面外離脱・画面外突進中は無敵）
function isDragonInvulnerable() {
  if (!midBoss || midBoss.type !== "dragon") {
    return false;
  }
  const invulnStates = Array.of(
    "entering",
    "phase2_retreat",
    "offscreen_wait",
    "offscreen_warn",
    "offscreen_dash"
  );
  return invulnStates.includes(midBoss.state);
}

// 爪攻撃の当たり判定ボックスを取得
function getDragonClawHitBox() {
  const reachW = 78;
  const reachH = 88;
  const hx = midBoss.facing === -1
    ? midBoss.x - 16
    : midBoss.x + midBoss.w - reachW + 16;
  return {
    x: hx,
    y: midBoss.y + midBoss.h - reachH + 8,
    w: reachW,
    h: reachH
  };
}

// プレイヤーの右クリック大攻撃によるドラゴン爪パリィ判定
function tryParryDragonClaw(attackHitBox) {
  if (!midBoss || !midBoss.alive || midBoss.type !== "dragon") {
    return false;
  }
  // 爪の振りかぶり後半（タイミング合わせ）または振り下ろし判定中に大攻撃を重ねるとパリィ成立
  const canParryState =
    (midBoss.state === "claw_windup" && midBoss.stateTimer >= 0.24) ||
    midBoss.state === "claw_slash";

  if (!canParryState) {
    return false;
  }

  const clawBox = getDragonClawHitBox();
  if (!aabb(attackHitBox, clawBox)) {
    return false;
  }

  // パリィ成功！
  playDragonParryClashSe();
  dragonCounterFlashTimer = 0.16;
  midBoss.parrySuccessCount += 1;
  midBoss.clawHitDone = true;

  const clashX = (attackHitBox.x + attackHitBox.w / 2 + clawBox.x + clawBox.w / 2) / 2;
  const clashY = clawBox.y + clawBox.h * 0.45;
  spawnSparks(clashX, clashY, 26, "#fef08a");
  spawnSparks(clashX, clashY, 18, "#38bdf8");
  triggerShake(0.28, 12);

  // プレイヤーも少し後ろへ弾かれて連撃を見やすくする
  player.x = Math.max(12, Math.min(GAME_WIDTH - player.w - 12, player.x + midBoss.facing * 24));

  if (midBoss.parrySuccessCount >= 3) {
    // 3回連続パリィ成功：ドラゴンが大きくひるんで攻撃が通るようになる
    midBoss.state = "staggered";
    midBoss.stateTimer = 0;
    midBoss.clawComboCount = 0;
    midBoss.parrySuccessCount = 0;
    triggerShake(0.55, 16);
    spawnSparks(midBoss.x + midBoss.w / 2, midBoss.y + midBoss.h / 2, 42, "#c084fc");
  } else {
    // 次の爪連撃へ移行
    midBoss.clawComboCount += 1;
    if (midBoss.clawComboCount < 3) {
      midBoss.state = "claw_windup";
      midBoss.stateTimer = 0;
      midBoss.clawWindupProgress = 0;
      midBoss.clawSlashProgress = 0;
      midBoss.clawHitDone = false;
    } else {
      midBoss.state = "phase2_retreat";
      midBoss.stateTimer = 0;
      midBoss.nextP2Attack = "dash";
    }
  }
  return true;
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
      : (midBoss.state === "staggered" ? 2.5 : (midBoss.state === "gust_windup" || midBoss.state === "gust_blast" ? 13.0 : 6.4));
    midBoss.wingPhase += dt * flapSpeed;

    if (midBoss.counterCooldown > 0) {
      midBoss.counterCooldown = Math.max(0, midBoss.counterCooldown - dt);
    }
    if (dragonCounterFlashTimer > 0) {
      dragonCounterFlashTimer = Math.max(0, dragonCounterFlashTimer - dt);
    }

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

    for (const rs of dragonReflectedSlashes) {
      const pcx = player.x + player.w / 2;
      const pcy = player.y + player.h / 2;
      const ang = Math.atan2(pcy - rs.y, pcx - rs.x);
      rs.vx += Math.cos(ang) * 980 * dt;
      rs.vy += Math.sin(ang) * 980 * dt;
      const spd = Math.hypot(rs.vx, rs.vy);
      if (spd > 680) {
        rs.vx = (rs.vx / spd) * 680;
        rs.vy = (rs.vy / spd) * 680;
      }
      rs.x += rs.vx * dt;
      rs.y += rs.vy * dt;
      rs.rot += 16 * dt;
      rs.life -= dt;
      if (rs.life <= 0 || rs.x < -80 || rs.x > GAME_WIDTH + 80 || rs.y < -80 || rs.y > floor.y + 40) {
        rs.alive = false;
      }
    }
    dragonReflectedSlashes = dragonReflectedSlashes.filter((rs) => rs.alive);

    for (const ep of dragonExplosionParts) {
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      ep.vy += 420 * dt;
      ep.size *= Math.pow(0.25, dt);
      ep.life -= dt;
      if (ep.life <= 0) {
        ep.alive = false;
      }
    }
    dragonExplosionParts = dragonExplosionParts.filter((ep) => ep.alive);

    // 撃破演出
    if (midBoss.state === "dying") {
      midBoss.dyingTimer += dt;
      midBoss.y += 28 * dt;
      if (Math.random() < 0.65) {
        const ex = midBoss.x + Math.random() * midBoss.w;
        const ey = midBoss.y + Math.random() * midBoss.h;
        dragonExplosionParts.push({
          x: ex,
          y: ey,
          vx: (Math.random() - 0.5) * 260,
          vy: -120 - Math.random() * 200,
          size: 16 + Math.random() * 18,
          color: Math.random() < 0.5 ? "#c084fc" : "#fde047",
          life: 0.45,
          alive: true
        });
      }
      if (midBoss.dyingTimer >= 1.5 && !midBoss.exploded) {
        midBoss.exploded = true;
        triggerShake(0.65, 18);
        spawnSparks(midBoss.x + midBoss.w / 2, midBoss.y + midBoss.h / 2, 65, "#c084fc");
        spawnSparks(midBoss.x + midBoss.w / 2, midBoss.y + midBoss.h / 2, 45, "#fef08a");
        if (typeof playBossDefeatSe === "function") {
          playBossDefeatSe();
        }
      }
      if (midBoss.dyingTimer >= 2.0) {
        midBoss.alive = false;
        dragonFlames = Array.of();
        dragonWindWaves = Array.of();
        dragonReflectedSlashes = Array.of();
      }
      return;
    }

    // HP半分以下で第二形態へ強制移行（無敵状態で画面外へ離脱）
    if (!midBoss.phase2 && midBoss.hp <= midBoss.maxHp * 0.5) {
      midBoss.phase2 = true;
      midBoss.state = "phase2_retreat";
      midBoss.stateTimer = 0;
      midBoss.nextP2Attack = "dash";
      midBoss.clawComboCount = 0;
      midBoss.parrySuccessCount = 0;
      dragonFlames = Array.of();
      dragonWindWaves = Array.of();
      dragonReflectedSlashes = Array.of();
      triggerShake(0.45, 13);
      spawnSparks(midBoss.x + midBoss.w / 2, midBoss.y + midBoss.h / 2, 40, "#a855f7");
    }

    // 登場演出
    if (midBoss.state === "entering") {
      midBoss.x -= 190 * dt;
      midBoss.y = midBoss.baseY + Math.sin(midBoss.animTime * 1.4) * 10;
      if (midBoss.x <= midBoss.targetX) {
        midBoss.x = midBoss.targetX;
        midBoss.state = "idle";
        midBoss.stateTimer = 0;
      }
      return;
    }

    // ------------------------------------------
    // 第二形態専用ステート（HP半分以下）
    // ------------------------------------------
    if (midBoss.phase2) {
      // 1. 画面外へ上昇離脱（無敵）
      if (midBoss.state === "phase2_retreat") {
        midBoss.stateTimer += dt;
        midBoss.y -= 440 * dt;
        midBoss.x += (GAME_WIDTH * 0.5 - midBoss.w * 0.5 - midBoss.x) * 3.0 * dt;
        if (midBoss.y + midBoss.h < -50) {
          midBoss.y = -260;
          midBoss.state = "offscreen_wait";
          midBoss.stateTimer = 0;
        }
        return;
      }

      // 2. 画面外待機（無敵）
      if (midBoss.state === "offscreen_wait") {
        midBoss.stateTimer += dt;
        if (midBoss.stateTimer >= 0.75) {
          if (midBoss.nextP2Attack === "dash") {
            // プレイヤーめがけて画面外から超高速突進の準備
            const side = Math.random() < 0.5 ? -1 : 1;
            const pcx = player.x + player.w / 2;
            const pcy = player.y + player.h / 2;
            midBoss.dashStartX = side === -1 ? -midBoss.w - 60 : GAME_WIDTH + 60;
            midBoss.dashStartY = 20 + Math.random() * 140;
            midBoss.x = midBoss.dashStartX;
            midBoss.y = midBoss.dashStartY;
            midBoss.facing = side === -1 ? 1 : -1;

            const startCx = midBoss.dashStartX + midBoss.w / 2;
            const startCy = midBoss.dashStartY + midBoss.h / 2;
            const ang = Math.atan2(pcy - startCy, pcx - startCx);
            // 反応できるかできないかギリギリの超高速突進速度
            const dashSpeed = 1650;
            midBoss.dashVx = Math.cos(ang) * dashSpeed;
            midBoss.dashVy = Math.sin(ang) * dashSpeed;
            midBoss.dashHitDone = false;

            midBoss.state = "offscreen_warn";
            midBoss.stateTimer = 0;
          } else {
            // 接近して爪3連撃を仕掛けるため地上付近へ降りてくる
            const pcx = player.x + player.w / 2;
            const spawnRight = pcx < GAME_WIDTH * 0.55;
            midBoss.facing = spawnRight ? -1 : 1;
            midBoss.x = spawnRight ? GAME_WIDTH + 30 : -midBoss.w - 30;
            midBoss.y = floor.y - midBoss.h + 4;
            midBoss.state = "claw_approach";
            midBoss.stateTimer = 0;
            midBoss.clawComboCount = 0;
            midBoss.parrySuccessCount = 0;
          }
        }
        return;
      }

      // 3. 突進直前の極短予兆（0.24秒だけ殺気ライン表示・無敵）
      if (midBoss.state === "offscreen_warn") {
        midBoss.stateTimer += dt;
        if (midBoss.stateTimer >= 0.24) {
          midBoss.state = "offscreen_dash";
          midBoss.stateTimer = 0;
          triggerShake(0.25, 11);
        }
        return;
      }

      // 4. 画面外からの超高速突進（無敵）
      if (midBoss.state === "offscreen_dash") {
        midBoss.stateTimer += dt;
        midBoss.x += midBoss.dashVx * dt;
        midBoss.y += midBoss.dashVy * dt;

        // 残像スパーク
        if (Math.random() < 0.85) {
          spawnSparks(midBoss.x + midBoss.w / 2, midBoss.y + midBoss.h / 2, 3, "#c084fc");
        }

        // 突進の当たり判定
        const dashBox = {
          x: midBoss.x + 24,
          y: midBoss.y + 24,
          w: midBoss.w - 48,
          h: midBoss.h - 48
        };
        if (!midBoss.dashHitDone && aabb(player, dashBox)) {
          midBoss.dashHitDone = true;
          if (typeof damagePlayer === "function") {
            damagePlayer(1);
          }
        }

        // 画面反対側へ突き抜けたら再び画面外待機へ（次は爪3連撃）
        const outLeft = midBoss.dashVx < 0 && midBoss.x + midBoss.w < -120;
        const outRight = midBoss.dashVx > 0 && midBoss.x > GAME_WIDTH + 120;
        const outBottom = midBoss.y > GAME_HEIGHT + 120;
        if (outLeft || outRight || outBottom || midBoss.stateTimer >= 0.85) {
          midBoss.y = -260;
          midBoss.state = "offscreen_wait";
          midBoss.stateTimer = 0;
          midBoss.nextP2Attack = "claw";
        }
        return;
      }

      // 5. プレイヤーへ高速接近して間合いを詰める
      if (midBoss.state === "claw_approach") {
        midBoss.stateTimer += dt;
        const pcx = player.x + player.w / 2;
        midBoss.facing = (midBoss.x + midBoss.w / 2) > pcx ? -1 : 1;

        const desiredX = midBoss.facing === -1
          ? player.x + player.w - 8
          : player.x - midBoss.w + 8;
        const clampedTargetX = Math.max(10, Math.min(GAME_WIDTH - midBoss.w - 10, desiredX));

        const diffX = clampedTargetX - midBoss.x;
        const moveStep = Math.sign(diffX) * Math.min(Math.abs(diffX), 520 * dt);
        midBoss.x += moveStep;
        midBoss.y = floor.y - midBoss.h + 4;

        if (Math.abs(diffX) <= 10 || midBoss.stateTimer >= 0.9) {
          midBoss.state = "claw_windup";
          midBoss.stateTimer = 0;
          midBoss.clawWindupProgress = 0;
          midBoss.clawSlashProgress = 0;
          midBoss.clawHitDone = false;
        }
        return;
      }

      // 6. 爪攻撃の振りかぶり（見てから右クリックで合わせられる0.52秒の溜め）
      if (midBoss.state === "claw_windup") {
        midBoss.stateTimer += dt;
        const windupDuration = 0.52;
        midBoss.clawWindupProgress = Math.min(1, midBoss.stateTimer / windupDuration);

        // 連撃中は少しずつ踏み込む
        const stepDir = midBoss.facing;
        midBoss.x = Math.max(8, Math.min(GAME_WIDTH - midBoss.w - 8, midBoss.x + stepDir * 45 * dt));

        if (midBoss.stateTimer >= windupDuration) {
          midBoss.state = "claw_slash";
          midBoss.stateTimer = 0;
          midBoss.clawSlashProgress = 0;
          midBoss.clawHitDone = false;
          triggerShake(0.14, 7);
        }
        return;
      }

      // 7. 爪の振り下ろし実行（ここでも右クリック大攻撃が重なればパリィ成立）
      if (midBoss.state === "claw_slash") {
        midBoss.stateTimer += dt;
        const slashDuration = 0.22;
        midBoss.clawSlashProgress = Math.min(1, midBoss.stateTimer / slashDuration);

        // 振り下ろし後半でパリィされていなければプレイヤーにダメージ
        if (!midBoss.clawHitDone && midBoss.stateTimer >= 0.08) {
          const clawBox = getDragonClawHitBox();
          if (aabb(player, clawBox)) {
            midBoss.clawHitDone = true;
            if (typeof damagePlayer === "function") {
              damagePlayer(1);
            }
          }
        }

        if (midBoss.stateTimer >= slashDuration) {
          midBoss.clawComboCount += 1;
          if (midBoss.clawComboCount < 3) {
            // 次の爪攻撃へ（3連続）
            midBoss.state = "claw_windup";
            midBoss.stateTimer = 0;
            midBoss.clawWindupProgress = 0;
            midBoss.clawSlashProgress = 0;
            midBoss.clawHitDone = false;
          } else {
            // 3連撃終了（パリィ3回未満）→ 再び画面外へ離脱して突進パターンへ
            midBoss.state = "phase2_retreat";
            midBoss.stateTimer = 0;
            midBoss.nextP2Attack = "dash";
          }
        }
        return;
      }

      // 8. 3回連続パリィ成功時の「ひるみ」状態（3.2秒間無防備になり攻撃が通る）
      if (midBoss.state === "staggered") {
        midBoss.stateTimer += dt;
midBoss.y = floor.y - midBoss.h + 14 + Math.sin(midBoss.stateTimer * 18) * 2;
if (midBoss.stateTimer >= 3.2) {
// ひるみ復帰後、再び画面外へ移動して第二形態ループ継続
midBoss.state = "phase2_retreat";
midBoss.stateTimer = 0;
midBoss.nextP2Attack = "dash";
}
return;
}
}
// ------------------------------------------
// 第一形態（HP半分より上）の通常行動
// ------------------------------------------
midBoss.facing = -1;
midBoss.y = midBoss.baseY + Math.sin(midBoss.animTime * 1.4) * 11;
if (midBoss.state === "idle") {
midBoss.attackCooldown -= dt;
if (midBoss.attackCooldown <= 0) {
const roll = Math.random();
if (roll < 0.48) {
midBoss.state = "breath_windup";
midBoss.stateTimer = 0;
} else {
midBoss.state = "gust_windup";
midBoss.stateTimer = 0;
}
}
return;
}
// 紫炎ブレス予兆
if (midBoss.state === "breath_windup") {
midBoss.stateTimer += dt;
if (midBoss.stateTimer >= 0.65) {
midBoss.state = "breath_fire";
midBoss.stateTimer = 0;
}
return;
}
// 紫炎ブレス放射
if (midBoss.state === "breath_fire") {
midBoss.stateTimer += dt;
if (Math.random() < 0.85) {
const mouthX = midBoss.x + 18;
const mouthY = midBoss.y + 46;
const pcx = player.x + player.w / 2;
const pcy = player.y + player.h / 2;
const baseAng = Math.atan2(pcy - mouthY, pcx - mouthX);
const spread = (Math.random() - 0.5) * 0.34;
const spd = 270 + Math.random() * 95;
dragonFlames.push({
x: mouthX,
y: mouthY,
vx: Math.cos(baseAng + spread) * spd,
vy: Math.sin(baseAng + spread) * spd,
size: 11 + Math.random() * 6,
life: 1.45,
alive: true
});
}
if (midBoss.stateTimer >= 1.25) {
midBoss.state = "idle";
midBoss.attackCooldown = 1.65;
}
return;
}
// 暴風翼撃予兆
if (midBoss.state === "gust_windup") {
midBoss.stateTimer += dt;
if (midBoss.stateTimer >= 0.55) {
midBoss.state = "gust_blast";
midBoss.stateTimer = 0;
triggerShake(0.28, 9);
dragonWindWaves.push({
x: midBoss.x + 30,
y: midBoss.y + midBoss.h * 0.55,
vx: -340,
vy: 25,
radius: 26,
life: 1.35,
alive: true
});
}
return;
}
// 暴風翼撃
if (midBoss.state === "gust_blast") {
midBoss.stateTimer += dt;
player.x = Math.max(8, player.x - 165 * dt);
if (midBoss.stateTimer >= 0.75) {
midBoss.state = "idle";
midBoss.attackCooldown = 1.65;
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
if (midBoss.dyingTimer >= 1.4) {
midBoss.alive = false;
rootAttacks = Array.of();
}
return;
}
if (midBoss.state === "entering") {
midBoss.x -= 95 * dt;
if (midBoss.x <= midBoss.targetX) {
midBoss.x = midBoss.targetX;
midBoss.state = "idle";
}
return;
}
midBoss.attackTimer -= dt;
if (midBoss.attackTimer <= 0) {
midBoss.attackTimer = 1.85;
const targetX = Math.max(16, Math.min(GAME_WIDTH - 48, player.x + (Math.random() - 0.5) * 60));
rootAttacks.push({
x: targetX,
y: floor.y,
w: 28,
h: 0,
maxH: 74,
warnTimer: 0.65,
activeTimer: 0.45,
phase: "warn",
alive: true
});
}
for (const r of rootAttacks) {
if (r.phase === "warn") {
r.warnTimer -= dt;
if (r.warnTimer <= 0) {
r.phase = "erupt";
triggerShake(0.16, 6);
}
} else if (r.phase === "erupt") {
r.h = Math.min(r.maxH, r.h + 460 * dt);
r.y = floor.y - r.h;
r.activeTimer -= dt;
if (r.activeTimer <= 0) {
r.phase = "retract";
}
} else if (r.phase === "retract") {
r.h = Math.max(0, r.h - 320 * dt);
r.y = floor.y - r.h;
if (r.h <= 0) {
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
d.x += d.vx * dt;
d.y += d.vy * dt;
d.vy += 680 * dt;
d.rot += d.rotSpeed * dt;
if (d.y > floor.y + 40) {
d.alive = false;
}
}
mechDebris = mechDebris.filter((d) => d.alive);
if (midBoss.state === "dying") {
midBoss.dyingTimer += dt;
midBoss.y += 65 * dt;
if (midBoss.dyingTimer >= 1.6) {
midBoss.alive = false;
mechDebris = Array.of();
}
return;
}
const groundY = floor.y - midBoss.h;
if (midBoss.state === "entering") {
midBoss.y += 720 * dt;
if (midBoss.y >= groundY) {
midBoss.y = groundY;
midBoss.state = "idle";
midBoss.attackTimer = 1.3;
triggerShake(0.38, 12);
spawnGroundDebris(midBoss.leftFootX + midBoss.w / 2, 10);
spawnGroundDebris(midBoss.rightFootX + midBoss.w / 2, 10);
}
return;
}
if (midBoss.state === "idle") {
midBoss.attackTimer -= dt;
if (midBoss.attackTimer <= 0) {
midBoss.state = "crouch";
midBoss.stateTimer = 0;
midBoss.beamProgress = 0;
midBoss.beamHitDone = false;
}
return;
}
if (midBoss.state === "crouch") {
midBoss.stateTimer += dt;
midBoss.crouchOffset = Math.min(22, midBoss.stateTimer * 36);
if (midBoss.stateTimer >= 0.65) {
midBoss.state = "beam";
midBoss.stateTimer = 0;
triggerShake(0.3, 10);
}
return;
}
if (midBoss.state === "beam") {
midBoss.stateTimer += dt;
midBoss.beamProgress = Math.min(1, midBoss.stateTimer / 0.55);
if (!midBoss.beamHitDone && midBoss.beamProgress >= 0.25 && isPlayerTrappedBetweenFeet()) {
midBoss.beamHitDone = true;
if (typeof damagePlayer === "function") {
damagePlayer(1);
}
}
if (midBoss.stateTimer >= 0.75) {
midBoss.state = "recover";
midBoss.stateTimer = 0;
}
return;
}
if (midBoss.state === "recover") {
midBoss.stateTimer += dt;
midBoss.crouchOffset = Math.max(0, 22 - midBoss.stateTimer * 44);
if (midBoss.stateTimer >= 0.5) {
midBoss.crouchOffset = 0;
midBoss.state = "idle";
midBoss.attackTimer = 1.5;
}
return;
}
}
}
// ==========================================
// 中ボス描画処理
// ==========================================
function drawMidBoss() {
if (!midBoss || !midBoss.alive) {
return;
}
// ------------------------------------------
// STAGE 3：深淵の紫竜の描画
// ------------------------------------------
if (midBoss.type === "dragon") {
// 画面外突進直前の殺気ライン予告
if (midBoss.state === "offscreen_warn") {
ctx.save();
const startCx = midBoss.dashStartX + midBoss.w / 2;
const startCy = midBoss.dashStartY + midBoss.h / 2;
const endCx = startCx + midBoss.dashVx * 1.2;
const endCy = startCy + midBoss.dashVy * 1.2;
ctx.strokeStyle = "rgba(216, 180, 254, 0.85)";
ctx.lineWidth = 3;
ctx.setLineDash(Array.of(12, 8));
ctx.beginPath();
ctx.moveTo(startCx, startCy);
ctx.lineTo(endCx, endCy);
ctx.stroke();
ctx.strokeStyle = "rgba(168, 85, 247, 0.35)";
ctx.lineWidth = 18;
ctx.setLineDash(Array.of());
ctx.beginPath();
ctx.moveTo(startCx, startCy);
ctx.lineTo(endCx, endCy);
ctx.stroke();
ctx.restore();
}
// 紫炎ブレス描画
for (const f of dragonFlames) {
ctx.save();
const grad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.size);
grad.addColorStop(0, "rgba(250, 232, 255, 0.95)");
grad.addColorStop(0.45, "rgba(168, 85, 247, 0.85)");
grad.addColorStop(1, "rgba(88, 28, 135, 0)");
ctx.fillStyle = grad;
ctx.beginPath();
ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}
// 暴風波描画
for (const wv of dragonWindWaves) {
ctx.save();
ctx.strokeStyle = "rgba(216, 180, 254, 0.65)";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.arc(wv.x, wv.y, wv.radius, Math.PI * 0.65, Math.PI * 1.35);
ctx.stroke();
ctx.restore();
}
// ドラゴン本体描画
ctx.save();
const cx = midBoss.x + midBoss.w / 2;
const cy = midBoss.y + midBoss.h / 2;
ctx.translate(cx, cy);
if (midBoss.facing === 1) {
ctx.scale(-1, 1);
}
// ひるみ中は少し前傾して震える
if (midBoss.state === "staggered") {
ctx.rotate(-0.18 + Math.sin(midBoss.stateTimer * 28) * 0.04);
} else if (midBoss.state === "offscreen_dash") {
ctx.rotate(-0.22);
}
const isFlash = midBoss.hitTimer > 0;
const isInvuln = isDragonInvulnerable();
// 翼（奥側）
const wingY = Math.sin(midBoss.wingPhase) * 26;
ctx.fillStyle = isFlash ? "#ffffff" : "#3b0764";
ctx.beginPath();
ctx.moveTo(-10, -10);
ctx.quadraticCurveTo(25, -68 + wingY, 76, -34 + wingY);
ctx.lineTo(36, 4);
ctx.closePath();
ctx.fill();
// 尻尾
ctx.strokeStyle = isFlash ? "#ffffff" : "#581c87";
ctx.lineWidth = 11;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(45, 22);
ctx.quadraticCurveTo(88, 12 + Math.sin(midBoss.animTime * 3) * 12, 108, -14);
ctx.stroke();
// 胴体
const bodyGrad = ctx.createLinearGradient(-50, -40, 50, 50);
bodyGrad.addColorStop(0, isFlash ? "#ffffff" : (midBoss.phase2 ? "#7e22ce" : "#6b21a8"));
bodyGrad.addColorStop(1, isFlash ? "#f3e8ff" : "#2e1065");
ctx.fillStyle = bodyGrad;
ctx.beginPath();
ctx.ellipse(6, 12, 54, 36, -0.15, 0, Math.PI * 2);
ctx.fill();
// 首と頭部（基本は左向きベースで描画し、facing === 1 の時 scale(-1, 1) で反転）
ctx.fillStyle = isFlash ? "#ffffff" : "#581c87";
ctx.beginPath();
ctx.moveTo(-34, -4);
ctx.lineTo(-68, -28);
ctx.lineTo(-42, -38);
ctx.lineTo(-14, -14);
ctx.closePath();
ctx.fill();
// 顎・頭部
ctx.fillStyle = isFlash ? "#ffffff" : "#7e22ce";
ctx.beginPath();
ctx.moveTo(-84, -22);
ctx.lineTo(-54, -42);
ctx.lineTo(-42, -22);
ctx.lineTo(-76, -12);
ctx.closePath();
ctx.fill();
// 角
ctx.fillStyle = "#e9d5ff";
ctx.beginPath();
ctx.moveTo(-52, -38);
ctx.lineTo(-28, -58);
ctx.lineTo(-44, -32);
ctx.closePath();
ctx.fill();
// 眼（ひるみ中は暗く、第二形態は紅紫に輝く）
ctx.fillStyle = midBoss.state === "staggered"
? "#64748b"
: (midBoss.phase2 ? "#f43f5e" : "#fde047");
ctx.beginPath();
ctx.arc(-64, -27, 4.2, 0, Math.PI * 2);
ctx.fill();
// 前脚・鋭い爪（爪攻撃中は大きく振りかぶり→斬撃）
ctx.save();
let clawAngle = 0;
if (midBoss.state === "claw_windup") {
clawAngle = 0.85 * midBoss.clawWindupProgress;
} else if (midBoss.state === "claw_slash") {
clawAngle = 0.85 - 1.75 * midBoss.clawSlashProgress;
}
ctx.translate(-34, 22);
ctx.rotate(clawAngle);
ctx.fillStyle = isFlash ? "#ffffff" : "#4c1d95";
ctx.fillRect(-14, -6, 20, 26);
// 3本の銀紫の爪
ctx.fillStyle = midBoss.state === "claw_windup" && midBoss.stateTimer >= 0.24
? "#fef08a"
: "#f3e8ff";
for (let c = 0; c < 3; c++) {
ctx.beginPath();
ctx.moveTo(-12 + c * 6, 18);
ctx.lineTo(-22 + c * 5, 36);
ctx.lineTo(-6 + c * 6, 20);
ctx.closePath();
ctx.fill();
}
ctx.restore();
// 翼（手前側）
ctx.fillStyle = isFlash ? "#ffffff" : "rgba(107, 33, 168, 0.92)";
ctx.beginPath();
ctx.moveTo(0, -6);
ctx.quadraticCurveTo(38, -76 - wingY, 88, -26 - wingY);
ctx.lineTo(44, 12);
ctx.closePath();
ctx.fill();
// 無敵バリアオーラ（画面外離脱・突進中などダメージ無効時）
if (isInvuln) {
ctx.strokeStyle = "rgba(192, 132, 252, 0.75)";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.ellipse(0, 0, 78, 56, 0, 0, Math.PI * 2);
ctx.stroke();
}
ctx.restore();
// 爪振りかぶり時のパリィタイミング発光サイン
if (midBoss.state === "claw_windup") {
const clawBox = getDragonClawHitBox();
const ready = midBoss.stateTimer >= 0.24;
ctx.save();
ctx.strokeStyle = ready ? "rgba(254, 240, 138, 0.95)" : "rgba(192, 132, 252, 0.5)";
ctx.lineWidth = ready ? 3 : 1.5;
ctx.beginPath();
ctx.arc(
clawBox.x + clawBox.w * 0.5,
clawBox.y + clawBox.h * 0.4,
ready ? 22 + Math.sin(midBoss.stateTimer * 40) * 4 : 14,
0,
Math.PI * 2
);
ctx.stroke();
ctx.restore();
}
// 爪斬撃エフェクト
if (midBoss.state === "claw_slash") {
const clawBox = getDragonClawHitBox();
ctx.save();
ctx.strokeStyle = "rgba(243, 232, 255, 0.92)";
ctx.lineWidth = 5;
for (let i = 0; i < 3; i++) {
ctx.beginPath();
ctx.moveTo(clawBox.x + 12 + i * 14, clawBox.y + 8);
ctx.quadraticCurveTo(
clawBox.x + clawBox.w * 0.5 + i * 10,
clawBox.y + clawBox.h * 0.5,
clawBox.x + 8 + i * 14,
clawBox.y + clawBox.h - 6
);
ctx.stroke();
}
ctx.restore();
}
// ひるみ中の頭上スタン表示
if (midBoss.state === "staggered") {
ctx.save();
ctx.fillStyle = "#fef08a";
ctx.font = "bold 13px sans-serif";
ctx.textAlign = "center";
ctx.fillText("STAGGERED! ATTACK NOW!", midBoss.x + midBoss.w / 2, midBoss.y - 10);
ctx.restore();
}
// 爆発パーティクル
for (const ep of dragonExplosionParts) {
ctx.save();
ctx.fillStyle = ep.color;
ctx.beginPath();
ctx.arc(ep.x, ep.y, ep.size, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}
drawMidBossHpBar();
return;
}
// ------------------------------------------
// STAGE 1：呪われた大樹の描画
// ------------------------------------------
if (midBoss.type === "treant") {
for (const r of rootAttacks) {
ctx.save();
if (r.phase === "warn") {
ctx.fillStyle = "rgba(239, 68, 68, 0.45)";
ctx.fillRect(r.x, floor.y - 6, r.w, 6);
} else {
ctx.fillStyle = "#5c3a21";
ctx.fillRect(r.x, r.y, r.w, r.h);
ctx.fillStyle = "#3f6212";
ctx.fillRect(r.x + 4, r.y, 6, r.h);
}
ctx.restore();
}
ctx.save();
const isFlash = midBoss.hitTimer > 0;
ctx.fillStyle = isFlash ? "#ffffff" : "#4a2e1b";
ctx.fillRect(midBoss.x + 14, midBoss.y + 20, midBoss.w - 28, midBoss.h - 20);
// 樹冠と苔
ctx.fillStyle = isFlash ? "#ffffff" : "#1e3a1e";
ctx.beginPath();
ctx.arc(midBoss.x + midBoss.w / 2, midBoss.y + 24, 46, 0, Math.PI * 2);
ctx.fill();
// 呪われた眼
ctx.fillStyle = "#facc15";
ctx.fillRect(midBoss.x + 28, midBoss.y + 52, 10, 6);
ctx.fillRect(midBoss.x + 52, midBoss.y + 52, 10, 6);
ctx.restore();
drawMidBossHpBar();
return;
}
// ------------------------------------------
// STAGE 2：泥濘の鋼鉄巨兵の描画
// ------------------------------------------
if (midBoss.type === "mech") {
ctx.save();
const isFlash = midBoss.hitTimer > 0;
const feet = getMechFootRects();
// 上部胴体フレーム
ctx.fillStyle = isFlash ? "#ffffff" : "#334155";
ctx.fillRect(
midBoss.leftFootX + 20,
midBoss.y - 110 + midBoss.crouchOffset,
midBoss.rightFootX + midBoss.w - midBoss.leftFootX - 40,
115
);
// コア発光
ctx.fillStyle = midBoss.state === "beam" ? "#ef4444" : "#38bdf8";
ctx.beginPath();
ctx.arc(GAME_WIDTH / 2, midBoss.y - 45 + midBoss.crouchOffset, 18, 0, Math.PI * 2);
ctx.fill();
// 両足
for (const f of feet) {
ctx.fillStyle = isFlash ? "#ffffff" : "#475569";
ctx.fillRect(f.x, f.y, f.w, f.h);
ctx.strokeStyle = "#1e293b";
ctx.lineWidth = 3;
ctx.strokeRect(f.x, f.y, f.w, f.h);
}
// ビーム攻撃
if (midBoss.state === "beam") {
const bx = midBoss.leftFootX + midBoss.w;
const bw = midBoss.rightFootX - bx;
const by = midBoss.y - 30 + midBoss.crouchOffset;
const bh = (floor.y - by) * midBoss.beamProgress;
ctx.fillStyle = "rgba(239, 68, 68, 0.55)";
ctx.fillRect(bx, by, bw, bh);
}
for (const d of mechDebris) {
ctx.save();
ctx.translate(d.x, d.y);
ctx.rotate(d.rot);
ctx.fillStyle = "#64748b";
ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
ctx.restore();
}
ctx.restore();
drawMidBossHpBar();
}
}
function drawMidBossHpBar() {
if (!midBoss || !midBoss.alive) {
return;
}
const barW = 320;
const barH = 12;
const bx = (GAME_WIDTH - barW) / 2;
const by = 26;
const ratio = Math.max(0, midBoss.hp / midBoss.maxHp);
ctx.save();
ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
ctx.fillRect(bx - 2, by - 2, barW + 4, barH + 4);
const invuln = midBoss.type === "dragon" && isDragonInvulnerable();
ctx.fillStyle = invuln ? "#64748b" : "#dc2626";
ctx.fillRect(bx, by, barW * ratio, barH);
ctx.strokeStyle = "#e2e8f0";
ctx.lineWidth = 1.5;
ctx.strokeRect(bx - 2, by - 2, barW + 4, barH + 4);
ctx.fillStyle = "#f8fafc";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(midBoss.name, GAME_WIDTH / 2, by - 6);
ctx.restore();
}