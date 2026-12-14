// マウス：canvas の上の位置を覚えておく（高精細スケーリング対応）

const mouse = { x: -100, y: -100 };

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = GAME_WIDTH / rect.width;
  const scaleY = GAME_HEIGHT / rect.height;
  mouse.x = (e.clientX - rect.left) * scaleX;
  mouse.y = (e.clientY - rect.top) * scaleY;
});

function drawAim() {
  ctx.strokeStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(mouse.x - 1, mouse.y - 1, 3, 3);
}
