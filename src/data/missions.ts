import { findShortestPath, MUMBAI_NODES, NODE_BY_ID } from './mumbaiMap';
import {
  CareerTier,
  DailyGoal,
  MissionDefinition,
  MissionType,
  PassengerCategory,
  TimeOfDay,
  WeatherType,
} from '../types/game';

export const CAREER_TIERS: CareerTier[] = [
  { level: 1, title: 'Beginner Driver', titleHi: 'नौसिखिया ड्राइवर', xpRequired: 0 },
  { level: 5, title: 'Experienced Driver', titleHi: 'अनुभवी ड्राइवर', xpRequired: 900 },
  { level: 10, title: 'Professional Driver', titleHi: 'पेशेवर ड्राइवर', xpRequired: 3200 },
  { level: 15, title: 'Taxi Expert', titleHi: 'टैक्सी एक्सपर्ट', xpRequired: 7200 },
  { level: 20, title: 'Taxi Fleet Owner', titleHi: 'टैक्सी फ्लीट मालिक', xpRequired: 13500 },
  { level: 25, title: 'Mumbai Taxi King', titleHi: 'मुंबई टैक्सी किंग', xpRequired: 22000 },
];

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(60 * Math.pow(level - 1, 1.85));
}

export function getLevelFromXp(xp: number): number {
  let lvl = 1;
  while (lvl < 30 && xp >= xpForLevel(lvl + 1)) {
    lvl++;
  }
  return lvl;
}

export function getCareerTitle(level: number): CareerTier {
  let current = CAREER_TIERS[0];
  for (const tier of CAREER_TIERS) {
    if (level >= tier.level) current = tier;
  }
  return current;
}

