import * as THREE from 'three';
import {
  INTERIOR_OPTIONS,
  PAINT_OPTIONS,
  RIM_OPTIONS,
} from '../data/vehicles';
import { OwnedVehicleState, VehicleSpec } from '../types/game';
import { ProceduralTexturePack } from './textures';

export interface TaxiRig {
  root: THREE.Group;
  bodyGroup: THREE.Group; // Pitch/roll suspension target
  leftDoorPivot: THREE.Group; // Curb-side (+X) rear passenger door
  rightDoorPivot: THREE.Group; // Off-side (-X) rear passenger door
  wheels: THREE.Group[]; // [FL, FR, RL, RR]
  frontSteerPivots: THREE.Group[]; // [FL, FR]
  steeringWheel: THREE.Group;
  wipers: THREE.Mesh[];
  headlightMeshes: THREE.Mesh[];
  headlightBeams: THREE.SpotLight[];
  brakeLightMeshes: THREE.Mesh[];
  leftIndicatorMeshes: THREE.Mesh[];
  rightIndicatorMeshes: THREE.Mesh[];
  roofSignMesh: THREE.Mesh;
  cockpitAnchor: THREE.Object3D;
  meterTextCanvas: HTMLCanvasElement;
  meterTexture: THREE.CanvasTexture;
  updateMeter: (fareInr: number, occupied: boolean) => void;
}

