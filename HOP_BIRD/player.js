// プレイヤー：黒鋼の騎士（手持ち大剣・通常振り下ろし・右クリック大攻撃＆剣埋まり硬直対応）

const GRAVITY = 2000;
const JUMP_SPEED = 700;
const MOVE_SPEED = 240;
const MAX_JUMPS = 2;
const FALL_GRAVITY_RATE = 2;
const MAX_HP = 3;
const HIT_TIME = 1;

let hasCrown = false;

const player = {
  x: 80, y: 20, w: 32, h: 32,
  vx: 0, vy: 0, isGrounded: false,
  jumpsLeft: MAX_JUMPS,
  state: "idle", frameIndex: 0, frameTimer: 0, facing: 1,
  hp: MAX_HP, hitTimer: 0,
  animTime: 0,
  // 通常攻撃（振り下ろし）モーション用
  slashTimer: 0,
  slashDuration: 0.22,
  // 右クリック大攻撃＆地面埋まり硬直用
  heavyState: "none", // "none" | "windup" | "slam" | "stuck"
  heavyTimer: 0,
  heavyHitDone: false
};

function resetPlayer() {
  player.x = 80;
  player.y = 20;
  player.vx = 0;
  player.vy = 0;
  player.jumpsLeft = MAX_JUMPS;
  player.hp = MAX_HP;
  player.hitTimer = 0;
  player.animTime = 0;
  player.slashTimer = 0;
  player.heavyState = "none";
  player.heavyTimer = 0;
  player.heavyHitDone = false;
}

const FRAME_SIZE = 32;
const FRAME_TIME = 0.11;

const ANIMS = {
  idle: { row: 0, count: 2 },
  run:  { row: 1, count: 4 },
  jump: { row: 2, count: 2 },
  fall: { row: 3, count: 2 },
};

const keys = {};
document.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  // 大攻撃中・剣が地面に埋まっている間はジャンプ不可
  if (player.heavyState !== "none") {
    return;
  }
  if ((e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") && !e.repeat && player.jumpsLeft > 0) {
    player.vy = -JUMP_SPEED;
    player.jumpsLeft = player.jumpsLeft - 1;
  }
});
document.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

function collideWithFloor() {
  if (player.y + player.h > floor.y) {
    player.y = floor.y - player.h;
    player.vy = 0;
    player.isGrounded = true;
    player.jumpsLeft = MAX_JUMPS;
    combo = 0;
  } else {
    player.isGrounded = false;
  }
}

function decideState() {
  if (!player.isGrounded) {
    if (player.vy < 0) {
      return "jump";
    }
    return "fall";
  }
  if (player.vx !== 0) {
    return "run";
  }
  return "idle";
}

