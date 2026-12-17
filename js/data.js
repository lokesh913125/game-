// ───────────────────────────────────────────────────────────
//  RISE UP 3D — idle "Poor to Rich" data & balancing
// ───────────────────────────────────────────────────────────
export const GOAL = 1e9; // ₹100 Crore = 1 Arab
export const DAY_SECONDS = 60; // one in-game day = 60 real seconds

export const RANKS = [
  { min: -Infinity, name: 'Footpath Fakir', icon: '🥺' },
  { min: 1000, name: 'Street Hustler', icon: '🧢' },
  { min: 10000, name: 'Daily Wager', icon: '🛠️' },
  { min: 100000, name: 'Lakhpati', icon: '💵' },
  { min: 1000000, name: 'Middle Class', icon: '🏢' },
  { min: 10000000, name: 'Crorepati', icon: '💰' },
  { min: 100000000, name: 'Business Tycoon', icon: '🎩' },
  { min: 1000000000, name: 'Arabpati', icon: '👑' },
  { min: 10000000000, name: 'Kharabpati Legend', icon: '🌌' },
];

// time = seconds of study
export const EDUCATION = [
  { id: 0, name: '10th Pass', fee: 0, time: 0 },
  { id: 1, name: '12th Pass', fee: 2500, time: 45 },
  { id: 2, name: 'B.Tech Degree', fee: 60000, time: 120 },
  { id: 3, name: 'MBA', fee: 400000, time: 200 },
];

// pay = rupees per second while employed (tapping earns extra)
export const JOBS = [
  { id: 'beggar', name: 'Bheekh Maangna', icon: '🥣', pay: 1, need: {} },
  { id: 'rag', name: 'Kabadiwala', icon: '♻️', pay: 4, need: { item: 'sack' } },
  { id: 'shoe', name: 'Boot Polish', icon: '👞', pay: 9, need: { item: 'kit' } },
  { id: 'chai', name: 'Chaiwala', icon: '☕', pay: 20, need: { item: 'kettle' } },
  { id: 'delivery', name: 'Delivery Boy', icon: '🛵', pay: 45, need: { veh: 'bicycle' } },
  { id: 'clerk', name: 'Office Clerk', icon: '🗂️', pay: 110, need: { edu: 1 } },
  { id: 'driver', name: 'Cab Driver', icon: '🚕', pay: 180, need: { veh: 'hatch' } },
  { id: 'engineer', name: 'Software Engineer', icon: '💻', pay: 700, need: { edu: 2, item: 'laptop' } },
  { id: 'manager', name: 'Bank Manager', icon: '🏦', pay: 2600, need: { edu: 3 } },
  { id: 'ceo', name: 'Company CEO', icon: '🎩', pay: 14000, need: { edu: 3, biz: 3 } },
];

// mult = bonus on ALL income while owned
export const VEHICLES = [
  { id: 'bicycle', name: 'Cycle', icon: '🚲', price: 3500, mult: 0.02, color: 0x2a9d8f },
  { id: 'scooter', name: 'Scooty', icon: '🛵', price: 65000, mult: 0.04, color: 0xe63946 },
  { id: 'hatch', name: 'Hatchback', icon: '🚗', price: 550000, mult: 0.06, color: 0xf1faee },
  { id: 'suv', name: 'SUV', icon: '🚙', price: 1800000, mult: 0.08, color: 0x1d3557 },
  { id: 'sports', name: 'Sports Car', icon: '🏎️', price: 15000000, mult: 0.12, color: 0xffb703 },
  { id: 'hyper', name: 'Hypercar', icon: '🏁', price: 60000000, mult: 0.15, color: 0x7b2cbf },
  { id: 'heli', name: 'Helicopter', icon: '🚁', price: 250000000, mult: 0.2, color: 0x111111 },
];

