import * as THREE from 'three';
import { MUMBAI_EDGES, MUMBAI_NODES, NODE_BY_ID } from '../data/mumbaiMap';
import { MumbaiNode } from '../types/game';
import { ProceduralTexturePack } from './textures';

export interface BuildingCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

export type SignalPhase = 'ns_green' | 'ns_amber' | 'ew_green' | 'ew_amber';

export interface TrafficSignalActor {
  nodeId: string;
  x: number;
  z: number;
  phase: SignalPhase;
  timer: number;
  nsRed: THREE.Mesh[];
  nsAmber: THREE.Mesh[];
  nsGreen: THREE.Mesh[];
  ewRed: THREE.Mesh[];
  ewAmber: THREE.Mesh[];
  ewGreen: THREE.Mesh[];
}

export interface FuelZone {
  nodeId: string;
  x: number;
  z: number;
  radius: number;
}

export interface BuiltMumbaiWorld {
  worldGroup: THREE.Group;
  seaMesh: THREE.Mesh;
  roadMaterial: THREE.MeshStandardMaterial;
  streetLampBulbMat: THREE.MeshStandardMaterial;
  buildingColliders: BuildingCollider[];
  trafficSignals: TrafficSignalActor[];
  fuelZones: FuelZone[];
  dispose: () => void;
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.0001) return wx * wx + wz * wz;
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  const cx = ax + t * vx;
  const cz = az + t * vz;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

function isNearAnyRoadOrNode(x: number, z: number, minClearance: number): boolean {
  for (const n of MUMBAI_NODES) {
    const d = Math.hypot(x - n.x, z - n.z);
    if (d < minClearance + 16) return true;
  }
  for (const e of MUMBAI_EDGES) {
    const a = NODE_BY_ID[e.from];
    const b = NODE_BY_ID[e.to];
    if (!a || !b) continue;
    const req = e.width * 0.5 + minClearance;
    if (pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z) < req * req) {
      return true;
    }
  }
  return false;
}

function isOnMumbaiLand(x: number, z: number): boolean {
  // South Mumbai peninsula
  if (z >= 100 && z <= 700 && x >= -195 && x <= 145) return true;
  // Central Mumbai
  if (z >= -170 && z < 100 && x >= -215 && x <= 235) return true;
  // Western & Eastern Suburbs
  if (z >= -940 && z < -170 && x >= -255 && x <= 370) return true;
  return false;
}