export function buildTaxiRig(
  spec: VehicleSpec,
  ownedState: OwnedVehicleState | undefined,
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean,
): TaxiRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paint =
    PAINT_OPTIONS.find((p) => p.id === ownedState?.upgrades.paintId) || null;
  const rim =
    RIM_OPTIONS.find((r) => r.id === ownedState?.upgrades.rimId) || RIM_OPTIONS[0];
  const interior =
    INTERIOR_OPTIONS.find((i) => i.id === ownedState?.upgrades.interiorId) ||
    INTERIOR_OPTIONS[0];

  const primaryHex = paint ? paint.primary : spec.defaultPrimaryColor;
  const roofHex = paint ? paint.roof : spec.defaultRoofColor;

  const lowerPaintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(primaryHex),
    roughness: 0.28,
    metalness: 0.38,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });

  const roofPaintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(roofHex),
    roughness: 0.24,
    metalness: 0.22,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd4d8de,
    roughness: 0.18,
    metalness: 0.92,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x181a1f,
    roughness: 0.78,
    metalness: 0.12,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162433,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.88,
    metalness: 0.05,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rim.color),
    roughness: 0.22,
    metalness: rim.metalness,
  });

  const { length: L, width: W, height: H, wheelRadius: WR } = spec;
  const chassisBottom = WR * 0.72;
  const lowerH = H * 0.44;
  const cabinH = H * 0.40;

  // Contact Shadow directly beneath car
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.48, L * 1.24),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  // 1. Primary Lower Hull
  const lowerGeo = new THREE.BoxGeometry(W, lowerH, L * 0.96);
  const lowerMesh = new THREE.Mesh(lowerGeo, lowerPaintMat);
  lowerMesh.position.y = chassisBottom + lowerH / 2;
  lowerMesh.castShadow = !isSoftwareGl;
  lowerMesh.receiveShadow = true;
  bodyGroup.add(lowerMesh);

  // Hood slope / nose accent
  const isHatchOrMpv = spec.bodyStyle === 'hatch_taxi' || spec.bodyStyle === 'mpv' || spec.bodyStyle === 'suv';
  const cabinLen = isHatchOrMpv ? L * 0.64 : L * 0.48;
  const cabinZOffset = isHatchOrMpv ? -L * 0.08 : -L * 0.04;

  // 2. Cabin / Greenhouse (Yellow Kaali Peeli Roof)
  const cabinGeo = new THREE.BoxGeometry(W * 0.86, cabinH, cabinLen);
  const cabinMesh = new THREE.Mesh(cabinGeo, roofPaintMat);
  cabinMesh.position.set(0, chassisBottom + lowerH + cabinH / 2 - 0.02, cabinZOffset);
  cabinMesh.castShadow = !isSoftwareGl;
  bodyGroup.add(cabinMesh);

  // Yellow side taxi stripe on classic Kaali Peeli
  if (spec.id === 'premier_padmini' || spec.id === 'modern_kaali_peeli') {
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf5b800, roughness: 0.35 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 0.07, L * 0.94), stripeMat);
    stripe.position.y = chassisBottom + lowerH * 0.82;
    bodyGroup.add(stripe);
  }

  // Front Windshield & Rear Glass
  const windGeo = new THREE.PlaneGeometry(W * 0.80, cabinH * 0.82);
  const frontWind = new THREE.Mesh(windGeo, glassMat);
  frontWind.position.set(0, chassisBottom + lowerH + cabinH * 0.48, cabinZOffset + cabinLen / 2 + 0.015);
  frontWind.rotation.x = -0.18;
  bodyGroup.add(frontWind);

  const rearWind = new THREE.Mesh(windGeo, glassMat);
  rearWind.position.set(0, chassisBottom + lowerH + cabinH * 0.48, cabinZOffset - cabinLen / 2 - 0.015);
  rearWind.rotation.y = Math.PI;
  rearWind.rotation.x = -0.18;
  bodyGroup.add(rearWind);

  // Side windows (front fixed quarter + door windows move with rear passenger doors)
  const frontSideWinGeo = new THREE.PlaneGeometry(cabinLen * 0.34, cabinH * 0.64);
  const leftFrontWin = new THREE.Mesh(frontSideWinGeo, glassMat);
  leftFrontWin.position.set(
    W * 0.435,
    chassisBottom + lowerH + cabinH * 0.50,
    cabinZOffset + cabinLen * 0.25,
  );
  leftFrontWin.rotation.y = Math.PI / 2;
  bodyGroup.add(leftFrontWin);

  const rightFrontWin = new THREE.Mesh(frontSideWinGeo, glassMat);
  rightFrontWin.position.set(
    -W * 0.435,
    chassisBottom + lowerH + cabinH * 0.50,
    cabinZOffset + cabinLen * 0.25,
  );
  rightFrontWin.rotation.y = -Math.PI / 2;
  bodyGroup.add(rightFrontWin);

  // Articulated Rear Passenger Doors (Left +X and Right -X)
  const doorLen = cabinLen * 0.48;
  const doorHingeZ = cabinZOffset + cabinLen * 0.04;
  const isClassicKaali = spec.id === 'premier_padmini' || spec.id === 'modern_kaali_peeli';
  const doorStripeMat = isClassicKaali
    ? new THREE.MeshStandardMaterial({ color: 0xf5b800, roughness: 0.35 })
    : null;
  const doorCardMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(interior.dashColor),
    roughness: 0.8,
  });
  const doorVoidMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const createArticulatedDoor = (sideSign: 1 | -1): THREE.Group => {
    // Dark cabin doorway opening revealed when the door swings open
    const doorwayVoid = new THREE.Mesh(
      new THREE.PlaneGeometry(doorLen * 0.92, lowerH * 0.84),
      doorVoidMat,
    );
    doorwayVoid.position.set(
      sideSign * (W * 0.50 + 0.005),
      chassisBottom + lowerH * 0.48,
      doorHingeZ - doorLen * 0.5,
    );
    doorwayVoid.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    bodyGroup.add(doorwayVoid);

    const doorCabinVoid = new THREE.Mesh(
      new THREE.PlaneGeometry(doorLen * 0.84, cabinH * 0.72),
      doorVoidMat,
    );
    doorCabinVoid.position.set(
      sideSign * (W * 0.432),
      chassisBottom + lowerH + cabinH * 0.48,
      doorHingeZ - doorLen * 0.5,
    );
    doorCabinVoid.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    bodyGroup.add(doorCabinVoid);

    const pivot = new THREE.Group();
    pivot.position.set(sideSign * (W * 0.50 + 0.015), chassisBottom, doorHingeZ);

    // Outer painted door shell
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, lowerH * 0.88, doorLen),
      lowerPaintMat,
    );
    panel.position.set(sideSign * 0.02, lowerH * 0.48, -doorLen * 0.5);
    panel.castShadow = !isSoftwareGl;
    pivot.add(panel);

    // Inner upholstered door card visible when door swings open
    const innerCard = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, lowerH * 0.82, doorLen * 0.94),
      doorCardMat,
    );
    innerCard.position.set(0, lowerH * 0.48, -doorLen * 0.5);
    pivot.add(innerCard);

    if (doorStripeMat) {
      const doorStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.064, 0.07, doorLen * 0.98),
        doorStripeMat,
      );
      doorStripe.position.set(sideSign * 0.022, lowerH * 0.82, -doorLen * 0.5);
      pivot.add(doorStripe);
    }

    // Upper window frame + glass pane
    const frameX = -sideSign * (W * 0.06);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, doorLen), roofPaintMat);
    topRail.position.set(frameX, lowerH + cabinH * 0.82, -doorLen * 0.5);
    pivot.add(topRail);

    const bPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, cabinH * 0.84, 0.06),
      roofPaintMat,
    );
    bPillar.position.set(frameX, lowerH + cabinH * 0.42, -0.03);
    pivot.add(bPillar);

    const cPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, cabinH * 0.84, 0.07),
      roofPaintMat,
    );
    cPillar.position.set(frameX, lowerH + cabinH * 0.42, -doorLen + 0.035);
    pivot.add(cPillar);

    const doorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(doorLen * 0.84, cabinH * 0.66),
      glassMat,
    );
    doorGlass.position.set(frameX + sideSign * 0.005, lowerH + cabinH * 0.48, -doorLen * 0.5);
    doorGlass.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    pivot.add(doorGlass);

    // Exterior door handle
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.042, 0.16),
      spec.bodyStyle === 'vintage_sedan' ? chromeMat : trimMat,
    );
    handle.position.set(sideSign * 0.052, lowerH * 0.78, -doorLen * 0.8);
    pivot.add(handle);

    bodyGroup.add(pivot);
    return pivot;
  };

  const leftDoorPivot = createArticulatedDoor(1);
  const rightDoorPivot = createArticulatedDoor(-1);

  // 3. Bumpers & Front Grille (+Z is forward!)
  const bumperMat = spec.bodyStyle === 'vintage_sedan' ? chromeMat : trimMat;
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(W * 1.02, 0.14, 0.14), bumperMat);
  frontBumper.position.set(0, chassisBottom + 0.11, L * 0.50);
  bodyGroup.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(W * 1.02, 0.14, 0.14), bumperMat);
  rearBumper.position.set(0, chassisBottom + 0.11, -L * 0.50);
  bodyGroup.add(rearBumper);

  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.46, lowerH * 0.42, 0.06),
    spec.isElectric ? trimMat : chromeMat,
  );
  grille.position.set(0, chassisBottom + lowerH * 0.52, L * 0.485);
  bodyGroup.add(grille);

  // MH-01 Taxi Number Plates (Front & Rear)
  const plateMat = new THREE.MeshStandardMaterial({ map: textures.taxiPlate, roughness: 0.4 });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.11), plateMat);
  frontPlate.position.set(0, chassisBottom + 0.13, L * 0.575);
  bodyGroup.add(frontPlate);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.11), plateMat);
  rearPlate.position.set(0, chassisBottom + 0.18, -L * 0.575);
  rearPlate.rotation.y = Math.PI;
  bodyGroup.add(rearPlate);

  // 4. Illuminated Roof TAXI Sign
  const roofSignMat = new THREE.MeshStandardMaterial({
    map: textures.taxiRoofSign,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const roofSignMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.22), roofSignMat);
  roofSignMesh.position.set(0, chassisBottom + lowerH + cabinH + 0.06, cabinZOffset + 0.15);
  bodyGroup.add(roofSignMesh);

  // 5. Headlights, Brake Lights, Indicators
  const headlightMeshes: THREE.Mesh[] = [];
  const headlightBeams: THREE.SpotLight[] = [];
  const brakeLightMeshes: THREE.Mesh[] = [];
  const leftIndicatorMeshes: THREE.Mesh[] = [];
  const rightIndicatorMeshes: THREE.Mesh[] = [];

  const hlGeo =
    spec.bodyStyle === 'vintage_sedan'
      ? new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16)
      : new THREE.BoxGeometry(0.22, 0.12, 0.05);

  for (const side of [-1, 1]) {
    const hlMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    const hl = new THREE.Mesh(hlGeo, hlMat);
    if (spec.bodyStyle === 'vintage_sedan') hl.rotation.x = Math.PI / 2;
    hl.position.set(side * (W * 0.35), chassisBottom + lowerH * 0.56, L * 0.485);
    bodyGroup.add(hl);
    headlightMeshes.push(hl);

    // Real SpotLight beam (only 1 combined forward spotlight in performance mode, or 1 centered)
    if (side === 1) {
      const spot = new THREE.SpotLight(0xfff4d6, 0, 48, Math.PI / 4.2, 0.45, 1.4);
      spot.position.set(0, chassisBottom + lowerH * 0.65, L * 0.5);
      const target = new THREE.Object3D();
      target.position.set(0, 0.1, L * 0.5 + 18);
      bodyGroup.add(target);
      spot.target = target;
      bodyGroup.add(spot);
      headlightBeams.push(spot);
    }

    // Brake Lights
    const blMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xef4444,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    });
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.05), blMat);
    bl.position.set(side * (W * 0.35), chassisBottom + lowerH * 0.56, -L * 0.485);
    bodyGroup.add(bl);
    brakeLightMeshes.push(bl);

    // Front & Rear Turn Indicators
    for (const zSign of [1, -1]) {
      const indMat = new THREE.MeshStandardMaterial({
        color: 0xb45309,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.0,
        roughness: 0.3,
      });
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.05), indMat);
      ind.position.set(
        side * (W * 0.44),
        chassisBottom + lowerH * 0.44,
        zSign * (L * 0.485),
      );
      bodyGroup.add(ind);
      if (side > 0) leftIndicatorMeshes.push(ind);
      else rightIndicatorMeshes.push(ind);
    }
  }

  // 6. Windshield Wipers
  const wipers: THREE.Mesh[] = [];
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.6 });
  for (const wx of [-0.26, 0.22]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.38, 0.02), wiperMat);
    wiper.position.set(wx, chassisBottom + lowerH + 0.02, cabinZOffset + cabinLen / 2 + 0.03);
    wiper.geometry.translate(0, 0.18, 0);
    bodyGroup.add(wiper);
    wipers.push(wiper);
  }

  // 7. Interior Dashboard, Fare Meter & Working Steering Wheel (Right-hand drive in India!)
  const dashMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(interior.dashColor),
    roughness: 0.72,
  });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.76, 0.22, 0.32), dashMat);
  dash.position.set(0, chassisBottom + lowerH - 0.02, cabinZOffset + cabinLen * 0.36);
  bodyGroup.add(dash);

  // Seats
  const seatMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(interior.seatColor),
    roughness: 0.8,
  });
  const frontSeatL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.42), seatMat);
  frontSeatL.position.set(W * 0.21, chassisBottom + 0.35, cabinZOffset + 0.05);
  bodyGroup.add(frontSeatL);
  const frontSeatR = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.42), seatMat);
  frontSeatR.position.set(-W * 0.21, chassisBottom + 0.35, cabinZOffset + 0.05);
  bodyGroup.add(frontSeatR);

  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(W * 0.76, 0.46, 0.44), seatMat);
  rearBench.position.set(0, chassisBottom + 0.32, cabinZOffset - cabinLen * 0.26);
  bodyGroup.add(rearBench);

  // Working Steering Wheel on Right Side (India RHD = -X in +Z forward space)
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-W * 0.22, chassisBottom + lowerH + 0.06, cabinZOffset + cabinLen * 0.24);
  steeringWheel.rotation.x = -0.35;
  const swRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 24), trimMat);
  steeringWheel.add(swRing);
  const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.02), chromeMat);
  steeringWheel.add(swSpoke);
  const swVert = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.02), chromeMat);
  swVert.position.y = -0.07;
  steeringWheel.add(swVert);
  bodyGroup.add(steeringWheel);

  // Mumbai Digital Taxi Fare Meter on Dash
  const meterTextCanvas = document.createElement('canvas');
  meterTextCanvas.width = 128;
  meterTextCanvas.height = 64;
  const meterTexture = new THREE.CanvasTexture(meterTextCanvas);
  meterTexture.colorSpace = THREE.SRGBColorSpace;
  const meterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.09, 0.06),
    new THREE.MeshBasicMaterial({ map: meterTexture }),
  );
  meterMesh.position.set(0.04, chassisBottom + lowerH + 0.12, cabinZOffset + cabinLen * 0.30);
  meterMesh.rotation.y = Math.PI; // face driver
  bodyGroup.add(meterMesh);

  const updateMeter = (fareInr: number, occupied: boolean) => {
    const ctx = meterTextCanvas.getContext('2d')!;
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 124, 60);
    ctx.fillStyle = occupied ? '#ef4444' : '#22c55e';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(occupied ? 'HIRED' : 'FOR HIRE', 10, 18);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`₹${Math.round(fareInr)}`, 10, 48);
    meterTexture.needsUpdate = true;
  };
  updateMeter(28, false);

  // First-person cockpit camera anchor (RHD driver eye level)
  const cockpitAnchor = new THREE.Object3D();
  cockpitAnchor.position.set(-W * 0.22, chassisBottom + lowerH + cabinH * 0.56, cabinZOffset - 0.05);
  bodyGroup.add(cockpitAnchor);

  // 8. 4 Wheels with Steering Pivots
  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const wheelZFront = L * 0.31;
  const wheelZRear = -L * 0.31;
  const wheelX = W * 0.47;

  const tireGeo = new THREE.CylinderGeometry(WR, WR, 0.21, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(WR * 0.62, WR * 0.62, 0.22, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const positions: Array<[number, number, boolean]> = [
    [wheelX, wheelZFront, true],
    [-wheelX, wheelZFront, true],
    [wheelX, wheelZRear, false],
    [-wheelX, wheelZRear, false],
  ];

  for (const [wx, wz, isFront] of positions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, WR, wz);
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = !isSoftwareGl;
    const hub = new THREE.Mesh(rimGeo, rimMat);
    wheelGroup.add(tire, hub);
    pivot.add(wheelGroup);
    root.add(pivot);
    wheels.push(wheelGroup);
    if (isFront) frontSteerPivots.push(pivot);
  }

  return {
    root,
    bodyGroup,
    leftDoorPivot,
    rightDoorPivot,
    wheels,
    frontSteerPivots,
    steeringWheel,
    wipers,
    headlightMeshes,
    headlightBeams,
    brakeLightMeshes,
    leftIndicatorMeshes,
    rightIndicatorMeshes,
    roofSignMesh,
    cockpitAnchor,
    meterTextCanvas,
    meterTexture,
    updateMeter,
  };
}

