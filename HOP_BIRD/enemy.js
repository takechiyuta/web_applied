// 敵：作る・入れる・動かす・描く（デバッグ文字削除済み）

const MAX_ENEMIES = 6;

function createEnemy(x, vx) {
  return { x: x, y: floor.y - 32, w: 32, h: 32, vx: vx, alive: true };
}

let enemies = Array.of();
let spawnTimer = 0;
let nextSpawn = 2;


function resetEnemies() {
  enemies = Array.of();

  // FINAL STAGE：創造神戦では通常モブを配置しない
  if (typeof selectedStage !== "undefined" && selectedStage === STAGES.length - 1) {
    spawnTimer = 0;
    nextSpawn = 2;
    return;
  }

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
  // FINAL STAGE：通常モブの追加出現を完全に停止
  if (typeof selectedStage !== "undefined" && selectedStage === STAGES.length - 1) {
    enemies = Array.of();
    spawnTimer = 0;
    return;
  }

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
  if (stageIdx === 4) return;

  const t = performance.now() / 1000;
  for (const enemy of enemies) {
    const cx = enemy.x + enemy.w / 2;
    const cy = enemy.y + enemy.h / 2;
    const stopper = enemy.type === "stopper";
    const bob = Math.sin(t * 5 + enemy.x * 0.08) * 1.1;
    const facing = enemy.vx >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.scale(facing, 1);

    // 共通の接地影と輪郭
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 14 - bob, 15, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineJoin = "round";

    if (stageIdx === 0) {
      // STAGE 1：苔むした森の小鬼
      const body = stopper ? "#789b28" : "#16865d";

      ctx.fillStyle = "#174b36";
      ctx.beginPath();
      ctx.moveTo(-11, 7);
      ctx.lineTo(-13, -2);
      ctx.lineTo(-8, -11);
      ctx.lineTo(0, -14);
      ctx.lineTo(9, -10);
      ctx.lineTo(13, 1);
      ctx.lineTo(10, 12);
      ctx.lineTo(-9, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-9, 8);
      ctx.quadraticCurveTo(-13, -7, -3, -12);
      ctx.quadraticCurveTo(8, -16, 11, -4);
      ctx.lineTo(9, 10);
      ctx.quadraticCurveTo(0, 14, -9, 8);
      ctx.fill();

      ctx.fillStyle = "#9acb55";
      ctx.beginPath();
      ctx.ellipse(-2, -8, 6, 3, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // 葉っぱの角
      ctx.fillStyle = "#315f31";
      ctx.beginPath();
      ctx.moveTo(-8, -10);
      ctx.lineTo(-14, -19);
      ctx.lineTo(-3, -14);
      ctx.lineTo(1, -20);
      ctx.lineTo(5, -12);
      ctx.lineTo(12, -16);
      ctx.lineTo(9, -7);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#a3e635";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-9, -7);
      ctx.lineTo(-14, -13);
      ctx.moveTo(5, -9);
      ctx.lineTo(12, -13);
      ctx.stroke();

      // 足
      ctx.fillStyle = "#0b3328";
      ctx.fillRect(-9, 3, 5, 9);
      ctx.fillRect(4, 3, 5, 9);

      // 発光する目
      ctx.fillStyle = stopper ? "#fef08a" : "#d9f99d";
      ctx.shadowColor = stopper ? "#d9f99d" : "#4ade80";
      ctx.shadowBlur = 7;
      ctx.fillRect(1, -5, 4, 3);
      ctx.fillRect(7, -4, 3, 3);
      ctx.shadowBlur = 0;

      // 腕と足元の苔
      ctx.fillStyle = "#713f2b";
      ctx.fillRect(-13, -1, 5, 7);
      ctx.fillRect(9, -2, 5, 6);

      ctx.fillStyle = "#bef264";
      ctx.fillRect(-8, 11, 7, 2);
      ctx.fillRect(3, 11, 7, 2);

      // 口
      ctx.strokeStyle = "#d9f99d";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(5, 1);
      ctx.lineTo(3, 3);
      ctx.stroke();

    } else if (stageIdx === 1) {
      // STAGE 2：廃墟の鉄石ゴーレム

      ctx.fillStyle = "#292b2b";
      ctx.fillRect(-12, -8, 24, 20);

      ctx.fillStyle = stopper ? "#a8a29e" : "#78716c";
      ctx.fillRect(-10, -10, 20, 19);

      // 肩の装甲
      ctx.fillStyle = "#57534e";
      ctx.fillRect(-13, -8, 6, 12);
      ctx.fillRect(7, -8, 6, 12);

      ctx.fillStyle = "#a8a29e";
      ctx.fillRect(-9, -12, 18, 5);

      // 胸部の重装甲
      ctx.fillStyle = "#3f3f46";
      ctx.fillRect(-8, -4, 16, 10);

      ctx.fillStyle = "#9ca3af";
      ctx.fillRect(-7, -3, 14, 8);

      // 脚部
      ctx.fillStyle = "#44403c";
      ctx.fillRect(-11, 8, 8, 6);
      ctx.fillRect(3, 8, 8, 6);

      ctx.fillStyle = "#a8a29e";
      ctx.fillRect(-12, 12, 9, 2);
      ctx.fillRect(3, 12, 9, 2);

      // 顔と発光眼
      ctx.fillStyle = "#292524";
      ctx.fillRect(-5, -7, 3, 3);
      ctx.fillRect(3, -7, 3, 3);

      ctx.fillStyle = stopper ? "#fef08a" : "#fb923c";
      ctx.shadowColor = "#f97316";
      ctx.shadowBlur = 8;
      ctx.fillRect(2, -6, 5, 3);
      ctx.shadowBlur = 0;

      // 石の亀裂
      ctx.strokeStyle = "#d6d3d1";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-6, -1);
      ctx.lineTo(-2, 2);
      ctx.lineTo(-5, 6);
      ctx.moveTo(8, -1);
      ctx.lineTo(5, 3);
      ctx.stroke();

      // 金属の鋲
      ctx.fillStyle = "#d6d3d1";
      for (const x of [-9, 9]) {
        ctx.beginPath();
        ctx.arc(x, -5, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#4d7c0f";
      ctx.fillRect(-11, -12, 7, 3);

    } else if (stageIdx === 2) {
      // STAGE 3：大聖堂の亡霊騎士

      // 背面のマント
      ctx.fillStyle = "#24232c";
      ctx.beginPath();
      ctx.moveTo(-11, -8);
      ctx.lineTo(0, -13);
      ctx.lineTo(11, -8);
      ctx.lineTo(13, 5);
      ctx.lineTo(5, 11);
      ctx.lineTo(0, 16);
      ctx.lineTo(-6, 10);
      ctx.lineTo(-13, 5);
      ctx.closePath();
      ctx.fill();

      // 鎧
      ctx.fillStyle = stopper ? "#b45309" : "#52525b";
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.lineTo(0, -12);
      ctx.lineTo(9, -8);
      ctx.lineTo(8, 8);
      ctx.lineTo(0, 13);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();

      // 肩当て
      ctx.fillStyle = "#a1a1aa";
      ctx.fillRect(-10, -11, 20, 4);
      ctx.fillRect(-12, -7, 5, 7);
      ctx.fillRect(7, -7, 5, 7);

      // 尖った兜
      ctx.fillStyle = "#27272a";
      ctx.beginPath();
      ctx.moveTo(-7, -10);
      ctx.lineTo(-5, -17);
      ctx.lineTo(0, -13);
      ctx.lineTo(5, -18);
      ctx.lineTo(8, -9);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#d4d4d8";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5, -14);
      ctx.lineTo(-2, -10);
      ctx.lineTo(0, -13);
      ctx.lineTo(3, -10);
      ctx.lineTo(6, -15);
      ctx.stroke();

      // 顔面
      ctx.fillStyle = "#18181b";
      ctx.fillRect(-7, -5, 14, 9);

      // 赤く発光する目
      ctx.fillStyle = stopper ? "#fbbf24" : "#f87171";
      ctx.shadowColor = stopper ? "#f59e0b" : "#ef4444";
      ctx.shadowBlur = 9;
      ctx.fillRect(1, -5, 5, 2);
      ctx.fillRect(7, -4, 2, 2);
      ctx.shadowBlur = 0;

      // 口元の装甲
      ctx.fillStyle = "#d4d4d8";
      ctx.fillRect(-3, 1, 7, 2);

      // 鎧の突起
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12, -2);
      ctx.lineTo(-16, 5);
      ctx.moveTo(11, -3);
      ctx.lineTo(15, 4);
      ctx.stroke();

      // 背後の魔力リング
      ctx.strokeStyle = "rgba(248, 113, 113, 0.8)";
      ctx.beginPath();
      ctx.arc(0, -1, 16, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();

    } else if (stageIdx === 3) {
      // STAGE 4：魔導巨塔のアーケイン・センチネル

      // 黒鋼の外装
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.moveTo(-9, -12);
      ctx.lineTo(8, -12);
      ctx.lineTo(13, -3);
      ctx.lineTo(9, 11);
      ctx.lineTo(-8, 11);
      ctx.lineTo(-13, -3);
      ctx.closePath();
      ctx.fill();

      // 中央装甲
      ctx.fillStyle = stopper ? "#7e22ce" : "#334155";
      ctx.beginPath();
      ctx.moveTo(-8, -10);
      ctx.lineTo(8, -10);
      ctx.lineTo(10, 5);
      ctx.lineTo(0, 13);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();

      // 胸部の暗色装甲
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-7, -7, 14, 13);

      // 肩装甲
      ctx.fillStyle = "#64748b";
      ctx.fillRect(-11, -8, 5, 8);
      ctx.fillRect(6, -8, 5, 8);

      // 肩の鋭い突起
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(-16, -15);
      ctx.lineTo(-6, -12);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.lineTo(16, -15);
      ctx.lineTo(6, -12);
      ctx.closePath();
      ctx.fill();

      // 頭部の角
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.lineTo(-4, -17);
      ctx.lineTo(0, -12);
      ctx.lineTo(5, -18);
      ctx.lineTo(7, -9);
      ctx.closePath();
      ctx.fill();

      // 回転する魔導リング
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, t * 1.5, t * 1.5 + Math.PI * 1.45);
      ctx.stroke();

      // 魔導回路
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-7, -2);
      ctx.lineTo(-3, 1);
      ctx.lineTo(0, -4);
      ctx.lineTo(4, 1);
      ctx.lineTo(8, -2);
      ctx.stroke();

      // 胸部の魔導コア
      ctx.fillStyle = "#f0abfc";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(2, 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // 発光する眼
      ctx.fillStyle = stopper ? "#fef08a" : "#67e8f9";
      ctx.fillRect(-7, -5, 3, 2);
      ctx.fillRect(5, -5, 3, 2);

      // 脚部
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-8, 10, 6, 4);
      ctx.fillRect(3, 10, 6, 4);

      // 魔導エネルギーの放電
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-16, 5);
      ctx.moveTo(12, 0);
      ctx.lineTo(16, 5);
      ctx.stroke();
    }

    ctx.restore();
  }
}

