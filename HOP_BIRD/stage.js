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
// ステージ3専用：中世ゴシック建築描画ヘルパー
// ==========================================
function drawGothicSpire(cx, baseY, w, h, roofH, roofColor, stoneLight, stoneShadow) {
  const wallTopY = baseY - h;
  const peakY = wallTopY - roofH;

  // 石造りの塔身（左右で明暗を分けた立体表現）
  ctx.fillStyle = stoneLight;
  ctx.fillRect(cx - w / 2, wallTopY, w * 0.62, h);
  ctx.fillStyle = stoneShadow;
  ctx.fillRect(cx - w / 2 + w * 0.62, wallTopY, w * 0.38, h);

  ctx.strokeStyle = "#3f382e";
  ctx.lineWidth = 0.9;
  ctx.strokeRect(cx - w / 2, wallTopY, w, h);

  // コーニス（水平の帯装飾）
  ctx.fillStyle = "#efe9dc";
  ctx.fillRect(cx - w / 2 - 1.5, wallTopY - 1, w + 3, 2.5);
  if (h > 45) {
    ctx.fillRect(cx - w / 2 - 1, wallTopY + h * 0.45, w + 2, 2);
  }

  // 尖塔屋根（急勾配のピラミッド型）
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(cx + w / 2 + 2, wallTopY);
  ctx.lineTo(cx - w / 2 - 2, wallTopY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 屋根の右側陰影
  ctx.fillStyle = "rgba(15, 18, 24, 0.35)";
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(cx + w / 2 + 2, wallTopY);
  ctx.lineTo(cx + 1, wallTopY);
  ctx.closePath();
  ctx.fill();

  // 塔頂の十字架・フィニアル装飾
  ctx.strokeStyle = "#574d40";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(cx, peakY - 7);
  ctx.moveTo(cx - 2.5, peakY - 4.5);
  ctx.lineTo(cx + 2.5, peakY - 4.5);
  ctx.stroke();

  // 縦長の尖頭アーチ窓（ランセット窓）
  if (w >= 12 && h >= 28) {
    const winW = Math.max(3, Math.floor(w * 0.24));
    const winH = Math.min(14, Math.floor(h * 0.26));
    const wx = cx - winW / 2;
    const wy = wallTopY + 8;
    ctx.fillStyle = "#29241e";
    ctx.fillRect(wx, wy, winW, winH);
    ctx.beginPath();
    ctx.arc(cx, wy, winW / 2, Math.PI, 0);
    ctx.fill();
  }
}

function drawFlyingButtress(x1, y1, x2, y2, thickness, stoneLight, stoneShadow) {
  ctx.save();
  const ctrlX = (x1 + x2) * 0.5;
  const ctrlY = Math.min(y1, y2) - 10;

  // 飛梁の影層
  ctx.strokeStyle = stoneShadow;
  ctx.lineWidth = thickness + 2.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + 2);
  ctx.quadraticCurveTo(ctrlX, ctrlY + 2, x2, y2 + 2);
  ctx.stroke();

  // 飛梁の白亜石材本体
  ctx.strokeStyle = stoneLight;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
  ctx.stroke();

  // 上縁ハイライト
  ctx.strokeStyle = "#f5f0e6";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - thickness * 0.45);
  ctx.quadraticCurveTo(ctrlX, ctrlY - thickness * 0.45, x2, y2 - thickness * 0.45);
  ctx.stroke();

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

    // 遠景の巨木シルエットと霧
    ctx.fillStyle = "rgba(8, 22, 18, 0.75)";
    const farTrees = Array.of(70, 155, 240, 345, 430, 515, 585);
    for (let i = 0; i < farTrees.length; i++) {
      const tx = farTrees[i];
      const tw = 22 + (i % 3) * 10;
      ctx.fillRect(tx, 0, tw, floor.y);
    }

    // 蒼白い月光の差し込み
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

    // 手前の古木・ねじれた根と枝のシルエット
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

    // 垂れ下がる蔦
    ctx.strokeStyle = "#071510";
    ctx.lineWidth = 2;
    const vines = Array.of(140, 195, 290, 395, 480);
    for (let i = 0; i < vines.length; i++) {
      const vx = vines[i];
      const vh = 65 + (i % 3) * 35;
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + 6, vh * 0.5, vx - 3, vh);
      ctx.stroke();
    }

    // 朽ちた石碑（背景装飾）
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

    // 地面：苔むした黒土と冷たい小川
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

    // 遠景の崩れた大聖堂の尖塔
    ctx.fillStyle = "rgba(17, 22, 30, 0.65)";
    ctx.beginPath();
    ctx.moveTo(130, floor.y);
    ctx.lineTo(130, 95);
    ctx.lineTo(155, 42);
    ctx.lineTo(180, 95);
    ctx.lineTo(180, floor.y);
    ctx.closePath();
    ctx.fill();

    // 崩落した石造りの建築群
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

      // 崩れた屋根のギザギザ
      ctx.fillStyle = "#262d38";
      ctx.beginPath();
      ctx.moveTo(b.x + b.w - 34, b.y);
      ctx.lineTo(b.x + b.w, b.y);
      ctx.lineTo(b.x + b.w, b.y + 38);
      ctx.lineTo(b.x + b.w - 18, b.y + 22);
      ctx.closePath();
      ctx.fill();

      // ゴシックアーチ窓
      ctx.fillStyle = "#0b0e13";
      for (let wy = b.y + 26; wy < 275; wy += 32) {
        for (let wx = b.x + 14; wx < b.x + b.w - 20; wx += 24) {
          ctx.fillRect(wx, wy, 10, 18);
          ctx.beginPath();
          ctx.arc(wx + 5, wy, 5, Math.PI, 0);
          ctx.fill();
        }
      }

      // 廃墟に絡みつく深緑の蔦と苔
      ctx.fillStyle = "#1a2e1a";
      ctx.beginPath();
      ctx.arc(b.x + 18, b.y + b.h - 28, 30, 0, Math.PI * 2);
      ctx.arc(b.x + b.w - 22, b.y + b.h - 20, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // 地面：ひび割れた石畳と泥濘
    ctx.fillStyle = "#181a1f";
    ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
    ctx.fillStyle = "#272b33";
    ctx.fillRect(floor.x, floor.y, floor.w, 6);
    ctx.fillStyle = "#1f2d1f";
    ctx.fillRect(40, floor.y, 140, 5);
    ctx.fillRect(430, floor.y, 170, 5);

  } else if (stageIdx === 2) {
    // ==========================================
    // STAGE 3: 白亜のゴシック王都・大聖堂（参考画像1・2・3の建築様式）
    // ==========================================
    // 1. 黄昏の薄緑〜黄金空グラデーション（添付画像の空色）
    const sky = ctx.createLinearGradient(0, 0, 0, floor.y);
    sky.addColorStop(0.0, "#758980");
    sky.addColorStop(0.42, "#b5c2b4");
    sky.addColorStop(0.78, "#e6d2a8");
    sky.addColorStop(1.0, "#f5e3b3");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 大聖堂背後から差し込む柔らかな黄金の陽光
    const sunGlow = ctx.createRadialGradient(340, 105, 12, 340, 105, 250);
    sunGlow.addColorStop(0.0, "rgba(255, 251, 235, 0.85)");
    sunGlow.addColorStop(0.45, "rgba(253, 224, 71, 0.35)");
    sunGlow.addColorStop(1.0, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, GAME_WIDTH, floor.y);

    // 2. 最遠景の王都スカイライン（霞む無数の尖塔群）
    ctx.fillStyle = "rgba(138, 134, 122, 0.45)";
    const farSilhouettes = [
      { x: 25, w: 28, h: 175 }, { x: 68, w: 34, h: 205 }, { x: 118, w: 24, h: 165 },
      { x: 485, w: 30, h: 185 }, { x: 525, w: 38, h: 215 }, { x: 575, w: 28, h: 175 }
    ];
    for (const fs of farSilhouettes) {
      ctx.fillRect(fs.x, floor.y - fs.h, fs.w, fs.h);
      ctx.beginPath();
      ctx.moveTo(fs.x + fs.w / 2, floor.y - fs.h - 26);
      ctx.lineTo(fs.x + fs.w + 2, floor.y - fs.h);
      ctx.lineTo(fs.x - 2, floor.y - fs.h);
      ctx.closePath();
      ctx.fill();
    }

    const stoneLight = "#dcd4c4";
    const stoneMid = "#bfb5a2";
    const stoneShadow = "#8c8271";
    const roofSlate = "#3b3e45";
const roofGold = "#8a6d3b";
// 3. 中央の壮麗なゴシック主聖堂ファサード（添付画像1・3の正面大聖堂）
const cathX = 225;
const cathW = 190;
const cathTopY = 82;
// 主聖堂の翼廊・身廊ボディ
ctx.fillStyle = stoneLight;
ctx.strokeStyle = "#4a4236";
ctx.lineWidth = 1.1;
ctx.fillRect(cathX, cathTopY, cathW, floor.y - cathTopY);
ctx.strokeRect(cathX, cathTopY, cathW, floor.y - cathTopY);
// 右側面に落ちる建築陰影
ctx.fillStyle = stoneMid;
ctx.fillRect(cathX + cathW * 0.65, cathTopY, cathW * 0.35, floor.y - cathTopY);
// 主聖堂中央の巨大な三角破風（ペディメント）と主尖塔
ctx.fillStyle = stoneLight;
ctx.beginPath();
ctx.moveTo(320, 26);
ctx.lineTo(372, cathTopY);
ctx.lineTo(268, cathTopY);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 主尖塔の屋根（濃灰色スレート＋黄金縁）
ctx.fillStyle = roofSlate;
ctx.beginPath();
ctx.moveTo(320, 8);
ctx.lineTo(334, 42);
ctx.lineTo(306, 42);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 聖堂正面の精巧な薔薇窓（ローズウィンドウ）
const roseX = 320;
const roseY = 108;
ctx.fillStyle = "#2b2620";
ctx.beginPath();
ctx.arc(roseX, roseY, 17, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#f5f0e6";
ctx.lineWidth = 1.4;
ctx.stroke();
ctx.strokeStyle = "#bfb5a2";
ctx.lineWidth = 0.8;
ctx.beginPath();
ctx.arc(roseX, roseY, 10, 0, Math.PI * 2);
ctx.stroke();
for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
ctx.beginPath();
ctx.moveTo(roseX, roseY);
ctx.lineTo(roseX + Math.cos(a) * 16, roseY + Math.sin(a) * 16);
ctx.stroke();
}
// 薔薇窓の左右に並ぶ連続ゴシック盲アーチ列柱
ctx.fillStyle = "#3a342b";
for (let ax = cathX + 12; ax <= cathX + cathW - 18; ax += 12) {
if (Math.abs(ax - roseX) < 22) continue;
ctx.fillRect(ax, 95, 5, 22);
ctx.beginPath();
ctx.arc(ax + 2.5, 95, 2.5, Math.PI, 0);
ctx.fill();
}
// 主聖堂を挟む4本の双子尖塔
drawGothicSpire(244, floor.y, 24, 215, 42, roofSlate, stoneLight, stoneShadow);
drawGothicSpire(272, floor.y, 20, 232, 38, roofGold,  stoneLight, stoneShadow);
drawGothicSpire(368, floor.y, 20, 232, 38, roofGold,  stoneLight, stoneShadow);
drawGothicSpire(396, floor.y, 24, 215, 42, roofSlate, stoneLight, stoneShadow);
// 4. 左右から中央へ架かる連続フライングバットレス（飛梁・添付画像1・2・3の象徴的構造）
// 左側の飛梁アーチ群
drawFlyingButtress(115, 165, 232, 132, 6, stoneLight, stoneShadow);
drawFlyingButtress(115, 205, 232, 172, 6, stoneLight, stoneShadow);
drawFlyingButtress(115, 245, 232, 212, 6, stoneLight, stoneShadow);
drawFlyingButtress(35,  195, 115, 168, 5, stoneLight, stoneShadow);
drawFlyingButtress(35,  235, 115, 208, 5, stoneLight, stoneShadow);
// 右側の飛梁アーチ群
drawFlyingButtress(525, 165, 408, 132, 6, stoneLight, stoneShadow);
drawFlyingButtress(525, 205, 408, 172, 6, stoneLight, stoneShadow);
drawFlyingButtress(525, 245, 408, 212, 6, stoneLight, stoneShadow);
drawFlyingButtress(605, 195, 525, 168, 5, stoneLight, stoneShadow);
drawFlyingButtress(605, 235, 525, 208, 5, stoneLight, stoneShadow);
// 5. 左右の控え壁タワー＆回廊建築群
drawGothicSpire(114, floor.y, 26, 178, 38, roofSlate, stoneLight, stoneShadow);
drawGothicSpire(154, floor.y, 22, 148, 32, roofGold,  stoneLight, stoneShadow);
drawGothicSpire(486, floor.y, 22, 148, 32, roofGold,  stoneLight, stoneShadow);
drawGothicSpire(526, floor.y, 26, 178, 38, roofSlate, stoneLight, stoneShadow);
// 手前左右の重厚な回廊・尖塔（フレーム両端の奥行き演出）
drawGothicSpire(36,  floor.y, 38, 155, 44, roofSlate, stoneLight, stoneShadow);
drawGothicSpire(74,  floor.y, 24, 122, 32, roofSlate, stoneMid,   stoneShadow);
drawGothicSpire(566, floor.y, 24, 122, 32, roofSlate, stoneMid,   stoneShadow);
drawGothicSpire(604, floor.y, 38, 155, 44, roofSlate, stoneLight, stoneShadow);
// 6. 中央の大聖堂へ続く白亜の大階段とアーチ正門（添付画像3）
ctx.fillStyle = "#e8e1d3";
ctx.strokeStyle = "#6e6556";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(286, 198);
ctx.lineTo(354, 198);
ctx.lineTo(398, floor.y);
ctx.lineTo(242, floor.y);
ctx.closePath();
ctx.fill();
ctx.stroke();
// 大階段の石段ライン
for (let sy = 208; sy < floor.y; sy += 10) {
const r = (sy - 198) / (floor.y - 198);
const lx = 286 - r * 44;
const rx = 354 + r * 44;
ctx.beginPath();
ctx.moveTo(lx, sy);
ctx.lineTo(rx, sy);
ctx.stroke();
}
// 階段上のゴシック尖頭正門
ctx.fillStyle = "#1f1b16";
ctx.fillRect(307, 162, 26, 36);
ctx.beginPath();
ctx.arc(320, 162, 13, Math.PI, 0);
ctx.fill();
ctx.strokeStyle = "#f5f0e6";
ctx.lineWidth = 1.5;
ctx.stroke();
// 7. 地面：白亜と黄金目地の王都石畳
ctx.fillStyle = "#4a4339";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
ctx.fillStyle = "#dcd4c4";
ctx.fillRect(floor.x, floor.y, floor.w, 6);
ctx.fillStyle = "#b89b5e";
ctx.fillRect(floor.x, floor.y + 6, floor.w, 2);
// 石畳のブロック目地
ctx.strokeStyle = "#2e2923";
ctx.lineWidth = 1;
for (let gx = 0; gx < GAME_WIDTH; gx += 32) {
ctx.beginPath();
ctx.moveTo(gx, floor.y + 8);
ctx.lineTo(gx, GAME_HEIGHT);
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
// 中央の巨大モノリス塔
ctx.fillStyle = "#0b1320";
ctx.fillRect(130, 28, 380, 292);
ctx.strokeStyle = "#1e3a5f";
ctx.lineWidth = 1.5;
ctx.strokeRect(130, 28, 380, 292);
ctx.fillStyle = "#050911";
ctx.fillRect(255, 160, 130, 160);
// 魔導機関の蒼白いリング紋章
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
// 地面：黒曜石の床と蒼い魔導ライン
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
// 後光の放射
const halo = ctx.createRadialGradient(320, 115, 10, 320, 115, 220);
halo.addColorStop(0, "rgba(255, 255, 255, 0.85)");
halo.addColorStop(0.45, "rgba(253, 224, 71, 0.35)");
halo.addColorStop(1, "rgba(253, 224, 71, 0)");
ctx.fillStyle = halo;
ctx.beginPath();
ctx.arc(320, 115, 220, 0, Math.PI * 2);
ctx.fill();
// 重厚な聖雲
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
// 黄金の天上門と幾何学装飾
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
// 白亜の大階段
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
// 地面：白亜と黄金の神殿床
ctx.fillStyle = "#cbd5e1";
ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
ctx.fillStyle = "#ca8a04";
ctx.fillRect(floor.x, floor.y, floor.w, 4);
}
ctx.restore();
}