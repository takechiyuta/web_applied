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

  // 柱身のベース影
  ctx.fillStyle = stoneDark;
  ctx.fillRect(leftX, topY, width, h);

  // 束ね柱（クラスターコラム）の縦リブ表現
  const shaftCount = 5;
  const shaftW = width / shaftCount;
  for (let i = 0; i < shaftCount; i++) {
    const sx = leftX + i * shaftW;
    const isHighlight = i === 1 || i === 2;
    ctx.fillStyle = isHighlight ? stoneLight : (i === 0 ? stoneMid : stoneDark);
    ctx.fillRect(sx + 0.5, topY, shaftW - 1, h);
  }

  // 外枠線
  ctx.strokeStyle = "#1c1915";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(leftX, topY, width, h);

  // 柱頭（キャピタル）のゴシック葉飾り帯
  ctx.fillStyle = stoneLight;
  ctx.fillRect(leftX - 4, topY, width + 8, 8);
  ctx.strokeRect(leftX - 4, topY, width + 8, 8);
  ctx.fillStyle = "#b89b5e";
  ctx.fillRect(leftX - 2, topY + 8, width + 4, 3);

  // 柱脚（プリンス）の重厚な台座
  ctx.fillStyle = stoneMid;
  ctx.fillRect(leftX - 5, bottomY - 14, width + 10, 14);
  ctx.strokeRect(leftX - 5, bottomY - 14, width + 10, 14);
  ctx.fillStyle = stoneLight;
  ctx.fillRect(leftX - 3, bottomY - 18, width + 6, 4);
}

