// ───────────────────────────────────────────────────────────
//  RISE UP — Poor to Rich life sim: data & balancing
//  All money values are realistic Indian rupees. Income is per MONTH.
// ───────────────────────────────────────────────────────────
export const GOAL = 1e9;          // ₹100 Crore = 1 Arab
export const MONTH_SECONDS = 6;   // one in-game month = 6 real seconds at 1x
export const START_AGE = 18;
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const RANKS = [
  { min: -Infinity, name: 'Footpath Fakir', icon: '🥺' },
  { min: 10000, name: 'Street Hustler', icon: '🧢' },
  { min: 100000, name: 'Lakhpati', icon: '💵' },
  { min: 1000000, name: 'Middle Class', icon: '🏢' },
  { min: 10000000, name: 'Crorepati', icon: '💰' },
  { min: 100000000, name: 'Business Tycoon', icon: '🎩' },
  { min: 1000000000, name: 'Arabpati', icon: '👑' },
  { min: 10000000000, name: 'Kharabpati Legend', icon: '🌌' },
];

// months = course length; fee is paid once at admission
export const EDUCATION = [
  { id: 0, name: '10th Pass', fee: 0, months: 0, smarts: 0 },
  { id: 1, name: '12th Pass (Open School)', fee: 12000, months: 12, smarts: 10 },
  { id: 2, name: 'B.Tech / Graduation', fee: 350000, months: 36, smarts: 20 },
  { id: 3, name: 'MBA', fee: 1800000, months: 24, smarts: 20 },
];

// pay = ₹ per month (base). +8% for every full year in the same job (max +80%)
export const JOBS = [
  { id: 'none', name: 'Berozgaar', icon: '🛋️', pay: 0, need: {}, hidden: true },
  { id: 'beggar', name: 'Bheekh Maangna', icon: '🥣', pay: 2500, need: {} },
  { id: 'rag', name: 'Kabadiwala', icon: '♻️', pay: 6500, need: { item: 'sack' } },
  { id: 'shoe', name: 'Boot Polish', icon: '👞', pay: 9000, need: { item: 'kit' } },
  { id: 'chai', name: 'Chaiwala', icon: '☕', pay: 14000, need: { item: 'kettle' } },
  { id: 'delivery', name: 'Delivery Partner', icon: '🛵', pay: 21000, need: { veh: 'bicycle', item: 'phone' } },
  { id: 'clerk', name: 'Office Clerk', icon: '🗂️', pay: 28000, need: { edu: 1 } },
  { id: 'driver', name: 'Cab Driver (apni car)', icon: '🚕', pay: 45000, need: { veh: 'hatch' } },
  { id: 'engineer', name: 'Software Engineer', icon: '💻', pay: 125000, need: { edu: 2, item: 'laptop', smarts: 45 } },
  { id: 'manager', name: 'Bank Manager', icon: '🏦', pay: 320000, need: { edu: 3, smarts: 60 } },
  { id: 'ceo', name: 'Company CEO', icon: '🎩', pay: 2500000, need: { edu: 3, biz: 3, smarts: 70 } },
];

// cost = running cost per month (fuel, insurance, service). Value drops 1%/month (min 35%).
export const VEHICLES = [
  { id: 'bicycle', name: 'Cycle', icon: '🚲', price: 7000, cost: 100, happy: 2, color: 0x2a9d8f },
  { id: 'scooter', name: 'Scooty', icon: '🛵', price: 95000, cost: 2500, happy: 4, color: 0xe63946 },
  { id: 'hatch', name: 'Hatchback', icon: '🚗', price: 650000, cost: 9000, happy: 6, color: 0xf1faee },
  { id: 'suv', name: 'SUV', icon: '🚙', price: 2200000, cost: 20000, happy: 9, color: 0x1d3557 },
  { id: 'sports', name: 'Sports Car', icon: '🏎️', price: 15000000, cost: 120000, happy: 13, color: 0xffb703 },
  { id: 'hyper', name: 'Hypercar', icon: '🏁', price: 120000000, cost: 600000, happy: 16, color: 0x7b2cbf },
  { id: 'heli', name: 'Helicopter', icon: '🚁', price: 400000000, cost: 2500000, happy: 20, color: 0x111111 },
];

