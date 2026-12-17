import { MumbaiEdge, MumbaiNode } from '../types/game';

export const MUMBAI_NODES: MumbaiNode[] = [
  // SOUTH MUMBAI (Level 1 starter zone)
  {
    id: 'colaba',
    name: 'Colaba',
    nameHi: 'कोलाबा',
    region: 'South Mumbai',
    x: -15,
    z: 655,
    unlockLevel: 1,
    hasFuelStation: true,
    description: 'Historic southern tip of Mumbai with cafes and colonial arcades.',
  },
  {
    id: 'gateway',
    name: 'Gateway of India',
    nameHi: 'गेटवे ऑफ इंडिया',
    region: 'South Mumbai',
    x: 75,
    z: 635,
    unlockLevel: 1,
    isLandmark: true,
    landmarkType: 'gateway',
    description: 'Iconic basalt arch overlooking the Arabian Sea harbour.',
  },
  {
    id: 'nariman_point',
    name: 'Nariman Point',
    nameHi: 'नरीमन पॉइंट',
    region: 'South Mumbai',
    x: -135,
    z: 560,
    unlockLevel: 1,
    hasTrafficSignal: true,
    description: 'Seafront financial towers at the southern sweep of Marine Drive.',
  },
  {
    id: 'churchgate',
    name: 'Churchgate',
    nameHi: 'चर्चगेट',
    region: 'South Mumbai',
    x: -85,
    z: 485,
    unlockLevel: 1,
    hasTrafficSignal: true,
    description: 'Western Railway terminus & Art Deco boulevards.',
  },
  {
    id: 'fort',
    name: 'Fort',
    nameHi: 'फोर्ट',
    region: 'South Mumbai',
    x: 35,
    z: 520,
    unlockLevel: 1,
    hasTrafficSignal: true,
    description: 'Heritage business quarter with Horniman Circle & Flora Fountain.',
  },
  {
    id: 'csmt',
    name: 'CSMT Station',
    nameHi: 'सीएसएमटी स्टेशन',
    region: 'South Mumbai',
    x: 80,
    z: 435,
    unlockLevel: 1,
    isLandmark: true,
    landmarkType: 'csmt',
    hasTrafficSignal: true,
    description: 'UNESCO Victorian Gothic railway terminus & central clocktower.',
  },
  {
    id: 'marine_drive',
    name: 'Marine Drive',
    nameHi: 'मरीन ड्राइव',
    region: 'South Mumbai',
    x: -170,
    z: 410,
    unlockLevel: 1,
    isLandmark: true,
    landmarkType: 'marine_drive',
    description: "The Queen's Necklace coastal promenade along Back Bay.",
  },
  {
    id: 'grant_road',
    name: 'Grant Road',
    nameHi: 'ग्रांट रोड',
    region: 'South Mumbai',
    x: -115,
    z: 305,
    unlockLevel: 1,
    hasTrafficSignal: true,
    description: 'Busy South Mumbai railway junction and heritage markets.',
  },
  {
    id: 'mumbai_central',
    name: 'Mumbai Central',
    nameHi: 'मुंबई सेंट्रल',
    region: 'South Mumbai',
    x: -55,
    z: 235,
    unlockLevel: 1,
    hasTrafficSignal: true,
    hasFuelStation: true,
    description: 'Major long-distance railway terminal and BEST bus hub.',
  },
  {
    id: 'byculla',
    name: 'Byculla',
    nameHi: 'भायखला',
    region: 'South Mumbai',
    x: 95,
    z: 255,
    unlockLevel: 1,
    hasTrafficSignal: true,
    description: 'Old mill quarter, botanical gardens, and eastern arterial road.',
  },
  {
    id: 'mahalaxmi',
    name: 'Mahalaxmi',
    nameHi: 'महालक्ष्मी',
    region: 'South Mumbai',
    x: -165,
    z: 185,
    unlockLevel: 1,
    hasTrafficSignal: true,
    description: 'Coastal racecourse junction leading toward Worli.',
  },
  {
    id: 'haji_ali',
    name: 'Haji Ali',
    nameHi: 'हाजी अली',
    region: 'South Mumbai',
    x: -250,
    z: 160,
    unlockLevel: 1,
    isLandmark: true,
    landmarkType: 'haji_ali',
    description: 'White marble shrine connected by a causeway into the Arabian Sea.',
  },

  // CENTRAL MUMBAI (Level 2-8)
  {
    id: 'worli_sea_face',
    name: 'Worli Sea Face',
    nameHi: 'वरली सी फेस',
    region: 'Central Mumbai',
    x: -215,
    z: 55,
    unlockLevel: 1,
    isLandmark: true,
    landmarkType: 'worli_sea_face',
    description: 'Breezy coastal promenade and southern gateway to the Sea Link.',
  },
  {
    id: 'worli',
    name: 'Worli',
    nameHi: 'वरली',
    region: 'Central Mumbai',
    x: -115,
    z: 55,
    unlockLevel: 2,
    hasTrafficSignal: true,
    description: 'Seafront commercial hub and arterial roundabout.',
  },
  {
    id: 'lower_parel',
    name: 'Lower Parel',
    nameHi: 'लोअर परेल',
    region: 'Central Mumbai',
    x: -35,
    z: 105,
    unlockLevel: 2,
    hasTrafficSignal: true,
    description: 'Glass corporate skyscrapers built over historic textile mills.',
  },
  {
    id: 'parel',
    name: 'Parel',
    nameHi: 'परेल',
    region: 'Central Mumbai',
    x: 65,
    z: 115,
    unlockLevel: 3,
    hasTrafficSignal: true,
    description: 'Central hospital & residential corridor along Dr. Ambedkar Road.',
  },
  {
    id: 'lalbaug',
    name: 'Lalbaug',
    nameHi: 'लालबाग',
    region: 'Central Mumbai',
    x: 115,
    z: 175,
    unlockLevel: 3,
    description: 'Vibrant spice markets and cultural heart of Central Mumbai.',
  },
  {
    id: 'prabhadevi',
    name: 'Prabhadevi',
    nameHi: 'प्रभादेवी',
    region: 'Central Mumbai',
    x: -135,
    z: -35,
    unlockLevel: 3,
    description: 'Coastal residential lanes leading to Siddhivinayak.',
  },
  {
    id: 'siddhivinayak',
    name: 'Siddhivinayak Temple',
    nameHi: 'सिद्धिविनायक मंदिर',
    region: 'Central Mumbai',
    x: -85,
    z: -70,
    unlockLevel: 3,
    isLandmark: true,
    landmarkType: 'siddhivinayak',
    description: 'Revered temple landmark with a gilded shikhara dome.',
  },
  {
    id: 'dadar',
    name: 'Dadar',
    nameHi: 'दादर',
    region: 'Central Mumbai',
    x: 15,
    z: -55,
    unlockLevel: 2,
    hasTrafficSignal: true,
    hasFuelStation: true,
    description: 'Bustling central transit hub connecting Western and Central lines.',
  },
  {
    id: 'matunga',
    name: 'Matunga',
    nameHi: 'माटुंगा',
    region: 'Central Mumbai',
    x: 95,
    z: -115,
    unlockLevel: 4,
    description: 'Leafy avenues, iconic South Indian cafes, and university campuses.',
  },
  {
    id: 'wadala',
    name: 'Wadala',
    nameHi: 'वडाला',
    region: 'Central Mumbai',
    x: 195,
    z: -45,
    unlockLevel: 4,
    hasTrafficSignal: true,
    description: 'Eastern Freeway interchange and harbour truck terminal.',
  },
  {
    id: 'sion',
    name: 'Sion',
    nameHi: 'सायन',
    region: 'Central Mumbai',
    x: 155,
    z: -185,
    unlockLevel: 5,
    hasTrafficSignal: true,
    description: 'Historic northern gate of Mumbai Island leading to the suburbs.',
  },

  // WESTERN MUMBAI (Level 4-15)
  {
    id: 'mahim',
    name: 'Mahim',
    nameHi: 'माहिम',
    region: 'Western Mumbai',
    x: -110,
    z: -165,
    unlockLevel: 4,
    hasTrafficSignal: true,
    description: 'Causeway crossing Mahim Creek into Bandra.',
  },
  {
    id: 'sea_link',
    name: 'Bandra-Worli Sea Link',
    nameHi: 'बांद्रा-वरली सी लिंक',
    region: 'Western Mumbai',
    x: -245,
    z: -120,
    unlockLevel: 2,
    isLandmark: true,
    landmarkType: 'sea_link',
    description: 'Cable-stayed engineering marvel spanning Mahim Bay.',
  },
  {
    id: 'bandra',
    name: 'Bandra',
    nameHi: 'बांद्रा',
    region: 'Western Mumbai',
    x: -185,
    z: -280,
    unlockLevel: 2,
    hasTrafficSignal: true,
    hasFuelStation: true,
    description: 'Queen of Suburbs with seafront promenades and boutique cafes.',
  },
  {
    id: 'bkc',
    name: 'Bandra Kurla Complex',
    nameHi: 'बांद्रा कुर्ला कॉम्प्लेक्स',
    region: 'Western Mumbai',
    x: -35,
    z: -290,
    unlockLevel: 4,
    hasTrafficSignal: true,
    description: "Mumbai's premier modern financial and diplomatic district.",
  },
  {
    id: 'khar',
    name: 'Khar',
    nameHi: 'खार',
    region: 'Western Mumbai',
    x: -170,
    z: -365,
    unlockLevel: 6,
    description: 'Tree-lined Linking Road shopping and residential hub.',
  },
  {
    id: 'santacruz',
    name: 'Santacruz',
    nameHi: 'सांताक्रूज़',
    region: 'Western Mumbai',
    x: -145,
    z: -440,
    unlockLevel: 6,
    hasTrafficSignal: true,
    description: 'Western Express Highway gateway to the domestic airport.',
  },
  {
    id: 'airport',
    name: 'Mumbai Airport',
    nameHi: 'मुंबई एयरपोर्ट',
    region: 'Western Mumbai',
    x: -25,
    z: -460,
    unlockLevel: 5,
    isLandmark: true,
    landmarkType: 'airport',
    hasFuelStation: true,
    description: 'Chhatrapati Shivaji Maharaj International Airport Terminal.',
  },
  {
    id: 'vile_parle',
    name: 'Vile Parle',
    nameHi: 'विले पार्ले',
    region: 'Western Mumbai',
    x: -140,
    z: -515,
    unlockLevel: 8,
    description: 'Vibrant college neighborhood bordering Juhu and the airport.',
  },
  {
    id: 'juhu_beach',
    name: 'Juhu Beach',
    nameHi: 'जुहू बीच',
    region: 'Western Mumbai',
    x: -255,
    z: -535,
    unlockLevel: 5,
    isLandmark: true,
    landmarkType: 'juhu_beach',
    description: 'Famous golden sands, street food stalls, and palm-fringed coast.',
  },
  {
    id: 'andheri',
    name: 'Andheri',
    nameHi: 'अंधेरी',
    region: 'Western Mumbai',
    x: -135,
    z: -595,
    unlockLevel: 5,
    hasTrafficSignal: true,
    hasFuelStation: true,
    description: 'Bustling western commercial & metro interchange.',
  },
  {
    id: 'goregaon',
    name: 'Goregaon',
    nameHi: 'गोरेगांव',
    region: 'Western Mumbai',
    x: -125,
    z: -670,
    unlockLevel: 10,
    hasTrafficSignal: true,
    description: 'Western highway corridor leading east to Aarey & Film City.',
  },
  {
    id: 'film_city',
    name: 'Film City',
    nameHi: 'फिल्म सिटी',
    region: 'Western Mumbai',
    x: 20,
    z: -685,
    unlockLevel: 10,
    isLandmark: true,
    landmarkType: 'film_city',
    description: 'Iconic Bollywood studio complex nestled in green Aarey hills.',
  },
  {
    id: 'malad',
    name: 'Malad',
    nameHi: 'मलाड',
    region: 'Western Mumbai',
    x: -145,
    z: -745,
    unlockLevel: 12,
    description: 'Malls, IT parks, and coastal Marve link road.',
  },
  {
    id: 'kandivali',
    name: 'Kandivali',
    nameHi: 'कांदिवली',
    region: 'Western Mumbai',
    x: -140,
    z: -815,
    unlockLevel: 14,
    description: 'Northern residential hub on the Western Express Highway.',
  },
  {
    id: 'borivali',
    name: 'Borivali',
    nameHi: 'बोरीवली',
    region: 'Western Mumbai',
    x: -135,
    z: -885,
    unlockLevel: 15,
    hasFuelStation: true,
    description: 'Northern gateway bordering Sanjay Gandhi National Park.',
  },

  // EASTERN MUMBAI (Level 7-18)
  {
    id: 'kurla',
    name: 'Kurla',
    nameHi: 'कुर्ला',
    region: 'Eastern Mumbai',
    x: 120,
    z: -305,
    unlockLevel: 7,
    hasTrafficSignal: true,
    description: 'Major eastern rail and LBS Marg junction.',
  },
  {
    id: 'chembur',
    name: 'Chembur',
    nameHi: 'चेंबूर',
    region: 'Eastern Mumbai',
    x: 255,
    z: -265,
    unlockLevel: 8,
    hasTrafficSignal: true,
    hasFuelStation: true,
    description: 'Eastern Freeway terminus with leafy residential gardens.',
  },
  {
    id: 'ghatkopar',
    name: 'Ghatkopar',
    nameHi: 'घाटकोपर',
    region: 'Eastern Mumbai',
    x: 215,
    z: -410,
    unlockLevel: 10,
    hasTrafficSignal: true,
    description: 'Eastern Metro hub linking Andheri to the eastern suburbs.',
  },
  {
    id: 'vikhroli',
    name: 'Vikhroli',
    nameHi: 'विक्रोली',
    region: 'Eastern Mumbai',
    x: 255,
    z: -515,
    unlockLevel: 12,
    description: 'Corporate campuses along the Eastern Express Highway.',
  },
  {
    id: 'powai',
    name: 'Powai',
    nameHi: 'पवई',
    region: 'Eastern Mumbai',
    x: 135,
    z: -555,
    unlockLevel: 11,
    hasTrafficSignal: true,
    description: 'Lakeside tech valley & neoclassical skyline.',
  },
  {
    id: 'bhandup',
    name: 'Bhandup',
    nameHi: 'भांडुप',
    region: 'Eastern Mumbai',
    x: 285,
    z: -620,
    unlockLevel: 15,
    description: 'Industrial & residential corridor along LBS Marg.',
  },
  {
    id: 'mulund',
    name: 'Mulund',
    nameHi: 'मुलुंड',
    region: 'Eastern Mumbai',
    x: 310,
    z: -720,
    unlockLevel: 18,
    hasFuelStation: true,
    description: 'Northeastern check naka and green hillside boundary.',
  },
];

