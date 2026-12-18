// ステージ：画面（canvas）と床・5つのダークファンタジー背景アート（高精細スケーリング対応）

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 640;
const GAME_HEIGHT = 360;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const scaleX = canvas.width / GAME_WIDTH;
  const scaleY = canvas.height / GAME_HEIGHT;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  ctx.imageSmoothingEnabled = false;
}

const floor = { x: 0, y: 320, w: 640, h: 40 };

// ==========================================
// ステージ3専用：ゴシック大聖堂・城内大広間描画ヘルパー
// ==========================================
function drawClusteredPillar(centerX, topY, bottomY, width, stoneLight, stoneMid, stoneDark) {
  const leftX = centerX - width / 2;
  const h = bottomY - topY;

  ctx.fillStyle = stoneDark;
  ctx.fillRect(leftX, topY, width, h);

  const shaftCount = 5;
  const shaftW = width / shaftCount;
  for (let i = 0; i < shaftCount; i++) {
    const sx = leftX + i * shaftW;
    const isHighlight = i === 1 || i === 2;
    ctx.fillStyle = isHighlight ? stoneLight : (i === 0 ? stoneMid : stoneDark);
    ctx.fillRect(sx + 0.5, topY, shaftW - 1, h);
  }

  ctx.strokeStyle = "#1c1915";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(leftX, topY, width, h);

  ctx.fillStyle = stoneLight;
  ctx.fillRect(leftX - 4, topY, width + 8, 8);
  ctx.strokeRect(leftX - 4, topY, width + 8, 8);
  ctx.fillStyle = "#b89b5e";
  ctx.fillRect(leftX - 2, topY + 8, width + 4, 3);

  ctx.fillStyle = stoneMid;
  ctx.fillRect(leftX - 5, bottomY - 14, width + 10, 14);
  ctx.strokeRect(leftX - 5, bottomY - 14, width + 10, 14);
  ctx.fillStyle = stoneLight;
  ctx.fillRect(leftX - 3, bottomY - 18, width + 6, 4);
}

function drawInteriorLancetWindow(cx, topY, w, h) {
  const halfW = w / 2;
  const archStartY = topY + halfW;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - halfW, topY + h);
  ctx.lineTo(cx - halfW, archStartY);
  ctx.quadraticCurveTo(cx - halfW, topY, cx, topY - 6);
  ctx.quadraticCurveTo(cx + halfW, topY, cx + halfW, archStartY);
  ctx.lineTo(cx + halfW, topY + h);
  ctx.closePath();

  const glassGrad = ctx.createLinearGradient(0, topY, 0, topY + h);
  glassGrad.addColorStop(0.0, "#cbd5c0");
  glassGrad.addColorStop(0.5, "#e6d8b5");
  glassGrad.addColorStop(1.0, "#bfa980");
  ctx.fillStyle = glassGrad;
  ctx.fill();

  ctx.strokeStyle = "#3a332a";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = "#4a4136";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, topY - 4);
  ctx.lineTo(cx, topY + h);
  ctx.stroke();

  for (let wy = archStartY + 14; wy < topY + h; wy += 22) {
    ctx.beginPath();
    ctx.moveTo(cx - halfW, wy);
    ctx.lineTo(cx + halfW, wy);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, archStartY - 2, halfW * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWallBrazier(cx, cy) {
  ctx.fillStyle = "#1c1917";
  ctx.fillRect(cx - 2, cy, 4, 16);
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy);
  ctx.lineTo(cx + 7, cy);
  ctx.lineTo(cx + 4, cy + 6);
  ctx.lineTo(cx - 4, cy + 6);
  ctx.closePath();
  ctx.fill();

  const glow = ctx.createRadialGradient(cx, cy - 5, 1, cx, cy - 5, 26);
  glow.addColorStop(0, "rgba(253, 224, 71, 0.45)");
  glow.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy - 5, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11);
  ctx.quadraticCurveTo(cx + 5, cy - 3, cx, cy);
  ctx.quadraticCurveTo(cx - 5, cy - 3, cx, cy - 11);
  ctx.fill();

  ctx.fillStyle = "#fef08a";
  ctx.beginPath();
  ctx.arc(cx, cy - 3, 2, 0, Math.PI * 2);
  ctx.fill();
}

// ==========================================
// ステージ4専用：紫雷の魔導大書庫・星辰魔導院ヘルパー
// ==========================================
function drawArcaneBookshelf(x, y, w, h, seed) {
  ctx.save();
  // 重厚な黒曜木の本棚フレーム
  ctx.fillStyle = "#0e0a1a";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#31244d";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, w, h);

  // 棚板と並ぶ魔導書（背表紙の金箔・紫電・蒼の装丁）
  const shelfGap = 24;
  const bookColors = Array.of("#3b1d5e", "#1e3a5f", "#4c1d95", "#27203d", "#581c87", "#172554");
  let rowIdx = 0;

  for (let sy = y + shelfGap; sy < y + h - 4; sy += shelfGap) {
    // 棚板
    ctx.fillStyle = "#24193d";
    ctx.fillRect(x + 2, sy - 3, w - 4, 3);

    // 並ぶ魔導書
    let bx = x + 4;
    let bookIdx = 0;
    while (bx < x + w - 8) {
      const hash = (seed * 31 + rowIdx * 17 + bookIdx * 13) % 11;
      const bw = 4 + (hash % 4);
      const bh = 13 + (hash % 6);
      if (bx + bw > x + w - 4) break;

      // ときどき本が抜けていたり斜めに立てかけられている
      if (hash !== 3) {
        ctx.fillStyle = bookColors[(hash + rowIdx) % bookColors.length];
        ctx.fillRect(bx, sy - 3 - bh, bw, bh);

        // 背表紙の金箔バンド
        ctx.fillStyle = hash % 2 === 0 ? "#c084fc" : "#38bdf8";
        ctx.fillRect(bx, sy - 3 - bh + 3, bw, 1.2);
        ctx.fillRect(bx, sy - 6, bw, 1.2);
      }
      bx += bw + 1;
      bookIdx += 1;
    }
    rowIdx += 1;
  }

  // 本棚上部のゴシック尖頭飾り縁
  ctx.fillStyle = "#1e1633";
  ctx.fillRect(x - 2, y - 4, w + 4, 5);
  ctx.strokeStyle = "#6b21a8";
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 2, y - 4, w + 4, 5);
  ctx.restore();
}

