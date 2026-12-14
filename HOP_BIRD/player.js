// プレイヤー：決まった数・今の値・キー・動き・描き方（クリア特典の王冠対応）

const GRAVITY = 2000;
const JUMP_SPEED = 700;
const MOVE_SPEED = 240;
const MAX_JUMPS = 2;
const FALL_GRAVITY_RATE = 2;
const MAX_HP = 3;
const HIT_TIME = 1;

let hasCrown = false;   // 全クリ後にブラウザ更新まで true になり、頭にちっちゃな王冠が付く

const player = {
  x: 80, y: 20, w: 32, h: 32,
  vx: 0, vy: 0, isGrounded: false,
  jumpsLeft: MAX_JUMPS,
  state: "idle", frameIndex: 0, frameTimer: 0, facing: 1,
  hp: MAX_HP, hitTimer: 0
};

function resetPlayer() {
  player.x = 80;
  player.y = 20;
  player.vx = 0;
  player.vy = 0;
  player.jumpsLeft = MAX_JUMPS;
  player.hp = MAX_HP;
  player.hitTimer = 0;
}

const playerImg = new Image();
playerImg.src = "7-3_bird.png";
const FRAME_SIZE = 32;
const FRAME_TIME = 0.12;

const ANIMS = {
  idle: { row: 0, count: 2 },
  run:  { row: 1, count: 4 },
  jump: { row: 2, count: 2 },
  fall: { row: 3, count: 2 },
};

const keys = {};
document.addEventListener("keydown", (e) => {
  keys[e.code] = true;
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

// ちっちゃな王冠を描く関数（プレイヤー＆マップの鳥アイコン共通）
function drawCrown(cx, topY) {
  ctx.save();
  ctx.translate(cx, topY);

  // 黄金の王冠本体（3つの山）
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

  // 中央の小さな赤い宝石
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-1.5, -3.5, 3, 2.5);

  ctx.restore();
}

function drawPlayer() {
  const sx = player.frameIndex * FRAME_SIZE;
  const sy = ANIMS[player.state].row * FRAME_SIZE;

  ctx.save();
  if (player.hitTimer > 0) {
    ctx.globalAlpha = 0.4;
  }
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
  ctx.scale(player.facing, 1);
  ctx.drawImage(playerImg, sx, sy, FRAME_SIZE, FRAME_SIZE, -player.w / 2, -player.h / 2, player.w, player.h);

  // 全クリ済みなら頭の上にちっちゃく王冠を描く
  if (hasCrown) {
    drawCrown(2, -player.h / 2 + 2);
  }
  ctx.restore();

  ctx.fillStyle = (typeof selectedStage !== "undefined" && selectedStage === 4) ? "#1e293b" : "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("vy = " + player.vy.toFixed(0) + "   jumpsLeft = " + player.jumpsLeft + "   state = " + player.state + "   frameIndex = " + player.frameIndex + "   hp = " + player.hp, 10, 20);
}