export type TrafficVehicleKind =
  | 'kaali_peeli'
  | 'best_bus'
  | 'auto_rickshaw'
  | 'sedan'
  | 'bike'
  | 'truck'
  | 'police'
  | 'ambulance';

export function buildTrafficVehicleMesh(
  kind: TrafficVehicleKind,
  textures: ProceduralTexturePack,
): THREE.Group {
  const group = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.9 });

  if (kind === 'best_bus') {
    const bodyMat = new THREE.MeshStandardMaterial({ map: textures.bestBusSide, roughness: 0.45 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.7, 7.6), [
      bodyMat,
      bodyMat,
      roofMat,
      roofMat,
      roofMat,
      roofMat,
    ]);
    body.position.y = 1.75;
    group.add(body);
    const wind = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1 }),
    );
    wind.position.set(0, 2.25, 3.81);
    group.add(wind);
    const wGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12);
    wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [1.1, 2.3],
      [-1.1, 2.3],
      [1.1, -2.3],
      [-1.1, -2.3],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.45, wz);
      group.add(w);
    }
    return group;
  }

  if (kind === 'auto_rickshaw') {
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.45 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 2.25), blackMat);
    base.position.y = 0.55;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.22, 2.26), yellowMat);
    stripe.position.y = 0.72;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.82, 1.65), canopyMat);
    canopy.position.set(0, 1.25, -0.2);
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.45), yellowMat);
    fairing.position.set(0, 0.85, 0.95);
    group.add(base, stripe, canopy, fairing);

    const wGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10);
    wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [0, 0.92],
      [0.62, -0.78],
      [-0.62, -0.78],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.24, wz);
      group.add(w);
    }
    return group;
  }

  if (kind === 'bike') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 });
    const riderMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 1.65), frameMat);
    body.position.y = 0.55;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.34), riderMat);
    torso.position.set(0, 1.08, -0.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), helmetMat);
    head.position.set(0, 1.52, -0.02);
    group.add(body, torso, head);
    const wGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10);
    wGeo.rotateZ(Math.PI / 2);
    for (const wz of [0.65, -0.65]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(0, 0.26, wz);
      group.add(w);
    }
    return group;
  }

  if (kind === 'truck') {
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });
    const cargoMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 });
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.9, 1.85), cabMat);
    cab.position.set(0, 1.35, 2.2);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.25, 4.4), cargoMat);
    cargo.position.set(0, 1.58, -1.05);
    group.add(cab, cargo);
    const wGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.28, 10);
    wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [1.0, 2.2],
      [-1.0, 2.2],
      [1.0, -2.0],
      [-1.0, -2.0],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.45, wz);
      group.add(w);
    }
    return group;
  }

  // Kaali-Peeli AI Taxi / Sedan / Police / Ambulance
  const isTaxi = kind === 'kaali_peeli';
  const isPolice = kind === 'police';
  const isAmb = kind === 'ambulance';
  const palette = [0x334155, 0xe2e8f0, 0x1e3a8a, 0x7f1d1d, 0x475569, 0x065f46];
  const color = isTaxi
    ? 0x141518
    : isPolice || isAmb
      ? 0xf8fafc
      : palette[Math.floor(Math.random() * palette.length)];
  const carMat = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.35 });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.72, 4.15), carMat);
  lower.position.y = 0.64;
  const upperH = isAmb ? 1.05 : 0.58;
  const upperLen = isAmb ? 3.2 : 2.15;
  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, upperH, upperLen),
    new THREE.MeshStandardMaterial({
      color: isTaxi ? 0xf5b800 : isPolice ? 0x1d4ed8 : color,
      roughness: 0.32,
    }),
  );
  upper.position.set(0, 0.98 + upperH / 2, isAmb ? -0.35 : -0.15);
  group.add(lower, upper);

  if (isTaxi) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.08, 4.1),
      new THREE.MeshStandardMaterial({ color: 0xf5b800, roughness: 0.35 }),
    );
    stripe.position.y = 0.86;
    const roofSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.14, 0.2),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.85,
      }),
    );
    roofSign.position.set(0, 1.04 + upperH, 0.05);
    group.add(stripe, roofSign);
  } else if (isPolice || isAmb) {
    const beacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.14, 0.24),
      new THREE.MeshStandardMaterial({
        color: isPolice ? 0xef4444 : 0xdc2626,
        emissive: isPolice ? 0x3b82f6 : 0xef4444,
        emissiveIntensity: 1.5,
      }),
    );
    beacon.position.set(0, 1.04 + upperH, 0.1);
    group.add(beacon);
  }

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 10);
  wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [0.82, 1.25],
    [-0.82, 1.25],
    [0.82, -1.25],
    [-0.82, -1.25],
  ]) {
    const w = new THREE.Mesh(wGeo, tireMat);
    w.position.set(wx, 0.32, wz);
    group.add(w);
  }
  return group;
}

