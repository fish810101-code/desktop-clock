const { ipcRenderer } = require('electron');

const canvas = document.getElementById('clock');
const ctx = canvas.getContext('2d');

const THEMES = {
  dark: {
    bg: '#1e1e1e',
    face: '#2a2a2a',
    mark: '#e0e0e0',
    hour: '#e0e0e0',
    minute: '#b0b0b0',
    second: '#e74c3c',
    center: '#e74c3c',
    text: '#e0e0e0',
    textDim: 'rgba(224, 224, 224, 0.6)',
    border: 'rgba(255, 255, 255, 0.08)',
    faceBorder: 'rgba(255, 255, 255, 0.05)',
    markMinor: 'rgba(200, 200, 200, 0.3)',
    closeBgHover: 'rgba(255, 255, 255, 0.2)',
    closeBg: 'rgba(255, 255, 255, 0.07)',
    closeXHover: 'rgba(255, 255, 255, 0.8)',
    closeX: 'rgba(255, 255, 255, 0.35)',
  },
  light: {
    bg: '#e8e8e8',
    face: '#fafafa',
    mark: '#333333',
    hour: '#222222',
    minute: '#555555',
    second: '#d63031',
    center: '#d63031',
    text: '#333333',
    textDim: 'rgba(60, 60, 60, 0.65)',
    border: 'rgba(0, 0, 0, 0.1)',
    faceBorder: 'rgba(0, 0, 0, 0.06)',
    markMinor: 'rgba(150, 150, 150, 0.35)',
    closeBgHover: 'rgba(0, 0, 0, 0.12)',
    closeBg: 'rgba(0, 0, 0, 0.05)',
    closeXHover: 'rgba(0, 0, 0, 0.5)',
    closeX: 'rgba(0, 0, 0, 0.22)',
  },
};

let theme = THEMES.dark;

const TIMEZONES = {
  local: '',
  'Asia/Shanghai': '北京',
  'Asia/Tokyo': '东京',
  'America/New_York': '纽约',
  'Europe/London': '伦敦',
};

let currentTZ = 'local';
let tzLabel = '';

let size, radius, centerX, centerY;

// close button hit area and hover state
let closeBtn = { x: 0, y: 0, r: 0 };
let closeHovered = false;

function getTimeInZone(tz) {
  if (tz === 'local') return new Date();
  const str = new Date().toLocaleString('en-US', { timeZone: tz, hour12: false });
  return new Date(str);
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  size = Math.min(window.innerWidth, window.innerHeight);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  radius = (size / 2) * 0.82;
  centerX = size / 2;
  centerY = size / 2;
}

function drawBackground() {
  const bgRadius = radius * 1.1;

  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, bgRadius, 0, Math.PI * 2);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = theme.bg;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(centerX, centerY, bgRadius, 0, Math.PI * 2);
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawFace() {
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = theme.face;
  ctx.fill();

  ctx.strokeStyle = theme.faceBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawMarks() {
  for (let i = 0; i < 60; i++) {
    const angle = (i * 6 - 90) * (Math.PI / 180);
    const isHour = i % 5 === 0;
    const inner = isHour ? radius * 0.78 : radius * 0.84;
    const outer = isHour ? radius * 0.95 : radius * 0.92;
    const width = isHour ? 2.5 : 0.8;

    const x1 = centerX + Math.cos(angle) * inner;
    const y1 = centerY + Math.sin(angle) * inner;
    const x2 = centerX + Math.cos(angle) * outer;
    const y2 = centerY + Math.sin(angle) * outer;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = isHour ? theme.mark : theme.markMinor;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function drawHand(angle, length, width, color) {
  const rad = (angle - 90) * (Math.PI / 180);
  const tipX = centerX + Math.cos(rad) * length;
  const tipY = centerY + Math.sin(rad) * length;

  ctx.beginPath();
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(tipX, tipY);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawInfo(now) {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const dateStr = `${year}年${month}月${day}日`;

  const labelY = centerY - radius * 0.38;
  const dateY = centerY + radius * 0.38;

  if (tzLabel) {
    ctx.fillStyle = theme.text;
    ctx.font = `500 ${radius * 0.15}px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tzLabel, centerX, labelY);
  }

  ctx.fillStyle = theme.textDim;
  ctx.font = `500 ${radius * 0.12}px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(dateStr, centerX, dateY);
}

function drawCenter() {
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.035, 0, Math.PI * 2);
  ctx.fillStyle = theme.center;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.015, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
}

function drawCloseBtn() {
  const cx = centerX;
  const cy = centerY - radius * 1.02;
  const r = 8;

  closeBtn = { x: cx, y: cy, r: r + 3 };

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = closeHovered ? theme.closeBgHover : theme.closeBg;
  ctx.fill();

  const s = 3;
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s);
  ctx.lineTo(cx + s, cy + s);
  ctx.moveTo(cx + s, cy - s);
  ctx.lineTo(cx - s, cy + s);
  ctx.strokeStyle = closeHovered ? theme.closeXHover : theme.closeX;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function getThemeForHour(hour) {
  return (hour >= 6 && hour < 18) ? THEMES.light : THEMES.dark;
}

function draw() {
  ctx.clearRect(0, 0, size, size);

  const now = getTimeInZone(currentTZ);
  const hours = now.getHours() % 12;
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const millis = now.getMilliseconds();
  const realHour = now.getHours();

  theme = getThemeForHour(realHour);

  const secondAngle = (seconds + millis / 1000) * 6;
  const minuteAngle = (minutes + seconds / 60) * 6;
  const hourAngle = (hours + minutes / 60) * 30;

  drawBackground();
  drawFace();
  drawMarks();
  drawInfo(now);
  drawHand(hourAngle, radius * 0.48, 4.5, theme.hour);
  drawHand(minuteAngle, radius * 0.7, 2.8, theme.minute);
  drawHand(secondAngle, radius * 0.8, 1.2, theme.second);
  drawCenter();
  drawCloseBtn();

  requestAnimationFrame(draw);
}

// ---- event helpers ----

function hitTest(x, y, target) {
  const dx = x - target.x;
  const dy = y - target.y;
  return Math.sqrt(dx * dx + dy * dy) <= target.r;
}

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

// ---- event handlers ----

let dragging = false;
let dragX = 0, dragY = 0;

canvas.addEventListener('mousedown', (e) => {
  const pos = canvasPos(e);
  if (hitTest(pos.x, pos.y, closeBtn)) {
    ipcRenderer.send('quit');
    return;
  }
  if (e.button === 0) {
    dragging = true;
    dragX = e.screenX;
    dragY = e.screenY;
  }
});

document.addEventListener('mousemove', (e) => {
  const pos = canvasPos(e);
  const wasHovered = closeHovered;
  closeHovered = hitTest(pos.x, pos.y, closeBtn);
  if (wasHovered !== closeHovered) {
    canvas.style.cursor = closeHovered ? 'pointer' : 'default';
  }

  if (dragging) {
    const dx = e.screenX - dragX;
    const dy = e.screenY - dragY;
    dragX = e.screenX;
    dragY = e.screenY;
    if (dx !== 0 || dy !== 0) {
      ipcRenderer.send('move-window', dx, dy);
    }
    closeHovered = false;
  }
});

document.addEventListener('mouseup', () => {
  dragging = false;
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  ipcRenderer.send('show-context-menu');
});

ipcRenderer.on('set-timezone', (_event, tz) => {
  currentTZ = tz;
  tzLabel = TIMEZONES[tz] || '';
});

window.addEventListener('resize', resize);
resize();
draw();
