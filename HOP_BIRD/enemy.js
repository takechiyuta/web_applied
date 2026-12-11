// 敵：作る・入れる・動かす・描く（足すものの形）

const MAX_ENEMIES = 6;   // 敵は、同時にこの数まで（注文に合わせて少なめに）

// ① 作る：敵を1体作って返す関数（呼ぶたびに、新しい敵が1体できる）
function createEnemy(x, vx) {
  return { x: x, y: floor.y - 32, w: 32, h: 32, vx: vx, alive: true };
}

// ② 入れる：敵をまとめて入れる配列（７-６で入れ直すので let）
let enemies = [];
let spawnTimer = 0;   // 敵を出すタイマー
let nextSpawn = 2;    // 次の敵を出すまでの時間（秒）

// 最初の敵を入れ直す（★ main.js の resetGame から呼ばれる）
function resetEnemies() {
  enemies = [];
  enemies.push(createEnemy(220, 80));
  enemies.push(createEnemy(460, -100));

  // ７-Ａ：止まって動く敵を1体足す（1秒動いて、1秒止まる、をくり返す）
  const stopper = createEnemy(340, 90);
  stopper.type = "stopper";
  stopper.timer = 0;
  stopper.moving = true;
  enemies.push(stopper);

  spawnTimer = 0;
  nextSpawn = 2;
}

// 敵を時間で出す（タイマーの形・くり返す）
function spawnEnemies(dt) {
  spawnTimer = spawnTimer + dt;
  if (spawnTimer >= nextSpawn) {
    if (enemies.length < MAX_ENEMIES) {
      if (Math.random() < 0.5) {
        enemies.push(createEnemy(0, 100));
      } else {
        enemies.push(createEnemy(canvas.width - 32, -100));
      }
    }
    spawnTimer = 0;
    nextSpawn = 1.5 + Math.random() * 1.5;
  }
}

// ③ 動かす：配列の敵を1体ずつ取り出して、同じ処理をする
function updateEnemies(dt) {
  for (const enemy of enemies) {
    if (enemy.type === "stopper") {
      enemy.timer = enemy.timer + dt;
      if (enemy.timer >= 1) {
        enemy.timer = 0;
        enemy.moving = !enemy.moving;
      }
      if (!enemy.moving) {
        continue;
      }
    }

    enemy.x = enemy.x + enemy.vx * dt;
    if (enemy.x < 0) {
      enemy.x = 0;
      enemy.vx = -enemy.vx;
    }
    if (enemy.x + enemy.w > canvas.width) {
      enemy.x = canvas.width - enemy.w;
      enemy.vx = -enemy.vx;
    }
  }
}

// プレイヤーとぶつかったとき：上から落ちてきたときだけ敵を倒し、横から当たったら HP を減らす
function collideWithEnemies(prevBottom) {
  for (const enemy of enemies) {
    const isStomping = aabb(player, enemy) && player.vy > 0 && prevBottom <= enemy.y + 10;

    if (isStomping) {
      enemy.alive = false;
      player.vy = -JUMP_SPEED / 2;
      score = score + 1;
      combo = combo + 1;
      spawnHitEffect(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, "#ff6b6b");
    } else if (aabb(player, enemy) && player.hitTimer <= 0) {
      player.hp = player.hp - 1;
      player.hitTimer = HIT_TIME;
      combo = 0;
    }
  }
  enemies = enemies.filter((enemy) => enemy.alive);
}

// ④ 描く：配列の敵を1体ずつ取り出して描く
function drawEnemies() {
  for (const enemy of enemies) {
    if (enemy.type === "stopper") {
      ctx.fillStyle = enemy.moving ? "#ff9f1c" : "#ffd166";
    } else {
      ctx.fillStyle = "#ff6b6b";
    }
    ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
  }
  ctx.fillStyle = "#e8eeff";
  ctx.fillText("敵 = " + enemies.length, 10, 40);
}