// 敵：作る・入れる・動かす・描く（ステージごとに見た目が変化）

const MAX_ENEMIES = 6;

function createEnemy(x, vx) {
  return { x: x, y: floor.y - 32, w: 32, h: 32, vx: vx, alive: true };
}

let enemies = [];
let spawnTimer = 0;
let nextSpawn = 2;

function resetEnemies() {
  enemies = [];
  enemies.push(createEnemy(220, 80));
  enemies.push(createEnemy(460, -100));

  const stopper = createEnemy(340, 90);
  stopper.type = "stopper";
  stopper.timer = 0;
  stopper.moving = true;
  enemies.push(stopper);

  spawnTimer = 0;
  nextSpawn = 2;
}

function spawnEnemies(dt) {
  spawnTimer = spawnTimer + dt;
  if (spawnTimer >= nextSpawn) {
    if (enemies.length < MAX_ENEMIES) {
      if (Math.random() < 0.5) {
        enemies.push(createEnemy(0, 100));
      } else {
        enemies.push(createEnemy(GAME_WIDTH - 32, -100));
      }
    }
    spawnTimer = 0;
    nextSpawn = 1.5 + Math.random() * 1.5;
  }
}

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
    if (enemy.x + enemy.w > GAME_WIDTH) {
      enemy.x = GAME_WIDTH - enemy.w;
      enemy.vx = -enemy.vx;
    }
  }
}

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

function drawEnemies() {
  const stageIdx = (typeof selectedStage !== "undefined") ? selectedStage : 0;

  for (const enemy of enemies) {
    const cx = enemy.x + enemy.w / 2;
    const cy = enemy.y + enemy.h / 2;

    if (stageIdx === 0) {
      ctx.fillStyle = enemy.type === "stopper" ? "#84cc16" : "#10b981";
      ctx.beginPath();
      ctx.arc(cx, enemy.y + 20, 15, Math.PI, 0);
      ctx.lineTo(enemy.x + enemy.w, enemy.y + enemy.h);
      ctx.lineTo(enemy.x, enemy.y + enemy.h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(cx - 2, enemy.y + 2, 4, 7);

    } else if (stageIdx === 1) {
      ctx.fillStyle = enemy.type === "stopper" ? "#a8a29e" : "#78716c";
      ctx.fillRect(enemy.x + 2, enemy.y + 4, enemy.w - 4, enemy.h - 4);
      ctx.fillStyle = "#4d7c0f";
      ctx.fillRect(enemy.x + 2, enemy.y + 4, 16, 6);

    } else if (stageIdx === 2) {
      ctx.fillStyle = enemy.type === "stopper" ? "#d97706" : "#52525b";
      ctx.fillRect(enemy.x + 3, enemy.y + 6, enemy.w - 6, enemy.h - 6);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(cx - 4, enemy.y, 8, 6);

    } else if (stageIdx === 3) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(enemy.x + 2, enemy.y + 2, enemy.w - 4, enemy.h - 4);
      ctx.strokeStyle = enemy.type === "stopper" ? "#f43f5e" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(enemy.x + 2, enemy.y + 2, enemy.w - 4, enemy.h - 4);
      ctx.lineWidth = 1;

    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(cx, enemy.y);
      ctx.lineTo(enemy.x + enemy.w, cy);
      ctx.lineTo(cx, enemy.y + enemy.h);
      ctx.lineTo(enemy.x, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#eab308";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    ctx.fillStyle = stageIdx === 4 ? "#eab308" : "#ffffff";
    const eyeX = enemy.vx >= 0 ? enemy.x + 18 : enemy.x + 6;
    ctx.fillRect(eyeX, enemy.y + 13, 6, 6);
  }

  ctx.fillStyle = stageIdx === 4 ? "#1e293b" : "#e8eeff";
  ctx.fillText("敵 = " + enemies.length, 10, 40);
}