function buildLandmarkMesh(node: MumbaiNode, textures: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  g.position.set(node.x, 0, node.z);

  const type = node.landmarkType;
  if (type === 'gateway') {
    const basaltMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.78 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x8d6e42, roughness: 0.7 });
    // Central arch piers
    const pierL = new THREE.Mesh(new THREE.BoxGeometry(5, 16, 6), basaltMat);
    pierL.position.set(-7, 8, 22);
    const pierR = new THREE.Mesh(new THREE.BoxGeometry(5, 16, 6), basaltMat);
    pierR.position.set(7, 8, 22);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 6.5), basaltMat);
    lintel.position.set(0, 17, 22);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat,
    );
    dome.position.set(0, 20, 22);
    const turretL = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 21, 10), basaltMat);
    turretL.position.set(-10.5, 10.5, 22);
    const turretR = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 21, 10), basaltMat);
    turretR.position.set(10.5, 10.5, 22);
    g.add(pierL, pierR, lintel, dome, turretL, turretR);
  } else if (type === 'csmt') {
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.buildingHeritage,
      color: 0xd99b66,
      roughness: 0.72,
    });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x9b5a3c, roughness: 0.65 });
    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(36, 18, 18), stoneMat);
    mainHall.position.set(28, 9, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), domeMat);
    dome.position.set(28, 21, 0);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 14, 8), domeMat);
    spire.position.set(28, 30, 0);
    g.add(mainHall, dome, spire);
  } else if (type === 'sea_link') {
    // Bandra-Worli Sea Link Diamond Cable-Stayed Pylon
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.25 });
    const cableMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (const zOff of [-22, 22]) {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 48, 3.2), pylonMat);
      legL.position.set(-11, 22, zOff);
      legL.rotation.z = -0.18;
      const legR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 48, 3.2), pylonMat);
      legR.position.set(11, 22, zOff);
      legR.rotation.z = 0.18;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 3.4), pylonMat);
      cross.position.set(0, 34, zOff);
      g.add(legL, legR, cross);

      // Stay cables fanning down to bridge deck
      for (const dz of [-28, -18, -10, 10, 18, 28]) {
        const pts = [new THREE.Vector3(0, 42, zOff), new THREE.Vector3(0, 1.2, zOff + dz)];
        const cGeo = new THREE.BufferGeometry().setFromPoints(pts);
        g.add(new THREE.Line(cGeo, cableMat));
      }
    }
  } else if (type === 'haji_ali') {
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(20, 22, 1.4, 24),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 }),
    );
    island.position.set(-18, -0.1, 0);
    const shrine = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 14), marbleMat);
    shrine.position.set(-18, 4.5, 0);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      marbleMat,
    );
    dome.position.set(-18, 9, 0);
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 18, 10), marbleMat);
    minaret.position.set(-24, 9, -5);
    g.add(island, shrine, dome, minaret);
  } else if (type === 'siddhivinayak') {
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
    const hall = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 18), creamMat);
    hall.position.set(-22, 5, 0);
    const shikhara = new THREE.Mesh(new THREE.ConeGeometry(6.5, 14, 8), goldMat);
    shikhara.position.set(-22, 17, 0);
    g.add(hall, shikhara);
  } else if (type === 'airport') {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.6 });
    const terminal = new THREE.Mesh(new THREE.BoxGeometry(46, 12, 20), glassMat);
    terminal.position.set(32, 6, 0);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(52, 2.2, 26), steelMat);
    canopy.position.set(32, 13, 0);
    const atcShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 38, 12), steelMat);
    atcShaft.position.set(32, 19, -22);
    const atcPod = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 4.0, 5, 12), glassMat);
    atcPod.position.set(32, 39, -22);
    g.add(terminal, canopy, atcShaft, atcPod);
  } else if (type === 'film_city') {
    const archMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.75 });
    const stage = new THREE.Mesh(
      new THREE.BoxGeometry(28, 12, 20),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }),
    );
    stage.position.set(24, 6, 0);
    const gatePillarL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11, 2.2), archMat);
    gatePillarL.position.set(14, 5.5, 14);
    const gatePillarR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11, 2.2), archMat);
    gatePillarR.position.set(30, 5.5, 14);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(20, 3, 2.4), goldMat);
    banner.position.set(22, 11, 14);
    g.add(stage, gatePillarL, gatePillarR, banner);
  } else if (type === 'juhu_beach') {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe6c78f, roughness: 0.92 });
    const beach = new THREE.Mesh(new THREE.PlaneGeometry(55, 120), sandMat);
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(-38, -0.08, 0);
    g.add(beach);
  } else if (type === 'marine_drive' || type === 'worli_sea_face') {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 });
    const seawall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 95), wallMat);
    seawall.position.set(-16, 0.5, 0);
    g.add(seawall);
  }

  return g;
}