function drawInteriorLancetWindow(cx, topY, w, h) {
  const halfW = w / 2;
  const archStartY = topY + halfW;

  // 外枠石造りフレーム
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - halfW, topY + h);
  ctx.lineTo(cx - halfW, archStartY);
  ctx.quadraticCurveTo(cx - halfW, topY, cx, topY - 6);
  ctx.quadraticCurveTo(cx + halfW, topY, cx + halfW, archStartY);
  ctx.lineTo(cx + halfW, topY + h);
  ctx.closePath();

  // 淡いステンドグラスの柔らかな外光グラデーション
  const glassGrad = ctx.createLinearGradient(0, topY, 0, topY + h);
  glassGrad.addColorStop(0.0, "#cbd5c0");
  glassGrad.addColorStop(0.5, "#e6d8b5");
  glassGrad.addColorStop(1.0, "#bfa980");
  ctx.fillStyle = glassGrad;
  ctx.fill();

  ctx.strokeStyle = "#3a332a";
  ctx.lineWidth = 2;
  ctx.stroke();

  // トレーサリー（石の格子桟）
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

  // 上部のバラ文様トレフォイル
  ctx.beginPath();
  ctx.arc(cx, archStartY - 2, halfW * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWallBrazier(cx, cy) {
  // 鉄製の壁掛け燭台
  ctx.fillStyle = "#1c1917";
  ctx.fillRect(cx - 2, cy, 4, 16);
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy);
  ctx.lineTo(cx + 7, cy);
  ctx.lineTo(cx + 4, cy + 6);
  ctx.lineTo(cx - 4, cy + 6);
  ctx.closePath();
  ctx.fill();

  // 暖色の炎と淡い照り返し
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
    // STAGE 2: 灰霧と蔓に沈むゴシック廃墟都市
    // ==========================================
    const sky = ctx.createLinearGradient(0, 0, 0, floor.y);
    sky.addColorStop(0, "#14181f");
    sky.addColorStop(0.6, "#262d38");
    sky.addColorStop(1, "#374151");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = "rgba(17, 22, 30, 0.65)";
    ctx.beginPath();
    ctx.moveTo(130, floor.y);
    ctx.lineTo(130, 95);
    ctx.lineTo(155, 42);
    ctx.lineTo(180, 95);
    ctx.lineTo(180, floor.y);
    ctx.closePath();
    ctx.fill();

    const ruins = Array.of(
      { x: 55,  y: 130, w: 92,  h: 190 },
      { x: 245, y: 78,  w: 105, h: 242 },
      { x: 385, y: 118, w: 118, h: 202 }
    );
    for (const b of ruins) {
      ctx.fillStyle = "#1f242d";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = "#11141a";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      ctx.fillStyle = "#262d38";
      ctx.beginPath();
      ctx.moveTo(b.x + b.w - 34, b.y);
      ctx.lineTo(b.x + b.w, b.y);
      ctx.lineTo(b.x + b.w, b.y + 38);
      ctx.lineTo(b.x + b.w - 18, b.y + 22);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#0b0e13";
      for (let wy = b.y + 26; wy < 275; wy += 32) {
        for (let wx = b.x + 14; wx < b.x + b.w - 20; wx += 24) {
          ctx.fillRect(wx, wy, 10, 18);
          ctx.beginPath();
          ctx.arc(wx + 5, wy, 5, Math.PI, 0);
          ctx.fill();
        }
      }

      ctx.fillStyle = "#1a2e1a";
      ctx.beginPath();
      ctx.arc(b.x + 18, b.y + b.h - 28, 30, 0, Math.PI * 2);
      ctx.arc(b.x + b.w - 22, b.y + b.h - 20, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#181a1f";
    ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
    ctx.fillStyle = "#272b33";
    ctx.fillRect(floor.x, floor.y, floor.w, 6);
    ctx.fillStyle = "#1f2d1f";
    ctx.fillRect(40, floor.y, 140, 5);
    ctx.fillRect(430, floor.y, 170, 5);

  } else if (stageIdx === 2) {
    // ==========================================
    // STAGE 3: 白亜のゴシック大聖堂・城内大広間（室内ステージ）
    // ==========================================
    const stoneLight = "#cfc7b6";
    const stoneMid = "#9c917e";
    const stoneDark = "#5e564a";

    // 1. 聖堂内部の石壁ベース（奥行きを感じる重厚な石のグラデーション）
    const wallBg = ctx.createLinearGradient(0, 0, 0, floor.y);
    wallBg.addColorStop(0.0, "#24201b");
    wallBg.addColorStop(0.35, "#3d372f");
    wallBg.addColorStop(1.0, "#544c40");
    ctx.fillStyle = wallBg;
    ctx.fillRect(0, 0, GAME_WIDTH, floor.y);

    // 石壁の水平ブロック目地
    ctx.strokeStyle = "rgba(24, 20, 16, 0.42)";
    ctx.lineWidth = 1;
    for (let wy = 24; wy < floor.y; wy += 22) {
      ctx.beginPath();
      ctx.moveTo(0, wy);
      ctx.lineTo(GAME_WIDTH, wy);
      ctx.stroke();
    }

    // 2. 奥壁の尖頭ステンドグラス窓（3連ランセット窓）
    drawInteriorLancetWindow(175, 58, 36, 148);
drawInteriorLancetWindow(320, 44, 48, 162);
drawInteriorLancetWindow(465, 58, 36, 148);
// ステンドグラスから斜めに差し込む淡い光芒（埃が舞う聖堂の空気感）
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
// 3. 中央奥の祭壇へ続く石段とゴシック尖頭アーチ回廊
ctx.fillStyle = "#453e34";
ctx.fillRect(215, 215, 210, floor.y - 215);
ctx.strokeStyle = "#26211b";
ctx.strokeRect(215, 215, 210, floor.y - 215);
// 連続ゴシック盲アーチ（トリフォリウム・ギャラリー）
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
// 奥の祭壇階段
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
// 4. 聖堂天井の交差リブ・ヴォールト（尖頭アーチ天井）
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
// 石造りの交差リブ（アーチ梁）と要石（キーストーン）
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
// 要石（キーストーン装飾）
ctx.fillStyle = stoneLight;
ctx.beginPath();
ctx.arc(vs.peakX, vs.peakY + 26, 4.5, 0, Math.PI * 2);
ctx.fill();
}
// 5. 手前・中景の巨大な束ね柱（クラスターコラム）
// 中景の柱（奥行き）
drawClusteredPillar(210, 74, floor.y, 24, "#b8b09e", "#877d6c", "#4d463c");
drawClusteredPillar(430, 74, floor.y, 24, "#b8b09e", "#877d6c", "#4d463c");
// 手前左右の重厚な主柱
drawClusteredPillar(56,  64, floor.y, 34, stoneLight, stoneMid, stoneDark);
drawClusteredPillar(584, 64, floor.y, 34, stoneLight, stoneMid, stoneDark);
// 柱に取り付けられた壁掛け燭台（揺らめく暖色の灯火）
drawWallBrazier(56, 178);
drawWallBrazier(210, 186);
drawWallBrazier(430, 186);
drawWallBrazier(584, 178);
// 6. 地面：白亜大理石と黒曜石の市松模様・大聖堂石床
ctx.fillStyle = "#2b2620";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
// 上面の白亜石縁と黄金ライン
ctx.fillStyle = "#dcd4c4";
ctx.fillRect(floor.x, floor.y, floor.w, 6);
ctx.fillStyle = "#b89b5e";
ctx.fillRect(floor.x, floor.y + 6, floor.w, 2);
// 市松模様の石タイル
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
// STAGE 4: 雷雲と黒曜の蒼白い巨塔都市
// ==========================================
const sky = ctx.createLinearGradient(0, 0, 0, floor.y);
sky.addColorStop(0, "#060b14");
sky.addColorStop(0.55, "#0d1b2a");
sky.addColorStop(1, "#16283d");
ctx.fillStyle = sky;
ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
ctx.fillStyle = "#0b1320";
ctx.fillRect(130, 28, 380, 292);
ctx.strokeStyle = "#1e3a5f";
ctx.lineWidth = 1.5;
ctx.strokeRect(130, 28, 380, 292);
ctx.fillStyle = "#050911";
ctx.fillRect(255, 160, 130, 160);
ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
ctx.lineWidth = 2.5;
ctx.beginPath();
ctx.arc(320, 118, 26, 0, Math.PI * 2);
ctx.stroke();
ctx.lineWidth = 1;
ctx.beginPath();
ctx.arc(320, 118, 18, 0, Math.PI * 2);
ctx.stroke();
const towers = Array.of(
{ x: 12,  y: 65,  w: 110, h: 255 },
{ x: 162, y: 85,  w: 92,  h: 235 },
{ x: 408, y: 95,  w: 92,  h: 225 },
{ x: 522, y: 60,  w: 108, h: 260 }
);
for (const t of towers) {
ctx.fillStyle = "#070c14";
ctx.fillRect(t.x, t.y, t.w, t.h);
ctx.strokeStyle = "#17253b";
ctx.strokeRect(t.x, t.y, t.w, t.h);
ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
for (let wy = t.y + 22; wy < 290; wy += 26) {
ctx.fillRect(t.x + 18, wy, 6, 10);
ctx.fillRect(t.x + t.w - 24, wy + 8, 6, 10);
}
}
ctx.fillStyle = "#05080f";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
ctx.fillStyle = "#0284c7";
ctx.fillRect(floor.x, floor.y, floor.w, 3);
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
