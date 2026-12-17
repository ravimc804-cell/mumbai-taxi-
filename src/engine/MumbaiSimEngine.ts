import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import {
  generateDynamicMission,
  getLevelFromXp,
  SIGNATURE_MISSIONS,
} from '../data/missions';
import {
  findNearestNode,
  findShortestPath,
  getNeighbors,
  MUMBAI_EDGES,
  MUMBAI_NODES,
  NODE_BY_ID,
} from '../data/mumbaiMap';
import { VEHICLE_BY_ID } from '../data/vehicles';
import {
  ActiveMissionState,
  CameraMode,
  GameMode,
  GameSettings,
  HudSnapshot,
  MissionDefinition,
  MissionSummary,
  OwnedVehicleState,
  RadioStationId,
  StreetHailPrompt,
  TimeOfDay,
  VehicleCategory,
  WeatherType,
} from '../types/game';
import { buildMumbaiWorld, BuiltMumbaiWorld } from './cityBuilder';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import {
  buildPassengerModel,
  buildPedestrianMesh,
  buildTaxiRig,
  buildTrafficVehicleMesh,
  PassengerModel,
  PedestrianModel,
  TaxiRig,
  TrafficVehicleKind,
} from './vehicleModels';

// Zero-GC module-scope math temporaries
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _skyColor = new THREE.Color();
const _fogColor = new THREE.Color();
const _sunColor = new THREE.Color();

interface TrafficAgent {
  mesh: THREE.Group;
  kind: TrafficVehicleKind;
  fromNodeId: string;
  toNodeId: string;
  progress: number; // 0..1 along edge
  edgeLen: number;
  speedMps: number;
  targetSpeedMps: number;
  laneOffset: number;
  x: number;
  z: number;
  heading: number;
  radius: number;
}

interface PedestrianAgent {
  model: PedestrianModel;
  fromNodeId: string;
  toNodeId: string;
  progress: number;
  edgeLen: number;
  walkSpeedMps: number;
  sideOffset: number; // +1 or -1 footpath side
  walkPhase: number;
  x: number;
  z: number;
  dodgeTimer: number;
}

interface DoorTransitionState {
  mode: 'pickup' | 'dropoff' | 'street_hail';
  side: 'left' | 'right';
  elapsed: number;
  duration: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  hail?: StreetHailPrompt;
  closeSoundPlayed: boolean;
}

export interface TouchInputState {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1..1
  handbrake: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMissionComplete: (summary: MissionSummary, distanceDrivenKm: number, hadCollision: boolean) => void;
  onRefuel: (costInr: number, newFuelPct: number) => void;
  onTrafficFine: (amountInr: number) => void;
  onRepairCost?: (damageDelta: number) => void;
  onPauseRequest: () => void;
  onMapRequest: () => void;
}