function updatePlayer(dt) {
  player.animTime += dt;

  if (player.slashTimer > 0) {
    player.slashTimer = Math.max(0, player.slashTimer - dt);
  }

  // ==========================================
  // 右クリック大攻撃＆剣埋まり硬直の進行管理
  // ==========================================
  if (player.heavyState !== "none") {
    player.vx = 0;
    player.heavyTimer += dt;

    // 1. 大きく振りかぶる（0.42秒）
    if (player.heavyState === "windup") {
      if (player.heavyTimer >= 0.42) {
        player.heavyState = "slam";
        player.heavyTimer = 0;
        player.heavyHitDone = false;
      }
    }
    // 2. 叩きつけ判定＆空振り判定（0.18秒）
    else if (player.heavyState === "slam") {
      if (!player.heavyHitDone) {
        player.heavyHitDone = true;
        const hitAny = typeof executeHeavySlamHit === "function" ? executeHeavySlamHit() : false;
        if (!hitAny) {
          // 1体にも当たらなかった場合：剣が地面に深く埋まる！
          player.heavyState = "stuck";
          player.heavyTimer = 0;
          if (typeof triggerShake === "function") {
            triggerShake(0.28, 8);
          }
          if (typeof spawnSparks === "function") {
            const tipX = player.x + player.w / 2 + player.facing * 18;
            spawnSparks(tipX, floor.y - 2, 14, "#a8a29e");
          }
        }
      }
      if (player.heavyState === "slam" && player.heavyTimer >= 0.22) {
        player.heavyState = "none";
        player.heavyTimer = 0;
      }
    }
    // 3. 剣が地面に埋まって引き抜こうとしている長い後隙（2.1秒間、移動・攻撃不可）
    else if (player.heavyState === "stuck") {
      if (Math.random() < 0.25 && typeof spawnSparks === "function") {
        const tipX = player.x + player.w / 2 + player.facing * 18;
        spawnSparks(tipX, floor.y - 2, 1, "#d6d3d1");
      }
      if (player.heavyTimer >= 2.1) {
        // やっと剣が抜けた！
        player.heavyState = "none";
        player.heavyTimer = 0;
        player.vy = -160;
        if (typeof spawnSparks === "function") {
          const tipX = player.x + player.w / 2 + player.facing * 18;
          spawnSparks(tipX, floor.y - 4, 10, "#38bdf8");
        }
      }
    }

    // 重力・着地だけは適用する（空中から大攻撃したときも地面に落ちる）
    const g = player.vy > 0 ? GRAVITY * FALL_GRAVITY_RATE : GRAVITY;
    player.vy = player.vy + g * dt;
    player.y = player.y + player.vy * dt;
    collideWithFloor();

    if (player.hitTimer > 0) {
      player.hitTimer = player.hitTimer - dt;
    }
    return;
  }

  // 通常移動
  player.vx = 0;
  if (keys["ArrowRight"] || keys["KeyD"]) {
    player.vx = MOVE_SPEED;
  }
  if (keys["ArrowLeft"] || keys["KeyA"]) {
    player.vx = -MOVE_SPEED;
  }
  player.x = player.x + player.vx * dt;
  player.x = Math.max(0, Math.min(GAME_WIDTH - player.w, player.x));

  if (player.vx > 0) {
    player.facing = 1;
  }
  if (player.vx < 0) {
    player.facing = -1;
  }

  const g = player.vy > 0 ? GRAVITY * FALL_GRAVITY_RATE : GRAVITY;
  player.vy = player.vy + g * dt;
  player.y = player.y + player.vy * dt;
  collideWithFloor();

  const newState = decideState();
  if (newState !== player.state) {
    player.state = newState;
    player.frameIndex = 0;
    player.frameTimer = 0;
  }

  player.frameTimer = player.frameTimer + dt;
  if (player.frameTimer >= FRAME_TIME) {
    player.frameIndex = (player.frameIndex + 1) % ANIMS[player.state].count;
    player.frameTimer = 0;
  }

  if (player.hitTimer > 0) {
    player.hitTimer = player.hitTimer - dt;
  }
}

function drawCrown(cx, topY, scale = 1) {
  ctx.save();
  ctx.translate(cx, topY);
  ctx.scale(scale, scale);

  ctx.fillStyle = "#facc15";
  ctx.strokeStyle = "#854d0e";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-7, -7);
  ctx.lineTo(-3, -3);
  ctx.lineTo(0, -8);
  ctx.lineTo(3, -3);
  ctx.lineTo(7, -7);
  ctx.lineTo(6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-1.5, -3.5, 3, 2.5);

  ctx.restore();
}

