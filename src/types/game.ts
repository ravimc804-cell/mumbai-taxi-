export type MumbaiRegion = 'South Mumbai' | 'Central Mumbai' | 'Western Mumbai' | 'Eastern Mumbai';

export type LandmarkType =
  | 'gateway'
  | 'csmt'
  | 'marine_drive'
  | 'haji_ali'
  | 'sea_link'
  | 'worli_sea_face'
  | 'siddhivinayak'
  | 'juhu_beach'
  | 'airport'
  | 'film_city';

export interface MumbaiNode {
  id: string;
  name: string;
  nameHi: string;
  region: MumbaiRegion;
  x: number; // World X (meters, West negative, East positive)
  z: number; // World Z (meters, North negative, South positive)
  unlockLevel: number;
  isLandmark?: boolean;
  landmarkType?: LandmarkType;
  hasTrafficSignal?: boolean;
  hasFuelStation?: boolean;
  description: string;
}

export interface MumbaiEdge {
  from: string;
  to: string;
  roadName: string;
  lanes: 2 | 4 | 6;
  width: number; // Total road width in meters
  speedLimitKmh: number;
  isBridge?: boolean; // e.g., Bandra-Worli Sea Link or Eastern Freeway
  isCoastal?: boolean;
  waypoints?: Array<{ x: number; z: number }>; // Optional curve points
}

export type VehicleCategory =
  | 'premier_padmini'
  | 'modern_kaali_peeli'
  | 'maruti_dzire'
  | 'toyota_etios'
  | 'maruti_ertiga'
  | 'toyota_innova'
  | 'kia_carens'
  | 'electric_sedan'
  | 'luxury_suv'
  | 'luxury_sedan';

export interface VehicleSpec {
  id: VehicleCategory;
  name: string;
  nameHi: string;
  subtitle: string;
  price: number; // INR
  unlockLevel: number;
  passengerCapacity: number;
  topSpeedKmh: number;
  acceleration: number; // m/s^2 base
  braking: number; // m/s^2
  handling: number; // steering & cornering factor 0.6 - 1.3
  suspensionStiffness: number;
  massKg: number;
  fuelCapacityL: number;
  fuelBurnPerKm: number;
  isElectric?: boolean;
  isPremium?: boolean;
  bodyStyle: 'vintage_sedan' | 'hatch_taxi' | 'compact_sedan' | 'mpv' | 'suv' | 'exec_sedan';
  defaultPrimaryColor: string;
  defaultRoofColor: string;
  length: number;
  width: number;
  height: number;
  wheelRadius: number;
}

export interface VehicleUpgrades {
  engineLevel: number; // 1..5
  tyresLevel: number; // 1..5
  suspensionLevel: number; // 1..5
  fuelTankLevel: number; // 1..5
  paintId: string;
  rimId: string;
  interiorId: string;
}

export interface OwnedVehicleState {
  vehicleId: VehicleCategory;
  upgrades: VehicleUpgrades;
  health: number; // 0..100
  fuel: number; // 0..100 (%)
  odometerKm: number;
}

export type PassengerCategory =
  | 'Normal'
  | 'Tourist'
  | 'Family'
  | 'Student'
  | 'Office Worker'
  | 'Airport'
  | 'VIP';

export type MissionType =
  | 'Normal Ride'
  | 'Long Distance'
  | 'VIP Escort'
  | 'Airport Transfer'
  | 'Night Shift'
  | 'Monsoon Express'
  | 'Timed Rush'
  | 'Landmark Tour';

export interface MissionDefinition {
  id: string;
  title: string;
  titleHi: string;
  pickupNodeId: string;
  dropNodeId: string;
  passengerCategory: PassengerCategory;
  passengerName: string;
  missionType: MissionType;
  baseFare: number; // INR
  bonusTipMax: number;
  xpReward: number;
  timeLimitSec: number | null; // null if untimed
  minVehicleCapacity: number;
  isSignature?: boolean;
  requiredLevel: number;
}

