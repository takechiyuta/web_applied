// 中ボス：ステージごとの中ボス管理（STAGE 1：呪われた大樹）

let midBoss = null;
let midBossSpawned = false;
let rootAttacks = new Array();

function resetMidBoss() {
  midBoss = null;
  midBossSpawned = false;
  rootAttacks = new Array();
}

function spawnMidBoss(stageIdx) {
  midBossSpawned = true;
  rootAttacks = new Array();
  triggerShake(0.3, 7);

  if (stageIdx === 0) {
    midBoss = {
      type: "treant",
      name: "呪われた大樹 TREANT",
      x: GAME_WIDTH + 20,
      targetX: GAME_WIDTH - 135,
      y: floor.y - 115,
      w: 96,
      h: 115,
      hp: 20,
      maxHp: 20,
      hitTimer: 0,
      animTime: 0,
      state: "entering",
      attackTimer: 1.5,
      alive: true
    };
  } else {
    midBoss = {
      type: "treant",
      name: "STAGE " + (stageIdx + 1) + " GUARDIAN",
      x: GAME_WIDTH + 20,
      targetX: GAME_WIDTH - 135,
      y: floor.y - 115,
      w: 96,
      h: 115,
      hp: 22 + stageIdx * 4,
      maxHp: 22 + stageIdx * 4,
      hitTimer: 0,
      animTime: 0,
      state: "entering",
      attackTimer: 1.3,
      alive: true
    };
  }
}

function updateMidBoss(dt) {
  if (!midBoss || !midBoss.alive) {
    return;
  }

  midBoss.animTime += dt * 3.5;
  if (midBoss.hitTimer > 0) {
    midBoss.hitTimer = Math.max(0, midBoss.hitTimer - dt);
  }

  if (midBoss.state === "entering") {
    midBoss.x -= 65 * dt;
    if (Math.random() < 0.4) {
      spawnSparks(midBoss.x + midBoss.w / 2, floor.y - 4, 2, "#84cc16");
    }
    if (midBoss.x <= midBoss.targetX) {
      midBoss.x = midBoss.targetX;
      midBoss.state = "battle";
      triggerShake(0.25, 6);
    }
    return;
  }

  midBoss.attackTimer -= dt;
  if (midBoss.attackTimer <= 0) {
    const count = 3;
    for (let i = 0; i < count; i++) {
      const rx = 30 + Math.random() * (midBoss.x - 75);
      rootAttacks.push({
        x: rx,
        w: 26,
        maxH: 105 + Math.random() * 25,
        currentH: 0,
        warnTimer: 1.0,
        activeTimer: 0.75,
        phase: "warn",
        alive: true
      });
    }
    midBoss.attackTimer = 2.6;
  }

  for (const r of rootAttacks) {
    if (r.phase === "warn") {
      r.warnTimer -= dt;
      if (r.warnTimer <= 0) {
        r.phase = "grow";
        triggerShake(0.15, 5);
        spawnSparks(r.x + r.w / 2, floor.y - 4, 8, "#84cc16");
      }
    } else if (r.phase === "grow") {
      r.currentH = Math.min(r.maxH, r.currentH + 680 * dt);
      r.activeTimer -= dt;
      if (r.activeTimer <= 0) {
        r.phase = "shrink";
      }
    } else if (r.phase === "shrink") {
      r.currentH -= 350 * dt;
      if (r.currentH <= 0) {
        r.alive = false;
      }
    }
  }
  rootAttacks = rootAttacks.filter((r) => r.alive);
}

function damageMidBoss(amount = 1) {
  if (!midBoss || !midBoss.alive || midBoss.state === "entering") {
    return;
  }
  midBoss.hp = Math.max(0, midBoss.hp - amount);
  midBoss.hitTimer = 0.15;
  const cx = midBoss.x + midBoss.w / 2;
  const cy = midBoss.y + midBoss.h / 2;
  spawnSparks(cx, cy, 7, "#a3e635");

  if (midBoss.hp <= 0) {
    midBoss.alive = false;
    rootAttacks = new Array();
    score += 5;
    spawnHitEffect(cx, cy, "#84cc16");
    triggerShake(0.4, 10);
  }
}