export class MumbaiSimEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTexturePack;
  private world!: BuiltMumbaiWorld;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rainPoints!: THREE.Points;
  private rainPositions!: Float32Array;
  private routeLine!: THREE.Line;
  private dropRing!: THREE.Mesh;
  private passengerModel!: PassengerModel;
  private streetHailModel!: PassengerModel;

  private taxiRig: TaxiRig | null = null;
  private activeVehicleId: VehicleCategory = 'premier_padmini';
  private ownedState: OwnedVehicleState | undefined;

  private trafficAgents: TrafficAgent[] = [];
  private pedestrianAgents: PedestrianAgent[] = [];

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private hudEmitAccum = 0;
  private simTimeHours = 17.5; // Starts at golden hour Evening in Mumbai
  private weatherTimer = 0;
  private lightningAlpha = 0;

  // Game mode & state
  private gameMode: GameMode = 'menu';
  private paused = false;
  private settings!: GameSettings;
  private playerLevel = 1;
  private playerXp = 0;
  private completedSigIds: string[] = [];

  // Vehicle physics state (starts in left lane on Apollo Bunder Road near Gateway)
  private px = 31.2;
  private pz = 642.1;
  private heading = 1.79; // Facing toward Gateway of India / Fort
  private speedMps = 0;
  private steerAngle = 0;
  private wheelSpin = 0;
  private pitchAngle = 0;
  private rollAngle = 0;
  private cameraShake = 0;
  private hitstopTimer = 0;
  private headlightsOn = false;
  private wipersOn = false;
  private wiperPhase = 0;
  private leftIndicator = false;
  private rightIndicator = false;
  private indicatorTimer = 0;
  private cameraMode: CameraMode = 'chase';
  private currentWeather: WeatherType = 'Sunny';
  private currentTimeOfDay: TimeOfDay = 'Evening';
  private fuelPct = 100;
  private healthPct = 100;
  private nearFuelStation = false;
  private isWrongSide = false;
  private wrongSideTimer = 0;
  private wrongSideFinedThisStreak = false;
  private wrongSideHornCooldown = 0;
  private curbAlertCooldown = 0;
  private trafficAlert: string | null = null;
  private alertTimer = 0;
  private menuOrbitAngle = 0.6;

  // Mumbai FM Radio, Surge Zones & Roadside Street-Hail
  private radioStation: RadioStationId = 'off';
  private surgeNodeIds: string[] = [];
  private surgeTimer = 0;
  private activeStreetHail: StreetHailPrompt | null = null;
  private streetHailWaveTimer = 0;

  // Mission state
  private availableOffers: MissionDefinition[] = [];
  private activeMission: ActiveMissionState | null = null;
  private offerRefreshTimer = 0;
  private lastRouteNodeId = '';

  // Taxi door & passenger boarding/exiting animation state
  private doorTransition: DoorTransitionState | null = null;
  private leftDoorOpen = 0;
  private rightDoorOpen = 0;

  // Input state
  private keysDown = new Set<string>();
  private touchInput: TouchInputState = { throttle: 0, brake: 0, steer: 0, handbrake: false };

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    initialVehicleId: VehicleCategory,
    ownedState: OwnedVehicleState | undefined,
    playerLevel: number,
    playerXp: number,
    completedSigIds: string[],
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.activeVehicleId = initialVehicleId;
    this.ownedState = ownedState;
    this.fuelPct = ownedState?.fuel ?? 100;
    this.healthPct = ownedState?.health ?? 100;
    this.playerLevel = playerLevel;
    this.playerXp = playerXp;
    this.completedSigIds = [...completedSigIds];
    this.callbacks = callbacks;

    this.currentWeather = this.settings.forcedWeather;
    this.currentTimeOfDay = this.settings.forcedTime;
    this.simTimeHours = this.timeOfDayToHours(this.currentTimeOfDay);

    this.initScene();
    this.bindEvents();
    this.refreshMissionOffers();
    this.startLoop();
  }

  private timeOfDayToHours(tod: TimeOfDay): number {
    switch (tod) {
      case 'Morning':
        return 8.5;
      case 'Afternoon':
        return 13.5;
      case 'Evening':
        return 17.8;
      case 'Night':
        return 22.0;
    }
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initScene() {
    this.isSoftwareGl = this.detectSoftwareGl();
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setSize(width, height);
    this.applyGraphicsQuality();

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a2639);
    this.scene.fog = new THREE.FogExp2(0x1a2639, 0.0022);

    // Mandatory studio environment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.25, 950);

    // Lighting rig: warm key sun + cool sky/ground hemisphere
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x334155, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.45);
    this.sunLight.position.set(120, 160, 120);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const d = 95;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildMumbaiWorld(this.textures, this.isSoftwareGl);
    this.scene.add(this.world.worldGroup);

    // Spawn player taxi
    this.spawnTaxi(this.activeVehicleId, this.ownedState);

    // Spawn Passenger & Drop Markers + Roadside Street-Hailer + GPS Route Ribbon
    this.passengerModel = buildPassengerModel();
    this.passengerModel.root.visible = false;
    this.scene.add(this.passengerModel.root);

    this.streetHailModel = buildPassengerModel();
    (this.streetHailModel.ring.material as THREE.MeshBasicMaterial).color.setHex(0x06b6d4);
    this.streetHailModel.root.visible = false;
    this.scene.add(this.streetHailModel.root);

    this.dropRing = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 4.0, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
    );
    this.dropRing.rotation.x = -Math.PI / 2;
    this.dropRing.visible = false;
    this.scene.add(this.dropRing);

    const routeGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 0, 1),
    ]);
    this.routeLine = new THREE.Line(
      routeGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }),
    );
    this.routeLine.visible = false;
    this.scene.add(this.routeLine);

    // Rain Particle System
    const rainCount = 900;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 90;
      this.rainPositions[i * 3 + 1] = Math.random() * 35;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.28,
      transparent: true,
      opacity: 0.65,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Spawn Traffic AI & Sidewalk Public (Pedestrians) + Surge Zones
    this.initTraffic();
    this.initPedestrians();
    this.refreshSurgeZones();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private applyGraphicsQuality() {
    if (!this.renderer) return;
    const q = this.settings.graphics;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const maxDpr = q === 'Ultra' ? 2 : q === 'High' ? 1.5 : q === 'Medium' ? 1.2 : 0.9;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = q === 'High' || q === 'Ultra';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.camera) {
      this.camera.far = q === 'Low' ? 450 : q === 'Medium' ? 650 : 950;
      this.camera.updateProjectionMatrix();
    }
  }

  public spawnTaxi(vehicleId: VehicleCategory, ownedState: OwnedVehicleState | undefined) {
    if (this.taxiRig) {
      this.scene.remove(this.taxiRig.root);
    }
    this.activeVehicleId = vehicleId;
    this.ownedState = ownedState;
    if (ownedState) {
      this.fuelPct = ownedState.fuel;
      this.healthPct = ownedState.health;
    }
    const spec = VEHICLE_BY_ID[vehicleId] || VEHICLE_BY_ID.premier_padmini;
    this.taxiRig = buildTaxiRig(spec, ownedState, this.textures, this.isSoftwareGl);
    this.taxiRig.root.position.set(this.px, 0, this.pz);
    this.taxiRig.root.rotation.y = this.heading;
    this.leftDoorOpen = 0;
    this.rightDoorOpen = 0;
    this.doorTransition = null;
    this.scene.add(this.taxiRig.root);
  }

  private initTraffic() {
    const kinds: TrafficVehicleKind[] = [
      'kaali_peeli',
      'kaali_peeli',
      'auto_rickshaw',
      'auto_rickshaw',
      'sedan',
      'kaali_peeli',
      'bike',
      'best_bus',
      'truck',
      'police',
      'ambulance',
    ];
    const targetCount = this.settings.graphics === 'Low' ? 20 : this.settings.graphics === 'Medium' ? 30 : 42;

    for (let i = 0; i < targetCount; i++) {
      const edge = MUMBAI_EDGES[i % MUMBAI_EDGES.length];
      const a = NODE_BY_ID[edge.from];
      const b = NODE_BY_ID[edge.to];
      if (!a || !b) continue;
      const kind = kinds[i % kinds.length];
      const mesh = buildTrafficVehicleMesh(kind, this.textures);
      this.scene.add(mesh);

      const reverse = i % 2 === 1;
      const fromId = reverse ? edge.to : edge.from;
      const toId = reverse ? edge.from : edge.to;
      const edgeLen = Math.hypot(b.x - a.x, b.z - a.z);
      const baseSpd = kind === 'best_bus' || kind === 'truck' ? 9.0 : kind === 'auto_rickshaw' ? 10.2 : 13.0;

      this.trafficAgents.push({
        mesh,
        kind,
        fromNodeId: fromId,
        toNodeId: toId,
        progress: 0.15 + Math.random() * 0.7,
        edgeLen,
        speedMps: baseSpd,
        targetSpeedMps: baseSpd,
        laneOffset: Math.min(3.5, edge.width * 0.24),
        x: a.x,
        z: a.z,
        heading: 0,
        radius: kind === 'best_bus' || kind === 'truck' ? 3.2 : kind === 'bike' ? 1.1 : 2.1,
      });
    }
  }

  private initPedestrians() {
    const pedCount =
      this.settings.graphics === 'Low' ? 24 : this.settings.graphics === 'Medium' ? 36 : 48;

    for (let i = 0; i < pedCount; i++) {
      const edge = MUMBAI_EDGES[i % MUMBAI_EDGES.length];
      const a = NODE_BY_ID[edge.from];
      const b = NODE_BY_ID[edge.to];
      if (!a || !b) continue;

      const model = buildPedestrianMesh();
      this.scene.add(model.root);

      const reverse = i % 2 === 1;
      const fromId = reverse ? edge.to : edge.from;
      const toId = reverse ? edge.from : edge.to;
      const edgeLen = Math.hypot(b.x - a.x, b.z - a.z);
      const sideSign = i % 3 === 0 ? -1 : 1;

      this.pedestrianAgents.push({
        model,
        fromNodeId: fromId,
        toNodeId: toId,
        progress: 0.1 + Math.random() * 0.8,
        edgeLen,
        walkSpeedMps: 1.35 + Math.random() * 0.55,
        sideOffset: (edge.width * 0.5 + 1.8) * sideSign,
        walkPhase: Math.random() * Math.PI * 2,
        x: a.x,
        z: a.z,
        dodgeTimer: 0,
      });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onWindowBlur = () => {
    this.keysDown.clear();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.gameMode === 'menu') return;
    const code = e.code;
    this.keysDown.add(code);

    if (code === 'Escape') {
      this.callbacks.onPauseRequest();
      return;
    }
    if (this.paused) return;

    if (code === 'KeyM') {
      this.callbacks.onMapRequest();
    } else if (code === 'KeyC') {
      this.cycleCamera();
    } else if (code === 'KeyH') {
      this.honk();
    } else if (code === 'KeyR') {
      this.cycleRadioStation();
    } else if (code === 'KeyL') {
      this.toggleHeadlights();
    } else if (code === 'KeyV') {
      this.toggleWipers();
    } else if (code === 'KeyQ') {
      this.toggleLeftIndicator();
    } else if (code === 'KeyE') {
      this.toggleRightIndicator();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
  };

  // Public API for React UI
  public setGameMode(mode: GameMode) {
    this.gameMode = mode;
    if (mode !== 'menu') {
      soundEngine.init();
      this.paused = false;
      soundEngine.setRadioState(this.radioStation, true);
    } else {
      this.keysDown.clear();
      soundEngine.setRadioState(this.radioStation, false);
    }
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.keysDown.clear();
      soundEngine.setRadioState(this.radioStation, false);
    } else if (this.gameMode !== 'menu') {
      soundEngine.setRadioState(this.radioStation, true);
    }
  }

  public cycleRadioStation() {
    const order: RadioStationId[] = ['off', 'mirchi', 'marine', 'monsoon'];
    this.radioStation = order[(order.indexOf(this.radioStation) + 1) % order.length];
    soundEngine.setRadioState(this.radioStation, this.gameMode !== 'menu' && !this.paused);
    const labelMap: Record<RadioStationId, { en: string; hi: string }> = {
      off: { en: 'Mumbai FM Radio: OFF', hi: 'मुंबई एफएम रेडियो: बंद' },
      mirchi: { en: 'FM 93.5 Mirchi Beats (+Comfort)', hi: 'FM 93.5 मिर्ची बीट्स (+आराम)' },
      marine: { en: 'FM 98.3 Marine Chill (+Comfort)', hi: 'FM 98.3 मरीन चिल (+आराम)' },
      monsoon: { en: 'FM 104.8 Monsoon Lo-Fi (+Comfort)', hi: 'FM 104.8 मॉनसून लो-फाई (+आराम)' },
    };
    this.trafficAlert =
      this.settings.language === 'hi'
        ? labelMap[this.radioStation].hi
        : labelMap[this.radioStation].en;
    this.alertTimer = 2.4;
  }

  public updateSettings(newSettings: GameSettings) {
    this.settings = { ...newSettings };
    this.applyGraphicsQuality();
    if (!newSettings.dynamicWeather) {
      this.currentWeather = newSettings.forcedWeather;
    }
    if (!newSettings.dynamicDayNight) {
      this.currentTimeOfDay = newSettings.forcedTime;
      this.simTimeHours = this.timeOfDayToHours(newSettings.forcedTime);
    }
    soundEngine.configure(
      newSettings.audioEnabled,
      newSettings.masterVolume,
      newSettings.gpsVoiceEnabled,
      newSettings.language,
    );
  }

  public updateCareerProgress(level: number, xp: number, completedSigIds: string[], ownedState?: OwnedVehicleState) {
    this.playerLevel = level;
    this.playerXp = xp;
    this.completedSigIds = [...completedSigIds];
    if (ownedState) {
      this.ownedState = ownedState;
      this.fuelPct = ownedState.fuel;
      this.healthPct = ownedState.health;
    }
    this.refreshMissionOffers();
  }

  public setTouchInput(input: Partial<TouchInputState>) {
    this.touchInput = { ...this.touchInput, ...input };
  }

  public cycleCamera() {
    const order: CameraMode[] = ['chase', 'far', 'cockpit'];
    this.cameraMode = order[(order.indexOf(this.cameraMode) + 1) % order.length];
  }

  public toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
  }

  public toggleWipers() {
    this.wipersOn = !this.wipersOn;
  }

  public toggleLeftIndicator() {
    this.leftIndicator = !this.leftIndicator;
    if (this.leftIndicator) this.rightIndicator = false;
  }

  public toggleRightIndicator() {
    this.rightIndicator = !this.rightIndicator;
    if (this.rightIndicator) this.leftIndicator = false;
  }

  public honk() {
    soundEngine.playHorn();
    if (
      this.gameMode !== 'menu' &&
      !this.paused &&
      !this.activeMission &&
      !this.doorTransition &&
      this.activeStreetHail &&
      this.activeStreetHail.distanceM < 25
    ) {
      this.startDoorTransition('street_hail', this.activeStreetHail);
    }
  }

  public teleportToNode(nodeId: string) {
    const node = NODE_BY_ID[nodeId];
    if (!node) return;
    this.px = node.x;
    this.pz = node.z;
    this.speedMps = 0;
    const neighbors = getNeighbors(nodeId);
    if (neighbors.length > 0) {
      const nb = NODE_BY_ID[neighbors[0].to];
      if (nb) this.heading = Math.atan2(nb.x - node.x, nb.z - node.z);
    }
  }

  public refreshMissionOffers() {
    const spec = VEHICLE_BY_ID[this.activeVehicleId] || VEHICLE_BY_ID.premier_padmini;
    const nearest = findNearestNode(this.px, this.pz);

    const eligibleSig = SIGNATURE_MISSIONS.filter(
      (m) =>
        m.requiredLevel <= this.playerLevel &&
        m.minVehicleCapacity <= spec.passengerCapacity &&
        !this.completedSigIds.includes(m.id),
    );

    const offers: MissionDefinition[] = [];
    if (eligibleSig.length > 0) {
      offers.push(eligibleSig[0]);
    }
    while (offers.length < 3) {
      offers.push(
        generateDynamicMission(
          this.playerLevel,
          nearest.id,
          this.currentWeather,
          this.currentTimeOfDay,
          spec.passengerCapacity,
          offers.length,
        ),
      );
    }
    this.availableOffers = offers;
  }

  public acceptMission(mission: MissionDefinition) {
    const hasSurge =
      this.surgeNodeIds.includes(mission.pickupNodeId) ||
      this.surgeNodeIds.includes(mission.dropNodeId);
    const finalMission: MissionDefinition = hasSurge
      ? {
          ...mission,
          baseFare: Math.round(mission.baseFare * 1.5),
          title: `${mission.title} (1.5x Surge)`,
          titleHi: `${mission.titleHi} (1.5x सर्ज)`,
        }
      : mission;

    const nearest = findNearestNode(this.px, this.pz);
    const route = findShortestPath(nearest.id, finalMission.pickupNodeId);
    const pickupNode = NODE_BY_ID[finalMission.pickupNodeId];

    this.activeStreetHail = null;
    this.streetHailModel.root.visible = false;

    this.activeMission = {
      mission: finalMission,
      phase: 'to_pickup',
      elapsedSec: 0,
      distanceTotalM: Math.max(100, route.totalDistanceM),
      distanceRemainingM: Math.max(100, route.totalDistanceM),
      patience: 100,
      collisionsDuringRide: 0,
      meterFareInr: 28,
      currentRouteNodeIds: route.nodeIds,
      nextTurnInstruction: `Head to ${pickupNode?.name || 'Pickup'}`,
      nextTurnInstructionHi: `${pickupNode?.nameHi || 'पिकअप'} की ओर चलें`,
      etaSec: Math.round(route.totalDistanceM / 11),
    };
    this.lastRouteNodeId = nearest.id;
    this.updateMissionVisuals();
    soundEngine.speakGps(
      `New pickup at ${pickupNode?.name}. Follow the blue GPS route.`,
      `${pickupNode?.nameHi} पर नया यात्री है। जीपीएस रूट फॉलो करें।`,
    );
  }

  public cancelMission() {
    this.activeMission = null;
    this.doorTransition = null;
    this.passengerModel.root.visible = false;
    this.dropRing.visible = false;
    this.routeLine.visible = false;
    this.taxiRig?.updateMeter(28, false);
  }

  private updateMissionVisuals() {
    if (!this.activeMission) {
      this.passengerModel.root.visible = false;
      this.dropRing.visible = false;
      this.routeLine.visible = false;
      return;
    }

    const targetNodeId =
      this.activeMission.phase === 'to_pickup'
        ? this.activeMission.mission.pickupNodeId
        : this.activeMission.mission.dropNodeId;
    const targetNode = NODE_BY_ID[targetNodeId];
    if (!targetNode) return;

    // Position pickup/drop neatly on the left curb side of the approaching road
    let curbX = 4.2;
    let curbZ = 4.2;
    const route = this.activeMission.currentRouteNodeIds;
    const prevId = route.length >= 2 ? route[route.length - 2] : getNeighbors(targetNodeId)[0]?.to;
    const prevNode = prevId ? NODE_BY_ID[prevId] : null;
    if (prevNode) {
      const rdx = targetNode.x - prevNode.x;
      const rdz = targetNode.z - prevNode.z;
      const rlen = Math.max(1, Math.hypot(rdx, rdz));
      const leftX = rdz / rlen;
      const leftZ = -rdx / rlen;
      curbX = leftX * 5.2 - (rdx / rlen) * 8;
      curbZ = leftZ * 5.2 - (rdz / rlen) * 8;
    }

    if (this.activeMission.phase === 'to_pickup') {
      this.passengerModel.root.visible = true;
      this.passengerModel.root.position.set(targetNode.x + curbX, 0, targetNode.z + curbZ);
      this.dropRing.visible = false;
    } else {
      this.passengerModel.root.visible = false;
      this.dropRing.visible = true;
      this.dropRing.position.set(targetNode.x + curbX, 0.09, targetNode.z + curbZ);
    }

    // Update 3D GPS route line along road nodes
    const pts: THREE.Vector3[] = [new THREE.Vector3(this.px, 0.25, this.pz)];
    for (const nid of this.activeMission.currentRouteNodeIds) {
      const n = NODE_BY_ID[nid];
      if (n) pts.push(new THREE.Vector3(n.x, 0.25, n.z));
    }
    this.routeLine.geometry.dispose();
    this.routeLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    this.routeLine.visible = true;
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      this.updateSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (sync) gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (sync && state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number) {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.alertTimer > 0) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) this.trafficAlert = null;
    }

    // Menu idle camera orbit around Mumbai Kaali Peeli
    if (this.gameMode === 'menu') {
      this.menuOrbitAngle += dt * 0.16;
      const r = 7.4;
      this.camera.position.set(
        this.px + Math.sin(this.menuOrbitAngle) * r,
        2.5,
        this.pz + Math.cos(this.menuOrbitAngle) * r,
      );
      this.camera.lookAt(this.px, 1.0, this.pz);
      this.updateEnvironment(dt);
      this.updateTraffic(dt);
      this.updatePedestrians(dt);
      soundEngine.updateEngine(0, 0, false, false);
      soundEngine.updateWeather(this.currentWeather, false);
      return;
    }

    if (this.paused) {
      soundEngine.updateEngine(0, 0, false, false);
      return;
    }

    this.surgeTimer += dt;
    if (this.surgeTimer >= 90) {
      this.surgeTimer = 0;
      this.refreshSurgeZones();
    }

    this.updateEnvironment(dt);
    this.updatePlayerPhysics(dt);
    this.updateTraffic(dt);
    this.updatePedestrians(dt);
    this.updateDoorTransition(dt);
    this.updateStreetHail(dt);
    this.updateMissionLogic(dt);
    this.updateCamera(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private updateEnvironment(dt: number) {
    // Dynamic Day / Night
    if (this.settings.dynamicDayNight && this.gameMode !== 'menu') {
      this.simTimeHours = (this.simTimeHours + dt * 0.08) % 24;
      if (this.simTimeHours >= 6 && this.simTimeHours < 11.5) this.currentTimeOfDay = 'Morning';
      else if (this.simTimeHours >= 11.5 && this.simTimeHours < 16.5) this.currentTimeOfDay = 'Afternoon';
      else if (this.simTimeHours >= 16.5 && this.simTimeHours < 19.8) this.currentTimeOfDay = 'Evening';
      else this.currentTimeOfDay = 'Night';
    }

    // Dynamic Weather cycle
    if (this.settings.dynamicWeather && this.gameMode !== 'menu') {
      this.weatherTimer += dt;
      if (this.weatherTimer > 75) {
        this.weatherTimer = 0;
        const pool: WeatherType[] = ['Sunny', 'Cloudy', 'Light Rain', 'Heavy Monsoon', 'Thunderstorm'];
        this.currentWeather = pool[Math.floor(Math.random() * pool.length)];
      }
    }

    const isNight = this.currentTimeOfDay === 'Night';
    const isEvening = this.currentTimeOfDay === 'Evening';
    const isRain =
      this.currentWeather === 'Light Rain' ||
      this.currentWeather === 'Heavy Monsoon' ||
      this.currentWeather === 'Thunderstorm';

    // Auto-headlights at night, auto-wipers option in heavy rain
    if (isNight && !this.headlightsOn && this.gameMode !== 'menu') {
      this.headlightsOn = true;
    }

    // Sky, Fog, Sun colors
    if (isNight) {
      _skyColor.setHex(0x0b1220);
      _fogColor.setHex(0x0b1220);
      _sunColor.setHex(0x93c5fd);
      this.sunLight.intensity = 0.35;
      this.hemiLight.intensity = 0.45;
      this.world.streetLampBulbMat.emissiveIntensity = 1.6;
    } else if (isEvening) {
      _skyColor.setHex(isRain ? 0x3b4252 : 0xd97742);
      _fogColor.setHex(isRain ? 0x3b4252 : 0xb4532a);
      _sunColor.setHex(0xfdba74);
      this.sunLight.intensity = isRain ? 0.65 : 1.35;
      this.hemiLight.intensity = 0.65;
      this.world.streetLampBulbMat.emissiveIntensity = 0.85;
    } else {
      _skyColor.setHex(isRain ? 0x475569 : this.currentWeather === 'Cloudy' ? 0x94a3b8 : 0x7dd3fc);
      _fogColor.setHex(isRain ? 0x475569 : this.currentWeather === 'Cloudy' ? 0x94a3b8 : 0xbae6fd);
      _sunColor.setHex(0xfffbeb);
      this.sunLight.intensity = isRain ? 0.55 : 1.5;
      this.hemiLight.intensity = isRain ? 0.55 : 0.82;
      this.world.streetLampBulbMat.emissiveIntensity = 0.1;
    }

    // Lightning flash in thunderstorm
    if (this.currentWeather === 'Thunderstorm') {
      if (Math.random() < dt * 0.12) {
        this.lightningAlpha = 1.0;
        soundEngine.playThunder();
      }
      if (this.lightningAlpha > 0) {
        this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 3.5);
        this.hemiLight.intensity += this.lightningAlpha * 2.2;
      }
    }

    (this.scene.background as THREE.Color).lerp(_skyColor, Math.min(1, dt * 2.5));
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.lerp(_fogColor, Math.min(1, dt * 2.5));
    fog.density =
      this.currentWeather === 'Heavy Monsoon' || this.currentWeather === 'Thunderstorm'
        ? 0.0046
        : this.currentWeather === 'Light Rain'
          ? 0.0032
          : 0.0018;

    this.sunLight.color.lerp(_sunColor, Math.min(1, dt * 2.5));
    this.sunLight.position.set(this.px + 85, isNight ? 90 : 120, this.pz + 75);
    this.sunLight.target.position.set(this.px, 0, this.pz);

    // Wet road sheen during rain
    this.world.roadMaterial.roughness = isRain ? 0.22 : 0.7;

    // Rain Particles follow player
    this.rainPoints.visible = isRain;
    if (isRain) {
      this.rainPoints.position.set(this.px, 0, this.pz);
      const fallSpeed = this.currentWeather === 'Light Rain' ? 18 : 30;
      for (let i = 0; i < this.rainPositions.length / 3; i++) {
        this.rainPositions[i * 3 + 1] -= fallSpeed * dt;
        if (this.rainPositions[i * 3 + 1] < 0) {
          this.rainPositions[i * 3 + 1] = 32;
        }
      }
      (this.rainPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    soundEngine.updateWeather(this.currentWeather, this.gameMode !== 'menu' && !this.paused);

    // Traffic Signal cycling (Red / Amber / Green ON-OFF)
    const setBulb = (meshes: THREE.Mesh[], on: boolean) => {
      for (const m of meshes) {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 3.2 : 0.04;
      }
    };
    for (const sig of this.world.trafficSignals) {
      sig.timer += dt;
      if (sig.phase === 'ns_green' && sig.timer >= 8.5) {
        sig.phase = 'ns_amber';
        sig.timer = 0;
      } else if (sig.phase === 'ns_amber' && sig.timer >= 2.2) {
        sig.phase = 'ew_green';
        sig.timer = 0;
      } else if (sig.phase === 'ew_green' && sig.timer >= 8.5) {
        sig.phase = 'ew_amber';
        sig.timer = 0;
      } else if (sig.phase === 'ew_amber' && sig.timer >= 2.2) {
        sig.phase = 'ns_green';
        sig.timer = 0;
      }

      const nsIsGreen = sig.phase === 'ns_green';
      const nsIsAmber = sig.phase === 'ns_amber';
      const ewIsGreen = sig.phase === 'ew_green';
      const ewIsAmber = sig.phase === 'ew_amber';

      setBulb(sig.nsGreen, nsIsGreen);
      setBulb(sig.nsAmber, nsIsAmber);
      setBulb(sig.nsRed, !nsIsGreen && !nsIsAmber);

      setBulb(sig.ewGreen, ewIsGreen);
      setBulb(sig.ewAmber, ewIsAmber);
      setBulb(sig.ewRed, !ewIsGreen && !ewIsAmber);
    }
  }

  private updatePlayerPhysics(dt: number) {
    if (!this.taxiRig) return;
    const spec = VEHICLE_BY_ID[this.activeVehicleId] || VEHICLE_BY_ID.premier_padmini;
    const upg = this.ownedState?.upgrades;
    const engMult = 1 + ((upg?.engineLevel ?? 1) - 1) * 0.09;
    const tyreMult = 1 + ((upg?.tyresLevel ?? 1) - 1) * 0.08;
    const suspMult = 1 + ((upg?.suspensionLevel ?? 1) - 1) * 0.08;
    const tankMult = 1 + ((upg?.fuelTankLevel ?? 1) - 1) * 0.14;

    const maxForwardMps = (spec.topSpeedKmh / 3.6) * engMult;
    const maxReverseMps = 9.5;
    const accelRate = spec.acceleration * engMult;
    const brakeRate = spec.braking * tyreMult;

    // Input aggregation (Keyboard + Touch)
    let throttle = this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp') ? 1 : 0;
    let brake = this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown') ? 1 : 0;
    let steerInput =
      (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft') ? 1 : 0) -
      (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight') ? 1 : 0);
    const handbrake = this.keysDown.has('Space') || this.touchInput.handbrake;

    throttle = Math.max(throttle, this.touchInput.throttle);
    brake = Math.max(brake, this.touchInput.brake);
    if (Math.abs(this.touchInput.steer) > 0.05) {
      steerInput = -this.touchInput.steer;
    }

    // Hold taxi steady while passenger door is open for boarding/exiting
    if (this.doorTransition) {
      throttle = 0;
      brake = 1;
      steerInput = 0;
      this.speedMps = THREE.MathUtils.damp(this.speedMps, 0, 14, dt);
    }

    // Wet monsoon reduces grip slightly
    const isRain =
      this.currentWeather === 'Heavy Monsoon' || this.currentWeather === 'Thunderstorm';
    const gripFactor = (isRain ? 0.78 : 1.0) * tyreMult;

    // Out of fuel limp mode
    const effectiveThrottle = this.fuelPct <= 0.1 ? throttle * 0.25 : throttle;

    let accel = 0;
    if (effectiveThrottle > 0) {
      if (this.speedMps < -0.5) {
        accel = brakeRate * effectiveThrottle;
      } else {
        accel = accelRate * effectiveThrottle;
      }
    } else if (brake > 0) {
      if (this.speedMps > 0.5) {
        accel = -brakeRate * brake;
      } else {
        accel = -accelRate * 0.55 * brake;
      }
    }

    if (handbrake) {
      if (Math.abs(this.speedMps) > 0.4) {
        accel -= Math.sign(this.speedMps) * brakeRate * 1.25;
      } else {
        this.speedMps = 0;
      }
    }

    // Aerodynamic + rolling drag
    const drag = this.speedMps * (0.28 + Math.abs(this.speedMps) * 0.008);
    this.speedMps += (accel - drag) * dt;
    this.speedMps = THREE.MathUtils.clamp(this.speedMps, -maxReverseMps, maxForwardMps);

    if (throttle === 0 && brake === 0 && Math.abs(this.speedMps) < 0.15) {
      this.speedMps = 0;
    }

    // Steering response
    const targetSteer = steerInput * 0.52 * this.settings.steeringSensitivity;
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, targetSteer, 11, dt);

    const speedFactor = Math.min(1, Math.abs(this.speedMps) / 5.5);
    const turnRate =
      this.steerAngle *
      spec.handling *
      gripFactor *
      (handbrake ? 1.45 : 1.0) *
      speedFactor *
      (this.speedMps >= -0.1 ? 1 : -1) *
      3.1;
    this.heading += turnRate * dt;

    // Integrate position
    const nextX = this.px + Math.sin(this.heading) * this.speedMps * dt;
    const nextZ = this.pz + Math.cos(this.heading) * this.speedMps * dt;

    // Collision check against Mumbai buildings & peninsula bounds
    let collided = false;
    let resolvedX = nextX;
    let resolvedZ = nextZ;
    const carRadius = spec.width * 0.56;

    for (const b of this.world.buildingColliders) {
      if (
        Math.abs(resolvedX - b.x) < b.halfW + carRadius &&
        Math.abs(resolvedZ - b.z) < b.halfD + carRadius
      ) {
        collided = true;
        // Push back along axis of minimum penetration
        const penX = b.halfW + carRadius - Math.abs(resolvedX - b.x);
        const penZ = b.halfD + carRadius - Math.abs(resolvedZ - b.z);
        if (penX < penZ) {
          resolvedX += resolvedX > b.x ? penX : -penX;
        } else {
          resolvedZ += resolvedZ > b.z ? penZ : -penZ;
        }
      }
    }

    // Road-only + small roadside shoulder boundary ("only road pe chale, side me thora bas")
    if (this.curbAlertCooldown > 0) this.curbAlertCooldown -= dt;
    const roadClamp = this.constrainToRoadCorridor(resolvedX, resolvedZ);
    if (roadClamp.clamped) {
      resolvedX = roadClamp.x;
      resolvedZ = roadClamp.z;

      const travelDir = this.speedMps >= 0 ? 1 : -1;
      const travelX = Math.sin(this.heading) * travelDir;
      const travelZ = Math.cos(this.heading) * travelDir;
      const approachDot = travelX * roadClamp.nx + travelZ * roadClamp.nz;

      if (approachDot > 0.55 && Math.abs(this.speedMps) > 5.5) {
        this.speedMps *= 0.68;
        if (this.curbAlertCooldown <= 0) {
          this.curbAlertCooldown = 2.6;
          this.trafficAlert =
            this.settings.language === 'hi'
              ? 'केवल रोड और हल्के किनारे पर ही टैक्सी चलाएं!'
              : 'Stay on the road! Only small roadside shoulder allowed.';
          this.alertTimer = 2.2;
        }
      } else if (approachDot > 0.05) {
        // Gentle curb friction while sliding smoothly along the road shoulder
        this.speedMps *= 1 - Math.min(0.16, approachDot * 0.14);
      }
    }

    // Check collisions with AI traffic
    for (const ag of this.trafficAgents) {
      const dist = Math.hypot(resolvedX - ag.x, resolvedZ - ag.z);
      const minD = carRadius + ag.radius;
      if (dist < minD && dist > 0.01) {
        collided = true;
        const push = minD - dist;
        resolvedX += ((resolvedX - ag.x) / dist) * push;
        resolvedZ += ((resolvedZ - ag.z) / dist) * push;
        ag.speedMps = 0;
      }
    }

    if (collided && Math.abs(this.speedMps) > 3.2) {
      const impact = Math.min(1, Math.abs(this.speedMps) / 25);
      soundEngine.playCollision(impact);
      this.cameraShake = Math.min(0.45, 0.14 + impact * 0.3);
      this.hitstopTimer = 0.035;
      this.healthPct = Math.max(10, this.healthPct - impact * 6);
      this.speedMps *= -0.25;

      if (this.activeMission && this.activeMission.phase === 'to_drop') {
        this.activeMission.collisionsDuringRide += 1;
        this.activeMission.patience = Math.max(0, this.activeMission.patience - (8 + impact * 14));
        this.trafficAlert = 'Watch out! Passenger comfort dropped.';
        this.alertTimer = 2.5;
      }
    }

    const stepDistM = Math.hypot(resolvedX - this.px, resolvedZ - this.pz);
    this.px = resolvedX;
    this.pz = resolvedZ;

    // Wrong-Side Lane Detection & Enforcement (India Left-Hand Traffic)
    this.evaluateWrongSide(dt);

    // Fuel consumption & Fuel station refuel
    const distKm = stepDistM / 1000;
    this.fuelPct = Math.max(0, this.fuelPct - (distKm * spec.fuelBurnPerKm * 100) / (spec.fuelCapacityL * tankMult));

    this.nearFuelStation = false;
    for (const fz of this.world.fuelZones) {
      if (Math.hypot(this.px - fz.x, this.pz - fz.z) < fz.radius) {
        this.nearFuelStation = true;
        if (this.fuelPct < 98 && Math.abs(this.speedMps) < 2) {
          const needed = 100 - this.fuelPct;
          const cost = Math.round(needed * 18);
          this.fuelPct = 100;
          this.callbacks.onRefuel(cost, 100);
          this.trafficAlert = `Tank Full! Refueled (-₹${cost})`;
          this.alertTimer = 2.6;
        }
      }
    }

    // Animate Taxi Rig: Position, Suspension Pitch/Roll, Wheels, Steering Wheel, Lights, Wipers
    this.taxiRig.root.position.set(this.px, 0, this.pz);
    this.taxiRig.root.rotation.y = this.heading;

    const targetPitch = THREE.MathUtils.clamp(-accel * 0.008 / suspMult, -0.05, 0.05);
    const targetRoll = THREE.MathUtils.clamp(turnRate * 0.035 / suspMult, -0.07, 0.07);
    this.pitchAngle = THREE.MathUtils.damp(this.pitchAngle, targetPitch, 9, dt);
    this.rollAngle = THREE.MathUtils.damp(this.rollAngle, targetRoll, 9, dt);
    this.taxiRig.bodyGroup.rotation.x = this.pitchAngle;
    this.taxiRig.bodyGroup.rotation.z = this.rollAngle;

    this.wheelSpin += (this.speedMps / spec.wheelRadius) * dt;
    for (const w of this.taxiRig.wheels) {
      w.rotation.x = this.wheelSpin;
    }
    for (const piv of this.taxiRig.frontSteerPivots) {
      piv.rotation.y = this.steerAngle * 0.7;
    }
    this.taxiRig.steeringWheel.rotation.z = this.steerAngle * 2.4;

    // Headlights & Brake Lights
    for (const beam of this.taxiRig.headlightBeams) {
      beam.intensity = this.headlightsOn ? 3.8 : 0;
    }
    for (const hm of this.taxiRig.headlightMeshes) {
      (hm.material as THREE.MeshStandardMaterial).emissiveIntensity = this.headlightsOn ? 2.4 : 0.35;
    }
    const braking = brake > 0 || handbrake;
    for (const bm of this.taxiRig.brakeLightMeshes) {
      (bm.material as THREE.MeshStandardMaterial).emissiveIntensity = braking ? 2.8 : 0.3;
    }

    // Indicators blink
    this.indicatorTimer += dt;
    const blinkOn = Math.floor(this.indicatorTimer * 2.8) % 2 === 0;
    for (const lm of this.taxiRig.leftIndicatorMeshes) {
      (lm.material as THREE.MeshStandardMaterial).emissiveIntensity = this.leftIndicator && blinkOn ? 2.5 : 0;
    }
    for (const rm of this.taxiRig.rightIndicatorMeshes) {
      (rm.material as THREE.MeshStandardMaterial).emissiveIntensity = this.rightIndicator && blinkOn ? 2.5 : 0;
    }

    // Roof Sign ("FOR HIRE" lit when free)
    (this.taxiRig.roofSignMesh.material as THREE.MeshStandardMaterial).emissiveIntensity =
      this.activeMission?.phase === 'to_drop' ? 0.15 : 0.95;

    // Windshield Wipers
    if (this.wipersOn || this.currentWeather === 'Heavy Monsoon' || this.currentWeather === 'Thunderstorm') {
      this.wiperPhase += dt * 4.5;
      const sweep = Math.sin(this.wiperPhase) * 0.55;
      for (const wp of this.taxiRig.wipers) {
        wp.rotation.z = sweep;
      }
    } else {
      for (const wp of this.taxiRig.wipers) {
        wp.rotation.z = THREE.MathUtils.damp(wp.rotation.z, -0.45, 8, dt);
      }
    }

    // Articulated Rear Passenger Doors (Left swings negative Y, Right swings positive Y)
    this.taxiRig.leftDoorPivot.rotation.y = -this.leftDoorOpen * 1.15;
    this.taxiRig.rightDoorPivot.rotation.y = this.rightDoorOpen * 1.15;

    // Audio Engine
    const speedKmh = Math.abs(this.speedMps) * 3.6;
    const rpmRatio = Math.min(1, (speedKmh % 36) / 36 * 0.7 + throttle * 0.3);
    soundEngine.updateEngine(rpmRatio, speedKmh, Boolean(spec.isElectric), true);
  }

  private constrainToRoadCorridor(
    x: number,
    z: number,
  ): { x: number; z: number; clamped: boolean; nx: number; nz: number } {
    let minOutside = Infinity;
    let bestCx = x;
    let bestCz = z;
    let bestR = 0;

    // 1. Check intersection junction pads
    for (const node of MUMBAI_NODES) {
      const r = node.id === 'sea_link' ? 11.5 : 13.7;
      const dx = x - node.x;
      const dz = z - node.z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= r * r) {
        return { x, z, clamped: false, nx: 0, nz: 0 };
      }
      const outside = Math.sqrt(dSq) - r;
      if (outside < minOutside) {
        minOutside = outside;
        bestCx = node.x;
        bestCz = node.z;
        bestR = r;
      }
    }

    // 2. Check fuel station pull-in forecourts
    for (const fz of this.world.fuelZones) {
      const r = fz.radius;
      const dx = x - fz.x;
      const dz = z - fz.z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= r * r) {
        return { x, z, clamped: false, nx: 0, nz: 0 };
      }
      const outside = Math.sqrt(dSq) - r;
      if (outside < minOutside) {
        minOutside = outside;
        bestCx = fz.x;
        bestCz = fz.z;
        bestR = r;
      }
    }

    // 3. Check all road corridors (asphalt road + small 1.25m side shoulder)
    for (const edge of MUMBAI_EDGES) {
      const a = NODE_BY_ID[edge.from];
      const b = NODE_BY_ID[edge.to];
      if (!a || !b) continue;
      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const lenSq = vx * vx + vz * vz;
      if (lenSq < 1) continue;
      const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / lenSq));
      const cx = a.x + t * vx;
      const cz = a.z + t * vz;
      const dx = x - cx;
      const dz = z - cz;
      const dSq = dx * dx + dz * dz;
      const r = edge.isBridge ? edge.width * 0.5 - 0.85 : edge.width * 0.5 + 1.25;
      if (dSq <= r * r) {
        return { x, z, clamped: false, nx: 0, nz: 0 };
      }
      const outside = Math.sqrt(dSq) - r;
      if (outside < minOutside) {
        minOutside = outside;
        bestCx = cx;
        bestCz = cz;
        bestR = r;
      }
    }

    const odx = x - bestCx;
    const odz = z - bestCz;
    const dist = Math.max(0.0001, Math.hypot(odx, odz));
    const nx = odx / dist;
    const nz = odz / dist;
    return {
      x: bestCx + nx * bestR,
      z: bestCz + nz * bestR,
      clamped: true,
      nx,
      nz,
    };
  }

  private updateTraffic(dt: number) {
    for (const ag of this.trafficAgents) {
      const a = NODE_BY_ID[ag.fromNodeId];
      const b = NODE_BY_ID[ag.toNodeId];
      if (!a || !b) continue;

      // Check traffic signal near target node (Red/Amber stops, Green goes!)
      let mustStop = false;
      const distToEnd = (1 - ag.progress) * ag.edgeLen;
      if (distToEnd < 24 && distToEnd > 8) {
        const sig = this.world.trafficSignals.find((s) => s.nodeId === ag.toNodeId);
        if (sig) {
          const isNS = Math.abs(b.z - a.z) > Math.abs(b.x - a.x);
          const canGo = isNS ? sig.phase === 'ns_green' : sig.phase === 'ew_green';
          if (!canGo) {
            mustStop = true;
          }
        }
      }

      // Queue cleanly behind any vehicle ahead on the same edge
      for (const other of this.trafficAgents) {
        if (other === ag) continue;
        if (other.fromNodeId === ag.fromNodeId && other.toNodeId === ag.toNodeId) {
          const gapM = (other.progress - ag.progress) * ag.edgeLen;
          if (gapM > 0 && gapM < 10.5) {
            mustStop = true;
            break;
          }
        }
      }

      // Yield if player is directly in front
      const distToPlayer = Math.hypot(this.px - ag.x, this.pz - ag.z);
      if (distToPlayer < 11) {
        const dirToPlayerX = (this.px - ag.x) / Math.max(0.1, distToPlayer);
        const dirToPlayerZ = (this.pz - ag.z) / Math.max(0.1, distToPlayer);
        const dot = dirToPlayerX * Math.sin(ag.heading) + dirToPlayerZ * Math.cos(ag.heading);
        if (dot > 0.55) mustStop = true;
      }

      const desired = mustStop ? 0 : ag.targetSpeedMps;
      ag.speedMps = THREE.MathUtils.damp(ag.speedMps, desired, 5.2, dt);

      ag.progress += (ag.speedMps * dt) / Math.max(10, ag.edgeLen);
      if (ag.progress >= 1) {
        // Pick next connected road edge (avoid immediate U-turn when possible)
        const nbs = getNeighbors(ag.toNodeId);
        const candidates = nbs.filter((n) => n.to !== ag.fromNodeId);
        const chosen =
          candidates.length > 0
            ? candidates[Math.floor(Math.random() * candidates.length)]
            : nbs[0];
        if (chosen) {
          ag.fromNodeId = ag.toNodeId;
          ag.toNodeId = chosen.to;
          ag.edgeLen = chosen.dist;
          ag.progress = 0;
        } else {
          ag.progress = 0;
        }
      }

      const na = NODE_BY_ID[ag.fromNodeId];
      const nb = NODE_BY_ID[ag.toNodeId];
      if (!na || !nb) continue;
      const dx = nb.x - na.x;
      const dz = nb.z - na.z;
      const len = Math.max(1, Math.hypot(dx, dz));
      // Left-hand traffic in India! Offset to left side relative to forward vector
      const leftX = dz / len;
      const leftZ = -dx / len;
      ag.x = na.x + dx * ag.progress + leftX * ag.laneOffset;
      ag.z = na.z + dz * ag.progress + leftZ * ag.laneOffset;
      ag.heading = Math.atan2(dx, dz);

      ag.mesh.position.set(ag.x, 0, ag.z);
      ag.mesh.rotation.y = ag.heading;
    }
  }

  private evaluateWrongSide(dt: number) {
    let bestEdgeDistSq = Infinity;
    let bestEdge: (typeof MUMBAI_EDGES)[number] | null = null;
    for (const edge of MUMBAI_EDGES) {
      const a = NODE_BY_ID[edge.from];
      const b = NODE_BY_ID[edge.to];
      if (!a || !b) continue;
      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const lenSq = vx * vx + vz * vz;
      if (lenSq < 1) continue;
      const t = Math.max(0, Math.min(1, ((this.px - a.x) * vx + (this.pz - a.z) * vz) / lenSq));
      const cx = a.x + t * vx;
      const cz = a.z + t * vz;
      const dSq = (this.px - cx) * (this.px - cx) + (this.pz - cz) * (this.pz - cz);
      if (dSq < bestEdgeDistSq) {
        bestEdgeDistSq = dSq;
        bestEdge = edge;
      }
    }

    let wrongLane = false;
    if (bestEdge && bestEdgeDistSq < Math.pow(bestEdge.width * 0.55 + 2.0, 2)) {
      const a = NODE_BY_ID[bestEdge.from];
      const b = NODE_BY_ID[bestEdge.to];
      if (a && b) {
        // Ignore right inside 13m intersection circles
        const distA = Math.hypot(this.px - a.x, this.pz - a.z);
        const distB = Math.hypot(this.px - b.x, this.pz - b.z);
        if (distA > 13 && distB > 13) {
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const len = Math.hypot(dx, dz);
          const ux = dx / len;
          const uz = dz / len;
          const fx = Math.sin(this.heading);
          const fz = Math.cos(this.heading);
          const dirDot = fx * ux + fz * uz;

          if (Math.abs(dirDot) > 0.35) {
            const tx = dirDot > 0 ? ux : -ux;
            const tz = dirDot > 0 ? uz : -uz;
            // Left normal in Three.js (+Y up)
            const leftX = tz;
            const leftZ = -tx;
            const leftOffset = (this.px - a.x) * leftX + (this.pz - a.z) * leftZ;
            if (leftOffset < -1.1) {
              wrongLane = true;
            }
          }
        }
      }
    }

    this.isWrongSide = wrongLane;
    if (this.wrongSideHornCooldown > 0) this.wrongSideHornCooldown -= dt;

    if (wrongLane && this.speedMps > 1.8) {
      this.wrongSideTimer += dt;
      if (this.wrongSideHornCooldown <= 0) {
        soundEngine.playHorn();
        this.wrongSideHornCooldown = 2.4;
      }

      // Wrong side speed cap: prevent speeding against oncoming traffic
      if (this.wrongSideTimer > 0.7 && this.speedMps > 6.2) {
        this.speedMps = THREE.MathUtils.damp(this.speedMps, 6.2, 5.5, dt);
      }

      if (this.activeMission && this.activeMission.phase === 'to_drop') {
        this.activeMission.patience = Math.max(0, this.activeMission.patience - dt * 26);
      }

      if (this.wrongSideTimer >= 2.8) {
        if (!this.wrongSideFinedThisStreak) {
          this.wrongSideFinedThisStreak = true;
          this.callbacks.onTrafficFine(200);
          this.trafficAlert =
            this.settings.language === 'hi'
              ? 'गलत साइड चालान: -₹200 जुर्माना! (बाईं लेन में चलाएं)'
              : 'Wrong Side Challan: -₹200 Fine! Move to Left Lane';
          this.alertTimer = 3.2;
        }
      }
    } else if (!wrongLane) {
      this.wrongSideTimer = Math.max(0, this.wrongSideTimer - dt * 2.0);
      if (this.wrongSideTimer <= 0.1) {
        this.wrongSideFinedThisStreak = false;
      }
    }
  }

  private updatePedestrians(dt: number) {
    for (const ped of this.pedestrianAgents) {
      const a = NODE_BY_ID[ped.fromNodeId];
      const b = NODE_BY_ID[ped.toNodeId];
      if (!a || !b) continue;

      if (ped.dodgeTimer > 0) ped.dodgeTimer -= dt;

      ped.progress += (ped.walkSpeedMps * dt) / Math.max(10, ped.edgeLen);
      if (ped.progress >= 1) {
        const nbs = getNeighbors(ped.toNodeId);
        const candidates = nbs.filter((n) => n.to !== ped.fromNodeId);
        const chosen =
          candidates.length > 0
            ? candidates[Math.floor(Math.random() * candidates.length)]
            : nbs[0];
        if (chosen) {
          ped.fromNodeId = ped.toNodeId;
          ped.toNodeId = chosen.to;
          ped.edgeLen = chosen.dist;
          ped.progress = 0;
        } else {
          ped.progress = 0;
        }
      }

      const na = NODE_BY_ID[ped.fromNodeId];
      const nb = NODE_BY_ID[ped.toNodeId];
      if (!na || !nb) continue;
      const dx = nb.x - na.x;
      const dz = nb.z - na.z;
      const len = Math.max(1, Math.hypot(dx, dz));
      const leftX = dz / len;
      const leftZ = -dx / len;

      ped.x = na.x + dx * ped.progress + leftX * ped.sideOffset;
      ped.z = na.z + dz * ped.progress + leftZ * ped.sideOffset;

      // Sidewalk safety check if player mounts footpath
      const distPlayer = Math.hypot(this.px - ped.x, this.pz - ped.z);
      if (distPlayer < 2.2 && ped.dodgeTimer <= 0 && this.gameMode !== 'menu') {
        ped.dodgeTimer = 2.0;
        this.speedMps *= 0.6;
        this.trafficAlert =
          this.settings.language === 'hi'
            ? 'संभलकर! फुटपाथ पर लोग चल रहे हैं!'
            : 'Watch the footpath! Pedestrians walking on the side!';
        this.alertTimer = 2.5;
        if (this.activeMission && this.activeMission.phase === 'to_drop') {
          this.activeMission.patience = Math.max(0, this.activeMission.patience - 10);
        }
      }

      ped.walkPhase += dt * ped.walkSpeedMps * 4.2;
      const swing = Math.sin(ped.walkPhase) * 0.55;
      ped.model.leftLeg.rotation.x = swing;
      ped.model.rightLeg.rotation.x = -swing;
      ped.model.leftArm.rotation.x = -swing * 0.7;
      ped.model.rightArm.rotation.x = swing * 0.7;

      ped.model.root.position.set(ped.x, 0, ped.z);
      ped.model.root.rotation.y = Math.atan2(dx, dz);
    }
  }

  private updateMissionLogic(dt: number) {
    if (this.doorTransition) return;

    if (!this.activeMission) {
      this.offerRefreshTimer += dt;
      if (this.offerRefreshTimer > 20) {
        this.offerRefreshTimer = 0;
        if (this.gameMode === 'career') this.refreshMissionOffers();
      }
      return;
    }

    const am = this.activeMission;
    am.elapsedSec += dt;

    // Animate waving passenger at pickup
    if (am.phase === 'to_pickup') {
      const wave = Math.sin(am.elapsedSec * 5) * 0.45 - 2.3;
      this.passengerModel.rightArm.rotation.z = wave;
    }

    const targetNodeId =
      am.phase === 'to_pickup' ? am.mission.pickupNodeId : am.mission.dropNodeId;
    const targetNode = NODE_BY_ID[targetNodeId];
    if (!targetNode) return;

    // Recalculate GPS path if player reaches a new road node
    const nearest = findNearestNode(this.px, this.pz);
    if (nearest.id !== this.lastRouteNodeId) {
      this.lastRouteNodeId = nearest.id;
      const newRoute = findShortestPath(nearest.id, targetNodeId);
      am.currentRouteNodeIds = newRoute.nodeIds;
      this.updateMissionVisuals();
      if (newRoute.nodeIds.length >= 2) {
        const nextN = NODE_BY_ID[newRoute.nodeIds[1]];
        if (nextN) {
          am.nextTurnInstruction = `Drive toward ${nextN.name}`;
          am.nextTurnInstructionHi = `${nextN.nameHi} की ओर जाएं`;
          soundEngine.speakGps(am.nextTurnInstruction, am.nextTurnInstructionHi);
        }
      }
    }

    const zonePos = am.phase === 'to_pickup' ? this.passengerModel.root.position : this.dropRing.position;
    const directDist = Math.hypot(zonePos.x - this.px, zonePos.z - this.pz);
    am.distanceRemainingM = Math.round(Math.hypot(targetNode.x - this.px, targetNode.z - this.pz));
    am.etaSec = Math.max(1, Math.round(am.distanceRemainingM / 12));

    if (am.phase === 'to_drop') {
      const drivenRatio = Math.max(
        0,
        1 - directDist / Math.max(100, am.distanceTotalM),
      );
      am.meterFareInr = Math.round(28 + am.mission.baseFare * drivenRatio);
      this.taxiRig?.updateMeter(am.meterFareInr, true);

      // Mumbai FM Radio makes passengers happier!
      if (this.radioStation !== 'off') {
        am.patience = Math.min(100, am.patience + dt * 1.15);
      }

      if (am.mission.timeLimitSec && am.elapsedSec > am.mission.timeLimitSec) {
        am.patience = Math.max(15, am.patience - dt * 2.5);
      }
    }

    // Check Pickup / Drop arrival -> open taxi door for passenger boarding/exiting
    const speedKmh = Math.abs(this.speedMps) * 3.6;
    if (directDist < 13 && speedKmh < 15) {
      if (am.phase === 'to_pickup') {
        this.startDoorTransition('pickup');
      } else if (am.phase === 'to_drop') {
        this.startDoorTransition('dropoff');
      }
    }
  }

  private startDoorTransition(mode: 'pickup' | 'dropoff' | 'street_hail', hail?: StreetHailPrompt) {
    if (this.doorTransition) return;

    const refPos =
      mode === 'street_hail' && hail
        ? { x: hail.x, z: hail.z }
        : mode === 'pickup'
          ? this.passengerModel.root.position
          : this.dropRing.position;

    const leftWorldX = Math.cos(this.heading);
    const leftWorldZ = -Math.sin(this.heading);
    const dotLeft = (refPos.x - this.px) * leftWorldX + (refPos.z - this.pz) * leftWorldZ;
    const side: 'left' | 'right' = dotLeft >= 0 ? 'left' : 'right';
    const sideSign = side === 'left' ? 1 : -1;

    const doorX = this.px + leftWorldX * (1.28 * sideSign) - Math.sin(this.heading) * 0.25;
    const doorZ = this.pz + leftWorldZ * (1.28 * sideSign) - Math.cos(this.heading) * 0.25;

    if (mode === 'street_hail' && hail) {
      this.activeStreetHail = null;
      this.streetHailModel.root.visible = true;
      this.streetHailModel.rightArm.rotation.z = 0;
      this.doorTransition = {
        mode,
        side,
        elapsed: 0,
        duration: 1.45,
        startX: hail.x,
        startZ: hail.z,
        targetX: doorX,
        targetZ: doorZ,
        hail,
        closeSoundPlayed: false,
      };
      this.trafficAlert =
        this.settings.language === 'hi'
          ? 'दरवाज़ा खुला — यात्री टैक्सी में चढ़ रहे हैं!'
          : 'Door Open — Passenger boarding taxi...';
      this.alertTimer = 1.8;
    } else if (mode === 'pickup') {
      this.passengerModel.rightArm.rotation.z = 0;
      this.doorTransition = {
        mode,
        side,
        elapsed: 0,
        duration: 1.45,
        startX: this.passengerModel.root.position.x,
        startZ: this.passengerModel.root.position.z,
        targetX: doorX,
        targetZ: doorZ,
        closeSoundPlayed: false,
      };
      this.trafficAlert =
        this.settings.language === 'hi'
          ? 'दरवाज़ा खुला — यात्री टैक्सी में चढ़ रहे हैं!'
          : 'Door Open — Passenger boarding taxi...';
      this.alertTimer = 1.8;
    } else {
      // Drop-off: step from open door out onto curb drop point
      const distRingToTaxi = Math.hypot(
        this.dropRing.position.x - this.px,
        this.dropRing.position.z - this.pz,
      );
      const curbTargetX =
        distRingToTaxi >= 2.8
          ? this.dropRing.position.x
          : this.px + leftWorldX * (3.4 * sideSign) - Math.sin(this.heading) * 0.25;
      const curbTargetZ =
        distRingToTaxi >= 2.8
          ? this.dropRing.position.z
          : this.pz + leftWorldZ * (3.4 * sideSign) - Math.cos(this.heading) * 0.25;

      this.passengerModel.root.position.set(doorX, 0, doorZ);
      this.passengerModel.root.visible = false;
      this.passengerModel.rightArm.rotation.z = 0;
      this.doorTransition = {
        mode: 'dropoff',
        side,
        elapsed: 0,
        duration: 1.5,
        startX: doorX,
        startZ: doorZ,
        targetX: curbTargetX,
        targetZ: curbTargetZ,
        closeSoundPlayed: false,
      };
      this.trafficAlert =
        this.settings.language === 'hi'
          ? 'दरवाज़ा खुला — यात्री उतर रहे हैं!'
          : 'Door Open — Passenger exiting taxi...';
      this.alertTimer = 1.8;
    }

    soundEngine.playDoorLatch(true);
  }

  private updateDoorTransition(dt: number) {
    if (!this.doorTransition) {
      this.leftDoorOpen = THREE.MathUtils.damp(this.leftDoorOpen, 0, 10, dt);
      this.rightDoorOpen = THREE.MathUtils.damp(this.rightDoorOpen, 0, 10, dt);
      return;
    }

    const tr = this.doorTransition;
    tr.elapsed += dt;

    const shouldBeOpen = tr.elapsed < tr.duration - 0.35;
    if (!shouldBeOpen && !tr.closeSoundPlayed) {
      tr.closeSoundPlayed = true;
      soundEngine.playDoorLatch(false);
    }

    const targetLeft = tr.side === 'left' && shouldBeOpen ? 1 : 0;
    const targetRight = tr.side === 'right' && shouldBeOpen ? 1 : 0;
    this.leftDoorOpen = THREE.MathUtils.damp(this.leftDoorOpen, targetLeft, 12, dt);
    this.rightDoorOpen = THREE.MathUtils.damp(this.rightDoorOpen, targetRight, 12, dt);

    const actor = tr.mode === 'street_hail' ? this.streetHailModel : this.passengerModel;

    if (tr.mode === 'pickup' || tr.mode === 'street_hail') {
      const walkT = THREE.MathUtils.clamp((tr.elapsed - 0.2) / (tr.duration - 0.6), 0, 1);
      actor.root.position.x = THREE.MathUtils.lerp(tr.startX, tr.targetX, walkT);
      actor.root.position.z = THREE.MathUtils.lerp(tr.startZ, tr.targetZ, walkT);
      actor.root.rotation.y = Math.atan2(tr.targetX - tr.startX, tr.targetZ - tr.startZ);

      const swing = walkT < 0.98 ? Math.sin(tr.elapsed * 13) * 0.65 : 0;
      actor.leftLeg.rotation.x = swing;
      actor.rightLeg.rotation.x = -swing;
      actor.rightArm.rotation.x = -swing * 0.6;
      actor.root.visible = walkT < 0.96;
    } else {
      const exitT = THREE.MathUtils.clamp((tr.elapsed - 0.25) / (tr.duration - 0.65), 0, 1);
      actor.root.visible = tr.elapsed >= 0.22;
      actor.root.position.x = THREE.MathUtils.lerp(tr.startX, tr.targetX, exitT);
      actor.root.position.z = THREE.MathUtils.lerp(tr.startZ, tr.targetZ, exitT);
      if (exitT < 1) {
        actor.root.rotation.y = Math.atan2(tr.targetX - tr.startX, tr.targetZ - tr.startZ);
        const swing = Math.sin(tr.elapsed * 12) * 0.6;
        actor.leftLeg.rotation.x = swing;
        actor.rightLeg.rotation.x = -swing;
        actor.rightArm.rotation.z = 0;
      } else {
        actor.leftLeg.rotation.x = 0;
        actor.rightLeg.rotation.x = 0;
        actor.root.rotation.y = Math.atan2(this.px - tr.targetX, this.pz - tr.targetZ);
        actor.rightArm.rotation.z = Math.sin(tr.elapsed * 7) * 0.35 - 2.2;
      }
    }

    if (tr.elapsed >= tr.duration) {
      actor.leftLeg.rotation.x = 0;
      actor.rightLeg.rotation.x = 0;
      actor.rightArm.rotation.x = 0;
      actor.rightArm.rotation.z = 0;
      this.doorTransition = null;

      if (tr.mode === 'pickup' && this.activeMission) {
        const am = this.activeMission;
        am.phase = 'to_drop';
        am.elapsedSec = 0;
        const dropRoute = findShortestPath(am.mission.pickupNodeId, am.mission.dropNodeId);
        am.distanceTotalM = Math.max(120, dropRoute.totalDistanceM);
        am.distanceRemainingM = am.distanceTotalM;
        am.currentRouteNodeIds = dropRoute.nodeIds;
        this.taxiRig?.updateMeter(28, true);
        this.updateMissionVisuals();
        soundEngine.playMeterDown();

        const dropN = NODE_BY_ID[am.mission.dropNodeId];
        am.nextTurnInstruction = `Meter Down! Head to ${dropN?.name}`;
        am.nextTurnInstructionHi = `मीटर चालू! ${dropN?.nameHi} चलें`;
        soundEngine.speakGps(
          `Passenger boarded. Head to ${dropN?.name}.`,
          `यात्री बैठ गए हैं। ${dropN?.nameHi} की ओर चलें।`,
        );
      } else if (tr.mode === 'street_hail' && tr.hail) {
        this.acceptStreetHailPassenger(tr.hail);
      } else if (tr.mode === 'dropoff') {
        this.passengerModel.root.visible = false;
        this.completeCurrentMission();
      }
    }
  }

  private completeCurrentMission() {
    if (!this.activeMission) return;
    const am = this.activeMission;
    const m = am.mission;
    const pickupN = NODE_BY_ID[m.pickupNodeId];
    const dropN = NODE_BY_ID[m.dropNodeId];

    const distKm = Math.max(0.4, am.distanceTotalM / 1000);
    const baseFare = m.baseFare;
    const distanceBonus = Math.round(distKm * 65);
    const tipAmount = Math.round((am.patience / 100) * m.bonusTipMax);
    const safeDrivingBonus = am.collisionsDuringRide === 0 ? Math.round(baseFare * 0.2) : 0;
    const isWeatherOrNight =
      this.currentTimeOfDay === 'Night' ||
      this.currentWeather === 'Heavy Monsoon' ||
      this.currentWeather === 'Thunderstorm';
    const weatherNightBonus = isWeatherOrNight ? Math.round(baseFare * 0.18) : 0;

    const totalEarned = baseFare + distanceBonus + tipAmount + safeDrivingBonus + weatherNightBonus;
    const xpEarned = m.xpReward + (am.collisionsDuringRide === 0 ? 45 : 0);

    const prevLevel = this.playerLevel;
    const nextLevel = getLevelFromXp(this.playerXp + xpEarned);
    const rating =
      am.collisionsDuringRide === 0 && am.patience > 85
        ? 5
        : am.patience > 65
          ? 4
          : am.patience > 40
            ? 3
            : 2;

    const summary: MissionSummary = {
      missionId: m.id,
      title: m.title,
      pickupName: pickupN?.name || m.pickupNodeId,
      dropName: dropN?.name || m.dropNodeId,
      passengerCategory: m.passengerCategory,
      baseFare,
      distanceBonus,
      tipAmount,
      safeDrivingBonus,
      weatherNightBonus,
      totalEarned,
      xpEarned,
      rating,
      leveledUpTo: nextLevel > prevLevel ? nextLevel : null,
      completedAt: Date.now(),
    };

    const hadCollision = am.collisionsDuringRide > 0;
    this.cancelMission();
    soundEngine.playMissionComplete();
    this.callbacks.onMissionComplete(summary, distKm, hadCollision);
  }

  private updateCamera(dt: number) {
    if (!this.taxiRig) return;

    if (this.cameraMode === 'cockpit') {
      this.taxiRig.cockpitAnchor.getWorldPosition(_vecA);
      this.camera.position.copy(_vecA);
      _vecB.set(
        _vecA.x + Math.sin(this.heading) * 18,
        _vecA.y - 0.35,
        _vecA.z + Math.cos(this.heading) * 18,
      );
      this.camera.lookAt(_vecB);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 66, 6, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    const backDist = this.cameraMode === 'far' ? 11.5 : 7.6;
    const height = this.cameraMode === 'far' ? 4.4 : 2.95;

    const desiredX = this.px - Math.sin(this.heading) * backDist;
    const desiredZ = this.pz - Math.cos(this.heading) * backDist;

    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0.001) {
      shakeX = (Math.random() - 0.5) * this.cameraShake;
      shakeY = (Math.random() - 0.5) * this.cameraShake;
      this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 12, dt);
    }

    _vecC.set(desiredX + shakeX, height + shakeY, desiredZ);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _vecC.x, 8.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _vecC.y, 8.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _vecC.z, 8.5, dt);

    _camTarget.set(
      this.px + Math.sin(this.heading) * 5.5,
      1.25,
      this.pz + Math.cos(this.heading) * 5.5,
    );
    this.camera.lookAt(_camTarget);

    // Dynamic FOV speed sensation
    const speedRatio = Math.min(1, Math.abs(this.speedMps) / 42);
    const targetFov = 58 + speedRatio * 14;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
    this.camera.updateProjectionMatrix();
  }

  private emitHudSnapshot() {
    const nearest = findNearestNode(this.px, this.pz);
    const speedKmh = Math.round(Math.abs(this.speedMps) * 3.6);
    const gear =
      this.speedMps < -0.4
        ? 'R'
        : speedKmh < 2
          ? 'N'
          : speedKmh < 24
            ? '1'
            : speedKmh < 48
              ? '2'
              : speedKmh < 78
                ? '3'
                : speedKmh < 115
                  ? '4'
                  : '5';

    const hr = Math.floor(this.simTimeHours);
    const mn = Math.floor((this.simTimeHours - hr) * 60);
    const clockLabel = `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;

    const am = this.activeMission;
    const pickupDist = am
      ? Math.hypot(
          this.passengerModel.root.position.x - this.px,
          this.passengerModel.root.position.z - this.pz,
        )
      : 999;
    const dropDist = am
      ? Math.hypot(this.dropRing.position.x - this.px, this.dropRing.position.z - this.pz)
      : 999;

    // Detect nearby Traffic Signal for HUD indicator
    let nearbySignalState: 'green' | 'amber' | 'red' | null = null;
    let closestSigDist = 44;
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    const isPlayerNS = Math.abs(fz) >= Math.abs(fx);
    for (const sig of this.world.trafficSignals) {
      const sd = Math.hypot(sig.x - this.px, sig.z - this.pz);
      if (sd < closestSigDist) {
        closestSigDist = sd;
        if (isPlayerNS) {
          nearbySignalState =
            sig.phase === 'ns_green' ? 'green' : sig.phase === 'ns_amber' ? 'amber' : 'red';
        } else {
          nearbySignalState =
            sig.phase === 'ew_green' ? 'green' : sig.phase === 'ew_amber' ? 'amber' : 'red';
        }
      }
    }

    this.callbacks.onHudUpdate({
      speedKmh,
      rpmRatio: Math.min(1, (speedKmh % 36) / 36),
      gear,
      fuelPct: Math.round(this.fuelPct),
      healthPct: Math.round(this.healthPct),
      districtName: nearest.name,
      districtNameHi: nearest.nameHi,
      weather: this.currentWeather,
      timeOfDay: this.currentTimeOfDay,
      clockLabel,
      headlightsOn: this.headlightsOn,
      wipersOn:
        this.wipersOn ||
        this.currentWeather === 'Heavy Monsoon' ||
        this.currentWeather === 'Thunderstorm',
      leftIndicator: this.leftIndicator,
      rightIndicator: this.rightIndicator,
      handbrakeOn: this.keysDown.has('Space') || this.touchInput.handbrake,
      cameraMode: this.cameraMode,
      playerX: this.px,
      playerZ: this.pz,
      playerHeading: this.heading,
      activeMission: am ? { ...am } : null,
      availableOffers: this.availableOffers,
      nearFuelStation: this.nearFuelStation,
      inPickupZone: Boolean(am && am.phase === 'to_pickup' && pickupDist < 13),
      inDropZone: Boolean(am && am.phase === 'to_drop' && dropDist < 13),
      wrongSide: this.isWrongSide,
      nearbySignalState,
      trafficAlert: this.trafficAlert,
      radioStation: this.radioStation,
      surgeNodeIds: this.surgeNodeIds,
      streetHailPrompt: this.activeStreetHail ? { ...this.activeStreetHail } : null,
    });
  }

  private refreshSurgeZones() {
    const hubs = ['csmt', 'bandra', 'airport', 'marine_drive', 'dadar', 'colaba', 'worli_sea_face', 'juhu_beach'];
    const unlocked = hubs.filter((id) => {
      const n = NODE_BY_ID[id];
      return n && n.unlockLevel <= this.playerLevel;
    });
    const pool = unlocked.length > 0 ? unlocked : ['colaba', 'csmt', 'marine_drive'];
    const picked: string[] = [];
    for (let i = 0; i < 3 && pool.length > 0; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    this.surgeNodeIds = picked;
  }

  private spawnStreetHailer() {
    const spec = VEHICLE_BY_ID[this.activeVehicleId] || VEHICLE_BY_ID.premier_padmini;
    const nearest = findNearestNode(this.px, this.pz);
    const nbs = getNeighbors(nearest.id);
    const candidates = nbs
      .map((nb) => NODE_BY_ID[nb.to])
      .filter((n): n is NonNullable<typeof n> => Boolean(n));

    const targetNode =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : nearest;
    const prevNode = NODE_BY_ID[nearest.id] || targetNode;
    const dx = targetNode.x - prevNode.x;
    const dz = targetNode.z - prevNode.z;
    const len = Math.max(1, Math.hypot(dx, dz));
    // Place waving passenger on left footpath curb ahead
    const leftX = dz / len;
    const leftZ = -dx / len;
    const hx = targetNode.x + leftX * 5.2 - (dx / len) * 10;
    const hz = targetNode.z + leftZ * 5.2 - (dz / len) * 10;

    const mission = generateDynamicMission(
      this.playerLevel,
      targetNode.id,
      this.currentWeather,
      this.currentTimeOfDay,
      spec.passengerCapacity,
      Math.floor(Math.random() * 10),
    );
    const isSurge =
      this.surgeNodeIds.includes(targetNode.id) || this.surgeNodeIds.includes(mission.dropNodeId);
    if (isSurge) {
      mission.baseFare = Math.round(mission.baseFare * 1.5);
      mission.title = `${mission.title} (1.5x Surge)`;
      mission.titleHi = `${mission.titleHi} (1.5x सर्ज)`;
    }
    mission.pickupNodeId = targetNode.id;

    this.activeStreetHail = {
      mission,
      x: hx,
      z: hz,
      distanceM: Math.round(Math.hypot(hx - this.px, hz - this.pz)),
      isSurge,
    };
    this.streetHailModel.root.position.set(hx, 0, hz);
    this.streetHailModel.root.rotation.y = Math.atan2(this.px - hx, this.pz - hz);
    this.streetHailModel.root.visible = true;
  }

  private acceptStreetHailPassenger(hail: StreetHailPrompt) {
    const mission = hail.mission;
    const dropRoute = findShortestPath(mission.pickupNodeId, mission.dropNodeId);
    const dropN = NODE_BY_ID[mission.dropNodeId];

    this.activeStreetHail = null;
    this.streetHailModel.root.visible = false;

    this.activeMission = {
      mission,
      phase: 'to_drop',
      elapsedSec: 0,
      distanceTotalM: Math.max(120, dropRoute.totalDistanceM),
      distanceRemainingM: Math.max(120, dropRoute.totalDistanceM),
      patience: 100,
      collisionsDuringRide: 0,
      meterFareInr: 28,
      currentRouteNodeIds: dropRoute.nodeIds,
      nextTurnInstruction: `Street Hail! Head to ${dropN?.name}`,
      nextTurnInstructionHi: `रास्ते से यात्री सवार! ${dropN?.nameHi} चलें`,
      etaSec: Math.round(Math.max(120, dropRoute.totalDistanceM) / 11),
    };
    this.lastRouteNodeId = mission.pickupNodeId;
    this.taxiRig?.updateMeter(28, true);
    this.updateMissionVisuals();
    soundEngine.playMeterDown();
    soundEngine.speakGps(
      `Street hail picked up. Head to ${dropN?.name}.`,
      `यात्री बैठ गए हैं। ${dropN?.nameHi} की ओर चलें।`,
    );
  }

  private updateStreetHail(dt: number) {
    if (this.doorTransition) return;

    if (this.activeMission) {
      if (this.activeStreetHail) {
        this.activeStreetHail = null;
        this.streetHailModel.root.visible = false;
      }
      return;
    }

    this.streetHailWaveTimer += dt;
    if (!this.activeStreetHail) {
      this.spawnStreetHailer();
      return;
    }

    const dist = Math.hypot(this.activeStreetHail.x - this.px, this.activeStreetHail.z - this.pz);
    this.activeStreetHail.distanceM = Math.round(dist);

    if (dist > 260) {
      this.spawnStreetHailer();
      return;
    }

    // Wave arm to hail taxi
    this.streetHailModel.rightArm.rotation.z = Math.sin(this.streetHailWaveTimer * 6) * 0.45 - 2.3;
    this.streetHailModel.root.rotation.y = Math.atan2(
      this.px - this.activeStreetHail.x,
      this.pz - this.activeStreetHail.z,
    );

    // Pick up automatically when stopping right next to the waving passenger
    const speedKmh = Math.abs(this.speedMps) * 3.6;
    if (dist < 11.5 && speedKmh < 14) {
      this.startDoorTransition('street_hail', this.activeStreetHail);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    soundEngine.updateEngine(0, 0, false, false);
    soundEngine.updateWeather('Sunny', false);
    soundEngine.setRadioState('off', false);
    this.world.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
