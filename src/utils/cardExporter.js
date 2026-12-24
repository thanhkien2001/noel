import { drawPolaroidArt } from './polaroidArt.js';

/**
 * Renders a crisp 1080x1920 vertical keepsake Story card (PNG) directly via Canvas 2D.
 */
export async function exportGiftCardImage(gift, config) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Cozy midnight winter sky background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#071121');
  bg.addColorStop(0.5, '#11253a');
  bg.addColorStop(1, '#1e2436');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Warm ambient golden glow behind stationery card
  const halo = ctx.createRadialGradient(W * 0.5, H * 0.48, 80, W * 0.5, H * 0.48, 720);
  halo.addColorStop(0, 'rgba(255, 206, 122, 0.24)');
  halo.addColorStop(1, 'rgba(255, 175, 90, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // Subtle snowfall dots
  let seed = 20261224;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(255, 248, 232, ${0.15 + rand() * 0.45})`;
    ctx.beginPath();
    ctx.arc(rand() * W, rand() * H, 1.5 + rand() * 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top header text
  ctx.fillStyle = '#f5d280';
  ctx.textAlign = 'center';
  ctx.font = '600 26px "Inter", system-ui, sans-serif';
  ctx.fillText('MERRY CHRISTMAS 2026', W / 2, 118);

  // 2. Warm cream fine-art stationery card
  const cardX = 82;
  const cardY = 175;
  const cardW = W - 164;
  const cardH = H - 355;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 26;
  ctx.fillStyle = '#fdf6e9';
  roundRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fill();
  ctx.restore();

  // Subtle gold inner border
  ctx.strokeStyle = 'rgba(189, 146, 74, 0.48)';
  ctx.lineWidth = 3;
  roundRect(ctx, cardX + 22, cardY + 22, cardW - 44, cardH - 44, 24);
  ctx.stroke();

  // 3. Polaroid frame with either custom photo or illustrated holiday artwork
  const polW = 680;
  const polH = 520;
  const polX = (W - polW) / 2;
  const polY = cardY + 78;

  ctx.save();
  ctx.translate(W / 2, polY + polH / 2);
  ctx.rotate(-0.022);
  ctx.translate(-W / 2, -(polY + polH / 2));

  ctx.shadowColor = 'rgba(42, 24, 16, 0.16)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, polX, polY, polW, polH, 12);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const imgX = polX + 26;
  const imgY = polY + 26;
  const imgW = polW - 52;
  const imgH = 398;

  let drewCustomPhoto = false;
  if (gift.photo) {
    try {
      const img = await loadImage(gift.photo);
      ctx.save();
      ctx.beginPath();
      ctx.rect(imgX, imgY, imgW, imgH);
      ctx.clip();
      const scale = Math.max(imgW / img.width, imgH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
      ctx.restore();
      drewCustomPhoto = true;
    } catch {
      drewCustomPhoto = false;
    }
  }

  if (!drewCustomPhoto) {
    const artCanvas = document.createElement('canvas');
    artCanvas.width = imgW;
    artCanvas.height = imgH;
    drawPolaroidArt(artCanvas, gift.art, gift.color);
    ctx.drawImage(artCanvas, imgX, imgY);
  }

  // Polaroid caption
  ctx.fillStyle = '#5c4738';
  ctx.font = 'italic 27px "Lora", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(gift.photoCaption || 'Kỷ niệm mùa đông 2026', W / 2, polY + polH - 36);

  // Washi tape strip on top of polaroid
  ctx.fillStyle = 'rgba(218, 168, 92, 0.45)';
  ctx.fillRect(W / 2 - 90, polY - 18, 180, 38);
  ctx.restore();

  // 4. Personal greeting & wish
  let cursorY = polY + polH + 86;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8f2234';
  ctx.font = '600 42px "Lora", Georgia, serif';
  const greetingText = gift.greeting || 'Gửi người mở trúng hộp quà này,';
  const greetingLines = wrapLines(ctx, greetingText, cardW - 120);
  for (const gLine of greetingLines) {
    ctx.fillText(gLine, W / 2, cursorY);
    cursorY += 54;
  }

  if (gift.subtitle) {
    ctx.fillStyle = '#8b6f55';
    ctx.font = 'italic 26px "Inter", system-ui, sans-serif';
    ctx.fillText(gift.subtitle, W / 2, cursorY);
    cursorY += 46;
  } else {
    cursorY += 10;
  }

  // Wish paragraphs
  ctx.fillStyle = '#33251e';
  ctx.font = '400 31px "Inter", system-ui, sans-serif';
  const paragraphs = Array.isArray(gift.wish) ? gift.wish : [gift.wish];
  const maxTextW = cardW - 140;
  for (const para of paragraphs) {
    const lines = wrapLines(ctx, para, maxTextW);
    for (const line of lines) {
      ctx.fillText(line, W / 2, cursorY);
      cursorY += 48;
    }
    cursorY += 16;
  }

  // 5. Voucher strip near bottom of card
  if (gift.voucher && gift.voucher.title) {
    const vW = cardW - 140;
    const vH = 166;
    const vX = (W - vW) / 2;
    const vY = Math.max(cursorY + 12, cardY + cardH - 315);

    ctx.fillStyle = '#f8ecd4';
    roundRect(ctx, vX, vY, vW, vH, 18);
    ctx.fill();

    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = '#c59445';
    ctx.lineWidth = 2.5;
    roundRect(ctx, vX + 10, vY + 10, vW - 20, vH - 20, 12);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#a07228';
    ctx.font = '600 21px "Inter", system-ui, sans-serif';
    ctx.fillText('🎁  QUÀ TẶNG ĐÍNH KÈM', W / 2, vY + 50);

    ctx.fillStyle = '#2d1c15';
    ctx.font = '600 29px "Lora", Georgia, serif';
    ctx.fillText(gift.voucher.title, W / 2, vY + 95);

    ctx.fillStyle = '#6f5946';
    ctx.font = '400 22px "Inter", system-ui, sans-serif';
    const vDetail = wrapLines(ctx, gift.voucher.detail || '', vW - 60)[0] || '';
    ctx.fillText(vDetail, W / 2, vY + 134);
  }

  // Signature + wax seal
  const sigY = cardY + cardH - 72;
  ctx.fillStyle = '#8f2234';
  ctx.font = 'italic 600 34px "Lora", Georgia, serif';
  ctx.fillText(`From - ${config.senderName || 'Kienct.dev2001'}`, W / 2, sigY);

  // Bottom footer
  ctx.fillStyle = 'rgba(245, 224, 185, 0.72)';
  ctx.font = '400 24px "Inter", system-ui, sans-serif';
  ctx.fillText(config.siteTitle || 'Giáng Sinh An Lành', W / 2, H - 78);

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `hop-qua-noel-${gift.id || 'bi-mat'}.png`;
  link.href = dataUrl;
  link.click();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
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
