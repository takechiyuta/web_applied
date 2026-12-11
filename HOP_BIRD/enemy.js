// 近づくと追いかけてくる敵：作る・入れる・動かす・描く（１０-６ ＋ HP・体力バー ＋ エフェクト）

const CHASE_SPEED = 90;       // 追いかける速さ（px/秒）
const SIGHT = 160;            // 見える範囲（この距離より近いと気づく）
const CHASER_SIZE = 28;
const CHASER_MAX_HP = 3;      // 追いかける敵の最大HP
const CHASER_HIT_TIME = 0.2;  // 被弾フラッシュの時間（秒）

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

// 最初の値（★ main.js の resetGame から呼ばれる）
function resetChasers() {
  chasers = [];
  chasers.push(createChaser(560, 200));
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

    // 敵の中心からプレイヤーの中心への差 dx・dy を出す
    const dx = pcx - (c.x + c.w / 2);
    const dy = pcy - (c.y + c.h / 2);
    // 差の長さ（距離）dist を出す
    const dist = Math.hypot(dx, dy);
    // 気づいたか（c.found）＝ 距離が見える範囲（SIGHT）より小さいか
    c.found = dist < SIGHT;
    // もし 気づいていて、距離が 0 より大きければ
    if (c.found && dist > 0) {
      // 向き（dx ÷ dist、dy ÷ dist）× 追いかける速さ × dt だけ、敵の位置を進める
      c.x = c.x + dx / dist * CHASE_SPEED * dt;
      c.y = c.y + dy / dist * CHASE_SPEED * dt;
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

// 当たったら HP を減らす（８-１と同じ）
function collideWithChasers() {
  if (player.hitTimer > 0) {
    return;
  }
  for (const c of chasers) {
    if (c.alive && aabb(player, c)) {
      player.hp = player.hp - 1;      // ★ player.js の値を書き換える
      player.hitTimer = HIT_TIME;
      combo = 0;
      return;
    }
  }
}

// ④ 描く：見える範囲の円・敵・体力バー
function drawChasers() {
  for (const c of chasers) {
    if (!c.alive) {
      continue;
    }
    const cx = c.x + c.w / 2;
    const cy = c.y + c.h / 2;

    // 見える範囲の円
    ctx.strokeStyle = "#334155";
    ctx.beginPath();
    ctx.arc(cx, cy, SIGHT, 0, Math.PI * 2);
    ctx.stroke();

    // 敵本体（被弾直後は白、気づいたら紫、気づいていなければ灰色）
    if (c.hitTimer > 0) {
      ctx.fillStyle = "#ffffff";
    } else if (c.found) {
      ctx.fillStyle = "#c084fc";
    } else {
      ctx.fillStyle = "#64748b";
    }
    ctx.fillRect(c.x, c.y, c.w, c.h);

    // 敵の頭上に体力バーを描く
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