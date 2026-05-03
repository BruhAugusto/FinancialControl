// ═══ DONUT CHART ═══
function drawDonutChart() {
  const canvas = document.getElementById('donutChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const size = 180;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  ctx.scale(dpr, dpr);

  const cx = size / 2, cy = size / 2, r = 70, lineWidth = 22;
  const data = [
    { value: 55640, color: '#22c55e' },
    { value: 11420, color: '#86efac' },
    { value: 1840, color: '#4ade80' },
    { value: 2120, color: '#166534' }
  ];
  const total = data.reduce((s, d) => s + d.value, 0);

  let startAngle = -Math.PI / 2;
  const gap = 0.04;

  data.forEach(segment => {
    const sliceAngle = (segment.value / total) * (2 * Math.PI) - gap;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
    ctx.strokeStyle = segment.color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
    startAngle += sliceAngle + gap;
  });
}

// ═══ PROFIT LINE CHART ═══
function drawProfitChart() {
  const canvas = document.getElementById('profitChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.parentElement.clientWidth;
  const h = 90;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.scale(dpr, dpr);

  const points = [30, 45, 35, 50, 40, 55, 42, 60, 52, 65, 55, 70, 62, 75, 68, 72, 78, 72, 80];
  const maxVal = Math.max(...points);
  const minVal = Math.min(...points);
  const range = maxVal - minVal || 1;
  const padding = 8;
  const stepX = (w - padding * 2) / (points.length - 1);

  const getX = i => padding + i * stepX;
  const getY = v => padding + (1 - (v - minVal) / range) * (h - padding * 2);

  // Gradient fill
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, 'rgba(34, 197, 94, 0.25)');
  gradient.addColorStop(1, 'rgba(34, 197, 94, 0.0)');

  ctx.beginPath();
  ctx.moveTo(getX(0), getY(points[0]));
  for (let i = 1; i < points.length; i++) {
    const prevX = getX(i - 1), prevY = getY(points[i - 1]);
    const currX = getX(i), currY = getY(points[i]);
    const cpx = (prevX + currX) / 2;
    ctx.bezierCurveTo(cpx, prevY, cpx, currY, currX, currY);
  }
  ctx.lineTo(getX(points.length - 1), h);
  ctx.lineTo(getX(0), h);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(getX(0), getY(points[0]));
  for (let i = 1; i < points.length; i++) {
    const prevX = getX(i - 1), prevY = getY(points[i - 1]);
    const currX = getX(i), currY = getY(points[i]);
    const cpx = (prevX + currX) / 2;
    ctx.bezierCurveTo(cpx, prevY, cpx, currY, currX, currY);
  }
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glow dot at end
  const lastX = getX(points.length - 1);
  const lastY = getY(points[points.length - 1]);
  ctx.beginPath();
  ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#22c55e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lastX, lastY, 8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(34,197,94,0.2)';
  ctx.fill();
}

// ═══ MINI SPARKLINE ═══
function drawSparkline(canvasId, data, color) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.parentElement.clientWidth;
  const h = 40;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.scale(dpr, dpr);

  const maxVal = Math.max(...data);
  const minVal = Math.min(...data);
  const range = maxVal - minVal || 1;
  const stepX = w / (data.length - 1);
  const getX = i => i * stepX;
  const getY = v => 4 + (1 - (v - minVal) / range) * (h - 8);

  ctx.beginPath();
  ctx.moveTo(getX(0), getY(data[0]));
  for (let i = 1; i < data.length; i++) {
    const px = getX(i - 1), py = getY(data[i - 1]);
    const cx = getX(i), cy = getY(data[i]);
    const cpx = (px + cx) / 2;
    ctx.bezierCurveTo(cpx, py, cpx, cy, cx, cy);
  }
  ctx.strokeStyle = color || '#22c55e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// ═══ INIT ═══
document.addEventListener('DOMContentLoaded', () => {
  drawDonutChart();
  drawProfitChart();

  // Resize handler
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      drawProfitChart();
    }, 150);
  });

  // Animate numbers
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count.replace(/,/g, ''));
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const duration = 1200;
    const start = performance.now();

    function animate(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(target * eased);
      el.textContent = prefix + current.toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  });
});