// the best owned property becomes your home (shown in 3D)
export const PROPERTIES = [
  { id: 'footpath', name: 'Footpath', icon: '🛏️', price: 0, mult: 0, happy: 10, desc: 'Ek tarpaulin aur cardboard. Free!' },
  { id: 'shack', name: 'Jhopdi', icon: '🛖', price: 15000, mult: 0.05, happy: 25, desc: 'Tin ki chhat, par apni hai.' },
  { id: 'room', name: '1RK Chawl Room', icon: '🚪', price: 150000, mult: 0.1, happy: 38, desc: 'Ek kamra, bade sapne.' },
  { id: 'flat', name: '2BHK Flat', icon: '🏢', price: 2500000, mult: 0.2, happy: 52, desc: 'Society, lift aur watchman.' },
  { id: 'villa', name: 'Sea-View Villa', icon: '🏡', price: 20000000, mult: 0.35, happy: 66, desc: 'Pool, garden aur samundar.' },
  { id: 'penthouse', name: 'Sky Penthouse', icon: '🌆', price: 120000000, mult: 0.5, happy: 78, desc: 'Sabse oonchi building ka top floor.' },
  { id: 'mansion', name: 'Royal Mansion', icon: '🏰', price: 500000000, mult: 0.75, happy: 90, desc: 'Marble, sone ka gumbad, helipad.' },
  { id: 'island', name: 'Private Island', icon: '🏝️', price: 2000000000, mult: 1, happy: 100, desc: 'Poora island aapka.' },
];

// income = ₹/sec per level. cost of next level = price * 1.17^level
export const BUSINESSES = [
  { id: 'chai', name: 'Chai Tapri', icon: '☕', price: 5000, income: 9 },
  { id: 'panipuri', name: 'Pani Puri Cart', icon: '🥟', price: 25000, income: 38 },
  { id: 'kirana', name: 'Kirana Store', icon: '🏪', price: 150000, income: 190 },
  { id: 'cafe', name: 'Cafe & Bakery', icon: '🧁', price: 1000000, income: 1050 },
  { id: 'gymchain', name: 'Fitness Club', icon: '🏋️', price: 6000000, income: 5600 },
  { id: 'hotel', name: '5-Star Hotel', icon: '🏨', price: 40000000, income: 33000 },
  { id: 'tech', name: 'Tech Startup', icon: '🚀', price: 250000000, income: 180000 },
  { id: 'film', name: 'Film Studio', icon: '🎬', price: 1500000000, income: 1000000 },
  { id: 'airline', name: 'Airline', icon: '✈️', price: 10000000000, income: 6000000 },
];
export const BIZ_GROWTH = 1.17;
export const BIZ_MILESTONES = [10, 25, 50, 100]; // each doubles that business' income

// tool = needed for jobs, tap = % bonus to tapping, happy = happiness
export const ITEMS = [
  { id: 'sack', name: 'Kabaad ki Bori', icon: '🛍️', price: 150, tap: 0, happy: 0, tool: true, desc: 'Kabadiwala job ke liye.' },
  { id: 'kit', name: 'Boot Polish Kit', icon: '🧴', price: 800, tap: 0, happy: 1, tool: true, desc: 'Boot Polish job ke liye.' },
  { id: 'kettle', name: 'Chai ki Ketli', icon: '🫖', price: 2500, tap: 0, happy: 1, tool: true, desc: 'Chaiwala job ke liye.' },
  { id: 'phone', name: 'Smartphone', icon: '📱', price: 12000, tap: 0.1, happy: 4, desc: 'Stock market app unlock.' },
  { id: 'clothes', name: 'Branded Kapde', icon: '👕', price: 8000, tap: 0.1, happy: 4, desc: 'Phate kapdon ko bye-bye.' },
  { id: 'laptop', name: 'Laptop', icon: '💻', price: 55000, tap: 0.1, happy: 3, tool: true, desc: 'Software Engineer job ke liye.' },
  { id: 'shades', name: 'Aviator Chashma', icon: '🕶️', price: 25000, tap: 0.1, happy: 3, desc: 'Instant swag.' },
  { id: 'suit', name: 'Designer Suit', icon: '🤵', price: 200000, tap: 0.2, happy: 6, desc: 'Boss wali feeling.' },
  { id: 'chain', name: 'Sone ki Chain', icon: '📿', price: 600000, tap: 0.2, happy: 5, desc: 'Bhaari. Chamakdar.' },
  { id: 'chef', name: 'Personal Chef', icon: '👨‍🍳', price: 5000000, tap: 0, happy: 8, desc: 'Bhookh khud manage hogi (auto-eat).' },
  { id: 'watch', name: 'Luxury Watch', icon: '⌚', price: 4000000, tap: 0.3, happy: 6, desc: 'Time is money.' },
  { id: 'ring', name: 'Diamond Ring', icon: '💍', price: 30000000, tap: 0.4, happy: 6, desc: 'Dhoop me chamakti hai.' },
  { id: 'yacht', name: 'Super Yacht', icon: '🛥️', price: 800000000, tap: 0.5, happy: 10, desc: 'Island ke kinare khadi.' },
];

