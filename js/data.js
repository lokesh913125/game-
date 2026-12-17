// ───────────────────────────────────────────────────────────
//  RISE UP 3D — static game data (catalogs, prices, balancing)
// ───────────────────────────────────────────────────────────

export const GOAL = 1e9; // ₹100 Crore = 1 Arab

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

export const EDUCATION = [
  { id: 0, name: '10th Pass', fee: 0, classes: 0 },
  { id: 1, name: '12th Pass', fee: 2500, classes: 3 },
  { id: 2, name: 'B.Tech Degree', fee: 60000, classes: 5 },
  { id: 3, name: 'MBA', fee: 400000, classes: 6 },
];

// type: gig (missions) | shift (work at Office Tower)
export const JOBS = [
  { id: 'scrap', name: 'Kabadiwala (Scrap Picker)', icon: '♻️', type: 'gig', edu: 0, needs: null,
    desc: 'Collect 5 scrap items around the city and sell them at the Scrap Yard.', pay: '₹40 / item' },
  { id: 'delivery', name: 'Delivery Rider', icon: '🛵', type: 'gig', edu: 0, needs: 'bike',
    desc: 'Pick up food orders and deliver them fast. Faster = tip!', pay: '₹120 – ₹600 / order' },
  { id: 'taxi', name: 'Taxi Driver', icon: '🚕', type: 'gig', edu: 0, needs: 'car',
    desc: 'Pick up passengers and drop them at their destination.', pay: '₹800 – ₹3,000 / ride' },
  { id: 'clerk', name: 'Office Assistant', icon: '🗂️', type: 'shift', edu: 1, needs: null, salary: 2500,
    desc: '8-hour shift at the Office Tower. Needs 12th Pass.', pay: '₹2,500 / shift' },
  { id: 'engineer', name: 'Software Engineer', icon: '💻', type: 'shift', edu: 2, needs: null, salary: 15000,
    desc: 'Write code, fix bugs, drink chai. Needs B.Tech.', pay: '₹15,000 / shift' },
  { id: 'manager', name: 'Bank Manager', icon: '🏦', type: 'shift', edu: 3, needs: null, salary: 45000,
    desc: 'Manage a whole branch. Needs MBA.', pay: '₹45,000 / shift' },
  { id: 'ceo', name: 'Corporate CEO', icon: '🎩', type: 'shift', edu: 3, needs: 'biz3', salary: 250000,
    desc: 'Run a corporation. Needs MBA + 3 businesses owned.', pay: '₹2,50,000 / shift' },
];

export const VEHICLES = [
  { id: 'bicycle', name: 'Bicycle', icon: '🚲', price: 3500, speed: 15, kind: 'bike', color: 0x2a9d8f },
  { id: 'scooter', name: 'Scooty', icon: '🛵', price: 65000, speed: 24, kind: 'bike', color: 0xe63946 },
  { id: 'hatch', name: 'Hatchback', icon: '🚗', price: 550000, speed: 32, kind: 'car', color: 0xf1faee },
  { id: 'suv', name: 'SUV', icon: '🚙', price: 1800000, speed: 36, kind: 'car', color: 0x1d3557 },
  { id: 'sports', name: 'Sports Car', icon: '🏎️', price: 15000000, speed: 50, kind: 'car', color: 0xffb703 },
  { id: 'hyper', name: 'Hypercar', icon: '🏁', price: 60000000, speed: 66, kind: 'car', color: 0x7b2cbf },
  { id: 'heli', name: 'Helicopter', icon: '🚁', price: 250000000, speed: 48, kind: 'heli', color: 0x111111 },
];

