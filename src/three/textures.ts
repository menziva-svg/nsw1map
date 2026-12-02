import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createThaiFlagTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 340);
  const h = canvas.height;
  // Standard Thai flag proportions 1:1:2:1:1 (total 6 bands)
  const band = h / 6;
  ctx.fillStyle = '#A51931'; // Red
  ctx.fillRect(0, 0, 512, band);
  ctx.fillStyle = '#F4F5F8'; // White
  ctx.fillRect(0, band, 512, band);
  ctx.fillStyle = '#2D2A4A'; // Navy Blue (double height)
  ctx.fillRect(0, band * 2, 512, band * 2);
  ctx.fillStyle = '#F4F5F8'; // White
  ctx.fillRect(0, band * 4, 512, band);
  ctx.fillStyle = '#A51931'; // Red
  ctx.fillRect(0, band * 5, 512, band);

  // Subtle fabric weave sheen
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createOfficeSignTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 300);

  // Deep royal navy backdrop with subtle gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, '#1E3A8A');
  grad.addColorStop(1, '#172554');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 300);

  // Gold double border
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 272);
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, 972, 248);

  // Crest emblem circle on left
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(115, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E3A8A';
  ctx.beginPath();
  ctx.arc(115, 150, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 30px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('สพฐ.', 115, 150);

  // Office Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px "Prompt", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('สำนักงานเขตพื้นที่การศึกษาประถมศึกษา', 195, 118);

  ctx.fillStyle = '#FDE047';
  ctx.font = '700 52px "Prompt", sans-serif';
  ctx.fillText('นครสวรรค์ เขต 1', 195, 188);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createGateBannerTexture(title: string, bgColor: string, maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 42px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createGroundLabelTexture(
  text: string,
  textColor: string,
  bgColor: string | null,
  maxAniso: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 140);
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 140);
  } else {
    ctx.clearRect(0, 0, 512, 140);
  }
  ctx.fillStyle = textColor;
  ctx.font = '700 50px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
