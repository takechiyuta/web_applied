// 近づくと追いかけてくる敵：作る・入れる・動かす・描く（１０-６ ＋ HP・体力バー ＋ エフェクト ＋ 再出現）

const CHASE_SPEED = 90;       // 追いかける速さ（px/秒）
const SIGHT = 160;            // 見える範囲（この距離より近いと気づく）
const CHASER_SIZE = 28;
const CHASER_MAX_HP = 3;      // 追いかける敵の最大HP
const CHASER_HIT_TIME = 0.25; // 被弾フラッシュの時間（秒）
const MAX_CHASERS = 2;        // 同時に出る追いかける敵の最大数

// ① 作る：はじめにいる所（中心）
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

// ② 入れる
let chasers = [];
let chaserSpawnTimer = 0;
let nextChaserSpawn = 6;

// 最初の値（★ main.js の resetGame から呼ばれる）
function resetChasers() {
  chasers = [];
  chasers.push(createChaser(560, 200));
  chaserSpawnTimer = 0;
  nextChaserSpawn = 6;
}

// 時間で再出現させる（★ main.js の update から呼ばれる）
function spawnChasers(dt) {
  const limit = STAGES[selectedStage].chasers;
  if (chasers.length >= limit) {
    return;
  }
  chaserSpawnTimer = chaserSpawnTimer + dt;
  if (chaserSpawnTimer >= nextChaserSpawn) {
    const spawnX = Math.random() < 0.5 ? 20 : canvas.width - 20;
    const spawnY = 80 + Math.random() * 160;
    chasers.push(createChaser(spawnX, spawnY));
    chaserSpawnTimer = 0;
    nextChaserSpawn = 6 + Math.random() * 4;
  }
}


// ③ 動かす：プレイヤーまでの距離が見える範囲より近ければ、プレイヤーの方へ進む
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

// 追いかける敵にダメージを与える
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

// 当たったら：上から踏めばダメージを与え、横や下から当たったらプレイヤーの HP を減らす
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
      player.hp = player.hp - 1;      // ★ player.js の値を書き換える
      player.hitTimer = HIT_TIME;
      combo = 0;
    }
  }
  chasers = chasers.filter((c) => c.alive);
}

// ④ 描く：見える範囲の円・敵・体力バー
function drawChasers() {
  for (const c of chasers) {
    if (!c.alive) {
      continue;
    }
    const cx = c.x + c.w / 2;
    const cy = c.y + c.h / 2;

    ctx.strokeStyle = "#334155";
    ctx.beginPath();
    ctx.arc(cx, cy, SIGHT, 0, Math.PI * 2);
    ctx.stroke();

    if (c.hitTimer > 0) {
      ctx.fillStyle = "#ffffff";
    } else if (c.found) {
      ctx.fillStyle = "#c084fc";
    } else {
      ctx.fillStyle = "#64748b";
    }
    ctx.fillRect(c.x, c.y, c.w, c.h);

    const barW = c.w;
    const barH = 5;
    const barX = c.x;
    const barY = c.y - 9;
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
