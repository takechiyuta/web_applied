// 弾：作る・入れる・動かす・描く

const BULLET_SPEED = 500;
const BULLET_ACCEL = 800;
const BULLET_SIZE = 8;
const SHOOT_TIME = 0.25;

function createBullet(cx, cy, angle) {
  return {
    x: cx - BULLET_SIZE / 2,
    y: cy - BULLET_SIZE / 2,
    w: BULLET_SIZE,
    h: BULLET_SIZE,
    dx: Math.cos(angle),
    dy: Math.sin(angle),
    speed: BULLET_SPEED,
    vx: Math.cos(angle) * BULLET_SPEED,
    vy: Math.sin(angle) * BULLET_SPEED,
    alive: true
  };
}

let bullets = [];
let shootTimer = 0;

function resetBullets() {
  bullets = [];
  shootTimer = 0;
}

function shoot() {
  if (shootTimer > 0) {
    return;
  }
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
  const angle = Math.atan2(mouse.y - pcy, mouse.x - pcx);
  const tipX = pcx + Math.cos(angle) * 28;
  const tipY = pcy + Math.sin(angle) * 28;
  bullets.push(createBullet(tipX, tipY, angle));
  shootTimer = SHOOT_TIME;
}

canvas.addEventListener("pointerdown", () => {
  if (gameState === "play") {
    shoot();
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
        spawnHitEffect(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, "#ffd166");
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

function drawBullets() {
  ctx.fillStyle = "#ffd166";
  for (const b of bullets) {
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }
  ctx.fillStyle = (typeof selectedStage !== "undefined" && selectedStage === 4) ? "#1e293b" : "#e8eeff";
  ctx.fillText("弾 = " + bullets.length, 10, 60);
}
