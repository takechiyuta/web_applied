// GOD'S JUDGMENT - 横スクロール体験版
// main.js の後に読み込むこと。
// 既存の通常版（セーブ・マップ・5ステージ）には介入せず、体験版専用の状態だけを追加します。

(() => {
  "use strict";

  // main.js が先に読み込まれていることを確認
  if (typeof canvas === "undefined" || typeof ctx === "undefined" ||
      typeof gameState === "undefined" || typeof unlockTitleMenu !== "function") {
    console.error("[demo.js] main.js / stage.js の後に demo.js を読み込んでください。");
    return;
  }

  const originalUnlockTitleMenu = unlockTitleMenu;
  const originalUpdate = update;
  const originalDraw = draw;

  const DEMO = {
    mode: "off",
    selected: 0,
    time: 0,
    cameraX: 0,
    worldWidth: 3400,
    goalX: 3260,
    keys: Object.create(null),
    player: null,
    enemies: [],
    particles: [],
    attackTimer: 0,
    heavyTimer: 0,
    messageTimer: 0,
    lastAttack: 0,
    lastHeavy: 0,
    stageComplete: false
  };

  const W = GAME_WIDTH;
  const H = GAME_HEIGHT;
  const GROUND_Y = 320;
  const GRAVITY = 1450;
  const MOVE_SPEED = 205;
  const JUMP_SPEED = 555;

  const platforms = [
    { x: 0, y: GROUND_Y, w: 520, h: 80 },
    { x: 600, y: GROUND_Y, w: 440, h: 80 },
    { x: 1100, y: GROUND_Y, w: 460, h: 80 },
    { x: 1630, y: GROUND_Y, w: 430, h: 80 },
    { x: 2130, y: GROUND_Y, w: 480, h: 80 },
    { x: 2680, y: GROUND_Y, w: 720, h: 80 },

    { x: 280, y: 258, w: 105, h: 14 },
    { x: 735, y: 260, w: 130, h: 14 },
    { x: 930, y: 220, w: 90, h: 14 },
    { x: 1240, y: 260, w: 125, h: 14 },
    { x: 1460, y: 220, w: 110, h: 14 },
    { x: 1770, y: 258, w: 130, h: 14 },
    { x: 1980, y: 218, w: 100, h: 14 },
    { x: 2290, y: 260, w: 130, h: 14 },
    { x: 2500, y: 220, w: 110, h: 14 },
    { x: 2860, y: 258, w: 140, h: 14 }
  ];

  function resetDemo() {
    DEMO.time = 0;
    DEMO.cameraX = 0;
    DEMO.player = {
      x: 54, y: GROUND_Y - 42, w: 25, h: 42,
      vx: 0, vy: 0, facing: 1, grounded: false,
      hp: 5, maxHp: 5, invuln: 0, anim: 0
    };
    DEMO.enemies = [
      makeEnemy(430), makeEnemy(820), makeEnemy(1330),
      makeEnemy(1850), makeEnemy(2390), makeEnemy(2940)
    ];
    DEMO.particles = [];
    DEMO.attackTimer = 0;
    DEMO.heavyTimer = 0;
    DEMO.lastAttack = 0;
    DEMO.lastHeavy = 0;
    DEMO.stageComplete = false;
  }

  function makeEnemy(x) {
    return { x, y: GROUND_Y - 30, w: 28, h: 30, hp: 2, alive: true, phase: Math.random() * 6 };
  }

  function playSelect() {
    if (typeof playSelectSe === "function") playSelectSe();
  }

  function startDemoControls() {
    playSelect();
    DEMO.mode = "controls";
    DEMO.selected = 0;
    gameState = "demo_controls";
  }

  function startDemoGame() {
    playSelect();
    resetDemo();
    DEMO.mode = "play";
    gameState = "demo_play";
    if (typeof initAudio === "function") initAudio();
    if (typeof updateBgm === "function") updateBgm("play", 0);
  }

function continueNormalGame() {
  DEMO.mode = "off";

  // 体験版の案内画面から通常のタイトル画面に戻す
  gameState = "title";

  // タイトルメニューを初期状態にする
  titleMenuStarted = false;
  titleMenuIndex = 0;

  // 通常版のタイトルメニューを開く
  originalUnlockTitleMenu();
}
  // GAME PLAY を押した直後に、通常メニューを開かず案内画面へ
  unlockTitleMenu = function () {
    if (gameState === "title" && !titleMenuStarted) {
      DEMO.mode = "offer";
      DEMO.selected = 0;
      gameState = "demo_offer";
      return;
    }
    originalUnlockTitleMenu();
  };

  function rectHit(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function addDemoParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 45 + Math.random() * 150;
      DEMO.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.25 + Math.random() * 0.3, max: 0.55, color
      });
    }
  }

  function damageDemoPlayer() {
    const p = DEMO.player;
    if (p.invuln > 0) return;
    p.hp--;
    p.invuln = 1.1;
    p.vy = -230;
    addDemoParticles(p.x + p.w / 2, p.y + p.h / 2, "#fb7185", 12);
    if (p.hp <= 0) {
      DEMO.mode = "gameover";
      gameState = "demo_gameover";
    }
  }

  function demoAttack(heavy = false) {
    const now = DEMO.time;
    if (heavy) {
      if (now - DEMO.lastHeavy < 0.9) return;
      DEMO.lastHeavy = now;
      DEMO.heavyTimer = 0.34;
    } else {
      if (now - DEMO.lastAttack < 0.28) return;
      DEMO.lastAttack = now;
      DEMO.attackTimer = 0.19;
    }

    const p = DEMO.player;
    const range = heavy ? 92 : 66;
    const hit = {
      x: p.facing > 0 ? p.x + p.w - 2 : p.x - range + 2,
      y: p.y - (heavy ? 8 : 1),
      w: range,
      h: heavy ? 60 : 44
    };

    for (const e of DEMO.enemies) {
      if (!e.alive || !rectHit(hit, e)) continue;
      e.hp -= heavy ? 2 : 1;
      addDemoParticles(e.x + e.w / 2, e.y + e.h / 2, heavy ? "#fef08a" : "#7dd3fc", 10);
      if (e.hp <= 0) {
        e.alive = false;
        addDemoParticles(e.x + e.w / 2, e.y + e.h / 2, "#fbbf24", 18);
      }
    }
  }

  function updateDemo(dt) {
    DEMO.time += dt;
    const p = DEMO.player;
    if (!p) return;

    if (typeof updateBgm === "function") updateBgm("play", 0);

    const left = DEMO.keys.ArrowLeft || DEMO.keys.KeyA;
    const right = DEMO.keys.ArrowRight || DEMO.keys.KeyD;
    p.vx = (right ? 1 : 0) - (left ? 1 : 0);
    p.vx *= MOVE_SPEED;
    if (p.vx !== 0) p.facing = p.vx > 0 ? 1 : -1;
    p.anim += Math.abs(p.vx) * dt * 0.045;

    if (DEMO.keys.jumpQueued && p.grounded) {
      p.vy = -JUMP_SPEED;
      p.grounded = false;
    }
    DEMO.keys.jumpQueued = false;

    const oldBottom = p.y + p.h;
    p.x += p.vx * dt;
    p.x = Math.max(0, Math.min(DEMO.worldWidth - p.w, p.x));

    p.vy += GRAVITY * dt;
    p.y += p.vy * dt;
    p.grounded = false;

    for (const platform of platforms) {
      if (p.vy >= 0 && oldBottom <= platform.y + 8 &&
          p.y + p.h >= platform.y &&
          p.x + p.w > platform.x && p.x < platform.x + platform.w) {
        p.y = platform.y - p.h;
        p.vy = 0;
        p.grounded = true;
      }
    }

    if (p.y > H + 120) damageDemoPlayer();
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (DEMO.attackTimer > 0) DEMO.attackTimer = Math.max(0, DEMO.attackTimer - dt);
    if (DEMO.heavyTimer > 0) DEMO.heavyTimer = Math.max(0, DEMO.heavyTimer - dt);

    for (const e of DEMO.enemies) {
      if (!e.alive) continue;
      e.phase += dt * 4;
      const dx = p.x - e.x;
      if (Math.abs(dx) < 190) {
        e.x += Math.sign(dx) * 54 * dt;
      }
      e.x = Math.max(0, Math.min(DEMO.worldWidth - e.w, e.x));
      if (rectHit(p, e)) damageDemoPlayer();
    }

    for (const q of DEMO.particles) {
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.94;
      q.vy += 240 * dt;
      q.life -= dt;
    }
    DEMO.particles = DEMO.particles.filter(q => q.life > 0);

    const targetCamera = Math.max(0, Math.min(DEMO.worldWidth - W, p.x - W * 0.38));
    DEMO.cameraX += (targetCamera - DEMO.cameraX) * Math.min(1, dt * 7);

    if (p.x >= DEMO.goalX) {
      DEMO.mode = "clear";
      gameState = "demo_clear";
      if (typeof stopBgm === "function") stopBgm();
    }
  }

  function drawForestBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#101b20");
    g.addColorStop(0.55, "#172b27");
    g.addColorStop(1, "#080e0d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 遠景の霧
    for (let i = 0; i < 5; i++) {
      const y = 80 + i * 42;
      const fog = ctx.createLinearGradient(0, y, 0, y + 35);
      fog.addColorStop(0, "rgba(174,198,177,0)");
      fog.addColorStop(0.5, "rgba(174,198,177,0.055)");
      fog.addColorStop(1, "rgba(174,198,177,0)");
      ctx.fillStyle = fog;
      ctx.fillRect(0, y, W, 35);
    }

    // 遠景の森を視差付きで描画
    for (let layer = 0; layer < 3; layer++) {
      const parallax = 0.15 + layer * 0.16;
      const spacing = 92 + layer * 25;
      const offset = -((DEMO.cameraX * parallax) % spacing);
      for (let x = offset - spacing; x < W + spacing; x += spacing) {
        const treeH = 90 + ((Math.floor((x + DEMO.cameraX * parallax) / spacing) * 37) % 75);
        const base = 245 - layer * 17;
        ctx.fillStyle = layer === 0 ? "#1b3430" : layer === 1 ? "#142923" : "#0d1b18";
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.lineTo(x + spacing * 0.48, base - treeH);
        ctx.lineTo(x + spacing, base);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x + spacing * 0.43, base - 10, spacing * 0.12, 35);
      }
    }
  }

  function drawDemoWorld() {
    const cam = DEMO.cameraX;
    drawForestBackground();

    ctx.save();
    ctx.translate(-cam, 0);

    // 月光と古代遺跡のシルエット
    for (let x = 180; x < DEMO.worldWidth; x += 430) {
      ctx.fillStyle = "rgba(5,10,10,0.68)";
      ctx.fillRect(x, 120, 18, 145);
      ctx.fillRect(x - 10, 115, 38, 9);
      ctx.fillRect(x - 5, 128, 28, 5);
      ctx.fillStyle = "rgba(191,169,113,0.16)";
      ctx.fillRect(x + 4, 145, 3, 95);
    }

    // 地面・足場
    for (const s of platforms) {
      ctx.fillStyle = "#17211d";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#496047";
      ctx.fillRect(s.x, s.y, s.w, 5);
      ctx.fillStyle = "#263a2d";
      for (let rx = s.x + 8; rx < s.x + s.w - 5; rx += 27) {
        ctx.fillRect(rx, s.y + 12 + ((rx * 7) % 13), 13, 3);
      }
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.strokeRect(s.x, s.y, s.w, s.h);
    }

    // 光る道標
    for (const x of [570, 1060, 1590, 2090, 2640, 3190]) {
      ctx.fillStyle = "rgba(212,175,92,0.15)";
      ctx.beginPath();
      ctx.arc(x, GROUND_Y - 18, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#b89b5e";
      ctx.fillRect(x - 2, GROUND_Y - 27, 4, 27);
      ctx.fillStyle = "#f7d98b";
      ctx.fillRect(x - 5, GROUND_Y - 30, 10, 5);
    }

    // 敵
    for (const e of DEMO.enemies) {
      if (!e.alive) continue;
      const bob = Math.sin(e.phase) * 2;
      ctx.save();
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2 + bob);
      ctx.fillStyle = "#102d25";
      ctx.beginPath();
      ctx.ellipse(0, 3, 15, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#28734c";
      ctx.beginPath();
      ctx.arc(0, -2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#9bea78";
      ctx.fillRect(-6, -5, 4, 3);
      ctx.fillRect(3, -5, 4, 3);
      ctx.fillStyle = "#1a3327";
      ctx.fillRect(-10, 11, 7, 8);
      ctx.fillRect(4, 11, 7, 8);
      ctx.restore();

      ctx.fillStyle = "#17212a";
      ctx.fillRect(e.x, e.y - 8, e.w, 4);
      ctx.fillStyle = "#ef7777";
      ctx.fillRect(e.x, e.y - 8, e.w * (e.hp / 2), 4);
    }

    // プレイヤー
    drawDemoPlayer();

    // ゴールの古い門
    const gx = DEMO.goalX;
    ctx.fillStyle = "rgba(224,190,113,0.10)";
    ctx.beginPath();
    ctx.arc(gx, 220, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1b211f";
    ctx.fillRect(gx - 43, 160, 12, 160);
    ctx.fillRect(gx + 31, 160, 12, 160);
    ctx.fillRect(gx - 55, 151, 110, 12);
    ctx.strokeStyle = "#b89b5e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, 161, 38, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#f4d58b";
    ctx.font = "bold 12px serif";
    ctx.textAlign = "center";
    ctx.fillText("SANCTUARY", gx, 135);

    // 攻撃エフェクト
    if (DEMO.attackTimer > 0 || DEMO.heavyTimer > 0) {
      const p = DEMO.player;
      const heavy = DEMO.heavyTimer > 0;
      const alpha = heavy ? DEMO.heavyTimer / 0.34 : DEMO.attackTimer / 0.19;
      ctx.save();
      ctx.translate(p.x + p.w / 2 + p.facing * 17, p.y + p.h / 2);
      ctx.scale(p.facing, 1);
      ctx.strokeStyle = heavy ? `rgba(255,235,165,${alpha})` : `rgba(125,211,252,${alpha})`;
      ctx.lineWidth = heavy ? 6 : 3;
      ctx.beginPath();
      ctx.arc(0, 0, heavy ? 48 : 34, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // 粒子
    for (const q of DEMO.particles) {
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x, q.y, 3, 3);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // HUD
    ctx.fillStyle = "rgba(3,8,8,0.72)";
    ctx.fillRect(12, 12, 185, 48);
    ctx.strokeStyle = "rgba(205,177,111,0.65)";
    ctx.strokeRect(12, 12, 185, 48);
    ctx.textAlign = "left";
    ctx.fillStyle = "#e8d7ad";
    ctx.font = "bold 12px 'Cinzel', Georgia, serif";
    ctx.fillText("DEMO  /  STAGE 1", 23, 29);
    for (let i = 0; i < DEMO.player.maxHp; i++) {
      ctx.fillStyle = i < DEMO.player.hp ? "#e87979" : "#493b3b";
      ctx.fillRect(23 + i * 18, 39, 13, 9);
    }

    ctx.fillStyle = "rgba(0,0,0,0.48)";
    ctx.fillRect(0, H - 22, W, 22);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("A / D or ← / → : MOVE     SPACE : JUMP     LEFT CLICK : SLASH     RIGHT CLICK : HEAVY SLASH     P : PAUSE", W / 2, H - 7);
  }

  function drawDemoPlayer() {
    const p = DEMO.player;
    if (p.invuln > 0 && Math.floor(DEMO.time * 16) % 2 === 0) return;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const run = p.grounded ? Math.sin(p.anim) * 3 : 0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p.facing, 1);

    // マント
    ctx.fillStyle = "#342b32";
    ctx.beginPath();
    ctx.moveTo(-7, -12);
    ctx.lineTo(-16 - Math.abs(run), 16);
    ctx.lineTo(7, 13);
    ctx.lineTo(5, -12);
    ctx.closePath();
    ctx.fill();

    // 胴体・鎧
    ctx.fillStyle = "#252b35";
    ctx.fillRect(-7, -13, 14, 21);
    ctx.fillStyle = "#9b8355";
    ctx.fillRect(-7, -11, 14, 3);
    ctx.fillStyle = "#c9b27a";
    ctx.fillRect(-2, -9, 4, 10);

    // 頭・兜
    ctx.fillStyle = "#b9b6ad";
    ctx.fillRect(-6, -23, 12, 11);
    ctx.fillStyle = "#343943";
    ctx.fillRect(-7, -24, 14, 5);
    ctx.fillStyle = "#f4d58b";
    ctx.fillRect(1, -19, 5, 2);

    // 腕
    ctx.fillStyle = "#a7a49d";
    ctx.fillRect(5, -10, 5, 13);
    ctx.fillStyle = "#373d48";
    ctx.fillRect(4, 0, 6, 5);

    // 脚
    ctx.fillStyle = "#202630";
    ctx.fillRect(-6, 7, 5, 12 + run);
    ctx.fillRect(2, 7, 5, 12 - run);
    ctx.fillStyle = "#8d7855";
    ctx.fillRect(-7, 17 + run, 7, 3);
    ctx.fillRect(1, 17 - run, 7, 3);

    // 剣
    ctx.fillStyle = "#d9e7ed";
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(31, -21);
    ctx.lineTo(16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c5a765";
    ctx.fillRect(8, -4, 9, 3);
    ctx.restore();
  }

  function drawPanel(x, y, w, h, alpha = 0.92) {
    ctx.fillStyle = `rgba(5,7,10,${alpha})`;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(205,177,111,0.85)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = "rgba(205,177,111,0.25)";
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  }

  function drawButton(label, x, y, w, h, selected) {
    ctx.fillStyle = selected ? "rgba(195,157,83,0.24)" : "rgba(255,255,255,0.045)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = selected ? "#e8ca83" : "rgba(255,255,255,0.25)";
    ctx.lineWidth = selected ? 1.6 : 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = selected ? "#fff4d5" : "rgba(255,255,255,0.72)";
    ctx.font = "bold 14px 'Shippori Mincho', serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + w / 2, y + h / 2 + 5);
  }

  function drawOverlayBase() {
    drawForestBackground();
    ctx.fillStyle = "rgba(2,4,6,0.68)";
    ctx.fillRect(0, 0, W, H);
  }

  function drawDemoOverlay() {
    drawOverlayBase();

    if (gameState === "demo_offer") {
      drawPanel(66, 66, 508, 228);
      ctx.textAlign = "center";
      ctx.fillStyle = "#e8ca83";
      ctx.font = "bold 20px 'Cinzel', Georgia, serif";
      ctx.fillText("A LONG JOURNEY AWAITS", W / 2, 105);
      ctx.fillStyle = "#f4f0e7";
      ctx.font = "15px 'Shippori Mincho', serif";
      ctx.fillText("このゲームは全5ステージで構成されています。", W / 2, 151);
      ctx.fillText("非常に長いので、横スクロールの体験版がございます。", W / 2, 178);
      drawButton("このまま続ける", 105, 220, 195, 43, DEMO.selected === 0);
      drawButton("体験版で遊ぶ", 340, 220, 195, 43, DEMO.selected === 1);
      ctx.fillStyle = "rgba(255,255,255,0.48)";
      ctx.font = "10px sans-serif";
      ctx.fillText("← / → で選択   ENTER で決定   /   CLICK", W / 2, 319);
      return;
    }

    if (gameState === "demo_controls") {
      drawPanel(82, 38, 476, 282);
      ctx.textAlign = "center";
      ctx.fillStyle = "#e8ca83";
      ctx.font = "bold 21px 'Cinzel', Georgia, serif";
      ctx.fillText("HOW TO PLAY", W / 2, 76);
      ctx.fillStyle = "#f4f0e7";
      ctx.font = "14px 'Shippori Mincho', serif";
      ctx.fillText("霧深き古森を抜け、聖域を目指せ。", W / 2, 108);

      const rows = [
        ["A / D   または   ← / →", "左右に移動"],
        ["SPACE", "ジャンプ"],
        ["左クリック", "通常斬撃"],
        ["右クリック", "強力な大斬撃"],
        ["P", "ポーズ"]
      ];
      rows.forEach((r, i) => {
        const yy = 148 + i * 25;
        ctx.textAlign = "right";
        ctx.fillStyle = "#e8ca83";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(r[0], 305, yy);
        ctx.textAlign = "left";
        ctx.fillStyle = "#f4f0e7";
        ctx.font = "13px 'Shippori Mincho', serif";
        ctx.fillText(r[1], 326, yy);
      });
      drawButton("冒険を始める", 210, 276, 220, 32, true);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ENTER / CLICK で開始   ・   ESC で戻る", W / 2, 338);
      return;
    }

    if (gameState === "demo_clear" || gameState === "demo_gameover") {
      drawPanel(112, 88, 416, 184);
      ctx.textAlign = "center";
      ctx.fillStyle = gameState === "demo_clear" ? "#f0d58f" : "#e88a8a";
      ctx.font = "bold 26px 'Cinzel', Georgia, serif";
      ctx.fillText(gameState === "demo_clear" ? "DEMO CLEAR" : "YOU DIED", W / 2, 137);
      ctx.fillStyle = "#f4f0e7";
      ctx.font = "14px 'Shippori Mincho', serif";
      ctx.fillText(gameState === "demo_clear" ? "霧深き古森を突破した。" : "力尽きてしまった。", W / 2, 174);
      drawButton("もう一度遊ぶ", 137, 207, 165, 38, DEMO.selected === 0);
      drawButton("タイトルへ戻る", 338, 207, 165, 38, DEMO.selected === 1);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = "10px sans-serif";
      ctx.fillText("← / → で選択   ENTER で決定   /   CLICK", W / 2, 300);
    }
  }

  function chooseOverlay() {
    if (gameState === "demo_offer") {
      if (DEMO.selected === 0) continueNormalGame();
      else startDemoControls();
      return;
    }
    if (gameState === "demo_controls") {
      startDemoGame();
      return;
    }
    if (gameState === "demo_clear" || gameState === "demo_gameover") {
      if (DEMO.selected === 0) startDemoGame();
      else {
        DEMO.mode = "off";
        titleMenuStarted = false;
        titleMenuIndex = 0;
        gameState = "title";
        if (typeof stopBgm === "function") stopBgm();
      }
    }
  }

  // 既存 main.js の入力処理より先に受け取り、体験版画面の入力だけを処理
  document.addEventListener("keydown", (e) => {
    if (!String(gameState).startsWith("demo_")) return;
    if (gameState === "demo_play") {
      if (["ArrowLeft", "ArrowRight", "Space", "ArrowUp", "KeyA", "KeyD"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        DEMO.keys.jumpQueued = true;
      } else if (e.code === "KeyP" || e.code === "Escape") {
        DEMO.mode = "paused";
        gameState = "demo_pause";
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (gameState === "demo_pause") {
      if (e.code === "KeyP" || e.code === "Escape" || e.code === "Enter") {
        DEMO.mode = "play";
        gameState = "demo_play";
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "KeyA" || e.code === "KeyD") {
      DEMO.selected = DEMO.selected === 0 ? 1 : 0;
      e.preventDefault();
    } else if (e.code === "Enter" || e.code === "Space") {
      chooseOverlay();
      e.preventDefault();
    } else if (e.code === "Escape" && gameState === "demo_controls") {
      gameState = "demo_offer";
      DEMO.mode = "offer";
    }
    e.stopImmediatePropagation();
  }, true);

  window.addEventListener("keydown", (e) => {
    if (gameState === "demo_play") DEMO.keys[e.code] = true;
  }, true);
  window.addEventListener("keyup", (e) => {
    DEMO.keys[e.code] = false;
  }, true);

  canvas.addEventListener("pointerdown", (e) => {
    if (String(gameState).startsWith("demo_") && gameState !== "demo_play" && gameState !== "demo_pause") {
      const r = canvas.getBoundingClientRect();
      const mx = (e.clientX - r.left) * W / r.width;
      const my = (e.clientY - r.top) * H / r.height;

      if (gameState === "demo_offer") {
        if (my >= 205 && my <= 275) {
          if (mx < W / 2) { DEMO.selected = 0; continueNormalGame(); }
          else { DEMO.selected = 1; startDemoControls(); }
        }
      } else if (gameState === "demo_controls") {
        if (my >= 260) startDemoGame();
      } else if (gameState === "demo_clear" || gameState === "demo_gameover") {
        if (my >= 195 && my <= 255) {
          DEMO.selected = mx < W / 2 ? 0 : 1;
          chooseOverlay();
        }
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }

    if (gameState === "demo_play") {
      if (e.button === 0) demoAttack(false);
      else if (e.button === 2) demoAttack(true);
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  canvas.addEventListener("contextmenu", (e) => {
    if (String(gameState).startsWith("demo_")) e.preventDefault();
  });

  // main.js の update をラップ。通常版は元の処理をそのまま実行
  update = function (dt) {
    if (gameState === "demo_play") {
      updateDemo(Math.min(dt, 0.033));
      return;
    }
    if (gameState === "demo_pause") return;
    if (String(gameState).startsWith("demo_")) return;
    originalUpdate(dt);
  };

  // main.js の draw をラップ。体験版だけ専用描画に切り替える
  draw = function () {
    if (gameState === "demo_play") {
      resizeCanvas();
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      drawDemoWorld();
      ctx.restore();
      return;
    }
    if (String(gameState).startsWith("demo_")) {
      resizeCanvas();
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (gameState === "demo_pause") {
        drawDemoWorld();
        ctx.fillStyle = "rgba(0,0,0,0.66)";
        ctx.fillRect(0, 0, W, H);
        drawPanel(190, 130, 260, 92);
        ctx.fillStyle = "#f4f0e7";
        ctx.textAlign = "center";
        ctx.font = "bold 22px 'Cinzel', Georgia, serif";
        ctx.fillText("PAUSE", W / 2, 168);
        ctx.font = "12px sans-serif";
        ctx.fillText("P / ESC / ENTER で再開", W / 2, 195);
      } else {
        drawDemoOverlay();
      }
      ctx.restore();
      return;
    }
    originalDraw();
  };

  // 体験版中は右クリックメニューを出さない
  document.addEventListener("contextmenu", (e) => {
    if (String(gameState).startsWith("demo_")) e.preventDefault();
  });

  console.log("[demo.js] 横スクロール体験版を追加しました。");
})();