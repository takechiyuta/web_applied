// 右クリック大攻撃（近接大ダメージ10・外すと剣が地面に埋まる）＆ 旧盾の互換処理

const HEAVY_ATTACK_DAMAGE = 10;
const HEAVY_ATTACK_RANGE_W = 68;
const HEAVY_ATTACK_RANGE_H = 74;

let heavySlashEffectTimer = 0;

function resetShield() {
  heavySlashEffectTimer = 0;
}

// 既存の midboss.js / boss.js が呼んでもエラーにならないためのダミー矩形（当たり判定なし）
function shieldRect() {
  return { x: -9999, y: -9999, w: 0, h: 0 };
}

function updateShield(dt) {
  if (heavySlashEffectTimer > 0) {
    heavySlashEffectTimer = Math.max(0, heavySlashEffectTimer - dt);
  }
}

function collideShieldWithEnemies() {
  // 回転する盾は廃止済み
}

// 大攻撃の振り下ろし範囲矩形を取得（ジャンプ斬りでも空中中ボスに届きやすい高さに設定）
function getHeavyAttackRect() {
  const reachX = player.facing === 1
    ? player.x + player.w - 4
    : player.x - HEAVY_ATTACK_RANGE_W + 4;
  return {
    x: reachX,
    y: player.y - 32,
    w: HEAVY_ATTACK_RANGE_W,
    h: HEAVY_ATTACK_RANGE_H
  };
}

// 右クリック大攻撃の叩きつけ判定（1体でも当たれば true、完全空振りなら false を返す）
function executeHeavySlamHit() {
  heavySlashEffectTimer = 0.22;
  const hitBox = getHeavyAttackRect();
  let hitCount = 0;

  // 1. 通常敵（即撃破）
  for (const enemy of enemies) {
    if (enemy.alive && aabb(hitBox, enemy)) {
      enemy.alive = false;
      score += 1;
      combo += 1;
      hitCount += 1;
      spawnHitEffect(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, "#38bdf8");
    }
  }
  enemies = enemies.filter((enemy) => enemy.alive);

  // 2. 追跡敵（10ダメージで一撃撃破）
  for (const c of chasers) {
    if (c.alive && aabb(hitBox, c)) {
      damageChaser(c, HEAVY_ATTACK_DAMAGE);
      hitCount += 1;
    }
  }
  chasers = chasers.filter((c) => c.alive);

  // 3. 中ボス（10ダメージ・isHeavyAttack = true を渡す）
  if (typeof midBoss !== "undefined" && midBoss && midBoss.alive && midBoss.state !== "dying") {
    const isEntering = (midBoss.type === "treant" || midBoss.type === "dragon") && midBoss.state === "entering";
    if (!isEntering) {
      const rects = midBoss.type === "mech" && typeof getMechFootRects === "function"
        ? getMechFootRects()
        : [{ x: midBoss.x + 12, y: midBoss.y + 12, w: midBoss.w - 24, h: midBoss.h - 20 }];

      for (const r of rects) {
        if (aabb(hitBox, r)) {
          if (typeof damageMidBoss === "function") {
            damageMidBoss(HEAVY_ATTACK_DAMAGE, r.x + r.w / 2, true);
          }
          hitCount += 1;
          break;
        }
      }
    }
  }

  // 4. 創造神ボス（10ダメージ）
  if (typeof boss !== "undefined" && boss && boss.alive && boss.state === "battle") {
    if (aabb(hitBox, boss)) {
      if (typeof damageBoss === "function") {
        damageBoss(HEAVY_ATTACK_DAMAGE);
      }
      hitCount += 1;
    }
  }

  if (hitCount > 0 && typeof triggerShake === "function") {
    triggerShake(0.25, 11);
  }

  return hitCount > 0;
}

// 大攻撃の振りかぶりオーラ＆叩きつけ斬撃波を描画
function drawShield() {
  if (player.heavyState === "windup") {
    const pcx = player.x + player.w / 2;
    const pcy = player.y + player.h / 2;
    const ratio = Math.min(1, player.heavyTimer / 0.42);
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, " + (0.4 + ratio * 0.5) + ")";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pcx, pcy, 26 - ratio * 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (heavySlashEffectTimer > 0) {
    const alpha = Math.min(1, heavySlashEffectTimer / 0.22);
    const pcx = player.x + player.w / 2;
    const pcy = player.y + player.h / 2;

    ctx.save();
    ctx.translate(pcx, pcy);
    ctx.scale(player.facing, 1);

    ctx.fillStyle = "rgba(56, 189, 248, " + (0.45 * alpha) + ")";
    ctx.beginPath();
    ctx.arc(10, 0, 52, -Math.PI * 0.48, Math.PI * 0.35);
    ctx.quadraticCurveTo(22, 4, 10, -52);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(224, 242, 254, " + alpha + ")";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(10, 0, 50, -Math.PI * 0.45, Math.PI * 0.32);
    ctx.stroke();

    ctx.restore();
  }
}