// 騎士の1フレームを描画（右向き基準・中心原点）
// 剣は常に前腕の籠手（handX, handY）が柄（グリップ）を握った状態で連動する
function renderKnightToContext(targetCtx, state, frameIndex, timeVal, slashTimer = 0, heavyState = "none", heavyTimer = 0) {
  const steelDark = "#18181b";
  const steelMid = "#3f3f46";
  const steelLight = "#a1a1aa";
  const gold = "#eab308";
  const goldBright = "#fef08a";
  const plumeDark = "#991b1b";
  const plumeMain = "#dc2626";
  const plumeTip = "#fca5a5";

  let bodyBobY = 0;
  let torsoLean = 0;
  let leftLegX = -4;
  let leftLegY = 6;
  let rightLegX = 2;
  let rightLegY = 6;

  // 手の位置（肩からの相対角度）と剣の角度（手首の角度）
  let armAngle = 0.25;     // 0=真下, マイナス=前方上へ上げる, プラス=後ろへ引く
  let swordRelAngle = -1.2; // 腕に対する剣の角度
  let plumeWaveY = Math.sin(timeVal * 7) * 1.5;

  if (state === "idle") {
    bodyBobY = frameIndex === 1 ? 1 : 0;
    armAngle = 0.15 + (frameIndex === 1 ? 0.05 : 0);
    swordRelAngle = -1.15;
  } else if (state === "run") {
    torsoLean = 0.16;
    bodyBobY = (frameIndex % 2 === 1) ? -1.5 : 0.5;
    if (frameIndex === 0) {
      leftLegX = -7; leftLegY = 5;
      rightLegX = 5; rightLegY = 4;
    } else if (frameIndex === 1) {
      leftLegX = -2; leftLegY = 6;
      rightLegX = 1; rightLegY = 5;
    } else if (frameIndex === 2) {
      leftLegX = 5; leftLegY = 4;
      rightLegX = -7; rightLegY = 5;
    } else {
      leftLegX = 1; leftLegY = 5;
      rightLegX = -2; rightLegY = 6;
    }
    armAngle = 0.35 + Math.sin(frameIndex * 1.5) * 0.15;
    swordRelAngle = -1.45;
    plumeWaveY = Math.sin(timeVal * 16) * 2.2 - 1;
  } else if (state === "jump") {
    torsoLean = -0.08;
    leftLegX = -5; leftLegY = 4;
    rightLegX = 3; rightLegY = 3;
    armAngle = -0.35;
    swordRelAngle = -1.1;
    plumeWaveY = 2.5;
  } else if (state === "fall") {
    torsoLean = 0.1;
    leftLegX = -4; leftLegY = 6;
    rightLegX = 3; rightLegY = 5;
    armAngle = -0.6;
    swordRelAngle = -0.8;
    plumeWaveY = -3.5;
  }

  // 通常攻撃（上から下へ振り下ろすモーション）
  if (slashTimer > 0 && heavyState === "none") {
    const prog = 1 - (slashTimer / 0.22); // 0 → 1
    // 振り上げ(-2.1)から一気に前方下(-0.1)へ振り抜く
    armAngle = -2.1 + Math.min(1, prog * 1.6) * 2.0;
    swordRelAngle = -0.4;
    torsoLean = 0.22;
  }

  // 右クリック大攻撃＆地面埋まり硬直モーション
  if (heavyState === "windup") {
    const p = Math.min(1, heavyTimer / 0.42);
    // 背中側までめちゃくちゃ大きく振りかぶる
    torsoLean = -0.25 * p;
    bodyBobY = -2 * p;
    armAngle = -2.65 * p;
    swordRelAngle = -0.35;
  } else if (heavyState === "slam") {
    // 地面へ全力で叩きつける
    torsoLean = 0.45;
    bodyBobY = 3;
    armAngle = -0.35;
    swordRelAngle = -0.15;
  } else if (heavyState === "stuck") {
    // 剣が地面に深く突き刺さり、両手で柄を掴んで必死に引っ張るアニメーション
    const pullCycle = Math.sin(heavyTimer * 18); // ガタガタ引っ張る動き
    const tug = Math.max(0, pullCycle);         // 引き上げようと力む瞬間
    torsoLean = 0.38 - tug * 0.28;
    bodyBobY = 3 - tug * 3.5;
    leftLegX = -6; leftLegY = 5;
    rightLegX = 5; rightLegY = 6;
    plumeWaveY = pullCycle * 2.5;
  }

  // 1. 兜から後ろへなびく赤い羽飾り
  targetCtx.save();
  targetCtx.translate(-2, -13 + bodyBobY);
  targetCtx.fillStyle = plumeDark;
  targetCtx.beginPath();
  targetCtx.moveTo(0, 0);
  targetCtx.quadraticCurveTo(-9, -6 + plumeWaveY * 0.5, -15, -1 + plumeWaveY);
  targetCtx.quadraticCurveTo(-8, 1 + plumeWaveY * 0.6, 0, 2);
  targetCtx.closePath();
  targetCtx.fill();

  targetCtx.fillStyle = plumeMain;
  targetCtx.beginPath();
  targetCtx.moveTo(0, -1);
  targetCtx.quadraticCurveTo(-8, -7 + plumeWaveY * 0.6, -14, -2 + plumeWaveY);
  targetCtx.quadraticCurveTo(-7, -1 + plumeWaveY * 0.5, 0, 1);
  targetCtx.closePath();
  targetCtx.fill();

  targetCtx.fillStyle = plumeTip;
  targetCtx.fillRect(-14, -2 + Math.round(plumeWaveY), 3, 1.5);
  targetCtx.restore();

  // 2. 奥側の脚
  targetCtx.fillStyle = steelDark;
  targetCtx.fillRect(rightLegX - 1, rightLegY - 2, 4, 11);
  targetCtx.fillStyle = steelLight;
  targetCtx.fillRect(rightLegX, rightLegY + 1, 2, 5);
  targetCtx.fillStyle = steelDark;
  targetCtx.fillRect(rightLegX - 1, rightLegY + 8, 6, 3);

  // 3. 上半身（胸甲・腰ベルト・腰当て）
  targetCtx.save();
  targetCtx.translate(0, bodyBobY);
targetCtx.rotate(torsoLean);
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(-6, -6, 12, 11);
targetCtx.fillStyle = steelMid;
targetCtx.fillRect(-4, -5, 9, 9);
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(0, -5, 3, 8);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-5, -6, 10, 1.5);
targetCtx.fillRect(3, -5, 1.5, 8);
targetCtx.fillStyle = "#451a03";
targetCtx.fillRect(-6, 3, 12, 2.5);
targetCtx.fillStyle = goldBright;
targetCtx.fillRect(1, 3, 2.5, 2.5);
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(-6, 5, 12, 5);
targetCtx.fillStyle = steelMid;
targetCtx.fillRect(-5, 6, 10, 3);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-5, 9, 10, 1);
// 4. 兜
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(-5, -15, 10, 9);
targetCtx.fillStyle = steelMid;
targetCtx.fillRect(-4, -14, 8, 7);
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(1, -13, 3, 5);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-3, -16, 6, 1.5);
targetCtx.fillRect(-4, -11, 9, 1.5);
targetCtx.fillStyle = "#09090b";
targetCtx.fillRect(-2, -10, 7, 2);
targetCtx.fillStyle = goldBright;
targetCtx.fillRect(2, -10, 2, 1);
targetCtx.restore();
// 5. 手前側の脚
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(leftLegX - 1, leftLegY - 2, 4.5, 11);
targetCtx.fillStyle = steelMid;
targetCtx.fillRect(leftLegX, leftLegY - 1, 3, 9);
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(leftLegX, leftLegY + 1, 3.5, 3);
targetCtx.fillStyle = gold;
targetCtx.fillRect(leftLegX, leftLegY + 4, 1.5, 4);
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(leftLegX - 1, leftLegY + 8, 6.5, 3);
// ==========================================
// 6. 剣が地面に埋まっている状態の専用描画（剣は地面に固定、両手で柄を引っ張る）
// ==========================================
if (heavyState === "stuck") {
const stuckX = 15;
const stuckGroundY = 16; // 足元（floor.y）の位置
// 地面に斜めに突き刺さった大剣（刃の先端が地面の下に埋まっている）
targetCtx.save();
targetCtx.translate(stuckX, stuckGroundY);
targetCtx.rotate(0.22 + Math.sin(heavyTimer * 36) * 0.03); // 引っ張られて小刻みに揺れる
// 地面から出ている刀身（半分埋まっている）
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(-3, -11, 6, 12);
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(2, -11, 1, 12);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-0.5, -11, 1, 11);
// 鍔（クロスガード）
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(-6, -14, 12, 3);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-5, -13.5, 10, 1.5);
// 柄（グリップ）＆柄頭
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(-1.5, -20, 3, 6);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-2, -22, 4, 2);
targetCtx.restore();
// 地面の盛り上がった土・ヒビ
targetCtx.fillStyle = "#57534e";
targetCtx.fillRect(stuckX - 6, stuckGroundY - 2, 12, 3);
// 騎士の肩から柄の位置へ向かって両腕を伸ばして握る
const shoulderX = -1;
const shoulderY = -4 + bodyBobY;
const gripX = stuckX - 3;
const gripY = stuckGroundY - 17;
targetCtx.strokeStyle = steelMid;
targetCtx.lineWidth = 3.5;
targetCtx.beginPath();
targetCtx.moveTo(shoulderX, shoulderY);
targetCtx.lineTo(gripX, gripY);
targetCtx.stroke();
// 柄を握る籠手（手）
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(gripX - 2, gripY - 2, 5, 4);
targetCtx.fillStyle = gold;
targetCtx.fillRect(gripX - 1, gripY - 1, 2, 2);
// 肩当て
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(shoulderX - 3, shoulderY - 3, 6, 6);
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(shoulderX - 2, shoulderY - 2, 4, 3);
return;
}
// ==========================================
// 7. 通常時・攻撃時の腕と大剣（手がしっかりグリップを握る）
// ==========================================
targetCtx.save();
targetCtx.translate(0, bodyBobY);
targetCtx.rotate(torsoLean);
const shoulderX = -2;
const shoulderY = -4;
// 肩当て（ポールドロン）
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(shoulderX - 3, shoulderY - 3, 6, 6);
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(shoulderX - 2, shoulderY - 2, 4, 3);
targetCtx.fillStyle = gold;
targetCtx.fillRect(shoulderX - 3, shoulderY + 1, 6, 1.5);
// 肩を軸に腕を回転させ、その先端（手）で剣のグリップを握る
targetCtx.save();
targetCtx.translate(shoulderX, shoulderY);
targetCtx.rotate(armAngle);
// 上腕〜前腕
const armLen = 7;
targetCtx.fillStyle = steelMid;
targetCtx.fillRect(-2, 0, 4, armLen);
// 手（籠手・ガントレット）＝剣のグリップ位置
const handX = 0;
const handY = armLen;
// 大剣の描画（handX, handY をグリップの中心にして回転）
targetCtx.save();
targetCtx.translate(handX, handY);
targetCtx.rotate(swordRelAngle);
// 溜め中・叩きつけ中は剣にオーラを纏わせる
if (heavyState === "windup" || heavyState === "slam") {
targetCtx.shadowColor = "#38bdf8";
targetCtx.shadowBlur = 10;
}
// 柄頭・グリップ（手の中を通る）
targetCtx.fillStyle = gold;
targetCtx.fillRect(-1.5, -5, 3, 2);
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(-1, -3, 2, 6);
// 鍔（クロスガード）
targetCtx.fillStyle = steelDark;
targetCtx.fillRect(-6, 3, 12, 3);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-5, 3.5, 10, 1.5);
targetCtx.fillStyle = goldBright;
targetCtx.fillRect(-1, 3.5, 2, 1.5);
// 刀身（黒鋼＋銀エッジ＋金ライン）
const bladeLen = (heavyState === "windup" || heavyState === "slam") ? 22 : 18;
targetCtx.fillStyle = steelDark;
targetCtx.beginPath();
targetCtx.moveTo(-3, 6);
targetCtx.lineTo(3, 6);
targetCtx.lineTo(3, 6 + bladeLen);
targetCtx.lineTo(0, 10 + bladeLen);
targetCtx.lineTo(-3, 6 + bladeLen);
targetCtx.closePath();
targetCtx.fill();
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(2, 6, 1, bladeLen);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-0.5, 7, 1, bladeLen - 2);
targetCtx.restore();
// 剣のグリップの上に籠手（指）を重ねて「しっかり握っている」見た目にする
targetCtx.fillStyle = steelLight;
targetCtx.fillRect(-2.5, handY - 2, 5, 4);
targetCtx.fillStyle = gold;
targetCtx.fillRect(-1.5, handY - 1, 3, 1.5);
targetCtx.restore();
targetCtx.restore();
}
const playerImg = (() => {
const off = document.createElement("canvas");
off.width = FRAME_SIZE;
off.height = FRAME_SIZE;
const octx = off.getContext("2d");
octx.imageSmoothingEnabled = false;
octx.save();
octx.translate(FRAME_SIZE / 2, FRAME_SIZE / 2);
renderKnightToContext(octx, "idle", 0, 0, 0, "none", 0);
octx.restore();
return off;
})();
function drawPlayer() {
ctx.save();
if (player.hitTimer > 0) {
ctx.globalAlpha = 0.4;
}
ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
ctx.scale(player.facing, 1);
renderKnightToContext(
ctx,
player.state,
player.frameIndex,
player.animTime,
player.slashTimer,
player.heavyState,
player.heavyTimer
);
// 剣が埋まっている時は頭上に汗・硬直マークを表示
if (player.heavyState === "stuck") {
ctx.fillStyle = "#38bdf8";
const sweatY = -18 + Math.sin(player.heavyTimer * 18) * 2;
ctx.beginPath();
ctx.arc(-8, sweatY, 2, 0, Math.PI * 2);
ctx.fill();
}
if (hasCrown) {
drawCrown(0, -player.h / 2 - 1, 0.95);
}
ctx.restore();
}