export const SIGNATURE_MISSIONS: MissionDefinition[] = [
  {
    id: 'sig_1',
    title: 'Grant Road to Worli Sea Face',
    titleHi: 'ग्रांट रोड से वरली सी फेस',
    pickupNodeId: 'grant_road',
    dropNodeId: 'worli_sea_face',
    passengerCategory: 'Office Worker',
    passengerName: 'Rohan Deshmukh',
    missionType: 'Normal Ride',
    baseFare: 320,
    bonusTipMax: 90,
    xpReward: 130,
    timeLimitSec: null,
    minVehicleCapacity: 1,
    isSignature: true,
    requiredLevel: 1,
  },
  {
    id: 'sig_2',
    title: 'Gateway of India to Marine Drive',
    titleHi: 'गेटवे ऑफ इंडिया से मरीन ड्राइव',
    pickupNodeId: 'gateway',
    dropNodeId: 'marine_drive',
    passengerCategory: 'Tourist',
    passengerName: 'Meera & Kabir',
    missionType: 'Landmark Tour',
    baseFare: 280,
    bonusTipMax: 110,
    xpReward: 120,
    timeLimitSec: null,
    minVehicleCapacity: 2,
    isSignature: true,
    requiredLevel: 1,
  },
  {
    id: 'sig_3',
    title: 'Mumbai Central to Bandra',
    titleHi: 'मुंबई सेंट्रल से बांद्रा',
    pickupNodeId: 'mumbai_central',
    dropNodeId: 'bandra',
    passengerCategory: 'Normal',
    passengerName: 'Farhan Merchant',
    missionType: 'Long Distance',
    baseFare: 680,
    bonusTipMax: 160,
    xpReward: 240,
    timeLimitSec: null,
    minVehicleCapacity: 1,
    isSignature: true,
    requiredLevel: 2,
  },
  {
    id: 'sig_4',
    title: 'CSMT Express to Haji Ali',
    titleHi: 'सीएसएमटी से हाजी अली',
    pickupNodeId: 'csmt',
    dropNodeId: 'haji_ali',
    passengerCategory: 'Family',
    passengerName: 'Asha Kulkarni Family',
    missionType: 'Normal Ride',
    baseFare: 390,
    bonusTipMax: 120,
    xpReward: 150,
    timeLimitSec: null,
    minVehicleCapacity: 3,
    isSignature: true,
    requiredLevel: 1,
  },
  {
    id: 'sig_5',
    title: 'Dadar to Bandra Kurla Complex',
    titleHi: 'दादर से बांद्रा कुर्ला कॉम्प्लेक्स',
    pickupNodeId: 'dadar',
    dropNodeId: 'bkc',
    passengerCategory: 'Office Worker',
    passengerName: 'Vikramjit Singh',
    missionType: 'Timed Rush',
    baseFare: 520,
    bonusTipMax: 180,
    xpReward: 220,
    timeLimitSec: 150,
    minVehicleCapacity: 1,
    isSignature: true,
    requiredLevel: 3,
  },
  {
    id: 'sig_6',
    title: 'Colaba to Mumbai Airport',
    titleHi: 'कोलाबा से मुंबई एयरपोर्ट',
    pickupNodeId: 'colaba',
    dropNodeId: 'airport',
    passengerCategory: 'Airport',
    passengerName: 'Dr. Ananya Rao',
    missionType: 'Airport Transfer',
    baseFare: 1250,
    bonusTipMax: 320,
    xpReward: 420,
    timeLimitSec: 230,
    minVehicleCapacity: 2,
    isSignature: true,
    requiredLevel: 5,
  },
  {
    id: 'sig_7',
    title: 'Andheri to Juhu Beach',
    titleHi: 'अंधेरी से जुहू बीच',
    pickupNodeId: 'andheri',
    dropNodeId: 'juhu_beach',
    passengerCategory: 'Student',
    passengerName: 'Siddharth & Friends',
    missionType: 'Normal Ride',
    baseFare: 290,
    bonusTipMax: 95,
    xpReward: 140,
    timeLimitSec: null,
    minVehicleCapacity: 3,
    isSignature: true,
    requiredLevel: 5,
  },
  {
    id: 'sig_8',
    title: 'Prabhadevi to Siddhivinayak & Dadar',
    titleHi: 'प्रभादेवी से सिद्धिविनायक',
    pickupNodeId: 'worli',
    dropNodeId: 'siddhivinayak',
    passengerCategory: 'Family',
    passengerName: 'Shinde Family',
    missionType: 'Landmark Tour',
    baseFare: 310,
    bonusTipMax: 130,
    xpReward: 150,
    timeLimitSec: null,
    minVehicleCapacity: 3,
    isSignature: true,
    requiredLevel: 3,
  },
  {
    id: 'sig_9',
    title: 'Bandra VIP to Nariman Point',
    titleHi: 'बांद्रा वीआईपी से नरीमन पॉइंट',
    pickupNodeId: 'bandra',
    dropNodeId: 'nariman_point',
    passengerCategory: 'VIP',
    passengerName: 'Rhea Kapoor (Producer)',
    missionType: 'VIP Escort',
    baseFare: 1180,
    bonusTipMax: 450,
    xpReward: 390,
    timeLimitSec: 190,
    minVehicleCapacity: 2,
    isSignature: true,
    requiredLevel: 6,
  },
  {
    id: 'sig_10',
    title: 'Powai Tech Valley to Film City',
    titleHi: 'पवई से फिल्म सिटी',
    pickupNodeId: 'powai',
    dropNodeId: 'film_city',
    passengerCategory: 'VIP',
    passengerName: 'Arjun Malhotra',
    missionType: 'VIP Escort',
    baseFare: 890,
    bonusTipMax: 300,
    xpReward: 320,
    timeLimitSec: null,
    minVehicleCapacity: 2,
    isSignature: true,
    requiredLevel: 10,
  },
  {
    id: 'sig_11',
    title: 'Borivali Express to Gateway of India',
    titleHi: 'बोरीवली से गेटवे ऑफ इंडिया',
    pickupNodeId: 'borivali',
    dropNodeId: 'gateway',
    passengerCategory: 'Tourist',
    passengerName: 'The Verma Family',
    missionType: 'Long Distance',
    baseFare: 2250,
    bonusTipMax: 600,
    xpReward: 680,
    timeLimitSec: null,
    minVehicleCapacity: 4,
    isSignature: true,
    requiredLevel: 15,
  },
  {
    id: 'sig_12',
    title: 'Mulund to Chembur Monsoon Run',
    titleHi: 'मुलुंड से चेंबूर मॉनसून राइड',
    pickupNodeId: 'mulund',
    dropNodeId: 'chembur',
    passengerCategory: 'Office Worker',
    passengerName: 'Neha Joshi',
    missionType: 'Monsoon Express',
    baseFare: 1120,
    bonusTipMax: 340,
    xpReward: 380,
    timeLimitSec: 185,
    minVehicleCapacity: 1,
    isSignature: true,
    requiredLevel: 18,
  },
];

const PASSENGER_NAMES = [
  'Aarav Mehta',
  'Priya Nair',
  'Rohan Patil',
  'Sneha Kulkarni',
  'Imran Shaikh',
  'Vikram Sawant',
  'Kavita Iyer',
  'Nikhil Joshi',
  'Zoya Khan',
  'Rajeshwari Rao',
  'Devika Shetty',
  'Sameer Gokhale',
];