export type MissionPhase = 'idle' | 'to_pickup' | 'to_drop' | 'completed';

export interface ActiveMissionState {
  mission: MissionDefinition;
  phase: MissionPhase;
  elapsedSec: number;
  distanceTotalM: number;
  distanceRemainingM: number;
  patience: number; // 0..100
  collisionsDuringRide: number;
  meterFareInr: number;
  currentRouteNodeIds: string[];
  nextTurnInstruction: string;
  nextTurnInstructionHi: string;
  etaSec: number;
}

export interface MissionSummary {
  missionId: string;
  title: string;
  pickupName: string;
  dropName: string;
  passengerCategory: PassengerCategory;
  baseFare: number;
  distanceBonus: number;
  tipAmount: number;
  safeDrivingBonus: number;
  weatherNightBonus: number;
  totalEarned: number;
  xpEarned: number;
  rating: number; // 1..5
  leveledUpTo: number | null;
  completedAt: number;
}

export type WeatherType = 'Sunny' | 'Cloudy' | 'Light Rain' | 'Heavy Monsoon' | 'Thunderstorm';
export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Night';
export type CameraMode = 'chase' | 'far' | 'cockpit';
export type GraphicsQuality = 'Low' | 'Medium' | 'High' | 'Ultra';
export type LanguageOption = 'en' | 'hi';
export type GameMode = 'menu' | 'career' | 'freeroam';

export interface GameSettings {
  graphics: GraphicsQuality;
  language: LanguageOption;
  audioEnabled: boolean;
  gpsVoiceEnabled: boolean;
  masterVolume: number; // 0..1
  controlScheme: 'auto' | 'keyboard' | 'touch';
  steeringSensitivity: number; // 0.5..2.0
  dynamicWeather: boolean;
  dynamicDayNight: boolean;
  forcedWeather: WeatherType;
  forcedTime: TimeOfDay;
}

export interface DailyGoal {
  id: string;
  label: string;
  labelHi: string;
  target: number;
  progress: number;
  rewardInr: number;
  rewardXp: number;
  claimed: boolean;
}

export interface CareerStats {
  totalRidesCompleted: number;
  totalEarningsInr: number;
  totalDistanceKm: number;
  safeRidesStreak: number;
  vipRidesCompleted: number;
  monsoonRidesCompleted: number;
  highestFareInr: number;
}

export interface SaveGameData {
  version: number;
  moneyInr: number;
  xp: number;
  level: number;
  activeVehicleId: VehicleCategory;
  ownedVehicles: Record<string, OwnedVehicleState>;
  completedSignatureIds: string[];
  missionHistory: MissionSummary[];
  dailyGoals: DailyGoal[];
  stats: CareerStats;
  settings: GameSettings;
  lastSavedAt: number;
}

export type RadioStationId = 'off' | 'mirchi' | 'marine' | 'monsoon';

export interface StreetHailPrompt {
  mission: MissionDefinition;
  x: number;
  z: number;
  distanceM: number;
  isSurge: boolean;
}

export interface HudSnapshot {
  speedKmh: number;
  rpmRatio: number;
  gear: string; // 'R', 'N', '1'..'5'
  fuelPct: number;
  healthPct: number;
  districtName: string;
  districtNameHi: string;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  clockLabel: string;
  headlightsOn: boolean;
  wipersOn: boolean;
  leftIndicator: boolean;
  rightIndicator: boolean;
  handbrakeOn: boolean;
  cameraMode: CameraMode;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  activeMission: ActiveMissionState | null;
  availableOffers: MissionDefinition[];
  nearFuelStation: boolean;
  inPickupZone: boolean;
  inDropZone: boolean;
  wrongSide: boolean;
  nearbySignalState: 'green' | 'amber' | 'red' | null;
  trafficAlert: string | null;
  radioStation: RadioStationId;
  surgeNodeIds: string[];
  streetHailPrompt: StreetHailPrompt | null;
}

export interface CareerTier {
  level: number;
  title: string;
  titleHi: string;
  xpRequired: number;
}