// rent = monthly rent if you don't buy. Owned homes cost ~0.08%/month upkeep and appreciate ~0.5%/month.
export const PROPERTIES = [
  { id: 'footpath', name: 'Footpath', icon: '🛏️', price: 0, rent: 0, happy: 0, desc: 'Ek tarpaulin aur cardboard. Free!' },
  { id: 'shack', name: 'Jhopdi', icon: '🛖', price: 120000, rent: 1500, happy: 12, desc: 'Tin ki chhat, par chhat to hai.' },
  { id: 'room', name: '1RK Chawl Room', icon: '🚪', price: 1500000, rent: 6000, happy: 22, desc: 'Ek kamra, bade sapne.' },
  { id: 'flat', name: '2BHK Flat', icon: '🏢', price: 9000000, rent: 28000, happy: 34, desc: 'Society, lift aur watchman.' },
  { id: 'villa', name: 'Sea-View Villa', icon: '🏡', price: 60000000, rent: 220000, happy: 46, desc: 'Pool, garden aur samundar.' },
  { id: 'penthouse', name: 'Sky Penthouse', icon: '🌆', price: 250000000, rent: 900000, happy: 55, desc: 'Sabse oonchi building ka top floor.' },
  { id: 'mansion', name: 'Royal Mansion', icon: '🏰', price: 1200000000, rent: 0, happy: 64, desc: 'Marble, sone ka gumbad, helipad.' },
  { id: 'island', name: 'Private Island', icon: '🏝️', price: 5000000000, rent: 0, happy: 72, desc: 'Poora island aapka.' },
];

// profit = ₹ per month per branch. Next branch costs price * 1.15^branches.
export const BUSINESSES = [
  { id: 'chai', name: 'Chai Tapri', icon: '☕', price: 60000, profit: 9000 },
  { id: 'panipuri', name: 'Pani Puri Cart', icon: '🥟', price: 250000, profit: 32000 },
  { id: 'kirana', name: 'Kirana Store', icon: '🏪', price: 1500000, profit: 150000 },
  { id: 'cafe', name: 'Cafe & Bakery', icon: '🧁', price: 8000000, profit: 700000 },
  { id: 'gymchain', name: 'Fitness Club', icon: '🏋️', price: 40000000, profit: 3000000 },
  { id: 'hotel', name: '5-Star Hotel', icon: '🏨', price: 250000000, profit: 16000000 },
  { id: 'tech', name: 'Tech Startup', icon: '🚀', price: 1500000000, profit: 85000000 },
  { id: 'film', name: 'Film Studio', icon: '🎬', price: 8000000000, profit: 400000000 },
  { id: 'airline', name: 'Airline', icon: '✈️', price: 50000000000, profit: 2200000000 },
];
export const BIZ_GROWTH = 1.15;
export const BIZ_MILESTONES = [10, 25, 50]; // each doubles that business' profit