const CATEGORIES: PassengerCategory[] = [
  'Normal',
  'Tourist',
  'Family',
  'Student',
  'Office Worker',
  'Airport',
  'VIP',
];

export function generateDynamicMission(
  playerLevel: number,
  nearNodeId: string,
  weather: WeatherType,
  timeOfDay: TimeOfDay,
  vehicleCapacity: number,
  seedOffset = 0,
): MissionDefinition {
  const unlockedNodes = MUMBAI_NODES.filter((n) => n.unlockLevel <= Math.max(1, playerLevel));
  const pool = unlockedNodes.length >= 4 ? unlockedNodes : MUMBAI_NODES.slice(0, 12);

  // Pick a pickup near player or random unlocked node
  const nearNode = NODE_BY_ID[nearNodeId] || pool[0];
  const sortedByProximity = [...pool].sort((a, b) => {
    const da = Math.hypot(a.x - nearNode.x, a.z - nearNode.z);
    const db = Math.hypot(b.x - nearNode.x, b.z - nearNode.z);
    return da - db;
  });

  const pickupPool = sortedByProximity.slice(0, Math.min(6, sortedByProximity.length));
  const pickup = pickupPool[(Math.floor(Math.random() * pickupPool.length) + seedOffset) % pickupPool.length];

  const dropCandidates = pool.filter((n) => n.id !== pickup.id);
  const drop = dropCandidates[Math.floor(Math.random() * dropCandidates.length)];

  const route = findShortestPath(pickup.id, drop.id);
  const distKm = Math.max(0.4, route.totalDistanceM / 1000);

  let category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  if (drop.id === 'airport' || pickup.id === 'airport') category = 'Airport';
  else if (category === 'VIP' && playerLevel < 4) category = 'Office Worker';
  else if (category === 'Family' && vehicleCapacity < 3) category = 'Normal';

  let missionType: MissionType = 'Normal Ride';
  if (category === 'Airport') missionType = 'Airport Transfer';
  else if (category === 'VIP') missionType = 'VIP Escort';
  else if (weather === 'Heavy Monsoon' || weather === 'Thunderstorm') missionType = 'Monsoon Express';
  else if (timeOfDay === 'Night') missionType = 'Night Shift';
  else if (distKm > 0.7) missionType = 'Long Distance';
  else if (drop.isLandmark) missionType = 'Landmark Tour';

  const isTimed = Math.random() < 0.32 || missionType === 'Airport Transfer';
  const timeLimitSec = isTimed ? Math.round(Math.max(85, route.totalDistanceM / 6.5)) : null;

  const mult =
    (category === 'VIP' ? 1.55 : category === 'Airport' ? 1.35 : 1.0) *
    (missionType === 'Monsoon Express' ? 1.25 : 1.0) *
    (timeOfDay === 'Night' ? 1.2 : 1.0);

  const baseFare = Math.round((120 + distKm * 460) * mult);
  const bonusTipMax = Math.round(baseFare * 0.32);
  const xpReward = Math.round(70 + distKm * 180 * mult);

  const passengerName = PASSENGER_NAMES[Math.floor(Math.random() * PASSENGER_NAMES.length)];

  return {
    id: `dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    title: `${pickup.name} to ${drop.name}`,
    titleHi: `${pickup.nameHi} से ${drop.nameHi}`,
    pickupNodeId: pickup.id,
    dropNodeId: drop.id,
    passengerCategory: category,
    passengerName,
    missionType,
    baseFare,
    bonusTipMax,
    xpReward,
    timeLimitSec,
    minVehicleCapacity: category === 'Family' ? Math.min(vehicleCapacity, 4) : 1,
    requiredLevel: 1,
  };
}

export function createInitialDailyGoals(): DailyGoal[] {
  return [
    {
      id: 'dg_rides',
      label: 'Complete 3 Passenger Rides',
      labelHi: '3 यात्री सवारी पूरी करें',
      target: 3,
      progress: 0,
      rewardInr: 1200,
      rewardXp: 250,
      claimed: false,
    },
    {
      id: 'dg_safe',
      label: 'Finish 2 Collision-Free Rides',
      labelHi: 'बिना टक्कर के 2 सवारी पूरी करें',
      target: 2,
      progress: 0,
      rewardInr: 1500,
      rewardXp: 300,
      claimed: false,
    },
    {
      id: 'dg_dist',
      label: 'Drive 5 km Across Mumbai',
      labelHi: 'मुंबई में 5 किमी ड्राइव करें',
      target: 5,
      progress: 0,
      rewardInr: 1000,
      rewardXp: 200,
      claimed: false,
    },
  ];
}