export interface PassengerModel {
  root: THREE.Group;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  ring: THREE.Mesh;
}

export function buildPassengerModel(): PassengerModel {
  const root = new THREE.Group();
  const clothColors = [0x2563eb, 0xd97706, 0x059669, 0x9333ea, 0xe11d48];
  const shirtMat = new THREE.MeshStandardMaterial({
    color: clothColors[Math.floor(Math.random() * clothColors.length)],
    roughness: 0.75,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68652, roughness: 0.65 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.76, 0.16), pantsMat);
  leftLeg.geometry.translate(0, -0.38, 0);
  leftLeg.position.set(-0.11, 0.76, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.76, 0.16), pantsMat);
  rightLeg.geometry.translate(0, -0.38, 0);
  rightLeg.position.set(0.11, 0.76, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.64, 0.24), shirtMat);
  torso.position.set(0, 1.08, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), skinMat);
  head.position.set(0, 1.56, 0);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.13), shirtMat);
  leftArm.position.set(-0.30, 1.08, 0);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.13), shirtMat);
  rightArm.geometry.translate(0, -0.22, 0);
  rightArm.position.set(0.30, 1.32, 0);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.3, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;

  root.add(leftLeg, rightLeg, torso, head, leftArm, rightArm, ring);
  return { root, rightArm, leftLeg, rightLeg, ring };
}

