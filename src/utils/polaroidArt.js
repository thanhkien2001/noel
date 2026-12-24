/**
 * Generates warm, hand-crafted cozy holiday polaroid artwork on a canvas
 * when a friend entry doesn't have a custom photo URL configured.
 */
export function drawPolaroidArt(canvas, artKey = 'cocoa', accentColor = '#b8293d') {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Base warm winter night sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (artKey === 'cocoa' || artKey === 'fireplace') {
    sky.addColorStop(0, '#2a1818');
    sky.addColorStop(0.55, '#4b2520');
    sky.addColorStop(1, '#7a3e28');
  } else if (artKey === 'wreath') {
    sky.addColorStop(0, '#132824');
    sky.addColorStop(0.55, '#1e4238');
    sky.addColorStop(1, '#2b4f3d');
  } else {
    sky.addColorStop(0, '#0a172b');
    sky.addColorStop(0.6, '#142c47');
    sky.addColorStop(1, '#243c54');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft warm ambient bokeh circles
  const bokehs = [
    [0.18, 0.22, 0.14, 'rgba(255, 214, 130, 0.14)'],
    [0.82, 0.24, 0.18, 'rgba(255, 185, 110, 0.13)'],
    [0.52, 0.45, 0.26, 'rgba(255, 206, 120, 0.12)'],
    [0.75, 0.65, 0.12, 'rgba(255, 232, 175, 0.10)']
  ];
  bokehs.forEach(([bx, by, br, col]) => {
    const g = ctx.createRadialGradient(w * bx, h * by, 0, w * bx, h * by, w * br);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w * bx, h * by, w * br, 0, Math.PI * 2);
    ctx.fill();
  });

  // Twinkling stars in upper half
  let seed = (artKey.charCodeAt(0) || 65) * 137;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 36; i++) {
    const sx = rand() * w;
    const sy = rand() * h * 0.62;
    const sr = 0.8 + rand() * 1.9;
    ctx.fillStyle = `rgba(255, 245, 214, ${0.35 + rand() * 0.6})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Specific cozy illustration per art theme
  if (artKey === 'cocoa') {
    drawCocoaScene(ctx, w, h, accentColor);
  } else if (artKey === 'cabin') {
    drawCabinScene(ctx, w, h);
  } else if (artKey === 'lantern') {
    drawLanternScene(ctx, w, h);
  } else if (artKey === 'wreath') {
    drawWreathScene(ctx, w, h, accentColor);
  } else if (artKey === 'fireplace') {
    drawFireplaceScene(ctx, w, h);
  } else {
    drawSnowForestScene(ctx, w, h);
  }

  // Soft snow speckles foreground
  for (let i = 0; i < 22; i++) {
    const fx = rand() * w;
    const fy = rand() * h;
    const fr = 1.2 + rand() * 2.2;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.22 + rand() * 0.45})`;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vintage warm film vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18, 9, 6, 0.36)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawCocoaScene(ctx, w, h, accent) {
  // Wooden table
  ctx.fillStyle = '#3b1f16';
  ctx.fillRect(0, h * 0.73, w, h * 0.27);
  ctx.fillStyle = 'rgba(255, 198, 128, 0.14)';
  ctx.fillRect(0, h * 0.73, w, 3);

  // Steam curls
  ctx.strokeStyle = 'rgba(255, 245, 230, 0.42)';
  ctx.lineWidth = w * 0.016;
  ctx.lineCap = 'round';
  [0.42, 0.51, 0.59].forEach((rx, idx) => {
    ctx.beginPath();
    ctx.moveTo(w * rx, h * 0.45);
    ctx.bezierCurveTo(
      w * (rx - 0.04), h * (0.37 - idx * 0.02),
      w * (rx + 0.045), h * (0.29 - idx * 0.02),
      w * rx, h * (0.20 + idx * 0.02)
    );
    ctx.stroke();
  });

  // Mug handle
  ctx.strokeStyle = '#f5ebd8';
  ctx.lineWidth = w * 0.036;
  ctx.beginPath();
  ctx.arc(w * 0.64, h * 0.62, w * 0.08, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  // Mug body
  const mugX = w * 0.35;
  const mugY = h * 0.48;
  const mugW = w * 0.3;
  const mugH = h * 0.31;
  ctx.fillStyle = accent || '#b8293d';
  roundRect(ctx, mugX, mugY, mugW, mugH, w * 0.045);
  ctx.fill();

  // Cozy knitted stripe on mug
  ctx.fillStyle = '#f7e5c2';
  ctx.fillRect(mugX, mugY + mugH * 0.38, mugW, mugH * 0.18);
  ctx.fillStyle = '#d49d4a';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(mugX + mugW * (0.1 + i * 0.16), mugY + mugH * 0.47, w * 0.012, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hot cocoa surface + marshmallows
  ctx.fillStyle = '#4e2716';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, mugY + 3, mugW * 0.48, h * 0.032, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff9ee';
  [
    [0.44, 0.485, 0.024],
    [0.51, 0.478, 0.026],
    [0.57, 0.488, 0.022]
  ].forEach(([mx, my, mr]) => {
    ctx.beginPath();
    ctx.ellipse(w * mx, h * my, w * mr, h * mr * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Mini glowing candle beside mug
  ctx.fillStyle = '#f6ead2';
  roundRect(ctx, w * 0.74, h * 0.64, w * 0.08, h * 0.14, 5);
  ctx.fill();
  const glow = ctx.createRadialGradient(w * 0.78, h * 0.6, 2, w * 0.78, h * 0.6, w * 0.15);
  glow.addColorStop(0, 'rgba(255, 224, 130, 0.9)');
  glow.addColorStop(0.35, 'rgba(255, 165, 66, 0.38)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.6, w * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd56b';
  ctx.beginPath();
  ctx.ellipse(w * 0.78, h * 0.61, w * 0.014, h * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCabinScene(ctx, w, h) {
  // Moon
  ctx.fillStyle = '#fff4cf';
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.22, w * 0.068, 0, Math.PI * 2);
  ctx.fill();

  // Snowy hills
  ctx.fillStyle = '#cedbe8';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.6, h * 0.74);
  ctx.quadraticCurveTo(w * 0.85, h * 0.82, w, h * 0.7);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Pine silhouettes
  drawPine(ctx, w * 0.16, h * 0.72, w * 0.12, h * 0.32, '#133a2d');
  drawPine(ctx, w * 0.84, h * 0.74, w * 0.14, h * 0.36, '#103126');
  drawPine(ctx, w * 0.28, h * 0.7, w * 0.09, h * 0.22, '#1a4838');

  // Cabin walls
  ctx.fillStyle = '#5c3120';
  ctx.fillRect(w * 0.37, h * 0.54, w * 0.26, h * 0.22);

  // Chimney + gentle smoke
  ctx.fillStyle = '#472519';
  ctx.fillRect(w * 0.56, h * 0.39, w * 0.045, h * 0.12);
  ctx.fillStyle = 'rgba(235, 240, 248, 0.34)';
  [
    [0.59, 0.35, 0.025],
    [0.62, 0.30, 0.032],
    [0.66, 0.24, 0.038]
  ].forEach(([sx, sy, sr]) => {
    ctx.beginPath();
    ctx.arc(w * sx, h * sy, w * sr, 0, Math.PI * 2);
    ctx.fill();
  });

  // Snowy roof
  ctx.fillStyle = '#f2f6fb';
  ctx.beginPath();
  ctx.moveTo(w * 0.32, h * 0.56);
  ctx.lineTo(w * 0.5, h * 0.41);
  ctx.lineTo(w * 0.68, h * 0.56);
  ctx.closePath();
  ctx.fill();

  // Warm glowing cabin windows
  const winGlow = ctx.createRadialGradient(w * 0.5, h * 0.64, 5, w * 0.5, h * 0.64, w * 0.22);
  winGlow.addColorStop(0, 'rgba(255, 204, 102, 0.55)');
  winGlow.addColorStop(1, 'rgba(255, 170, 66, 0)');
  ctx.fillStyle = winGlow;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.64, w * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffd573';
  ctx.fillRect(w * 0.42, h * 0.6, w * 0.065, h * 0.08);
  ctx.fillRect(w * 0.52, h * 0.6, w * 0.065, h * 0.08);
}

function drawLanternScene(ctx, w, h) {
  // Soft radial light around lantern
  const aura = ctx.createRadialGradient(w * 0.5, h * 0.56, 4, w * 0.5, h * 0.56, w * 0.42);
  aura.addColorStop(0, 'rgba(255, 224, 130, 0.92)');
  aura.addColorStop(0.32, 'rgba(255, 174, 72, 0.38)');
  aura.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.56, w * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Snow bed
  ctx.fillStyle = '#d3dfeb';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.9, w * 0.68, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lantern frame
  ctx.strokeStyle = '#2c1e1c';
  ctx.fillStyle = '#2c1e1c';
  ctx.lineWidth = 4;
  // Top ring
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.26, w * 0.045, 0, Math.PI * 2);
  ctx.stroke();
  // Cap
  ctx.beginPath();
  ctx.moveTo(w * 0.38, h * 0.38);
  ctx.lineTo(w * 0.5, h * 0.29);
  ctx.lineTo(w * 0.62, h * 0.38);
  ctx.closePath();
  ctx.fill();
  // Glass core
  ctx.fillStyle = 'rgba(255, 232, 165, 0.78)';
  ctx.fillRect(w * 0.41, h * 0.38, w * 0.18, h * 0.32);
  // Bars
  ctx.fillStyle = '#2c1e1c';
  ctx.fillRect(w * 0.39, h * 0.38, w * 0.025, h * 0.33);
  ctx.fillRect(w * 0.585, h * 0.38, w * 0.025, h * 0.33);
  ctx.fillRect(w * 0.49, h * 0.38, w * 0.02, h * 0.33);
  // Base
  roundRect(ctx, w * 0.36, h * 0.7, w * 0.28, h * 0.06, 6);
  ctx.fill();
  // Flame
  ctx.fillStyle = '#fff5cc';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.56, w * 0.026, h * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWreathScene(ctx, w, h, accent) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.28;

  // Wreath pine ring
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.fillStyle = i % 2 === 0 ? '#1b5e40' : '#267854';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.25, r * 0.13, a + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Golden fairy lights & berries
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = cx + Math.cos(a) * (r * 0.96);
    const y = cy + Math.sin(a) * (r * 0.96);
    ctx.fillStyle = i % 2 === 0 ? '#ffd876' : (accent || '#cf3746');
    ctx.beginPath();
    ctx.arc(x, y, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  // Velvet bow at bottom
  ctx.fillStyle = accent || '#b8293d';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.24, cy + r * 0.96, r * 0.24, r * 0.13, -0.3, 0, Math.PI * 2);
  ctx.ellipse(cx + r * 0.24, cy + r * 0.96, r * 0.24, r * 0.13, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5cf7a';
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.96, r * 0.085, 0, Math.PI * 2);
  ctx.fill();
}

function drawFireplaceScene(ctx, w, h) {
  // Mantle brick backdrop
  ctx.fillStyle = '#3d1e1b';
  ctx.fillRect(0, 0, w, h);

  // Hearth arch opening
  ctx.fillStyle = '#170b0a';
  roundRect(ctx, w * 0.24, h * 0.34, w * 0.52, h * 0.5, w * 0.12);
  ctx.fill();

  // Warm fire glow
  const fireGlow = ctx.createRadialGradient(w * 0.5, h * 0.68, 4, w * 0.5, h * 0.64, w * 0.44);
  fireGlow.addColorStop(0, 'rgba(255, 224, 128, 0.95)');
  fireGlow.addColorStop(0.35, 'rgba(255, 134, 48, 0.58)');
  fireGlow.addColorStop(1, 'rgba(255, 90, 20, 0)');
  ctx.fillStyle = fireGlow;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.66, w * 0.44, 0, Math.PI * 2);
  ctx.fill();

  // Flames
  ctx.fillStyle = '#ff8b32';
  ctx.beginPath();
  ctx.moveTo(w * 0.38, h * 0.76);
  ctx.quadraticCurveTo(w * 0.5, h * 0.4, w * 0.62, h * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe182';
  ctx.beginPath();
  ctx.moveTo(w * 0.43, h * 0.76);
  ctx.quadraticCurveTo(w * 0.5, h * 0.52, w * 0.57, h * 0.76);
  ctx.closePath();
  ctx.fill();

  // Wooden mantle shelf
  ctx.fillStyle = '#693622';
  ctx.fillRect(w * 0.12, h * 0.26, w * 0.76, h * 0.06);

  // Hanging stockings
  ['#b8293d', '#1e5e46', '#c97b36'].forEach((col, i) => {
    const sx = w * (0.31 + i * 0.19);
    ctx.fillStyle = col;
    roundRect(ctx, sx, h * 0.31, w * 0.075, h * 0.13, 8);
    ctx.fill();
    ctx.fillStyle = '#fff5e0';
    ctx.fillRect(sx - 2, h * 0.3, w * 0.085, h * 0.032);
  });
}

function drawSnowForestScene(ctx, w, h) {
  // Crescent moon
  ctx.fillStyle = '#fff3ca';
  ctx.beginPath();
  ctx.arc(w * 0.24, h * 0.24, w * 0.065, 0, Math.PI * 2);
  ctx.fill();

  // Snowy slope
  ctx.fillStyle = '#dbe5f0';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.76);
  ctx.quadraticCurveTo(w * 0.5, h * 0.66, w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Hero lit pine tree in middle
  drawPine(ctx, w * 0.22, h * 0.76, w * 0.13, h * 0.34, '#133a30');
  drawPine(ctx, w * 0.78, h * 0.77, w * 0.14, h * 0.36, '#12352c');
  drawPine(ctx, w * 0.5, h * 0.78, w * 0.22, h * 0.5, '#19543e');

  // Star on top
  ctx.fillStyle = '#ffe07d';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.28, w * 0.024, 0, Math.PI * 2);
  ctx.fill();

  // Tiny warm dots on hero tree
  [
    [0.48, 0.42], [0.53, 0.46], [0.45, 0.54], [0.55, 0.57],
    [0.42, 0.65], [0.51, 0.64], [0.58, 0.68]
  ].forEach(([lx, ly]) => {
    ctx.fillStyle = '#ffd773';
    ctx.beginPath();
    ctx.arc(w * lx, h * ly, w * 0.013, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPine(ctx, cx, baseY, halfW, height, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    const topY = baseY - height + t * height * 0.42;
    const botY = baseY - height * (0.45 - t * 0.22);
    const hw = halfW * (0.55 + t * 0.45);
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx - hw, botY);
    ctx.lineTo(cx + hw, botY);
    ctx.closePath();
    ctx.fill();
  }
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
