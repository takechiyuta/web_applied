// エフェクト：火花・画面の揺れ（１０-Ａ 手順6）

let effects = [];
let shakeTimer = 0;
let shakePower = 0;

// 最初の値に戻す（★ main.js の resetGame から呼ばれる）
function resetEffects() {
  effects = [];
  shakeTimer = 0;
  shakePower = 0;
}

// 画面を揺らす（時間・強さ）
function triggerShake(duration = 0.14, power = 6) {
  shakeTimer = Math.max(shakeTimer, duration);
  shakePower = Math.max(shakePower, power);
}

// 火花の粒を作る
function spawnSparks(cx, cy, count = 12, color = "#ffd166") {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = 90 + Math.random() * 180;
    effects.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 + Math.random() * 3,
      life: 0.25 + Math.random() * 0.2,
      maxLife: 0.45,
      color: color
    });
  }
}

// 敵を倒したときの演出（火花 ＋ 画面の揺れ）
function spawnHitEffect(cx, cy, color = "#ffd166") {
  spawnSparks(cx, cy, 14, color);
  triggerShake(0.14, 6);
}

// 動かす
function updateEffects(dt) {
  if (shakeTimer > 0) {
    shakeTimer = Math.max(0, shakeTimer - dt);
    if (shakeTimer === 0) {
      shakePower = 0;
    }
  }

  for (const e of effects) {
    e.x = e.x + e.vx * dt;
    e.y = e.y + e.vy * dt;
    e.vx = e.vx * 0.92;
    e.vy = e.vy * 0.92 + 240 * dt;
    e.life = e.life - dt;
  }
  effects = effects.filter((e) => e.life > 0);
}

// 画面の揺れを canvas にかける（draw の最初で呼ぶ）
function applyScreenShake() {
  if (shakeTimer <= 0 || shakePower <= 0) {
    return;
  }
  const dx = (Math.random() * 2 - 1) * shakePower;
  const dy = (Math.random() * 2 - 1) * shakePower;
  ctx.translate(dx, dy);
}

// 火花を描く
function drawEffects() {
  for (const e of effects) {
    const alpha = Math.max(0, Math.min(1, e.life / e.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - e.size / 2, e.y - e.size / 2, e.size, e.size);
    ctx.restore();
  }
}