export const FOOD = [
  { id: 'chai', name: 'Cutting Chai', icon: '☕', price: 10, hunger: 6, energy: 10, happy: 0 },
  { id: 'vadapav', name: 'Vada Pav', icon: '🍔', price: 20, hunger: 20, energy: 2, happy: 1 },
  { id: 'thali', name: 'Full Thali', icon: '🍛', price: 150, hunger: 55, energy: 5, happy: 3 },
  { id: 'biryani', name: 'Biryani', icon: '🍚', price: 400, hunger: 70, energy: 5, happy: 6 },
  { id: 'pizza', name: 'Pizza Party', icon: '🍕', price: 2500, hunger: 80, energy: 10, happy: 12 },
  { id: 'royal', name: '5-Star Feast', icon: '🦞', price: 50000, hunger: 100, energy: 30, happy: 25 },
];

export const STOCKS = [
  { sym: 'CHAI', name: 'Chai Corp', price: 45, vol: 0.012, drift: 0.0004 },
  { sym: 'BTEC', name: 'BharatTech', price: 820, vol: 0.018, drift: 0.0006 },
  { sym: 'SURY', name: 'Surya Solar', price: 210, vol: 0.022, drift: 0.0007 },
  { sym: 'RCKT', name: 'Rocket Air', price: 1500, vol: 0.025, drift: 0.0003 },
  { sym: 'CRKT', name: 'Cricket Media', price: 330, vol: 0.016, drift: 0.0004 },
  { sym: 'DOGE', name: 'DesiCoin', price: 2.5, vol: 0.06, drift: 0.0002 },
];

export const ACHIEVEMENTS = [
  { id: 'tap100', name: 'Mehnati', icon: '👆', desc: '100 baar tap karo.' },
  { id: 'tap1000', name: 'Tap Machine', icon: '🔥', desc: '1,000 baar tap karo.' },
  { id: 'job', name: 'Pehli Naukri', icon: '💼', desc: 'Bheekh chhod ke pehli job lo.' },
  { id: 'wheels', name: 'Got Wheels', icon: '🚲', desc: 'Pehli gaadi kharido.' },
  { id: 'roof', name: 'Sar pe Chhat', icon: '🛖', desc: 'Pehla ghar kharido.' },
  { id: 'boss', name: 'Malik', icon: '🏪', desc: 'Pehla business kharido.' },
  { id: 'tycoon', name: 'Tycoon', icon: '🏭', desc: '5 alag business owner bano.' },
  { id: 'lakh', name: 'Lakhpati', icon: '💵', desc: '₹1 Lakh net worth.' },
  { id: 'crore', name: 'Crorepati', icon: '💰', desc: '₹1 Crore net worth.' },
  { id: 'arab', name: 'Arabpati', icon: '👑', desc: '₹100 Crore net worth — JEET GAYE!' },
  { id: 'trader', name: 'Dalal Street', icon: '📈', desc: 'Stocks se ₹1 Lakh profit.' },
  { id: 'mba', name: 'Padha Likha', icon: '🎓', desc: 'MBA poora karo.' },
  { id: 'sky', name: 'Sky King', icon: '🚁', desc: 'Helicopter kharido.' },
  { id: 'jackpot', name: 'Jackpot!', icon: '🎰', desc: 'Casino me jackpot jeeto.' },
  { id: 'honest', name: 'Imaandaar', icon: '😇', desc: 'Mila hua wallet wapas karo.' },
  { id: 'island', name: 'Island Owner', icon: '🏝️', desc: 'Private island kharido.' },
];

export const TIPS = [
  'Tip: Screen pe tap karo — har tap paisa deta hai!',
  'Tip: Business har second kamata hai, game band ho tab bhi.',
  'Tip: Bhookh kam ho to kamai aadhi ho jaati hai. Khana khate raho!',
  'Tip: Bada ghar aur gaadi saari kamai pe bonus dete hain.',
  'Tip: Business ke 10, 25, 50, 100 level pe kamai double hoti hai.',
  'Tip: 🎁 Free gift har kuch minute me milta hai.',
  'Tip: Bank me paisa rakho — roz 1% byaaj milta hai.',
];
