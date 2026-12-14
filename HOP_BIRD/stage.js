// ステージ：画面（canvas）と床・5つの世界観の背景アート（高精細スケーリング対応）

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");

// ゲーム内部の基準サイズ（当たり判定や座標は常に 640×360 のまま計算する）
const GAME_WIDTH = 640;
const GAME_HEIGHT = 360;

// 画面の大きさに合わせて、内部の描画解像度を高精細に保つ関数
function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  // 描画の基準を常に 640×360 にスケーリングする
  const scaleX = canvas.width / GAME_WIDTH;
  const scaleY = canvas.height / GAME_HEIGHT;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  // ドット絵（鳥の画像）がぼやけないようにする
  ctx.imageSmoothingEnabled = false;
}

const floor = { x: 0, y: 320, w: 640, h: 40 };

function drawStage() {
  const stageIdx = (typeof selectedStage !== "undefined") ? selectedStage : 0;

  if (stageIdx === 0) {
    // STAGE 1: 木漏れ日と清流の森
    const bg = ctx.createLinearGradient(0, 0, 0, 320);
    bg.addColorStop(0, "#063729");
    bg.addColorStop(0.5, "#115e43");
    bg.addColorStop(1, "#092e22");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = "rgba(16, 85, 60, 0.55)";
    for (let x = 260; x < 640; x += 38) {
      ctx.fillRect(x, 40, 14, 280);
    }

    ctx.save();
    const ray = ctx.createLinearGradient(340, 0, 220, 320);
    ray.addColorStop(0, "rgba(217, 249, 157, 0.38)");
    ray.addColorStop(1, "rgba(217, 249, 157, 0.0)");
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(290, 0);
    ctx.lineTo(430, 0);
    ctx.lineTo(310, 320);
    ctx.lineTo(130, 320);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#08261c";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(145, 0);
    ctx.quadraticCurveTo(125, 160, 185, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#08261c";
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(110, 75);
    ctx.quadraticCurveTo(250, 95, 390, 45);
    ctx.stroke();
    ctx.lineWidth = 1;

    ctx.fillStyle = "#0f4c36";
    const leaves = [
      { x: 160, y: 20, r: 70 },
      { x: 250, y: 15, r: 85 },
      { x: 360, y: 25, r: 75 },
      { x: 520, y: 35, r: 95 },
      { x: 600, y: 70, r: 80 }
    ];
    for (const lf of leaves) {
      ctx.beginPath();
      ctx.arc(lf.x, lf.y, lf.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#0b3b2b";
    ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
    ctx.fillStyle = "#6ee7b7";
    ctx.fillRect(190, floor.y + 4, 240, 36);
    ctx.fillStyle = "#ecfccb";
    ctx.fillRect(220, floor.y + 10, 160, 8);
    ctx.fillRect(250, floor.y + 24, 110, 6);
    ctx.fillStyle = "#15803d";
    ctx.fillRect(0, floor.y - 4, 200, 12);
    ctx.fillRect(420, floor.y - 4, 220, 12);

  } else if (stageIdx === 1) {
    // STAGE 2: 緑に飲み込まれた廃墟都市
    const sky = ctx.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, "#cbd5e1");
    sky.addColorStop(0.6, "#e2e8f0");
    sky.addColorStop(1, "#94a3b8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = "rgba(100, 116, 139, 0.35)";
    ctx.fillRect(150, 15, 110, 305);
    ctx.fillRect(470, 30, 75, 290);

    const ruins = [
      { x: 75,  y: 135, w: 95,  h: 185 },
      { x: 265, y: 85,  w: 90,  h: 235 },
      { x: 375, y: 120, w: 115, h: 200 }
    ];
    for (const b of ruins) {
      ctx.fillStyle = "#64748b";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(b.x + b.w - 30, b.y, 30, 35);
      ctx.fillStyle = "#334155";
      for (let wy = b.y + 20; wy < 280; wy += 20) {
        for (let wx = b.x + 10; wx < b.x + b.w - 15; wx += 18) {
          ctx.fillRect(wx, wy, 10, 12);
        }
      }
      ctx.fillStyle = "#3f6212";
      ctx.beginPath();
      ctx.arc(b.x + 20, b.y + b.h - 35, 32, 0, Math.PI * 2);
      ctx.arc(b.x + b.w - 25, b.y + b.h - 25, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#365314";
    ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
    ctx.fillStyle = "#4d7c0f";
    ctx.fillRect(floor.x, floor.y, floor.w, 8);
    ctx.fillStyle = "#475569";
    ctx.fillRect(210, floor.y + 4, 210, 26);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(230, floor.y + 10, 150, 4);

  } else if (stageIdx === 2) {
    // STAGE 3: 密集するトタンと看板のスラム街
    ctx.fillStyle = "#1c242b";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = "#2d3b48";
    ctx.fillRect(460, 10, 160, 310);
    ctx.fillStyle = "#38bdf8";
    for (let y = 30; y < 180; y += 18) {
      ctx.fillRect(480, y, 120, 3);
    }

    const shacks = [
      { x: 10,  y: 140, w: 120, h: 180, wall: "#3f3f46", roof: "#4d7c0f" },
      { x: 115, y: 180, w: 110, h: 140, wall: "#52525b", roof: "#78350f" },
      { x: 245, y: 115, w: 130, h: 205, wall: "#27272a", roof: "#3f6212" },
      { x: 365, y: 170, w: 115, h: 150, wall: "#3f3f46", roof: "#713f12" },
      { x: 500, y: 150, w: 130, h: 170, wall: "#27272a", roof: "#57534e" }
    ];
    for (const s of shacks) {
      ctx.fillStyle = s.wall;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = s.roof;
      ctx.fillRect(s.x - 6, s.y - 6, s.w + 12, 10);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(s.x + 12, s.y + 35, 22, 16);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(s.x + s.w - 34, s.y + 30, 18, 22);
    }

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(540, 210, 75, 28);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(546, 216, 63, 16);

    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 95);
    ctx.quadraticCurveTo(220, 145, 450, 85);
    ctx.moveTo(180, 120);
    ctx.quadraticCurveTo(400, 165, 640, 110);
    ctx.stroke();
    ctx.lineWidth = 1;

    ctx.fillStyle = "#27272a";
    ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
    ctx.fillStyle = "#52525b";
    ctx.fillRect(260, floor.y + 6, 140, 18);

  } else if (stageIdx === 3) {
    // STAGE 4: 蒼白い巨塔がそびえる未来都市
    const sky = ctx.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, "#475569");
    sky.addColorStop(0.5, "#1e3a5f");
    sky.addColorStop(1, "#090d16");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(230, 22, 26, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(470, 18, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(110, 35, 420, 285);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(255, 165, 130, 155);

    ctx.beginPath();
    ctx.arc(320, 125, 22, 0, Math.PI * 2);
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.lineWidth = 1;

    const towers = [
      { x: 15,  y: 70,  w: 115, h: 250 },
      { x: 165, y: 85,  w: 95,  h: 235 },
      { x: 405, y: 100, w: 95,  h: 220 },
      { x: 520, y: 65,  w: 110, h: 255 }
    ];
    for (const t of towers) {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(t.x, t.y, t.w, t.h);
      ctx.fillStyle = "#fb923c";
      for (let wy = t.y + 20; wy < 290; wy += 24) {
        ctx.fillRect(t.x + 18, wy, 8, 8);
        ctx.fillRect(t.x + t.w - 28, wy + 8, 8, 8);
      }
    }

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(440, 275, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(440, 275, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;

    ctx.fillStyle = "#090d16";
    ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(140, floor.y + 8, 90, 3);
    ctx.fillRect(390, floor.y + 14, 110, 3);

  } else {
    // STAGE 5: 天上の門と創造神の神殿
    const heaven = ctx.createLinearGradient(0, 0, 0, 320);
    heaven.addColorStop(0, "#fef3c7");
    heaven.addColorStop(0.5, "#fde68a");
    heaven.addColorStop(1, "#ffffff");
    ctx.fillStyle = heaven;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.beginPath();
    ctx.arc(320, 110, 160, 0, Math.PI * 2);
    ctx.fill();

    // 左右の白く輝く雲海
    ctx.fillStyle = "#f8fafc";
    const clouds = [
      { x: 60,  y: 210, r: 85 },
      { x: 130, y: 250, r: 80 },
      { x: 90,  y: 150, r: 75 },
      { x: 580, y: 210, r: 85 },
      { x: 510, y: 250, r: 80 },
      { x: 550, y: 150, r: 75 }
    ];
    for (const c of clouds) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 奥の黄金の門
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 6;
    ctx.strokeRect(275, 65, 90, 95);
    ctx.beginPath();
    ctx.arc(320, 65, 45, Math.PI, 0);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let gx = 290; gx <= 350; gx += 15) {
      ctx.beginPath();
      ctx.moveTo(gx, 65);
      ctx.lineTo(gx, 160);
      ctx.stroke();
    }
    ctx.lineWidth = 1;

    // 天へと続く白い大階段
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.moveTo(275, 160);
    ctx.lineTo(365, 160);
    ctx.lineTo(480, 320);
    ctx.lineTo(160, 320);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#cbd5e1";
    for (let sy = 172; sy < 320; sy += 14) {
      const ratio = (sy - 160) / 160;
      const leftX = 275 - ratio * 115;
      const rightX = 365 + ratio * 115;
      ctx.beginPath();
      ctx.moveTo(leftX, sy);
      ctx.lineTo(rightX, sy);
      ctx.stroke();
    }

    // 舞い散る白い羽根
    ctx.fillStyle = "#ffffff";
    ctx.save();
    ctx.translate(120, 180);
    ctx.rotate(-0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(530, 140);
    ctx.rotate(0.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 地面：白亜の神殿の床
    ctx.fillStyle = "#e2e8f0";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
ctx.fillStyle = "#facc15";
ctx.fillRect(floor.x, floor.y, floor.w, 4);
}
}