export interface PedestrianModel {
  root: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
}

export function buildPedestrianMesh(): PedestrianModel {
  const root = new THREE.Group();
  const shirtPalette = [0xf8fafc, 0x3b82f6, 0xf59e0b, 0x10b981, 0xe11d48, 0x8b5cf6, 0xec4899];
  const pantsPalette = [0x1e293b, 0x334155, 0x475569, 0x292524];
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtPalette[Math.floor(Math.random() * shirtPalette.length)],
    roughness: 0.78,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsPalette[Math.floor(Math.random() * pantsPalette.length)],
    roughness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc2814d, roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.9 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), pantsMat);
  leftLeg.geometry.translate(0, -0.36, 0);
  leftLeg.position.set(-0.1, 0.72, 0);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), pantsMat);
  rightLeg.geometry.translate(0, -0.36, 0);
  rightLeg.position.set(0.1, 0.72, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.22), shirtMat);
  torso.position.set(0, 1.03, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), skinMat);
  head.position.set(0, 1.5, 0);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat,
  );
  hair.position.set(0, 1.51, -0.01);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.11), shirtMat);
  leftArm.geometry.translate(0, -0.22, 0);
  leftArm.position.set(-0.27, 1.28, 0);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.11), shirtMat);
  rightArm.geometry.translate(0, -0.22, 0);
  rightArm.position.set(0.27, 1.28, 0);

  root.add(leftLeg, rightLeg, torso, head, hair, leftArm, rightArm);
  return { root, leftArm, rightArm, leftLeg, rightLeg };
}