export function buildMumbaiWorld(
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean,
): BuiltMumbaiWorld {
  const worldGroup = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Arabian Sea Plane
  const seaGeo = new THREE.PlaneGeometry(2600, 2600, 1, 1);
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0b364d,
    roughness: 0.22,
    metalness: 0.55,
  });
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.set(0, -0.8, -100);
  seaMesh.receiveShadow = true;
  worldGroup.add(seaMesh);
  disposables.push(seaGeo, seaMat);

  // 2. Mumbai Peninsula Landmasses (South, Central, Suburbs)
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    color: 0x4b515b,
    roughness: 0.9,
  });
  disposables.push(groundMat);

  const landBlocks: Array<[number, number, number, number]> = [
    [-25, 400, 340, 600], // South Mumbai
    [10, -35, 450, 270], // Central Mumbai
    [55, -555, 630, 770], // Western + Eastern Suburbs
  ];
  for (const [lx, lz, lw, ld] of landBlocks) {
    const lg = new THREE.BoxGeometry(lw, 1.3, ld);
    const lm = new THREE.Mesh(lg, groundMat);
    lm.position.set(lx, -0.78, lz);
    lm.receiveShadow = true;
    worldGroup.add(lm);
    disposables.push(lg);
  }

  // Green Park patches (Oval Maidan, Shivaji Park, Aarey Forest)
  const parkMat = new THREE.MeshStandardMaterial({ color: 0x245937, roughness: 0.92 });
  disposables.push(parkMat);
  const parks: Array<[number, number, number, number]> = [
    [-35, 480, 52, 70], // Oval Maidan
    [-85, -110, 48, 52], // Shivaji Park
    [70, -675, 130, 140], // Aarey / National Park greenery
  ];
  for (const [px, pz, pw, pd] of parks) {
    const pg = new THREE.PlaneGeometry(pw, pd);
    const pm = new THREE.Mesh(pg, parkMat);
    pm.rotation.x = -Math.PI / 2;
    pm.position.set(px, -0.05, pz);
    pm.receiveShadow = true;
    worldGroup.add(pm);
    disposables.push(pg);
  }

  // 3. Connected Mumbai Roads & Intersections
  const roadMaterial = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.68,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const bridgeRailMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.45,
    metalness: 0.3,
  });
  disposables.push(roadMaterial, bridgeRailMat);

  for (const edge of MUMBAI_EDGES) {
    const a = NODE_BY_ID[edge.from];
    const b = NODE_BY_ID[edge.to];
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const roadTexClone = textures.asphalt.clone();
    roadTexClone.needsUpdate = true;
    roadTexClone.repeat.set(1, Math.max(1, Math.round(len / 24)));
    const segMat = roadMaterial.clone();
    segMat.map = roadTexClone;

    const roadGeo = new THREE.PlaneGeometry(edge.width, len);
    const roadMesh = new THREE.Mesh(roadGeo, segMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.rotation.z = angle;
    roadMesh.position.set((a.x + b.x) / 2, 0.03, (a.z + b.z) / 2);
    roadMesh.receiveShadow = true;
    worldGroup.add(roadMesh);
    disposables.push(roadGeo, segMat, roadTexClone);

    if (edge.isBridge) {
      const deckGeo = new THREE.BoxGeometry(edge.width + 1.4, 0.9, len);
      const deck = new THREE.Mesh(deckGeo, bridgeRailMat);
      deck.position.set((a.x + b.x) / 2, -0.45, (a.z + b.z) / 2);
      deck.rotation.y = angle;
      worldGroup.add(deck);
      disposables.push(deckGeo);

      // Guardrails
      for (const side of [-1, 1]) {
        const railGeo = new THREE.BoxGeometry(0.45, 0.9, len);
        const rail = new THREE.Mesh(railGeo, bridgeRailMat);
        const offX = Math.cos(angle) * side * (edge.width / 2 + 0.3);
        const offZ = -Math.sin(angle) * side * (edge.width / 2 + 0.3);
        rail.position.set((a.x + b.x) / 2 + offX, 0.45, (a.z + b.z) / 2 + offZ);
        rail.rotation.y = angle;
        worldGroup.add(rail);
        disposables.push(railGeo);
      }
    }
  }

  // Intersection Pads + Traffic Signals + Fuel Zones
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const padGeo = new THREE.CylinderGeometry(12.5, 12.5, 0.04, 16);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 });
  disposables.push(padMat, padGeo, poleMat);

  const trafficSignals: TrafficSignalActor[] = [];
  const fuelZones: FuelZone[] = [];

  for (const node of MUMBAI_NODES) {
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(node.x, 0.02, node.z);
    pad.receiveShadow = true;
    worldGroup.add(pad);

    if (node.isLandmark) {
      worldGroup.add(buildLandmarkMesh(node, textures));
    }

    if (node.hasTrafficSignal) {
      const boxMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.4 });
      const nsRed: THREE.Mesh[] = [];
      const nsAmber: THREE.Mesh[] = [];
      const nsGreen: THREE.Mesh[] = [];
      const ewRed: THREE.Mesh[] = [];
      const ewAmber: THREE.Mesh[] = [];
      const ewGreen: THREE.Mesh[] = [];

      const createBulb = (color: number, x: number, y: number, z: number) => {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 10, 10),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.05,
            roughness: 0.25,
          }),
        );
        m.position.set(x, y, z);
        worldGroup.add(m);
        return m;
      };

      // Place two opposite gantry poles at each signalized junction so drivers clearly see lights
      for (const sign of [1, -1]) {
        const px = node.x + sign * 11.2;
        const pz = node.z + sign * 11.2;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 7.2, 8), poleMat);
        pole.position.set(px, 3.6, pz);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 0.22), poleMat);
        arm.position.set(px - sign * 2.0, 6.8, pz);
        worldGroup.add(pole, arm);

        // North-South facing signal head
        const nsHead = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.3, 0.8), boxMat);
        nsHead.position.set(px - sign * 3.2, 6.4, pz);
        worldGroup.add(nsHead);
        nsRed.push(createBulb(0xef4444, px - sign * 3.2, 7.05, pz));
        nsAmber.push(createBulb(0xf59e0b, px - sign * 3.2, 6.4, pz));
        nsGreen.push(createBulb(0x22c55e, px - sign * 3.2, 5.75, pz));

        // East-West facing signal head
        const ewHead = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.3, 0.95), boxMat);
        ewHead.position.set(px - sign * 1.3, 6.4, pz - sign * 1.1);
        worldGroup.add(ewHead);
        ewRed.push(createBulb(0xef4444, px - sign * 1.3, 7.05, pz - sign * 1.1));
        ewAmber.push(createBulb(0xf59e0b, px - sign * 1.3, 6.4, pz - sign * 1.1));
        ewGreen.push(createBulb(0x22c55e, px - sign * 1.3, 5.75, pz - sign * 1.1));
      }

      const phases: SignalPhase[] = ['ns_green', 'ns_amber', 'ew_green', 'ew_amber'];
      trafficSignals.push({
        nodeId: node.id,
        x: node.x,
        z: node.z,
        phase: phases[Math.floor(Math.random() * 2) * 2],
        timer: Math.random() * 6,
        nsRed,
        nsAmber,
        nsGreen,
        ewRed,
        ewAmber,
        ewGreen,
      });
    }

    if (node.hasFuelStation) {
      const fx = node.x - 15;
      const fz = node.z + 6;
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(9, 0.8, 7),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 }),
      );
      canopy.position.set(fx, 4.4, fz);
      const pump = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 2.2, 1.0),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
      );
      pump.position.set(fx, 1.1, fz);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.2, 4.8, 24),
        new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(fx, 0.08, fz);
      worldGroup.add(canopy, pump, ring);
      fuelZones.push({ nodeId: node.id, x: fx, z: fz, radius: 7.5 });
    }
  }

  // 4. Instanced City Buildings (3 architectural styles)
  const buildingColliders: BuildingCollider[] = [];
  const artDecoTransforms: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];
  const modernTransforms: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];
  const heritageTransforms: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];

  // Deterministic pseudo-random generator so city layout is consistent
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1100; i++) {
    const bx = -240 + rand() * 590;
    const bz = -920 + rand() * 1600;
    if (!isOnMumbaiLand(bx, bz)) continue;
    const w = 12 + rand() * 16;
    const d = 12 + rand() * 16;
    const radiusCheck = Math.max(w, d) * 0.65 + 4;
    if (isNearAnyRoadOrNode(bx, bz, radiusCheck)) continue;

    // Avoid overlapping existing buildings
    let overlap = false;
    for (const c of buildingColliders) {
      if (Math.abs(bx - c.x) < w * 0.5 + c.halfW + 3 && Math.abs(bz - c.z) < d * 0.5 + c.halfD + 3) {
        overlap = true;
        break;
      }
    }
    if (overlap) continue;

    const isModernZone = (bz < 140 && bz > -340 && bx > -80) || (bx < -110 && bz > 520);
    const isHeritageZone = bz > 400 && bx > -30;
    const h = isModernZone ? 26 + rand() * 58 : isHeritageZone ? 16 + rand() * 20 : 12 + rand() * 28;

    const item = { x: bx, z: bz, sx: w, sy: h, sz: d };
    if (isModernZone) modernTransforms.push(item);
    else if (isHeritageZone) heritageTransforms.push(item);
    else artDecoTransforms.push(item);

    buildingColliders.push({ x: bx, z: bz, halfW: w * 0.5, halfD: d * 0.5 });
    if (buildingColliders.length >= 440) break;
  }

  const createBuildingInstanced = (
    items: typeof artDecoTransforms,
    tex: THREE.Texture,
    tint: number,
  ) => {
    if (items.length === 0) return;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      color: tint,
      roughness: 0.72,
      metalness: tint === 0xdbeafe ? 0.35 : 0.08,
    });
    const inst = new THREE.InstancedMesh(geo, mat, items.length);
    inst.castShadow = !isSoftwareGl;
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    items.forEach((it, idx) => {
      dummy.position.set(it.x, it.sy / 2 - 0.1, it.z);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      const shade = 0.85 + rand() * 0.25;
      col.setRGB(shade, shade, shade);
      inst.setColorAt(idx, col);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    worldGroup.add(inst);
    disposables.push(geo, mat);
  };

  createBuildingInstanced(artDecoTransforms, textures.buildingArtDeco, 0xf8f3e8);
  createBuildingInstanced(modernTransforms, textures.buildingModern, 0xdbeafe);
  createBuildingInstanced(heritageTransforms, textures.buildingHeritage, 0xeed9c4);

  // 5. Instanced Palm Trees & Marine Drive Streetlamps
  const palmPositions: Array<{ x: number; z: number; scale: number }> = [];
  for (let i = 0; i < 240; i++) {
    const px = -245 + rand() * 580;
    const pz = -910 + rand() * 1580;
    if (!isOnMumbaiLand(px, pz)) continue;
    if (isNearAnyRoadOrNode(px, pz, 5)) continue;
    let hitBuilding = false;
    for (const c of buildingColliders) {
      if (Math.abs(px - c.x) < c.halfW + 3 && Math.abs(pz - c.z) < c.halfD + 3) {
        hitBuilding = true;
        break;
      }
    }
    if (hitBuilding) continue;
    palmPositions.push({ x: px, z: pz, scale: 0.8 + rand() * 0.45 });
    if (palmPositions.length >= 160) break;
  }

  if (palmPositions.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 7.5, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.9 });
    const crownGeo = new THREE.ConeGeometry(2.6, 2.2, 6);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2d6a3e, roughness: 0.8 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, palmPositions.length);
    const dummy = new THREE.Object3D();
    palmPositions.forEach((p, idx) => {
      dummy.position.set(p.x, 3.7 * p.scale, p.z);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 7.8 * p.scale, p.z);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      crowns.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    worldGroup.add(trunks, crowns);
    disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);
  }

  // Streetlamps along major roads (Instanced poles + glowing bulbs)
  const lampPositions: Array<{ x: number; z: number }> = [];
  for (const edge of MUMBAI_EDGES) {
    const a = NODE_BY_ID[edge.from];
    const b = NODE_BY_ID[edge.to];
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const nx = -dz / len;
    const nz = dx / len;
    const count = Math.max(1, Math.floor(len / 48));
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const lx = a.x + dx * t + nx * (edge.width * 0.5 + 1.1);
      const lz = a.z + dz * t + nz * (edge.width * 0.5 + 1.1);
      lampPositions.push({ x: lx, z: lz });
    }
  }

  const streetLampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  if (lampPositions.length > 0) {
    const lPoleGeo = new THREE.CylinderGeometry(0.11, 0.15, 6.2, 6);
    const lPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 });
    const lBulbGeo = new THREE.BoxGeometry(0.65, 0.22, 0.35);

    const poles = new THREE.InstancedMesh(lPoleGeo, lPoleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(lBulbGeo, streetLampBulbMat, lampPositions.length);
    const dummy = new THREE.Object3D();
    lampPositions.forEach((lp, idx) => {
      dummy.position.set(lp.x, 3.1, lp.z);
      dummy.updateMatrix();
      poles.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(lp.x, 6.2, lp.z);
      dummy.updateMatrix();
      bulbs.setMatrixAt(idx, dummy.matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    worldGroup.add(poles, bulbs);
    disposables.push(lPoleGeo, lPoleMat, lBulbGeo, streetLampBulbMat);
  }

  return {
    worldGroup,
    seaMesh,
    roadMaterial,
    streetLampBulbMat,
    buildingColliders,
    trafficSignals,
    fuelZones,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