export const MUMBAI_EDGES: MumbaiEdge[] = [
  // South Mumbai Loop & Streets
  { from: 'colaba', to: 'gateway', roadName: 'Apollo Bunder Road', lanes: 2, width: 14, speedLimitKmh: 50, isCoastal: true },
  { from: 'colaba', to: 'nariman_point', roadName: 'Cuffe Parade Link', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'gateway', to: 'fort', roadName: 'Mahatma Gandhi Road', lanes: 4, width: 16, speedLimitKmh: 50 },
  { from: 'nariman_point', to: 'churchgate', roadName: 'Barrister Rajni Patel Marg', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'nariman_point', to: 'marine_drive', roadName: 'Marine Drive Promenade', lanes: 6, width: 20, speedLimitKmh: 75, isCoastal: true },
  { from: 'churchgate', to: 'fort', roadName: 'Veer Nariman Road', lanes: 4, width: 16, speedLimitKmh: 50 },
  { from: 'churchgate', to: 'marine_drive', roadName: 'Maharshi Karve Road', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'fort', to: 'csmt', roadName: 'Dadabhai Naoroji Road', lanes: 4, width: 16, speedLimitKmh: 50 },
  { from: 'csmt', to: 'byculla', roadName: 'JJ Flyover / Mohammed Ali Road', lanes: 4, width: 18, speedLimitKmh: 70 },
  { from: 'csmt', to: 'mumbai_central', roadName: 'JSS Road', lanes: 2, width: 14, speedLimitKmh: 50 },
  { from: 'marine_drive', to: 'grant_road', roadName: 'Sardar Patel Road', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'marine_drive', to: 'mahalaxmi', roadName: 'Pedder Road Coastal Flyover', lanes: 4, width: 18, speedLimitKmh: 70, isCoastal: true },
  { from: 'grant_road', to: 'mumbai_central', roadName: 'Lamington Road', lanes: 4, width: 15, speedLimitKmh: 50 },
  { from: 'grant_road', to: 'mahalaxmi', roadName: 'Tardeo Road', lanes: 4, width: 15, speedLimitKmh: 55 },
  { from: 'mumbai_central', to: 'byculla', roadName: 'Sane Guruji Marg', lanes: 4, width: 15, speedLimitKmh: 55 },
  { from: 'mumbai_central', to: 'lower_parel', roadName: 'NM Joshi Marg', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'mahalaxmi', to: 'haji_ali', roadName: 'Haji Ali Causeway', lanes: 2, width: 12, speedLimitKmh: 40, isBridge: true, isCoastal: true },
  { from: 'mahalaxmi', to: 'worli_sea_face', roadName: 'Dr. Annie Besant Coastal Rd', lanes: 4, width: 18, speedLimitKmh: 70, isCoastal: true },
  { from: 'mahalaxmi', to: 'lower_parel', roadName: 'Mahalaxmi Flyover', lanes: 4, width: 16, speedLimitKmh: 65 },

  // Central Mumbai Network
  { from: 'byculla', to: 'lalbaug', roadName: 'Dr. BA Ambedkar Road', lanes: 4, width: 18, speedLimitKmh: 65 },
  { from: 'byculla', to: 'wadala', roadName: 'Eastern Freeway South', lanes: 6, width: 20, speedLimitKmh: 85, isBridge: true },
  { from: 'lalbaug', to: 'parel', roadName: 'Dr. BA Ambedkar Road', lanes: 4, width: 18, speedLimitKmh: 65 },
  { from: 'parel', to: 'lower_parel', roadName: 'Senapati Bapat Link', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'parel', to: 'dadar', roadName: 'Dadar TT Corridor', lanes: 4, width: 18, speedLimitKmh: 65 },
  { from: 'lower_parel', to: 'worli', roadName: 'G.K. Marg', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'lower_parel', to: 'dadar', roadName: 'Senapati Bapat Marg', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'worli', to: 'worli_sea_face', roadName: 'Khan Abdul Gaffar Khan Rd', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'worli', to: 'prabhadevi', roadName: 'Dr. Annie Besant Road', lanes: 4, width: 16, speedLimitKmh: 65 },
  { from: 'prabhadevi', to: 'siddhivinayak', roadName: 'SK Bole Marg', lanes: 2, width: 14, speedLimitKmh: 45 },
  { from: 'siddhivinayak', to: 'dadar', roadName: 'Ranade Road', lanes: 4, width: 15, speedLimitKmh: 50 },
  { from: 'siddhivinayak', to: 'mahim', roadName: 'Veer Savarkar Marg', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'dadar', to: 'matunga', roadName: 'King Circle Avenue', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'dadar', to: 'mahim', roadName: 'Lady Jamshedji Road', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'matunga', to: 'wadala', roadName: 'RAK Marg', lanes: 4, width: 15, speedLimitKmh: 60 },
  { from: 'matunga', to: 'sion', roadName: 'Dr. Ambedkar Highway', lanes: 4, width: 18, speedLimitKmh: 70 },
  { from: 'wadala', to: 'chembur', roadName: 'Eastern Freeway North', lanes: 6, width: 20, speedLimitKmh: 90, isBridge: true },
  { from: 'wadala', to: 'sion', roadName: 'Sion-Trombay Link', lanes: 4, width: 16, speedLimitKmh: 65 },

  // Bandra-Worli Sea Link & Mahim Crossing
  { from: 'worli_sea_face', to: 'sea_link', roadName: 'Bandra-Worli Sea Link South', lanes: 6, width: 22, speedLimitKmh: 100, isBridge: true, isCoastal: true },
  { from: 'sea_link', to: 'bandra', roadName: 'Bandra-Worli Sea Link North', lanes: 6, width: 22, speedLimitKmh: 100, isBridge: true, isCoastal: true },
  { from: 'mahim', to: 'bandra', roadName: 'Mahim Causeway', lanes: 4, width: 18, speedLimitKmh: 70, isBridge: true },
  { from: 'mahim', to: 'bkc', roadName: 'Dharavi-BKC Link', lanes: 4, width: 16, speedLimitKmh: 65 },
  { from: 'sion', to: 'bkc', roadName: 'Sion-Bandra Link Road', lanes: 4, width: 18, speedLimitKmh: 70 },
  { from: 'sion', to: 'kurla', roadName: 'LBS Marg South', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'sion', to: 'chembur', roadName: 'Sion-Trombay Highway', lanes: 4, width: 18, speedLimitKmh: 75 },

  // Western Suburbs
  { from: 'bandra', to: 'bkc', roadName: 'BKC Connector', lanes: 4, width: 18, speedLimitKmh: 75 },
  { from: 'bandra', to: 'khar', roadName: 'Hill Road / SV Road', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'bkc', to: 'kurla', roadName: 'Santacruz-Chembur Link', lanes: 4, width: 18, speedLimitKmh: 75 },
  { from: 'bkc', to: 'santacruz', roadName: 'Western Express Highway', lanes: 6, width: 22, speedLimitKmh: 85 },
  { from: 'khar', to: 'santacruz', roadName: 'SV Road', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'santacruz', to: 'airport', roadName: 'CSMIA Sahar Elevated Road', lanes: 6, width: 20, speedLimitKmh: 80, isBridge: true },
  { from: 'santacruz', to: 'vile_parle', roadName: 'Western Express Highway', lanes: 6, width: 22, speedLimitKmh: 85 },
  { from: 'airport', to: 'vile_parle', roadName: 'Airport Terminal Loop', lanes: 4, width: 16, speedLimitKmh: 60 },
  { from: 'airport', to: 'andheri', roadName: 'Andheri-Kurla Road', lanes: 4, width: 18, speedLimitKmh: 70 },
  { from: 'vile_parle', to: 'juhu_beach', roadName: 'Juhu Tara Road', lanes: 4, width: 15, speedLimitKmh: 55, isCoastal: true },
  { from: 'vile_parle', to: 'andheri', roadName: 'Western Express Highway', lanes: 6, width: 22, speedLimitKmh: 85 },
  { from: 'juhu_beach', to: 'andheri', roadName: 'JP Road', lanes: 4, width: 15, speedLimitKmh: 55 },
  { from: 'andheri', to: 'powai', roadName: 'JVLR (Jogeshwari-Vikhroli Link)', lanes: 4, width: 18, speedLimitKmh: 80 },
  { from: 'andheri', to: 'goregaon', roadName: 'Western Express Highway', lanes: 6, width: 22, speedLimitKmh: 90 },
  { from: 'goregaon', to: 'film_city', roadName: 'Film City Aarey Road', lanes: 2, width: 14, speedLimitKmh: 55 },
  { from: 'goregaon', to: 'malad', roadName: 'Western Express Highway', lanes: 6, width: 22, speedLimitKmh: 90 },
  { from: 'malad', to: 'kandivali', roadName: 'Western Express Highway', lanes: 6, width: 22, speedLimitKmh: 90 },
  { from: 'kandivali', to: 'borivali', roadName: 'Western Express Highway', lanes: 6, width: 22, speedLimitKmh: 90 },

  // Eastern Suburbs & Cross Links
  { from: 'kurla', to: 'chembur', roadName: 'Eastern Express Connector', lanes: 4, width: 16, speedLimitKmh: 65 },
  { from: 'kurla', to: 'ghatkopar', roadName: 'LBS Marg Central', lanes: 4, width: 16, speedLimitKmh: 65 },
  { from: 'chembur', to: 'ghatkopar', roadName: 'Eastern Express Highway', lanes: 6, width: 22, speedLimitKmh: 90 },
  { from: 'ghatkopar', to: 'vikhroli', roadName: 'Eastern Express Highway', lanes: 6, width: 22, speedLimitKmh: 90 },
  { from: 'ghatkopar', to: 'powai', roadName: 'Andheri-Ghatkopar Link', lanes: 4, width: 16, speedLimitKmh: 70 },
  { from: 'powai', to: 'vikhroli', roadName: 'JVLR East', lanes: 4, width: 18, speedLimitKmh: 80 },
  { from: 'powai', to: 'film_city', roadName: 'Aarey Forest Link', lanes: 2, width: 13, speedLimitKmh: 55 },
  { from: 'vikhroli', to: 'bhandup', roadName: 'Eastern Express Highway', lanes: 6, width: 22, speedLimitKmh: 90 },
  { from: 'bhandup', to: 'mulund', roadName: 'Eastern Express Highway', lanes: 6, width: 22, speedLimitKmh: 90 },
];

