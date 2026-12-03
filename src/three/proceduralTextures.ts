import * as THREE from 'three';

export function createMarbleFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  // Warm Carrara gallery marble base
  ctx.fillStyle = '#f3efe8';
  ctx.fillRect(0, 0, size, size);

  // Subtle organic veining
  for (let i = 0; i < 28; i++) {
    ctx.beginPath();
    let x = ((i * 73) % size);
    let y = ((i * 137) % size);
    ctx.moveTo(x, y);
    for (let step = 0; step < 8; step++) {
      x += Math.sin(i * 1.7 + step * 0.9) * 42 + 18;
      y += Math.cos(i * 1.3 + step * 1.1) * 34 + 22;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(182, 168, 148, 0.14)' : 'rgba(210, 200, 185, 0.18)';
    ctx.lineWidth = 1 + (i % 3) * 1.2;
    ctx.stroke();
  }

  // Subtle honed limestone tile joints (2x2 tiles per repeat)
  ctx.strokeStyle = 'rgba(175, 164, 148, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 36);
  map.anisotropy = maxAnisotropy;

  // Roughness map (glossy polished stone with matte grout seams)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#484848'; // ~0.28 roughness polished marble
  rCtx.fillRect(0, 0, size, size);
  rCtx.strokeStyle = '#c8c8c8'; // rougher tile grout
  rCtx.lineWidth = 4;
  rCtx.strokeRect(0, 0, size, size);
  rCtx.beginPath();
  rCtx.moveTo(size / 2, 0);
  rCtx.lineTo(size / 2, size);
  rCtx.moveTo(0, size / 2);
  rCtx.lineTo(size, size / 2);
  rCtx.stroke();

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 36);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

export function createPlasterWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#faf8f5';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = (i * 97) % size;
    const y = (i * 53) % size;
    const shade = 242 + (i % 12);
    ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSlattedOakTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3c2e24';
  ctx.fillRect(0, 0, size, size);

  const slatWidth = 16;
  for (let x = 0; x < size; x += slatWidth) {
    ctx.fillStyle = x % 32 === 0 ? '#a9825a' : '#9c754e';
    ctx.fillRect(x + 2, 0, slatWidth - 4, size);
    ctx.fillStyle = 'rgba(70, 44, 22, 0.25)';
    ctx.fillRect(x + 6, 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(28, 22, 18, 0.52)');
  grad.addColorStop(0.55, 'rgba(28, 22, 18, 0.2)');
  grad.addColorStop(1, 'rgba(28, 22, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWelcomeFriezeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#faf7f2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle champagne gold border
  ctx.strokeStyle = '#c5a46d';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  ctx.fillStyle = '#786c5e';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXHIBITION BY KAIS', canvas.width / 2, 82);

  ctx.fillStyle = '#1c1917';
  ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('A World Made for Hiba', canvas.width / 2, 168);

  ctx.fillStyle = '#8b5e3c';
  ctx.font = 'italic 500 34px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Welcome to Your World, Hiba \u2764\uFE0F', canvas.width / 2, 236);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFinalSurprisePlaqueTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 900;
  const ctx = canvas.getContext('2d')!;

  // Warm museum cream-parchment gradient
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#fcf8f0');
  grad.addColorStop(1, '#f4ebd9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Double gold frame inset
  ctx.strokeStyle = '#c49b57';
  ctx.lineWidth = 6;
  ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);
  ctx.strokeStyle = 'rgba(196, 155, 87, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

  ctx.textAlign = 'center';

  ctx.fillStyle = '#9a7138';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FOR YOUR SPECIAL DAY', canvas.width / 2, 130);

  ctx.fillStyle = '#1c1917';
  ctx.font = '700 78px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Happy Pre-Birthday, Hiba! \u2764\uFE0F', canvas.width / 2, 245);

  // Hairline ornament
  ctx.strokeStyle = '#c49b57';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2 - 140, 295);
  ctx.lineTo(canvas.width / 2 + 140, 295);
  ctx.stroke();

  ctx.fillStyle = '#3b332c';
  ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('I wanted to create a little world just for you.', canvas.width / 2, 395);
  ctx.fillText('Every memory here is special because it belongs to you.', canvas.width / 2, 475);

  ctx.fillStyle = '#7a5429';
  ctx.font = 'italic 600 48px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('With love,', canvas.width / 2, 625);

  ctx.fillStyle = '#1c1917';
  ctx.font = '700 62px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Kais', canvas.width / 2, 705);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createExhibitPlaqueTexture(
  title: string,
  subtitle: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#b99963';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#1c1917';
  ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, canvas.width / 2, 62, canvas.width - 36);

  ctx.fillStyle = '#786b5d';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 102, canvas.width - 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