function collideWithMidBoss(prevBottom) {
  if (!midBoss || !midBoss.alive || midBoss.state === "entering") {
    return;
  }

  for (const b of bullets) {
    if (b.alive && aabb(b, midBoss)) {
      b.alive = false;
      damageMidBoss(1);
    }
  }
  bullets = bullets.filter((b) => b.alive);

  const shield = shieldRect();
  if (midBoss.hitTimer <= 0 && aabb(shield, midBoss)) {
    damageMidBoss(1);
  }

  if (aabb(player, midBoss)) {
    const isStomping = player.vy > 0 && prevBottom <= midBoss.y + 18;
    if (isStomping) {
      damageMidBoss(2);
      player.vy = -JUMP_SPEED * 0.75;
    } else if (player.hitTimer <= 0) {
      player.hp -= 1;
      player.hitTimer = HIT_TIME;
      combo = 0;
    }
  }

  for (const r of rootAttacks) {
    if (r.phase === "warn" || r.currentH <= 8) {
      continue;
    }
    const treeBox = {
      x: r.x + 3,
      y: floor.y - r.currentH,
      w: r.w - 6,
      h: r.currentH
    };
    if (player.hitTimer <= 0 && aabb(player, treeBox)) {
      player.hp -= 1;
      player.hitTimer = HIT_TIME;
      combo = 0;
    }
  }
}

function drawWrigglingBranch(startX, startY, angle, length, thickness, waveOffset, isHit) {
  ctx.save();
  ctx.translate(startX, startY);
  ctx.rotate(angle);

  const barkMain = isHit ? "#fef08a" : "#78716c";
  const barkDark = isHit ? "#eab308" : "#292524";

  const segments = 5;
  const segLen = length / segments;
  let curX = 0;
  let curY = 0;

  for (let i = 0; i < segments; i++) {
    const t = i / segments;
    const wave = Math.sin(midBoss.animTime * 1.4 + waveOffset + i * 0.9) * (4 + i * 2.2);
    const nextX = curX + segLen;
    const nextY = wave;
    const w = thickness * (1 - t * 0.72);

    ctx.strokeStyle = barkDark;
    ctx.lineWidth = w + 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(curX, curY);
    ctx.lineTo(nextX, nextY);
    ctx.stroke();

    ctx.strokeStyle = barkMain;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(curX, curY);
    ctx.lineTo(nextX, nextY);
    ctx.stroke();

    if (i === 2) {
      ctx.beginPath();
      ctx.moveTo(nextX, nextY);
      ctx.lineTo(nextX + 12, nextY - 14 + wave * 0.4);
      ctx.stroke();
    }

    curX = nextX;
    curY = nextY;
  }
  ctx.restore();
}

