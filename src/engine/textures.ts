import * as THREE from 'three';

export interface ProceduralTexturePack {
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  buildingArtDeco: THREE.CanvasTexture;
  buildingModern: THREE.CanvasTexture;
  buildingHeritage: THREE.CanvasTexture;
  taxiPlate: THREE.CanvasTexture;
  taxiRoofSign: THREE.CanvasTexture;
  bestBusSide: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  zebraCross: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const aniso = Math.min(maxAnisotropy || 4, 8);

  // 1. Mumbai Asphalt Road Texture (dark weathered bitumen + yellow dashed centerline + white edge lines)
  const [roadCanvas, rCtx] = makeCanvas(512, 512);
  rCtx.fillStyle = '#24272d';
  rCtx.fillRect(0, 0, 512, 512);
  // Subtle aggregate grain
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 30 + Math.floor(Math.random() * 24);
    rCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    rCtx.fillRect(x, y, 2, 2);
  }
  // Edge lines
  rCtx.fillStyle = '#d4d8df';
  rCtx.fillRect(14, 0, 8, 512);
  rCtx.fillRect(490, 0, 8, 512);
  // Center dashed yellow line
  rCtx.fillStyle = '#eab308';
  for (let y = 16; y < 512; y += 96) {
    rCtx.fillRect(251, y, 10, 54);
  }
  const asphalt = finalizeTexture(roadCanvas, aniso, 1, 1);

  // 2. Mumbai Concrete / Paver Sidewalk
  const [swCanvas, swCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#6c7078';
  swCtx.fillRect(0, 0, 256, 256);
  swCtx.strokeStyle = '#53575f';
  swCtx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    swCtx.beginPath();
    swCtx.moveTo(i, 0);
    swCtx.lineTo(i, 256);
    swCtx.stroke();
    swCtx.beginPath();
    swCtx.moveTo(0, i);
    swCtx.lineTo(256, i);
    swCtx.stroke();
  }
  const sidewalk = finalizeTexture(swCanvas, aniso, 4, 4);

  // 3. Art Deco Building Facade (Marine Drive cream/ochre with balconies & lit windows)
  const [adCanvas, adCtx] = makeCanvas(256, 512);
  adCtx.fillStyle = '#c8bca6';
  adCtx.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 10; row++) {
    const y = 20 + row * 48;
    // Balcony band
    adCtx.fillStyle = '#a89c86';
    adCtx.fillRect(8, y + 32, 240, 8);
    for (let col = 0; col < 5; col++) {
      const x = 18 + col * 46;
      const lit = (row * 7 + col * 3) % 5 === 0;
      adCtx.fillStyle = lit ? '#fde68a' : '#26303d';
      adCtx.fillRect(x, y, 28, 28);
      adCtx.strokeStyle = '#ece4d4';
      adCtx.lineWidth = 2;
      adCtx.strokeRect(x, y, 28, 28);
    }
  }
  const buildingArtDeco = finalizeTexture(adCanvas, aniso, 1, 1);

  // 4. Modern Glass Tower Facade (Lower Parel / BKC / Nariman Point)
  const [modCanvas, modCtx] = makeCanvas(256, 512);
  modCtx.fillStyle = '#1b2838';
  modCtx.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    modCtx.fillStyle = '#0f172a';
    modCtx.fillRect(0, y, 256, 5);
    for (let col = 0; col < 8; col++) {
      const x = col * 32 + 3;
      const warm = (row + col * 5) % 6 === 0;
      modCtx.fillStyle = warm ? '#93c5fd' : '#2b4560';
      modCtx.fillRect(x, y + 6, 26, 24);
    }
  }
  const buildingModern = finalizeTexture(modCanvas, aniso, 1, 1);

  // 5. Heritage Sandstone / Colonial Fort Facade
  const [herCanvas, herCtx] = makeCanvas(256, 512);
  herCtx.fillStyle = '#a87d56';
  herCtx.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 8; row++) {
    const y = 24 + row * 60;
    herCtx.fillStyle = '#8b623f';
    herCtx.fillRect(0, y + 46, 256, 6);
    for (let col = 0; col < 4; col++) {
      const x = 20 + col * 58;
      herCtx.fillStyle = (row + col) % 4 === 0 ? '#fcd34d' : '#1f2937';
      herCtx.beginPath();
      herCtx.arc(x + 18, y + 16, 16, Math.PI, 0);
      herCtx.rect(x + 2, y + 16, 32, 26);
      herCtx.fill();
    }
  }
  const buildingHeritage = finalizeTexture(herCanvas, aniso, 1, 1);

  // 6. MH-01 Mumbai Taxi Plate
  const [plateCanvas, pCtx] = makeCanvas(256, 64);
  pCtx.fillStyle = '#facc15';
  pCtx.fillRect(0, 0, 256, 64);
  pCtx.strokeStyle = '#111827';
  pCtx.lineWidth = 4;
  pCtx.strokeRect(4, 4, 248, 56);
  pCtx.fillStyle = '#111827';
  pCtx.font = 'bold 34px monospace';
  pCtx.textAlign = 'center';
  pCtx.textBaseline = 'middle';
  pCtx.fillText('MH 01 TA 4829', 128, 34);
  const taxiPlate = finalizeTexture(plateCanvas, aniso, 1, 1);

  // 7. Taxi Roof Sign
  const [signCanvas, sCtx] = makeCanvas(256, 64);
  sCtx.fillStyle = '#fbbf24';
  sCtx.fillRect(0, 0, 256, 64);
  sCtx.strokeStyle = '#111827';
  sCtx.lineWidth = 5;
  sCtx.strokeRect(4, 4, 248, 56);
  sCtx.fillStyle = '#111827';
  sCtx.font = 'bold 36px sans-serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('TAXI  टैक्सी', 128, 34);
  const taxiRoofSign = finalizeTexture(signCanvas, aniso, 1, 1);

  // 8. BEST Red Bus Side Livery
  const [busCanvas, bCtx] = makeCanvas(512, 128);
  bCtx.fillStyle = '#c81e1e';
  bCtx.fillRect(0, 0, 512, 128);
  bCtx.fillStyle = '#f8fafc';
  bCtx.fillRect(0, 62, 512, 14);
  bCtx.fillStyle = '#1e293b';
  for (let i = 0; i < 6; i++) {
    bCtx.fillRect(40 + i * 74, 16, 58, 38);
  }
  bCtx.fillStyle = '#fde047';
  bCtx.font = 'bold 20px sans-serif';
  bCtx.fillText('BEST  MUMBAI  AC', 160, 106);
  const bestBusSide = finalizeTexture(busCanvas, aniso, 1, 1);

  // 9. Radial Contact Shadow
  const [csCanvas, csCtx] = makeCanvas(128, 128);
  const grad = csCtx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = grad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(csCanvas, aniso, 1, 1);

  // 10. Zebra Crossing
  const [zcCanvas, zcCtx] = makeCanvas(256, 128);
  zcCtx.clearRect(0, 0, 256, 128);
  zcCtx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  for (let x = 10; x < 256; x += 42) {
    zcCtx.fillRect(x, 10, 24, 108);
  }
  const zebraCross = finalizeTexture(zcCanvas, aniso, 1, 1);

  return {
    asphalt,
    sidewalk,
    buildingArtDeco,
    buildingModern,
    buildingHeritage,
    taxiPlate,
    taxiRoofSign,
    bestBusSide,
    contactShadow,
    zebraCross,
  };
}
