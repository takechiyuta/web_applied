// 近づくと追いかけてくる敵：作る・入れる・動かす・描く

const CHASE_SPEED = 90;
const SIGHT = 160;
const CHASER_SIZE = 28;
const CHASER_MAX_HP = 3;
const CHASER_HIT_TIME = 0.25;

function createChaser(cx, cy) {
  return {
    x: cx - CHASER_SIZE / 2,
    y: cy - CHASER_SIZE / 2,
    w: CHASER_SIZE,
    h: CHASER_SIZE,
    found: false,
    hp: CHASER_MAX_HP,
    maxHp: CHASER_MAX_HP,
    hitTimer: 0,
    alive: true
  };
}

let chasers = [];
let chaserSpawnTimer = 0;
let nextChaserSpawn = 6;

function resetChasers() {
  chasers = [];
  chaserSpawnTimer = 0;
  nextChaserSpawn = 6;
}

function spawnChasers(dt) {
  const limit = STAGES[selectedStage].chasers;
  if (chasers.length >= limit) {
    return;
  }
  chaserSpawnTimer = chaserSpawnTimer + dt;
  if (chaserSpawnTimer >= nextChaserSpawn) {
    const spawnX = Math.random() < 0.5 ? 20 : GAME_WIDTH - 20;
    const spawnY = 80 + Math.random() * 160;
    chasers.push(createChaser(spawnX, spawnY));
    chaserSpawnTimer = 0;
    nextChaserSpawn = 6 + Math.random() * 4;
  }
}

function updateChasers(dt) {
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
  for (const c of chasers) {
    if (!c.alive) {
      continue;
    }
    if (c.hitTimer > 0) {
      c.hitTimer = Math.max(0, c.hitTimer - dt);
    }

    const dx = pcx - (c.x + c.w / 2);
    const dy = pcy - (c.y + c.h / 2);
    const dist = Math.hypot(dx, dy);
    c.found = dist < SIGHT;
    if (c.found && dist > 0) {
      c.x = c.x + (dx / dist) * CHASE_SPEED * dt;
      c.y = c.y + (dy / dist) * CHASE_SPEED * dt;
    }
  }
  chasers = chasers.filter((c) => c.alive);
}

function damageChaser(c, amount = 1) {
  if (!c.alive) {
    return;
  }
  c.hp = Math.max(0, c.hp - amount);
  c.hitTimer = CHASER_HIT_TIME;
  spawnSparks(c.x + c.w / 2, c.y + c.h / 2, 6, "#ff9f1c");
  if (c.hp <= 0) {
    c.alive = false;
    score = score + 1;
    combo = combo + 1;
    spawnHitEffect(c.x + c.w / 2, c.y + c.h / 2, "#ff6b6b");
  }
}

function collideWithChasers(prevBottom) {
  for (const c of chasers) {
    if (!c.alive) {
      continue;
    }
    const isStomping = aabb(player, c) && player.vy > 0 && prevBottom <= c.y + 10;

    if (isStomping) {
      damageChaser(c, 1);
      player.vy = -JUMP_SPEED / 2;
    } else if (aabb(player, c) && player.hitTimer <= 0) {
      player.hp = player.hp - 1;
      player.hitTimer = HIT_TIME;
      combo = 0;
    }
  }
  chasers = chasers.filter((c) => c.alive);
}

function drawChasers() {
  const stageIdx = (typeof selectedStage !== "undefined") ? selectedStage : 0;

  for (const c of chasers) {
    if (!c.alive) {
      continue;
    }
    const cx = c.x + c.w / 2;
    const cy = c.y + c.h / 2;

    ctx.strokeStyle = stageIdx === 4 ? "rgba(234, 179, 8, 0.35)" : "rgba(148, 163, 184, 0.35)";
    ctx.beginPath();
    ctx.arc(cx, cy, SIGHT, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = c.found ? "#f43f5e" : "#94a3b8";
    ctx.fillRect(c.x - 8, cy - 4, c.w + 16, 6);

    if (c.hitTimer > 0) {
      ctx.fillStyle = "#ffffff";
    } else if (stageIdx === 4) {
      ctx.fillStyle = c.found ? "#f59e0b" : "#fef08a";
    } else {
      ctx.fillStyle = c.found ? "#c084fc" : "#475569";
    }
    ctx.beginPath();
    ctx.arc(cx, cy, c.w / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    const barW = c.w;
    const barH = 5;
    const barX = c.x;
    const barY = c.y - 10;
    const ratio = Math.max(0, c.hp / c.maxHp);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = ratio > 0.4 ? "#ff6b6b" : "#ffd166";
    ctx.fillRect(barX, barY, barW * ratio, barH);
    ctx.strokeStyle = "#e8eeff";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);
  }
}