// happy = permanent happiness bonus while owned; looks = looks bonus
export const ITEMS = [
  { id: 'sack', cat: 'tool', name: 'Kabaad ki Bori', icon: '🛍️', price: 200, happy: 0, desc: 'Kabadiwala job ke liye.' },
  { id: 'kit', cat: 'tool', name: 'Boot Polish Kit', icon: '🧴', price: 900, happy: 0, desc: 'Boot Polish job ke liye.' },
  { id: 'kettle', cat: 'tool', name: 'Chai ki Ketli + Stove', icon: '🫖', price: 3500, happy: 1, desc: 'Chaiwala job ke liye.' },
  { id: 'phone', cat: 'gadget', name: 'Smartphone', icon: '📱', price: 12000, happy: 3, desc: 'Delivery job, dating app aur share market.' },
  { id: 'laptop', cat: 'gadget', name: 'Laptop', icon: '💻', price: 60000, happy: 2, smarts: 5, desc: 'Software job ke liye zaroori.' },
  { id: 'console', cat: 'gadget', name: 'Gaming Console', icon: '🎮', price: 55000, happy: 5, desc: 'Weekend sorted.' },
  { id: 'tv', cat: 'gadget', name: '85" Smart TV', icon: '📺', price: 350000, happy: 4, desc: 'Ghar pe cinema.' },
  { id: 'clothes', cat: 'fashion', name: 'Branded Kapde', icon: '👕', price: 15000, happy: 3, looks: 8, desc: 'Phate kapdon ko bye-bye.' },
  { id: 'shades', cat: 'fashion', name: 'Aviator Chashma', icon: '🕶️', price: 25000, happy: 2, looks: 4, desc: 'Instant swag.' },
  { id: 'suit', cat: 'fashion', name: 'Designer Suit', icon: '🤵', price: 250000, happy: 4, looks: 10, desc: 'Boss wali feeling.' },
  { id: 'chain', cat: 'luxury', name: 'Sone ki Chain', icon: '📿', price: 800000, happy: 4, looks: 3, desc: 'Bhaari. Chamakdar.' },
  { id: 'watch', cat: 'luxury', name: 'Luxury Watch', icon: '⌚', price: 4000000, happy: 5, looks: 3, desc: 'Time is money.' },
  { id: 'ring', cat: 'luxury', name: 'Diamond Ring', icon: '💍', price: 15000000, happy: 5, desc: 'Dhoop me chamakti hai.' },
  { id: 'art', cat: 'luxury', name: 'Famous Painting', icon: '🖼️', price: 80000000, happy: 6, desc: 'Value badhti rehti hai.' },
  { id: 'yacht', cat: 'luxury', name: 'Super Yacht', icon: '🛥️', price: 1500000000, happy: 10, desc: 'Villa ya island ke kinare khadi.' },
];

// monthly food plan
export const FOOD = [
  { id: 'cheap', name: 'Sasta Khana', icon: '🍞', cost: 1800, health: -1.2, happy: -4 },
  { id: 'home', name: 'Ghar ka Khana', icon: '🍛', cost: 5000, health: 0, happy: 0 },
  { id: 'healthy', name: 'Healthy Diet', icon: '🥗', cost: 15000, health: 0.8, happy: 2 },
  { id: 'premium', name: 'Personal Chef', icon: '👨‍🍳', cost: 150000, health: 1.5, happy: 6 },
];

export const VACATIONS = [
  { id: 'gaon', name: 'Gaon ki Yatra', icon: '🌾', cost: 3000, happy: 12 },
  { id: 'goa', name: 'Goa Trip', icon: '🏖️', cost: 35000, happy: 22 },
  { id: 'manali', name: 'Manali Snow Trip', icon: '🏔️', cost: 60000, happy: 26 },
  { id: 'dubai', name: 'Dubai Shopping', icon: '🏙️', cost: 250000, happy: 32, abroad: true },
  { id: 'europe', name: 'Europe Tour', icon: '🗼', cost: 900000, happy: 40, abroad: true },
  { id: 'maldives', name: 'Maldives Water Villa', icon: '🏝️', cost: 2500000, happy: 48, abroad: true },
];

export const STOCKS = [
  { sym: 'CHAI', name: 'Chai Corp', price: 45, vol: 0.012, drift: 0.0004 },
  { sym: 'BTEC', name: 'BharatTech', price: 820, vol: 0.018, drift: 0.0006 },
  { sym: 'SURY', name: 'Surya Solar', price: 210, vol: 0.022, drift: 0.0007 },
  { sym: 'RCKT', name: 'Rocket Air', price: 1500, vol: 0.025, drift: 0.0003 },
  { sym: 'GOLD', name: 'Sona (per gram)', price: 7200, vol: 0.006, drift: 0.0005 },
  { sym: 'DOGE', name: 'DesiCoin (crypto)', price: 2.5, vol: 0.06, drift: 0.0002 },
];