function drawArcanePillar(cx, topY, bottomY, width, t) {
  const leftX = cx - width / 2;
  const h = bottomY - topY;

  ctx.save();
  // 黒曜石の角柱本体
  const pillarGrad = ctx.createLinearGradient(leftX, 0, leftX + width, 0);
  pillarGrad.addColorStop(0.0, "#0b0814");
  pillarGrad.addColorStop(0.35, "#1f1836");
  pillarGrad.addColorStop(0.75, "#151026");
  pillarGrad.addColorStop(1.0, "#08060f");
  ctx.fillStyle = pillarGrad;
  ctx.fillRect(leftX, topY, width, h);

  ctx.strokeStyle = "#3b2d63";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(leftX, topY, width, h);

  // 柱の中央を走る魔力導管（紫電と蒼雷の脈動ライン）
  const pulse = 0.65 + Math.sin(t * 4.5 + cx * 0.05) * 0.35;
  ctx.strokeStyle = "rgba(192, 132, 252, " + pulse + ")";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, topY + 14);
  ctx.lineTo(cx, bottomY - 22);
  ctx.stroke();

  ctx.strokeStyle = "rgba(56, 189, 248, " + (pulse * 0.85) + ")";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 5, topY + 18);
  ctx.lineTo(cx - 5, bottomY - 24);
  ctx.moveTo(cx + 5, topY + 18);
  ctx.lineTo(cx + 5, bottomY - 24);
  ctx.stroke();

  // 柱に刻まれた発光ルーン文字記号
  ctx.strokeStyle = "rgba(240, 171, 252, " + (0.55 + pulse * 0.4) + ")";
  ctx.lineWidth = 1.1;
  for (let ry = topY + 34; ry < bottomY - 38; ry += 32) {
    ctx.beginPath();
    ctx.moveTo(cx - 3, ry - 4);
    ctx.lineTo(cx + 3, ry);
    ctx.lineTo(cx - 3, ry + 4);
    ctx.moveTo(cx, ry - 5);
    ctx.lineTo(cx, ry + 5);
    ctx.stroke();
  }

  // 柱頭の魔導クリスタル台座
  ctx.fillStyle = "#261c42";
  ctx.fillRect(leftX - 5, topY, width + 10, 10);
  ctx.strokeStyle = "#a855f7";
  ctx.strokeRect(leftX - 5, topY, width + 10, 10);

  // 柱脚の重厚な台座
  ctx.fillStyle = "#1b1430";
  ctx.fillRect(leftX - 6, bottomY - 16, width + 12, 16);
  ctx.strokeStyle = "#4c1d95";
  ctx.strokeRect(leftX - 6, bottomY - 16, width + 12, 16);

  // 柱の脇に浮遊する魔導ランタン（紫電球）
  const lanternY = topY + 95 + Math.sin(t * 2.8 + cx) * 3;
  const aura = ctx.createRadialGradient(cx, lanternY, 1, cx, lanternY, 20);
  aura.addColorStop(0, "rgba(232, 121, 249, 0.75)");
  aura.addColorStop(0.5, "rgba(56, 189, 248, 0.25)");
  aura.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, lanternY, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, lanternY, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFloatingArcaneProps(t) {
  ctx.save();

  // 1. 宙に浮かびページがめくれる魔導書（3冊）
  const books = Array.of(
    { x: 142, y: 122, phase: 0.0, scale: 1.0 },
    { x: 498, y: 112, phase: 2.1, scale: 1.05 },
    { x: 248, y: 78,  phase: 4.0, scale: 0.85 }
  );

  for (const bk of books) {
    const by = bk.y + Math.sin(t * 2.2 + bk.phase) * 5;
    const flap = Math.sin(t * 5.0 + bk.phase) * 2.5;

    ctx.save();
    ctx.translate(bk.x, by);
    ctx.scale(bk.scale, bk.scale);

    // 魔導書の下に浮かぶ極小の魔力リング
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 10, 13, 3, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 表紙（濃紫）
    ctx.fillStyle = "#4c1d95";
    ctx.strokeStyle = "#e879f9";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(-12, -1 + flap * 0.4);
    ctx.lineTo(-10, 5 + flap * 0.4);
    ctx.lineTo(0, 6);
    ctx.lineTo(10, 5 - flap * 0.4);
    ctx.lineTo(12, -1 - flap * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 開かれた羊皮紙ページ
    ctx.fillStyle = "#f3e8ff";
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(-6, -4 + flap, -11, -2 + flap);
    ctx.lineTo(-10, 3 + flap * 0.5);
    ctx.lineTo(0, 4);
    ctx.lineTo(10, 3 - flap * 0.5);
    ctx.lineTo(11, -2 - flap);
    ctx.quadraticCurveTo(6, -4 - flap, 0, 2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // 2. 浮遊する魔導クリスタル結晶（紫・蒼）
  const crystals = Array.of(
    { x: 108, y: 175, h: 16, col: "#c084fc", phase: 0.5 },
    { x: 185, y: 92,  h: 12, col: "#38bdf8", phase: 1.8 },
    { x: 455, y: 96,  h: 12, col: "#e879f9", phase: 3.1 },
    { x: 532, y: 168, h: 16, col: "#38bdf8", phase: 4.4 }
  );

  for (const cr of crystals) {
    const cy = cr.y + Math.sin(t * 2.6 + cr.phase) * 4;
    const hw = cr.h * 0.36;

    ctx.fillStyle = cr.col;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cr.x, cy - cr.h / 2);
    ctx.lineTo(cr.x + hw, cy);
    ctx.lineTo(cr.x, cy + cr.h / 2);
    ctx.lineTo(cr.x - hw, cy);
    ctx.closePath();
ctx.fill();
ctx.stroke();
}
ctx.restore();
}
function drawStage() {
const stageIdx = (typeof selectedStage !== "undefined") ? selectedStage : 0;
ctx.save();
if (stageIdx === 0) {
// ==========================================
// STAGE 1: 霧と朽ちた古木の深森（ダークファンタジー調）
// ==========================================
const bg = ctx.createLinearGradient(0, 0, 0, floor.y);
bg.addColorStop(0, "#040b09");
bg.addColorStop(0.55, "#0a1c17");
bg.addColorStop(1, "#12261f");
ctx.fillStyle = bg;
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
ctx.fillStyle = "rgba(8, 22, 18, 0.75)";
const farTrees = Array.of(70, 155, 240, 345, 430, 515, 585);
for (let i = 0; i < farTrees.length; i++) {
const tx = farTrees.at(i);
const tw = 22 + (i % 3) * 10;
ctx.fillRect(tx, 0, tw, floor.y);
}
const moonRay = ctx.createLinearGradient(360, 0, 210, floor.y);
moonRay.addColorStop(0, "rgba(186, 230, 253, 0.14)");
moonRay.addColorStop(0.7, "rgba(110, 231, 183, 0.05)");
moonRay.addColorStop(1, "rgba(4, 11, 9, 0)");
ctx.fillStyle = moonRay;
ctx.beginPath();
ctx.moveTo(310, 0);
ctx.lineTo(440, 0);
ctx.lineTo(290, floor.y);
ctx.lineTo(120, floor.y);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#050d0a";
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(125, 0);
ctx.quadraticCurveTo(95, 165, 160, floor.y);
ctx.lineTo(0, floor.y);
ctx.closePath();
ctx.fill();
ctx.beginPath();
ctx.moveTo(640, 0);
ctx.lineTo(545, 0);
ctx.quadraticCurveTo(565, 180, 510, floor.y);
ctx.lineTo(640, floor.y);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = "#071510";
ctx.lineWidth = 2;
const vines = Array.of(140, 195, 290, 395, 480);
for (let i = 0; i < vines.length; i++) {
const vx = vines.at(i);
const vh = 65 + (i % 3) * 35;
ctx.beginPath();
ctx.moveTo(vx, 0);
ctx.quadraticCurveTo(vx + 6, vh * 0.5, vx - 3, vh);
ctx.stroke();
}
ctx.fillStyle = "#1c2623";
ctx.fillRect(265, floor.y - 36, 18, 36);
ctx.beginPath();
ctx.arc(274, floor.y - 36, 9, Math.PI, 0);
ctx.fill();
ctx.strokeStyle = "#09110e";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(271, floor.y - 34);
ctx.lineTo(276, floor.y - 22);
ctx.stroke();
ctx.fillStyle = "#08120e";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
ctx.fillStyle = "#132a22";
ctx.fillRect(0, floor.y, 205, 7);
ctx.fillRect(425, floor.y, 215, 7);
ctx.fillStyle = "#163832";
ctx.fillRect(205, floor.y + 3, 220, 37);
ctx.fillStyle = "rgba(167, 243, 208, 0.22)";
ctx.fillRect(225, floor.y + 9, 170, 3);
ctx.fillRect(250, floor.y + 18, 120, 2);
  } else if (stageIdx === 1) {
    // ==========================================
    // STAGE 2: 灰霧と蔓に沈むゴシック廃墟都市（高精細ディテール版）
    // ==========================================
    const sky = ctx.createLinearGradient(0, 0, 0, floor.y);
    sky.addColorStop(0.0, "#0d1117");
    sky.addColorStop(0.45, "#1e2530");
    sky.addColorStop(0.85, "#2f3846");
    sky.addColorStop(1.0, "#3d4654");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 雲間から差し込む鈍い灰青色の光芒
    const overcastBeam = ctx.createLinearGradient(180, 0, 310, floor.y);
    overcastBeam.addColorStop(0.0, "rgba(148, 163, 184, 0.12)");
    overcastBeam.addColorStop(0.7, "rgba(148, 163, 184, 0.04)");
    overcastBeam.addColorStop(1.0, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = overcastBeam;
    ctx.beginPath();
    ctx.moveTo(110, 0);
    ctx.lineTo(260, 0);
    ctx.lineTo(390, floor.y);
    ctx.lineTo(170, floor.y);
    ctx.closePath();
    ctx.fill();

    // 1. 最遠景の霧に霞む尖塔シルエット群
    ctx.fillStyle = "rgba(15, 20, 28, 0.62)";
    const farSpires = Array.of(
      { x: 25,  w: 36, topY: 110, peakY: 68 },
      { x: 135, w: 48, topY: 85,  peakY: 34 },
      { x: 345, w: 42, topY: 100, peakY: 56 },
      { x: 525, w: 52, topY: 92,  peakY: 42 }
    );
    for (const fs of farSpires) {
      ctx.beginPath();
      ctx.moveTo(fs.x, floor.y);
      ctx.lineTo(fs.x, fs.topY);
      ctx.lineTo(fs.x + fs.w * 0.5, fs.peakY);
      ctx.lineTo(fs.x + fs.w, fs.topY);
      ctx.lineTo(fs.x + fs.w, floor.y);
      ctx.closePath();
      ctx.fill();
    }

    // 遠景の傾いた朽ちた十字架
    ctx.save();
    ctx.translate(104, 212);
    ctx.rotate(0.14);
    ctx.fillStyle = "rgba(15, 20, 28, 0.7)";
    ctx.fillRect(-2, -24, 4, 34);
    ctx.fillRect(-10, -16, 20, 3.5);
    ctx.restore();

    // 2. 中景の崩落したゴシック廃墟建築群
    const ruins = Array.of(
      { x: 42,  y: 124, w: 98,  h: 196, hasRose: false, breakSide: "right" },
      { x: 228, y: 66,  w: 118, h: 254, hasRose: true,  breakSide: "left"  },
      { x: 382, y: 108, w: 126, h: 212, hasRose: false, breakSide: "right" },
      { x: 536, y: 146, w: 84,  h: 174, hasRose: false, breakSide: "left"  }
    );

    for (const b of ruins) {
      // 石壁ベースグラデーション
      const wallGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      wallGrad.addColorStop(0.0, "#28303d");
      wallGrad.addColorStop(0.55, "#1d232d");
      wallGrad.addColorStop(1.0, "#13171f");
      ctx.fillStyle = wallGrad;

      // 崩落してギザギザになった屋根・上部の輪郭
      ctx.beginPath();
      if (b.breakSide === "left") {
        ctx.moveTo(b.x, b.y + 34);
        ctx.lineTo(b.x + 16, b.y + 18);
        ctx.lineTo(b.x + 28, b.y + 26);
        ctx.lineTo(b.x + 44, b.y);
        ctx.lineTo(b.x + b.w, b.y);
      } else {
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.w - 42, b.y);
        ctx.lineTo(b.x + b.w - 26, b.y + 22);
        ctx.lineTo(b.x + b.w - 14, b.y + 14);
        ctx.lineTo(b.x + b.w, b.y + 38);
      }
      ctx.lineTo(b.x + b.w, b.y + b.h);
      ctx.lineTo(b.x, b.y + b.h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#0b0e14";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 石積みの水平目地と経年ひび割れ
      ctx.strokeStyle = "rgba(10, 13, 18, 0.5)";
      ctx.lineWidth = 0.9;
      for (let sy = b.y + 42; sy < floor.y - 10; sy += 16) {
        ctx.beginPath();
        ctx.moveTo(b.x + 2, sy);
        ctx.lineTo(b.x + b.w - 2, sy);
        ctx.stroke();
      }

      // 控え壁（バットレス）の縦リブ装飾
      ctx.fillStyle = "#161b24";
      ctx.fillRect(b.x - 4, b.y + 44, 7, b.h - 44);
      ctx.fillRect(b.x + b.w - 3, b.y + 44, 7, b.h - 44);

      // 中央棟の砕けた薔薇窓（ローズウィンドウ）
      if (b.hasRose) {
        const rx = b.x + b.w * 0.54;
        const ry = b.y + 46;
        ctx.fillStyle = "#090c11";
        ctx.beginPath();
        ctx.arc(rx, ry, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#3b4554";
        ctx.lineWidth = 2;
        ctx.stroke();

        // 壊れかけた放射線状の石桟
        ctx.strokeStyle = "#2b3340";
        ctx.lineWidth = 1.2;
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
          if (a === Math.PI / 2) continue; // 1本欠損表現
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + Math.cos(a) * 17, ry + Math.sin(a) * 17);
          ctx.stroke();
        }
      }

      // 尖頭ゴシックアーチ窓（石枠＆格子桟付き）
      const winStartY = b.hasRose ? b.y + 84 : b.y + 48;
      for (let wy = winStartY; wy < floor.y - 36; wy += 44) {
        for (let wx = b.x + 16; wx < b.x + b.w - 22; wx += 30) {
          // 石の外枠
          ctx.fillStyle = "#333c4a";
          ctx.fillRect(wx - 2, wy - 1, 16, 24);
          ctx.beginPath();
          ctx.arc(wx + 6, wy - 1, 8, Math.PI, 0);
          ctx.fill();

          // 窓の暗がり
          ctx.fillStyle = "#080b10";
          ctx.fillRect(wx, wy, 12, 22);
          ctx.beginPath();
          ctx.arc(wx + 6, wy, 6, Math.PI, 0);
          ctx.fill();

          // 細い鉄格子
          ctx.strokeStyle = "#1e2530";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(wx + 6, wy - 5);
          ctx.lineTo(wx + 6, wy + 22);
          ctx.stroke();
        }
      }

      // 建物に絡みつく濃い苔と垂れ下がる蔦（ツタ）
      ctx.fillStyle = "#1b331c";
      ctx.beginPath();
      ctx.arc(b.x + 16, b.y + b.h - 16, 26, 0, Math.PI * 2);
      ctx.arc(b.x + b.w - 18, b.y + b.h - 12, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2d4f29";
      ctx.beginPath();
      ctx.arc(b.x + 10, b.y + b.h - 22, 14, 0, Math.PI * 2);
      ctx.arc(b.x + b.w - 12, b.y + b.h - 18, 12, 0, Math.PI * 2);
      ctx.fill();

      // 壁から垂れる蔦のライン
      ctx.strokeStyle = "#1f3a20";
      ctx.lineWidth = 1.6;
      for (let vx = b.x + 12; vx < b.x + b.w - 10; vx += 24) {
        const vLen = 28 + ((vx * 7) % 45);
        ctx.beginPath();
        ctx.moveTo(vx, b.y + 18);
        ctx.quadraticCurveTo(vx + 5, b.y + 18 + vLen * 0.5, vx - 3, b.y + 18 + vLen);
        ctx.stroke();
      }
    }

    // 3. 建物間を繋ぐ崩れかけた石造りの連絡アーチ橋
    ctx.strokeStyle = "#1a2029";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(183, 195, 46, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = "#2d3644";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(183, 195, 51, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    // 4. 地面付近に立ち込める灰霧グラデーション
    const groundMist = ctx.createLinearGradient(0, floor.y - 55, 0, floor.y);
    groundMist.addColorStop(0, "rgba(148, 163, 184, 0)");
    groundMist.addColorStop(1, "rgba(148, 163, 184, 0.16)");
    ctx.fillStyle = groundMist;
    ctx.fillRect(0, floor.y - 55, GAME_WIDTH, 55);

    // 5. 地面：ひび割れたゴシック石畳＆泥濘（ぬかるみ）と苔
    ctx.fillStyle = "#14171d";
    ctx.fillRect(floor.x, floor.y, floor.w, floor.h);

    // 石畳の上層ブロック
    ctx.fillStyle = "#29303b";
    ctx.fillRect(floor.x, floor.y, floor.w, 8);

    // 石畳の目地ライン
    ctx.strokeStyle = "#0d1015";
    ctx.lineWidth = 1.2;
    for (let sx = 0; sx < GAME_WIDTH; sx += 28) {
      ctx.beginPath();
      ctx.moveTo(sx, floor.y);
      ctx.lineTo(sx, floor.y + 16);
      ctx.stroke();
    }

    // 泥濘（ぬかるみ）と水たまりの反射（STAGE 2中ボス「泥濘の鋼鉄巨兵」との世界観統一）
    const mudPools = Array.of(
      { x: 135, w: 95 },
      { x: 310, w: 120 },
      { x: 495, w: 85 }
    );
    for (const mp of mudPools) {
      ctx.fillStyle = "#1c1917";
      ctx.fillRect(mp.x, floor.y, mp.w, 6);
      ctx.fillStyle = "rgba(148, 163, 184, 0.24)";
      ctx.fillRect(mp.x + 12, floor.y + 1, mp.w - 24, 2);
    }

    // 石畳の隙間から生える苔
    ctx.fillStyle = "#243b21";
    ctx.fillRect(28, floor.y, 76, 4);
    ctx.fillRect(245, floor.y, 52, 4);
    ctx.fillRect(442, floor.y, 44, 4);
} else if (stageIdx === 2) {
// ==========================================
// STAGE 3: 白亜のゴシック大聖堂・城内大広間（室内ステージ）
// ==========================================
const stoneLight = "#cfc7b6";
const stoneMid = "#9c917e";
const stoneDark = "#5e564a";
const wallBg = ctx.createLinearGradient(0, 0, 0, floor.y);
wallBg.addColorStop(0.0, "#24201b");
wallBg.addColorStop(0.35, "#3d372f");
wallBg.addColorStop(1.0, "#544c40");
ctx.fillStyle = wallBg;
ctx.fillRect(0, 0, GAME_WIDTH, floor.y);
ctx.strokeStyle = "rgba(24, 20, 16, 0.42)";
ctx.lineWidth = 1;
for (let wy = 24; wy < floor.y; wy += 22) {
ctx.beginPath();
ctx.moveTo(0, wy);
ctx.lineTo(GAME_WIDTH, wy);
ctx.stroke();
}
drawInteriorLancetWindow(175, 58, 36, 148);
drawInteriorLancetWindow(320, 44, 48, 162);
drawInteriorLancetWindow(465, 58, 36, 148);
const shaftGrad = ctx.createLinearGradient(320, 44, 240, floor.y);
shaftGrad.addColorStop(0.0, "rgba(245, 236, 212, 0.16)");
shaftGrad.addColorStop(1.0, "rgba(245, 236, 212, 0.0)");
ctx.fillStyle = shaftGrad;
ctx.beginPath();
ctx.moveTo(295, 50);
ctx.lineTo(345, 50);
ctx.lineTo(270, floor.y);
ctx.lineTo(150, floor.y);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#453e34";
ctx.fillRect(215, 215, 210, floor.y - 215);
ctx.strokeStyle = "#26211b";
ctx.strokeRect(215, 215, 210, floor.y - 215);
for (let ax = 228; ax <= 402; ax += 28) {
ctx.fillStyle = "#29241e";
ctx.fillRect(ax, 230, 14, 38);
ctx.beginPath();
ctx.arc(ax + 7, 230, 7, Math.PI, 0);
ctx.fill();
ctx.strokeStyle = stoneMid;
ctx.lineWidth = 1.2;
ctx.stroke();
}
ctx.fillStyle = stoneMid;
ctx.beginPath();
ctx.moveTo(265, 272);
ctx.lineTo(375, 272);
ctx.lineTo(405, floor.y);
ctx.lineTo(235, floor.y);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = "#26211b";
ctx.stroke();
for (let sy = 280; sy < floor.y; sy += 8) {
const r = (sy - 272) / (floor.y - 272);
ctx.beginPath();
ctx.moveTo(265 - r * 30, sy);
ctx.lineTo(375 + r * 30, sy);
ctx.stroke();
}
ctx.fillStyle = "#2c2720";
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(GAME_WIDTH, 0);
ctx.lineTo(GAME_WIDTH, 68);
ctx.quadraticCurveTo(540, 22, 430, 68);
ctx.quadraticCurveTo(320, 12, 210, 68);
ctx.quadraticCurveTo(100, 22, 0, 68);
ctx.closePath();
ctx.fill();
const vaultSpans = Array.of(
{ x1: 0,   x2: 210, peakX: 105, peakY: 16 },
{ x1: 210, x2: 430, peakX: 320, peakY: 10 },
{ x1: 430, x2: 640, peakX: 535, peakY: 16 }
);
for (const vs of vaultSpans) {
ctx.strokeStyle = stoneMid;
ctx.lineWidth = 4.5;
ctx.beginPath();
ctx.moveTo(vs.x1, 76);
ctx.quadraticCurveTo(vs.peakX, vs.peakY, vs.x2, 76);
ctx.stroke();
ctx.strokeStyle = stoneLight;
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(vs.x1, 74);
ctx.quadraticCurveTo(vs.peakX, vs.peakY - 2, vs.x2, 74);
ctx.stroke();
ctx.fillStyle = stoneLight;
ctx.beginPath();
ctx.arc(vs.peakX, vs.peakY + 26, 4.5, 0, Math.PI * 2);
ctx.fill();
}
drawClusteredPillar(210, 74, floor.y, 24, "#b8b09e", "#877d6c", "#4d463c");
drawClusteredPillar(430, 74, floor.y, 24, "#b8b09e", "#877d6c", "#4d463c");
drawClusteredPillar(56,  64, floor.y, 34, stoneLight, stoneMid, stoneDark);
drawClusteredPillar(584, 64, floor.y, 34, stoneLight, stoneMid, stoneDark);
drawWallBrazier(56, 178);
drawWallBrazier(210, 186);
drawWallBrazier(430, 186);
drawWallBrazier(584, 178);
ctx.fillStyle = "#2b2620";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
ctx.fillStyle = "#dcd4c4";
ctx.fillRect(floor.x, floor.y, floor.w, 6);
ctx.fillStyle = "#b89b5e";
ctx.fillRect(floor.x, floor.y + 6, floor.w, 2);
const tileW = 32;
for (let tx = 0; tx < GAME_WIDTH; tx += tileW) {
const idx = Math.floor(tx / tileW);
ctx.fillStyle = (idx % 2 === 0) ? "#6e6556" : "#3a342b";
ctx.fillRect(tx, floor.y + 8, tileW, 14);
ctx.fillStyle = (idx % 2 === 0) ? "#3a342b" : "#595145";
ctx.fillRect(tx, floor.y + 22, tileW, 18);
}
ctx.strokeStyle = "#1c1813";
ctx.lineWidth = 1;
for (let tx = 0; tx < GAME_WIDTH; tx += tileW) {
ctx.beginPath();
ctx.moveTo(tx, floor.y + 8);
ctx.lineTo(tx, GAME_HEIGHT);
ctx.stroke();
}
} else if (stageIdx === 3) {
// ==========================================
// STAGE 4: 紫雷の魔導大書庫・星辰魔導院（中ボス「紫雷の魔導騎士」専用空間）
// ==========================================
const t = performance.now() * 0.001;
// 1. 深淵の黒曜＆紫紺の石壁背景
const wallBg = ctx.createLinearGradient(0, 0, 0, floor.y);
wallBg.addColorStop(0.0, "#06040d");
wallBg.addColorStop(0.45, "#110b24");
wallBg.addColorStop(1.0, "#1c1238");
ctx.fillStyle = wallBg;
ctx.fillRect(0, 0, GAME_WIDTH, floor.y);
// 壁面の精巧な黒曜石ブロック目地
ctx.strokeStyle = "rgba(88, 28, 135, 0.22)";
ctx.lineWidth = 1;
for (let wy = 28; wy < floor.y; wy += 24) {
ctx.beginPath();
ctx.moveTo(0, wy);
ctx.lineTo(GAME_WIDTH, wy);
ctx.stroke();
}
// 2. 奥壁の巨大「星辰魔導大聖窓」（紫電・蒼雷・黄金のステンドグラス）
const winCx = 320;
const winTopY = 36;
const winW = 136;
const winH = 186;
const halfW = winW / 2;
const archY = winTopY + halfW;
ctx.save();
ctx.beginPath();
ctx.moveTo(winCx - halfW, winTopY + winH);
ctx.lineTo(winCx - halfW, archY);
ctx.quadraticCurveTo(winCx - halfW, winTopY, winCx, winTopY - 12);
ctx.quadraticCurveTo(winCx + halfW, winTopY, winCx + halfW, archY);
ctx.lineTo(winCx + halfW, winTopY + winH);
ctx.closePath();
const stainGrad = ctx.createRadialGradient(winCx, archY + 12, 8, winCx, archY + 12, 120);
stainGrad.addColorStop(0.0, "rgba(240, 171, 252, 0.42)");
stainGrad.addColorStop(0.45, "rgba(56, 189, 248, 0.28)");
stainGrad.addColorStop(0.85, "rgba(88, 28, 135, 0.35)");
stainGrad.addColorStop(1.0, "rgba(15, 10, 30, 0.6)");
ctx.fillStyle = stainGrad;
ctx.fill();
ctx.strokeStyle = "#4c1d95";
ctx.lineWidth = 2.5;
ctx.stroke();
// ステンドグラスの幾何学トレーサリー（縦桟・横桟・放射線）
ctx.strokeStyle = "rgba(30, 20, 56, 0.85)";
ctx.lineWidth = 1.4;
for (let sx = winCx - halfW + 22; sx < winCx + halfW; sx += 22) {
ctx.beginPath();
ctx.moveTo(sx, winTopY + 8);
ctx.lineTo(sx, winTopY + winH);
ctx.stroke();
}
for (let sy = archY + 24; sy < winTopY + winH; sy += 28) {
ctx.beginPath();
ctx.moveTo(winCx - halfW, sy);
ctx.lineTo(winCx + halfW, sy);
ctx.stroke();
}
ctx.restore();
// 3. 大聖窓の前に浮かぶ回転「魔導星辰儀（アストロラーベ）」
const astroY = 112;
ctx.save();
ctx.translate(winCx, astroY);
// 外輪（蒼雷の目盛りリング）
ctx.save();
ctx.rotate(t * 0.35);
ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.arc(0, 0, 44, 0, Math.PI * 2);
ctx.stroke();
for (let i = 0; i < 12; i++) {
const a = (Math.PI * 2 * i) / 12;
ctx.beginPath();
ctx.moveTo(Math.cos(a) * 39, Math.sin(a) * 39);
ctx.lineTo(Math.cos(a) * 47, Math.sin(a) * 47);
ctx.stroke();
}
ctx.restore();
// 内輪（紫電の六芒星陣）
ctx.save();
ctx.rotate(-t * 0.55);
ctx.strokeStyle = "rgba(232, 121, 249, 0.78)";
ctx.lineWidth = 1.3;
ctx.beginPath();
ctx.arc(0, 0, 30, 0, Math.PI * 2);
ctx.stroke();
for (let tri = 0; tri < 2; tri++) {
ctx.beginPath();
for (let v = 0; v < 3; v++) {
const va = (Math.PI * 2 * v) / 3 + tri * (Math.PI / 3);
const vx = Math.cos(va) * 29;
const vy = Math.sin(va) * 29;
if (v === 0) ctx.moveTo(vx, vy);
else ctx.lineTo(vx, vy);
}
ctx.closePath();
ctx.stroke();
}
ctx.restore();
// 星辰儀の黄金コア
ctx.fillStyle = "#fef08a";
ctx.beginPath();
ctx.arc(0, 0, 4, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
// 大聖窓からフロアへ斜めに降り注ぐ蒼紫の魔力光線
const magicBeam = ctx.createLinearGradient(winCx, astroY, winCx - 40, floor.y);
magicBeam.addColorStop(0.0, "rgba(217, 70, 239, 0.14)");
magicBeam.addColorStop(0.5, "rgba(56, 189, 248, 0.08)");
magicBeam.addColorStop(1.0, "rgba(15, 10, 30, 0.0)");
ctx.fillStyle = magicBeam;
ctx.beginPath();
ctx.moveTo(winCx - 42, astroY);
ctx.lineTo(winCx + 42, astroY);
ctx.lineTo(winCx + 115, floor.y);
ctx.lineTo(winCx - 115, floor.y);
ctx.closePath();
ctx.fill();
// 4. 左右の壁面を埋め尽くす多層「魔導大書庫」＆回廊手すり
drawArcaneBookshelf(86,  146, 74, floor.y - 146, 1);
drawArcaneBookshelf(166, 168, 56, floor.y - 168, 2);
drawArcaneBookshelf(418, 168, 56, floor.y - 168, 3);
drawArcaneBookshelf(480, 146, 74, floor.y - 146, 4);
// 書架中段のゴシック回廊バルコニー手すり
ctx.fillStyle = "#1e1633";
ctx.fillRect(82, 226, 144, 5);
ctx.fillRect(414, 226, 144, 5);
ctx.strokeStyle = "#6b21a8";
ctx.lineWidth = 1;
ctx.strokeRect(82, 226, 144, 5);
ctx.strokeRect(414, 226, 144, 5);
// 5. 奥中央の魔導祭壇（封印の魔導結晶台座）
ctx.fillStyle = "#19122e";
ctx.strokeStyle = "#4c1d95";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(276, floor.y);
ctx.lineTo(290, 286);
ctx.lineTo(350, 286);
ctx.lineTo(364, floor.y);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 祭壇の上に浮遊回転する紫電クリスタル
const altarFloat = Math.sin(t * 3.2) * 3.5;
const cryY = 266 + altarFloat;
const cryGlow = ctx.createRadialGradient(winCx, cryY, 2, winCx, cryY, 24);
cryGlow.addColorStop(0, "rgba(240, 171, 252, 0.8)");
cryGlow.addColorStop(0.5, "rgba(56, 189, 248, 0.35)");
cryGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
ctx.fillStyle = cryGlow;
ctx.beginPath();
ctx.arc(winCx, cryY, 24, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#e879f9";
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(winCx, cryY - 12);
ctx.lineTo(winCx + 7, cryY);
ctx.lineTo(winCx, cryY + 12);
ctx.lineTo(winCx - 7, cryY);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 6. 魔導院の尖頭アーチ天井リブ
ctx.fillStyle = "#080512";
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(GAME_WIDTH, 0);
ctx.lineTo(GAME_WIDTH, 58);
ctx.quadraticCurveTo(510, 18, 415, 58);
ctx.quadraticCurveTo(320, 6, 225, 58);
ctx.quadraticCurveTo(130, 18, 0, 58);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = "#4c1d95";
ctx.lineWidth = 2.5;
ctx.beginPath();
ctx.moveTo(0, 62);
ctx.quadraticCurveTo(112, 18, 225, 62);
ctx.quadraticCurveTo(320, 8, 415, 62);
ctx.quadraticCurveTo(528, 18, 640, 62);
ctx.stroke();
// 7. 宙に舞う魔導書＆クリスタル群
drawFloatingArcaneProps(t);
// 8. 魔力導管とルーンが輝く4本の黒曜石柱
drawArcanePillar(225, 62, floor.y, 20, t);
drawArcanePillar(415, 62, floor.y, 20, t);
drawArcanePillar(46,  52, floor.y, 30, t);
drawArcanePillar(594, 52, floor.y, 30, t);
// 9. 床面：黒曜大理石と魔導陣が浮かぶ神殿フロア
ctx.fillStyle = "#090612";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
// 床の上縁（蒼雷＆紫電の二重魔力ライン）
ctx.fillStyle = "#38bdf8";
ctx.fillRect(floor.x, floor.y, floor.w, 2.5);
ctx.fillStyle = "#c084fc";
ctx.fillRect(floor.x, floor.y + 3, floor.w, 1.5);
// 床石タイルの透視目地と発光ルーン紋様
const tileStep = 40;
for (let tx = 0; tx < GAME_WIDTH; tx += tileStep) {
const idx = Math.floor(tx / tileStep);
ctx.fillStyle = idx % 2 === 0 ? "#130d26" : "#0d091c";
ctx.fillRect(tx, floor.y + 5, tileStep, floor.h - 5);
ctx.strokeStyle = "rgba(139, 92, 246, 0.25)";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(tx, floor.y + 5);
ctx.lineTo(tx, GAME_HEIGHT);
ctx.stroke();
// 床タイルの幾何学魔導ダイヤ
ctx.strokeStyle = idx % 2 === 0 ? "rgba(56, 189, 248, 0.35)" : "rgba(232, 121, 249, 0.32)";
ctx.beginPath();
ctx.moveTo(tx + tileStep / 2, floor.y + 11);
ctx.lineTo(tx + tileStep / 2 + 8, floor.y + 21);
ctx.lineTo(tx + tileStep / 2, floor.y + 31);
ctx.lineTo(tx + tileStep / 2 - 8, floor.y + 21);
ctx.closePath();
ctx.stroke();
}
} else {
// ==========================================
// STAGE 5: 荘厳なる天上の門・創造神の神殿
// ==========================================
const heaven = ctx.createLinearGradient(0, 0, 0, floor.y);
heaven.addColorStop(0, "#1c1917");
heaven.addColorStop(0.35, "#422006");
heaven.addColorStop(0.75, "#a16207");
heaven.addColorStop(1, "#fef08a");
ctx.fillStyle = heaven;
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
const halo = ctx.createRadialGradient(320, 115, 10, 320, 115, 220);
halo.addColorStop(0, "rgba(255, 255, 255, 0.85)");
halo.addColorStop(0.45, "rgba(253, 224, 71, 0.35)");
halo.addColorStop(1, "rgba(253, 224, 71, 0)");
ctx.fillStyle = halo;
ctx.beginPath();
ctx.arc(320, 115, 220, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "rgba(248, 250, 252, 0.78)";
const clouds = Array.of(
{ x: 55,  y: 215, r: 85 },
{ x: 130, y: 255, r: 80 },
{ x: 85,  y: 155, r: 70 },
{ x: 585, y: 215, r: 85 },
{ x: 510, y: 255, r: 80 },
{ x: 555, y: 155, r: 70 }
);
for (const c of clouds) {
ctx.beginPath();
ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
ctx.fill();
}
ctx.strokeStyle = "#eab308";
ctx.lineWidth = 5;
ctx.strokeRect(272, 62, 96, 98);
ctx.beginPath();
ctx.arc(320, 62, 48, Math.PI, 0);
ctx.stroke();
ctx.lineWidth = 1.5;
for (let gx = 288; gx <= 352; gx += 16) {
ctx.beginPath();
ctx.moveTo(gx, 62);
ctx.lineTo(gx, 160);
ctx.stroke();
}
ctx.fillStyle = "#f1f5f9";
ctx.beginPath();
ctx.moveTo(272, 160);
ctx.lineTo(368, 160);
ctx.lineTo(490, floor.y);
ctx.lineTo(150, floor.y);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = "#94a3b8";
ctx.lineWidth = 1;
for (let sy = 172; sy < floor.y; sy += 14) {
const ratio = (sy - 160) / (floor.y - 160);
const leftX = 272 - ratio * 122;
const rightX = 368 + ratio * 122;
ctx.beginPath();
ctx.moveTo(leftX, sy);
ctx.lineTo(rightX, sy);
ctx.stroke();
}
ctx.fillStyle = "#cbd5e1";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
ctx.fillStyle = "#ca8a04";
ctx.fillRect(floor.x, floor.y, floor.w, 4);
}
ctx.restore();
}