export const NODE_BY_ID: Record<string, MumbaiNode> = Object.fromEntries(
  MUMBAI_NODES.map((n) => [n.id, n]),
);

const ADJACENCY: Record<string, Array<{ to: string; dist: number; edge: MumbaiEdge }>> = {};
for (const n of MUMBAI_NODES) ADJACENCY[n.id] = [];
for (const e of MUMBAI_EDGES) {
  const a = NODE_BY_ID[e.from];
  const b = NODE_BY_ID[e.to];
  if (!a || !b) continue;
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  ADJACENCY[e.from].push({ to: e.to, dist, edge: e });
  ADJACENCY[e.to].push({ to: e.from, dist, edge: e });
}

export function getNeighbors(nodeId: string) {
  return ADJACENCY[nodeId] || [];
}

export function findNearestNode(x: number, z: number): MumbaiNode {
  let best = MUMBAI_NODES[0];
  let bestDistSq = Infinity;
  for (const n of MUMBAI_NODES) {
    const dx = n.x - x;
    const dz = n.z - z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = n;
    }
  }
  return best;
}

export function findShortestPath(
  startNodeId: string,
  endNodeId: string,
): { nodeIds: string[]; totalDistanceM: number } {
  if (startNodeId === endNodeId) {
    return { nodeIds: [startNodeId], totalDistanceM: 0 };
  }

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const visited = new Set<string>();

  for (const n of MUMBAI_NODES) {
    dist[n.id] = Infinity;
    prev[n.id] = null;
  }
  dist[startNodeId] = 0;

  while (true) {
    let u: string | null = null;
    let minD = Infinity;
    for (const n of MUMBAI_NODES) {
      if (!visited.has(n.id) && dist[n.id] < minD) {
        minD = dist[n.id];
        u = n.id;
      }
    }
    if (!u || u === endNodeId || minD === Infinity) break;
    visited.add(u);

    for (const nb of getNeighbors(u)) {
      if (visited.has(nb.to)) continue;
      const alt = dist[u] + nb.dist;
      if (alt < dist[nb.to]) {
        dist[nb.to] = alt;
        prev[nb.to] = u;
      }
    }
  }

  const path: string[] = [];
  let curr: string | null = endNodeId;
  while (curr) {
    path.unshift(curr);
    curr = prev[curr];
  }
  if (path[0] !== startNodeId) {
    return { nodeIds: [startNodeId, endNodeId], totalDistanceM: dist[endNodeId] || 300 };
  }
  return { nodeIds: path, totalDistanceM: dist[endNodeId] };
}

export function getEdgeBetween(aId: string, bId: string): MumbaiEdge | undefined {
  return MUMBAI_EDGES.find(
    (e) => (e.from === aId && e.to === bId) || (e.from === bId && e.to === aId),
  );
}