export const NAMES_F = ['Priya', 'Anjali', 'Neha', 'Pooja', 'Sneha', 'Kavya', 'Riya', 'Simran', 'Aisha', 'Meera', 'Tanvi', 'Zoya'];
export const NAMES_M = ['Rahul', 'Arjun', 'Vikram', 'Aman', 'Rohan', 'Karan', 'Imran', 'Aditya', 'Kabir', 'Dev', 'Sahil', 'Yash'];

export const ACHIEVEMENTS = [
  { id: 'job', name: 'Pehli Naukri', icon: '💼', desc: 'Bheekh chhod ke pehli job lo.' },
  { id: 'wheels', name: 'Got Wheels', icon: '🚲', desc: 'Pehli gaadi kharido.' },
  { id: 'roof', name: 'Apna Ghar', icon: '🔑', desc: 'Pehla ghar khareedo (kiraya nahi).' },
  { id: 'boss', name: 'Malik', icon: '🏪', desc: 'Pehla business kharido.' },
  { id: 'tycoon', name: 'Tycoon', icon: '🏭', desc: '5 alag business ke malik bano.' },
  { id: 'lakh', name: 'Lakhpati', icon: '💵', desc: '₹1 Lakh net worth.' },
  { id: 'crore', name: 'Crorepati', icon: '💰', desc: '₹1 Crore net worth.' },
  { id: 'arab', name: 'Arabpati', icon: '👑', desc: '₹100 Crore net worth — JEET GAYE!' },
  { id: 'love', name: 'Shaadi Mubarak', icon: '💒', desc: 'Shaadi karo.' },
  { id: 'parent', name: 'Maa/Baap Bane', icon: '👶', desc: 'Pehla bachcha.' },
  { id: 'travel', name: 'Videsh Yatra', icon: '✈️', desc: 'Videsh ghoom ke aao.' },
  { id: 'trader', name: 'Dalal Street', icon: '📈', desc: 'Stocks se ₹1 Lakh profit.' },
  { id: 'mba', name: 'Padha Likha', icon: '🎓', desc: 'MBA poora karo.' },
  { id: 'fit', name: 'Fit India', icon: '💪', desc: 'Health 90+ karo.' },
  { id: 'sky', name: 'Sky King', icon: '🚁', desc: 'Helicopter kharido.' },
  { id: 'jackpot', name: 'Jackpot!', icon: '🎰', desc: 'Casino me jackpot jeeto.' },
  { id: 'honest', name: 'Imaandaar', icon: '😇', desc: 'Mila hua wallet wapas karo.' },
  { id: 'island', name: 'Island Owner', icon: '🏝️', desc: 'Private island kharido.' },
  { id: 'old', name: 'Lambi Umar', icon: '👴', desc: '80 saal tak jiyo.' },
  { id: 'legacy', name: 'Khandaan', icon: '🧬', desc: 'Agli peedhi ke roop me khelo.' },
];

export const TIPS = [
  'Tip: Har mahine salary + business profit aata hai, aur kharche (kiraya, khana, gaadi, EMI, tax) katte hain.',
  'Tip: Kiraye pe rehna sasta hai, par khareeda hua ghar har saal ~6% mehnga hota hai.',
  'Tip: Ek hi job me har saal 8% increment milta hai.',
  'Tip: Healthy khana aur gym se health badhti hai — lambi umar = zyada kamai.',
  'Tip: Bank me paisa rakho — 6.5% saalana byaaj, aur jebkatre se bhi safe.',
  'Tip: Business ki 10, 25, 50 branches pe profit double hota hai.',
  'Tip: Rishte nibhao — partner aur parents ka pyaar mahine-mahine kam hota hai.',
  'Tip: ⏩ button se time tez chalao.',
];