// comfort: energy % restored by sleep, happy: base happiness while living there
export const PROPERTIES = [
  { id: 'footpath', name: 'Footpath Corner', icon: '🛏️', price: 0, comfort: 55, happy: 15, desc: 'A tarp and a cardboard box. Free!' },
  { id: 'shack', name: 'Jhopdi (Slum Shack)', icon: '🛖', price: 15000, comfort: 70, happy: 28, desc: 'Tin roof, but it is yours.' },
  { id: 'room', name: '1RK Chawl Room', icon: '🚪', price: 150000, comfort: 80, happy: 40, desc: 'One room, one kitchen, big dreams.' },
  { id: 'flat', name: '2BHK Flat', icon: '🏢', price: 2500000, comfort: 90, happy: 55, desc: 'Society flat with a lift and a watchman.' },
  { id: 'villa', name: 'Sea-View Villa', icon: '🏡', price: 20000000, comfort: 100, happy: 70, desc: 'Pool, garden and a view of the sea.' },
  { id: 'penthouse', name: 'Sky Penthouse', icon: '🌆', price: 120000000, comfort: 100, happy: 82, desc: 'Top floor of the tallest tower.' },
  { id: 'mansion', name: 'Royal Mansion', icon: '🏰', price: 500000000, comfort: 100, happy: 92, desc: 'Marble everything. Helipad included.' },
  { id: 'island', name: 'Private Island', icon: '🏝️', price: 2000000000, comfort: 100, happy: 100, desc: 'Your own island. Reach it by the bridge or helicopter.' },
];

// income per game-day at level 1; each level +45% income, upgrade cost = price * 0.6 * level
export const BUSINESSES = [
  { id: 'chai', name: 'Chai Tapri', icon: '☕', price: 8000, income: 1400 },
  { id: 'panipuri', name: 'Pani Puri Cart', icon: '🥟', price: 25000, income: 4000 },
  { id: 'kirana', name: 'Kirana Store', icon: '🏪', price: 200000, income: 28000 },
  { id: 'cafe', name: 'Cafe & Bakery', icon: '🧁', price: 1200000, income: 150000 },
  { id: 'gymchain', name: 'Fitness Club', icon: '🏋️', price: 6000000, income: 700000 },
  { id: 'hotel', name: '5-Star Hotel', icon: '🏨', price: 30000000, income: 3200000 },
  { id: 'tech', name: 'Tech Startup', icon: '🚀', price: 120000000, income: 12000000 },
  { id: 'film', name: 'Film Studio', icon: '🎬', price: 500000000, income: 46000000 },
  { id: 'airline', name: 'Airline', icon: '✈️', price: 2000000000, income: 170000000 },
];
export const BIZ_MAX_LEVEL = 10;

export const ITEMS = [
  { id: 'phone', name: 'Smartphone', icon: '📱', price: 12000, happy: 4, desc: 'Unlocks Bank & Stocks apps on your phone (press P).' },
  { id: 'clothes', name: 'Branded Clothes', icon: '👕', price: 6000, happy: 4, desc: 'No more torn shirt. Looks fresh!' },
  { id: 'shades', name: 'Aviator Shades', icon: '🕶️', price: 25000, happy: 3, desc: 'Instant swag.' },
  { id: 'suit', name: 'Designer Suit', icon: '🤵', price: 150000, happy: 6, desc: 'Dress like the boss you are.' },
  { id: 'chain', name: 'Gold Chain', icon: '📿', price: 400000, happy: 5, desc: 'Heavy. Shiny. Necessary.' },
  { id: 'watch', name: 'Luxury Watch', icon: '⌚', price: 2500000, happy: 6, desc: 'Time is money. Literally.' },
  { id: 'ring', name: 'Diamond Ring', icon: '💍', price: 15000000, happy: 6, desc: 'Sparkles in the sunlight.' },
  { id: 'yacht', name: 'Super Yacht', icon: '🛥️', price: 400000000, happy: 8, desc: 'Docked at the island pier.' },
];

