// 盾：プレイヤーのまわりを回り、敵に当たると敵を倒す（９-Ａ）
// 持つもの：盾の大きさ・プレイヤーからの距離・回る速さ・今の角度
// 毎回どう変えるか：updateShield（角度を増やす）・collideShieldWithEnemies（敵と当たったら倒して点数とコンボを増やす）
// どう描くか：shieldRect・drawShield

const SHIELD_SIZE = 16;     // 盾の大きさ（px）
const SHIELD_DIST = 48;     // プレイヤーの中心からの距離（px）
const SHIELD_SPEED = 4;     // 回る速さ（ラジアン/秒）

let shieldAngle = 0;        // 今の角度

// 最初の値に戻す（★ main.js の resetGame から呼ばれる）
function resetShield() {
  shieldAngle = 0;
}

// 盾の今の場所を、四角（x・y・w・h）にして返す（９-１・９-３の式）
function shieldRect() {
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
  const x = pcx + Math.cos(shieldAngle) * SHIELD_DIST;
  const y = pcy + Math.sin(shieldAngle) * SHIELD_DIST;
  return {
    x: x - SHIELD_SIZE / 2,
    y: y - SHIELD_SIZE / 2,
    w: SHIELD_SIZE,
    h: SHIELD_SIZE
  };
}

// 毎回どう変えるか：角度を増やす（★ main.js の update から呼ばれる）
function updateShield(dt) {
  shieldAngle = shieldAngle + SHIELD_SPEED * dt;
}

// 毎回どう変えるか：盾が敵に当たったら倒す（★ main.js の update から呼ばれる）
function collideShieldWithEnemies() {
  const shield = shieldRect();
  for (const enemy of enemies) {
    if (enemy.alive && aabb(shield, enemy)) {
      enemy.alive = false;
      score = score + 1;    // 点数を足す（★ main.js の score を書き換える）
      combo = combo + 1;    // コンボを足す（★ main.js の combo を書き換える）
      spawnHitEffect(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, "#38bdf8");
    }
  }
  enemies = enemies.filter((enemy) => enemy.alive);

  // 近づいてくる敵（chaser）にも盾が当たるようにする
  for (const c of chasers) {
    if (c.alive && c.hitTimer <= 0 && aabb(shield, c)) {
      damageChaser(c, 1);
    }
  }
  chasers = chasers.filter((c) => c.alive);
}

// どう描くか：盾を描く（★ main.js の draw から呼ばれる）
function drawShield() {
  const shield = shieldRect();
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(shield.x, shield.y, shield.w, shield.h);
}
