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
    // STAGE 3: 煤煙と鉄骨の退廃スラム街
    // ==========================================
    const sky = ctx.createLinearGradient(0, 0, 0, floor.y);
    sky.addColorStop(0, "#090b0e");
    sky.addColorStop(1, "#181c22");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 背後の巨大煙突と鉄塔
    ctx.fillStyle = "#12151a";
    ctx.fillRect(475, 15, 36, 305);
    ctx.fillRect(535, 45, 28, 275);

    const shacks = Array.of(
      { x: 8,   y: 145, w: 122, h: 175, wall: "#1c1f24", roof: "#2c251d" },
      { x: 118, y: 182, w: 112, h: 138, wall: "#23262c", roof: "#36281e" },
      { x: 245, y: 115, w: 134, h: 205, wall: "#17191d", roof: "#292d24" },
      { x: 368, y: 170, w: 115, h: 150, wall: "#1f2228", roof: "#38291d" },
      { x: 498, y: 152, w: 135, h: 168, wall: "#16181c", roof: "#2b2927" }
    );
    for (const s of shacks) {
      ctx.fillStyle = s.wall;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = "#0b0c0e";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(s.x, s.y, s.w, s.h);

      ctx.fillStyle = s.roof;
      ctx.fillRect(s.x - 5, s.y - 5, s.w + 10, 8);

      // 鉄格子付きの暗い窓と微かなランタンの灯り
      ctx.fillStyle = "#0c0e11";
      ctx.fillRect(s.x + 14, s.y + 34, 22, 18);
      ctx.fillStyle = "rgba(217, 119, 6, 0.45)";
      ctx.fillRect(s.x + s.w - 34, s.y + 32, 16, 20);
    }

    // 垂れ下がる重厚な鎖・ケーブル
    ctx.strokeStyle = "#07080a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 92);
    ctx.quadraticCurveTo(220, 148, 450, 82);
    ctx.moveTo(180, 118);
    ctx.quadraticCurveTo(400, 168, 640, 108);
    ctx.stroke();

    // 地面：泥と錆びた鉄板
    ctx.fillStyle = "#121316";
    ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
    ctx.fillStyle = "#292524";
    ctx.fillRect(floor.x, floor.y, floor.w, 5);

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