function drawMidBoss() {
  if (!midBoss || !midBoss.alive) {
    return;
  }

  for (const r of rootAttacks) {
    const rcx = r.x + r.w / 2;

    if (r.phase === "warn") {
      const blink = Math.floor(r.warnTimer * 12) % 2 === 0;
      ctx.fillStyle = blink ? "rgba(239, 68, 68, 0.45)" : "rgba(250, 204, 21, 0.35)";
      ctx.fillRect(r.x, floor.y - 6, r.w, 6);

      const warnY = floor.y - 26 + Math.sin(r.warnTimer * 18) * 3;
      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rcx, warnY - 14);
      ctx.lineTo(rcx + 12, warnY + 6);
      ctx.lineTo(rcx - 12, warnY + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", rcx, warnY + 4);
      ctx.textAlign = "left";
      ctx.font = "14px monospace";

    } else if (r.currentH > 0) {
      const topY = floor.y - r.currentH;
      ctx.fillStyle = "#57534e";
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(r.x, floor.y);
      ctx.lineTo(r.x + 4, topY + 14);
      ctx.lineTo(rcx, topY);
      ctx.lineTo(r.x + r.w - 4, topY + 14);
      ctx.lineTo(r.x + r.w, floor.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rcx - 3, floor.y);
      ctx.lineTo(rcx - 1, topY + 18);
      ctx.moveTo(r.x + 3, topY + r.currentH * 0.45);
      ctx.lineTo(r.x - 7, topY + r.currentH * 0.35);
      ctx.moveTo(r.x + r.w - 3, topY + r.currentH * 0.6);
      ctx.lineTo(r.x + r.w + 7, topY + r.currentH * 0.5);
      ctx.stroke();
    }
  }

  const x = midBoss.x;
  const y = midBoss.y;
  const w = midBoss.w;
  const h = midBoss.h;
  const cx = x + w / 2;
  const isHit = midBoss.hitTimer > 0;

  drawWrigglingBranch(x + 28, y + 6,  -1.85, 46, 7, 0.0, isHit);
  drawWrigglingBranch(x + 68, y + 8,  -0.75, 42, 6, 1.5, isHit);
  drawWrigglingBranch(x + 14, y + 52, -2.55, 58, 9, 0.8, isHit);
  drawWrigglingBranch(x + 18, y + 72,  2.85, 44, 6, 2.2, isHit);
  drawWrigglingBranch(x + w - 14, y + 48, -0.45, 56, 9, 1.2, isHit);
  drawWrigglingBranch(x + w - 16, y + 68,  0.25, 42, 6, 2.9, isHit);

  ctx.fillStyle = isHit ? "#fef08a" : "#78716c";
  ctx.strokeStyle = "#1c1917";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 8);
  ctx.lineTo(x + w - 16, y + 8);
  ctx.lineTo(x + w - 10, y + h - 22);
  ctx.lineTo(x + w + 12, y + h);
  ctx.lineTo(x - 12, y + h);
  ctx.lineTo(x + 10, y + h - 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isHit ? "#eab308" : "#451a03";
  ctx.beginPath();
  ctx.ellipse(cx, y + 8, w / 2 - 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#292524";
  ctx.lineWidth = 1.4;
  const barkLines = new Array(24, 34, 62, 72);
  for (const bx of barkLines) {
    ctx.beginPath();
    ctx.moveTo(x + bx, y + 14);
    ctx.lineTo(x + bx + (bx < 48 ? -4 : 4), y + h - 4);
    ctx.stroke();
  }
  for (let rx = x + 18; rx <= x + w - 18; rx += 9) {
    ctx.beginPath();
    ctx.moveTo(rx, y + 76);
    ctx.lineTo(rx + (rx - cx) * 0.25, y + h);
    ctx.stroke();
  }

  ctx.strokeStyle = "#1c1917";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 22, y + 34);
  ctx.lineTo(cx - 4, y + 43);
  ctx.lineTo(cx + 4, y + 43);
  ctx.lineTo(cx + 22, y + 34);
  ctx.stroke();

  const eyeOffsets = new Array(-13, 13);
  for (const eyeOffset of eyeOffsets) {
    const ex = cx + eyeOffset;
    const ey = y + 48;
    ctx.fillStyle = "#1c1917";
    ctx.beginPath();
    ctx.arc(ex, ey, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#1c1917";
  ctx.beginPath();
  ctx.moveTo(cx - 18, y + 69);
  ctx.quadraticCurveTo(cx, y + 58, cx + 18, y + 69);
  ctx.quadraticCurveTo(cx, y + 65, cx - 18, y + 69);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f5f5f4";
  ctx.fillRect(cx - 12, y + 63, 24, 4);
  ctx.strokeStyle = "#1c1917";
  ctx.lineWidth = 1;
  for (let tx = cx - 8; tx <= cx + 8; tx += 4) {
    ctx.beginPath();
    ctx.moveTo(tx, y + 63);
    ctx.lineTo(tx, y + 67);
    ctx.stroke();
  }

  const barW = 240;
  const barX = GAME_WIDTH / 2 - barW / 2;
  ctx.fillStyle = "#1e293b";
ctx.fillRect(barX, 14, barW, 11);
ctx.fillStyle = "#84cc16";
ctx.fillRect(barX, 14, barW * (midBoss.hp / midBoss.maxHp), 11);
ctx.strokeStyle = "#e8eeff";
ctx.lineWidth = 1;
ctx.strokeRect(barX, 14, barW, 11);
ctx.fillStyle = "#e8eeff";
ctx.font = "bold 12px sans-serif";
ctx.textAlign = "center";
ctx.fillText(midBoss.name, GAME_WIDTH / 2, 37);
ctx.textAlign = "left";
ctx.font = "14px monospace";
}