export const FOOD = {
  dhaba: [
    { id: 'chai', name: 'Cutting Chai', icon: '☕', price: 10, hunger: 5, energy: 8, happy: 1 },
    { id: 'vadapav', name: 'Vada Pav', icon: '🍔', price: 20, hunger: 18, energy: 2, happy: 1 },
    { id: 'thali', name: 'Full Thali', icon: '🍛', price: 120, hunger: 50, energy: 5, happy: 3 },
    { id: 'biryani', name: 'Biryani', icon: '🍚', price: 250, hunger: 65, energy: 5, happy: 6 },
  ],
  restaurant: [
    { id: 'pizza', name: 'Wood-fired Pizza', icon: '🍕', price: 900, hunger: 60, energy: 5, happy: 8 },
    { id: 'sushi', name: 'Sushi Platter', icon: '🍣', price: 4000, hunger: 70, energy: 10, happy: 14 },
    { id: 'royal', name: 'Royal Feast', icon: '🦞', price: 25000, hunger: 100, energy: 25, happy: 25 },
  ],
};

export const STOCKS = [
  { sym: 'CHAI', name: 'Chai Corp', price: 45, vol: 0.012, drift: 0.0004 },
  { sym: 'BTEC', name: 'BharatTech', price: 820, vol: 0.018, drift: 0.0006 },
  { sym: 'SURY', name: 'Surya Solar', price: 210, vol: 0.022, drift: 0.0007 },
  { sym: 'RCKT', name: 'Rocket Air', price: 1500, vol: 0.025, drift: 0.0003 },
  { sym: 'CRKT', name: 'Cricket Media', price: 330, vol: 0.016, drift: 0.0004 },
  { sym: 'DOGE', name: 'DesiCoin', price: 2.5, vol: 0.06, drift: 0.0002 },
];

export const ACHIEVEMENTS = [
  { id: 'first', name: 'First Kamai', icon: '🪙', desc: 'Earn your first rupee from a job.' },
  { id: 'langar', name: 'Blessed', icon: '🙏', desc: 'Eat at the temple langar.' },
  { id: 'wheels', name: 'Got Wheels', icon: '🚲', desc: 'Buy your first vehicle.' },
  { id: 'roof', name: 'A Roof At Last', icon: '🛖', desc: 'Buy your first property.' },
  { id: 'lakh', name: 'Lakhpati', icon: '💵', desc: 'Reach ₹1 Lakh net worth.' },
  { id: 'crore', name: 'Crorepati', icon: '💰', desc: 'Reach ₹1 Crore net worth.' },
  { id: 'arab', name: 'Arabpati', icon: '👑', desc: 'Reach ₹100 Crore net worth — you WON!' },
  { id: 'boss', name: 'Malik', icon: '🏪', desc: 'Own your first business.' },
  { id: 'tycoon', name: 'Tycoon', icon: '🏭', desc: 'Own 5 different businesses.' },
  { id: 'trader', name: 'Dalal Street', icon: '📈', desc: 'Make ₹1 Lakh profit from stocks.' },
  { id: 'mba', name: 'Padha Likha', icon: '🎓', desc: 'Complete your MBA.' },
  { id: 'sky', name: 'Sky King', icon: '🚁', desc: 'Buy the helicopter.' },
  { id: 'coins', name: 'Treasure Hunter', icon: '🏅', desc: 'Find 20 golden coins.' },
  { id: 'jackpot', name: 'Jackpot!', icon: '🎰', desc: 'Win a jackpot at the casino.' },
  { id: 'fit', name: 'Bahubali', icon: '💪', desc: 'Reach fitness level 10.' },
  { id: 'island', name: 'Island Owner', icon: '🏝️', desc: 'Buy the private island.' },
];

export const TIPS = [
  'Tip: The temple gives free langar (food) once a day — great when you are broke!',
  'Tip: Golden coins are hidden all over the city. Some are on rooftops…',
  'Tip: Keep money in the bank — pickpockets love full pockets at night.',
  'Tip: Businesses pay you every hour, even while you sleep.',
  'Tip: Buy a smartphone to trade stocks from anywhere.',
  'Tip: Better homes give more energy and happiness when you sleep.',
  'Tip: Happy workers earn more. Happiness boosts your job pay.',
  'Tip: Click the big map in your phone to set a GPS waypoint.',
];
