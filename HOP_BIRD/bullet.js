// 斬撃（通常攻撃）：剣を振り下ろして水色の斬撃を飛ばす（右クリック大攻撃の連携も管理）

const BULLET_SPEED = 520;
const BULLET_ACCEL = 750;
const BULLET_SIZE = 14;
const SHOOT_TIME = 0.25;

// ブラウザの右クリックメニューが出ないようにする
canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
});

function createBullet(cx, cy, angle) {
  return {
    x: cx - BULLET_SIZE / 2,
    y: cy - BULLET_SIZE / 2,
    w: BULLET_SIZE,
    h: BULLET_SIZE,
    angle: angle,
    dx: Math.cos(angle),
    dy: Math.sin(angle),
    speed: BULLET_SPEED,
    vx: Math.cos(angle) * BULLET_SPEED,
    vy: Math.sin(angle) * BULLET_SPEED,
    alive: true
  };
}

let bullets = Array.of();
let shootTimer = 0;

function resetBullets() {
  bullets = Array.of();
  shootTimer = 0;
}

// クリックイベントから最新のマウス座標（640x360基準）を同期する
function syncMouseFromPointerEvent(e) {
  if (!e || typeof e.clientX !== "number") {
    return;
  }
  const rect = canvas.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    mouse.x = (e.clientX - rect.left) * (GAME_WIDTH / rect.width);
    mouse.y = (e.clientY - rect.top) * (GAME_HEIGHT / rect.height);
  }
}

function shoot() {
  // 大攻撃中または剣が地面に埋まっている間は通常攻撃できない
  if (player.heavyState !== "none") {
    return;
  }
  if (shootTimer > 0) {
    return;
  }
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
  const angle = Math.atan2(mouse.y - pcy, mouse.x - pcx);

  // 斬撃の方向に合わせて騎士の向きも合わせる
  player.facing = Math.cos(angle) >= 0 ? 1 : -1;
  // 剣を上から振り下ろすアニメーションを開始
  player.slashTimer = player.slashDuration;

  const tipX = pcx + Math.cos(angle) * 24;
  const tipY = pcy + Math.sin(angle) * 24;
  bullets.push(createBullet(tipX, tipY, angle));
  shootTimer = SHOOT_TIME;
}

// 右クリックで大攻撃を開始する（左右どちらの方向にも向ける）
function startHeavyAttack() {
  if (player.heavyState !== "none") {
    return;
  }
  const pcx = player.x + player.w / 2;
  const diffX = mouse.x - pcx;
  if (diffX < 0) {
    player.facing = -1;
  } else if (diffX > 0) {
    player.facing = 1;
  }
  player.heavyState = "windup";
  player.heavyTimer = 0;
  player.heavyHitDone = false;
}

canvas.addEventListener("pointerdown", (e) => {
  if (gameState !== "play") {
    return;
  }
  // クリックした瞬間の座標を必ず反映してから左右判定を行う
  syncMouseFromPointerEvent(e);

  if (e.button === 0) {
    shoot();
  } else if (e.button === 2) {
    startHeavyAttack();
  }
});

function updateBullets(dt) {
  if (shootTimer > 0) {
    shootTimer = shootTimer - dt;
  }
  for (const b of bullets) {
    b.speed = b.speed + BULLET_ACCEL * dt;
    b.vx = b.dx * b.speed;
    b.vy = b.dy * b.speed;
    b.x = b.x + b.vx * dt;
    b.y = b.y + b.vy * dt;
    if (b.x < -20 || b.x > GAME_WIDTH + 20 || b.y < -20 || b.y > GAME_HEIGHT + 20) {
      b.alive = false;
    }
  }
  bullets = bullets.filter((b) => b.alive);
}

function collideBullets() {
  for (const b of bullets) {
    for (const enemy of enemies) {
      if (b.alive && enemy.alive && aabb(b, enemy)) {
        b.alive = false;
        enemy.alive = false;
        score = score + 1;
        combo = combo + 1;
        spawnHitEffect(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, "#38bdf8");
      }
    }
    for (const c of chasers) {
      if (b.alive && c.alive && aabb(b, c)) {
        b.alive = false;
        damageChaser(c, 1);
      }
    }
  }
  enemies = enemies.filter((enemy) => enemy.alive);
  chasers = chasers.filter((c) => c.alive);
}

// 水色の三日月型斬撃エフェクトを描画
function drawBullets() {
  for (const b of bullets) {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(b.angle);

    // 外側の淡い水色オーラ
    ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.quadraticCurveTo(3, -13, -8, -14);
    ctx.quadraticCurveTo(0, 0, -8, 14);
    ctx.quadraticCurveTo(3, 13, 9, 0);
    ctx.closePath();
    ctx.fill();

    // メインの鮮やかな水色の斬撃弧
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.quadraticCurveTo(1, -10, -6, -11);
    ctx.quadraticCurveTo(1, 0, -6, 11);
    ctx.quadraticCurveTo(1, 10, 7, 0);
    ctx.closePath();
    ctx.fill();

    // 刃先の白い閃光ハイライト
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.quadraticCurveTo(3, 0, -4, 9);
    ctx.stroke();

    ctx.restore();
  }
}
