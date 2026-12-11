// 弾：作る・入れる・動かす・描く（１０-５ ＋ １０-Ａ：3. だんだん速くなる弾 ＋ エフェクト）
// 持つもの：createBullet・bullets・shootTimer・resetBullets・BULLET_ACCEL
// 毎回どう変えるか：shoot・updateBullets・collideBullets
// どう描くか：drawBullets

const BULLET_SPEED = 500;     // 最初の弾の速さ（px/秒）
const BULLET_ACCEL = 800;     // だんだん速くなる加速度（px/秒²）
const BULLET_SIZE = 8;
const SHOOT_TIME = 0.25;      // 次に撃てるまでの時間（秒）

// ① 作る：中心の位置と、向き（角度）から弾を作る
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

// ② 入れる
let bullets = [];
let shootTimer = 0;   // 次に撃てるまでの残り時間（タイマーの形・続ける）

// 最初の値（★ main.js の resetGame から呼ばれる）
function resetBullets() {
  bullets = [];
  shootTimer = 0;
}

// 撃つ：プレイヤーの中心から、マウスの向きに1発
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

// プレイ中にクリックしたら撃つ
canvas.addEventListener("pointerdown", () => {
  if (gameState === "play") {
    shoot();
  }
});

// ③ 動かす：速さを増やしながら全部の弾を進め、画面の外に出た弾は外す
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
    if (b.x < -20 || b.x > canvas.width + 20 || b.y < -20 || b.y > canvas.height + 20) {
      b.alive = false;   // 画面の外
    }
  }
  bullets = bullets.filter((b) => b.alive);
}

// 弾が敵に当たったらダメージ・消去・エフェクト
function collideBullets() {
  for (const b of bullets) {
    for (const enemy of enemies) {
      if (b.alive && enemy.alive && aabb(b, enemy)) {
        b.alive = false;
        enemy.alive = false;     // ★ enemy.js の敵を書き換える
        score = score + 1;       // ★ main.js の値を書き換える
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
  enemies = enemies.filter((enemy) => enemy.alive);   // ★ enemy.js の配列を書き換える（消えた弾は、次の updateBullets で外れる）
  chasers = chasers.filter((c) => c.alive);
}

// ④ 描く
function drawBullets() {
  ctx.fillStyle = "#ffd166";
  for (const b of bullets) {
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }
  ctx.fillStyle = "#e8eeff";
  ctx.fillText("弾 = " + bullets.length, 10, 60);
}