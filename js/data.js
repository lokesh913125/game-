// ───────────────────────────────────────────────────────────
//  RISE UP — Poor to Rich life sim: data & balancing
//  You are an orphan (anath) who left the orphanage at 14.
//  All money values are realistic Indian rupees. Income is per MONTH.
// ───────────────────────────────────────────────────────────
export const GOAL = 1e9;          // ₹100 Crore = 1 Arab
export const MONTH_SECONDS = 6;   // one in-game month = 6 real seconds at 1x
export const START_AGE = 14;
export const ADULT = 18;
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

// degrees: one at a time, months long, fee paid at admission
export const EDUCATION = [
  { id: 0, name: '8th Pass (Anathalay school)', fee: 0, months: 0, smarts: 0 },
  { id: 1, name: '10th Pass (Open School)', fee: 3000, months: 12, smarts: 8 },
  { id: 2, name: '12th Pass', fee: 12000, months: 12, smarts: 10 },
  { id: 3, name: 'Graduation / B.Tech', fee: 350000, months: 36, smarts: 20 },
  { id: 4, name: 'MBA', fee: 1800000, months: 24, smarts: 20 },
];

// short courses: can run alongside a degree
export const COURSES = [
  { id: 'license', name: 'Driving License', icon: '🪪', fee: 2500, months: 1, smarts: 0, minAge: 18, desc: 'Scooty/car chalane aur driver job ke liye zaroori.' },
  { id: 'english', name: 'Spoken English', icon: '🗣️', fee: 8000, months: 3, smarts: 5, desc: 'Confidence + 🧠. Waiter/clerk me kaam aata hai.' },
  { id: 'computer', name: 'Computer Course', icon: '🖥️', fee: 15000, months: 4, smarts: 6, desc: 'Office Clerk job ke liye zaroori.' },
  { id: 'coding', name: 'Coding Bootcamp', icon: '👨‍💻', fee: 120000, months: 6, smarts: 10, minAge: 16, desc: 'Dimaag tez. Engineer banne me madad.' },
  { id: 'pilot', name: 'Pilot Training', icon: '🛫', fee: 4500000, months: 18, smarts: 8, minAge: 18, edu: 2, desc: '12th ke baad. Pilot job ke liye.' },
];

// pay = ₹ per month (base). +8% for every full year in the same job (max +80%)
export const JOBS = [
  { id: 'none', name: 'Berozgaar', icon: '🛋️', pay: 0, need: {}, hidden: true },
  { id: 'beggar', name: 'Bheekh Maangna', icon: '🥣', pay: 2500, need: {} },
  { id: 'rag', name: 'Kabadiwala', icon: '♻️', pay: 6500, need: { item: 'sack' } },
  { id: 'shoe', name: 'Boot Polish', icon: '👞', pay: 9000, need: { item: 'kit' } },
  { id: 'waiter', name: 'Dhaba Waiter', icon: '🍽️', pay: 11000, need: { age: 15 } },
  { id: 'chai', name: 'Chaiwala', icon: '☕', pay: 14000, need: { item: 'kettle' } },
  { id: 'guard', name: 'Security Guard', icon: '💂', pay: 16000, need: { age: 18, edu: 1 } },
  { id: 'delivery', name: 'Delivery Partner', icon: '🛵', pay: 21000, need: { age: 18, veh: 'bicycle', item: 'phone' } },
  { id: 'clerk', name: 'Office Clerk', icon: '🗂️', pay: 28000, need: { age: 18, edu: 2, course: 'computer' } },
  { id: 'driver', name: 'Cab Driver (apni car)', icon: '🚕', pay: 45000, need: { veh: 'hatch', course: 'license' } },
  { id: 'teacher', name: 'School Teacher', icon: '👩‍🏫', pay: 55000, need: { age: 21, edu: 3, course: 'english' } },
  { id: 'engineer', name: 'Software Engineer', icon: '💻', pay: 125000, need: { age: 21, edu: 3, item: 'laptop', smarts: 45 } },
  { id: 'manager', name: 'Bank Manager', icon: '🏦', pay: 320000, need: { age: 24, edu: 4, smarts: 60 } },
  { id: 'pilot', name: 'Airline Pilot', icon: '👨‍✈️', pay: 500000, need: { age: 21, course: 'pilot', smarts: 50 } },
  { id: 'ceo', name: 'Company CEO', icon: '🎩', pay: 2500000, need: { age: 25, edu: 4, biz: 3, smarts: 70 } },
];

// cost = running cost per month (fuel, service). Value drops 1%/month (min 35%). All but the cycle need a license.
export const VEHICLES = [
  { id: 'bicycle', name: 'Cycle', icon: '🚲', price: 7000, cost: 100, happy: 2, color: 0x2a9d8f },
  { id: 'scooter', name: 'Scooty', icon: '🛵', price: 95000, cost: 2500, happy: 4, color: 0xe63946 },
  { id: 'hatch', name: 'Hatchback', icon: '🚗', price: 650000, cost: 9000, happy: 6, color: 0xf1faee },
  { id: 'suv', name: 'SUV', icon: '🚙', price: 2200000, cost: 20000, happy: 9, color: 0x1d3557 },
  { id: 'sports', name: 'Sports Car', icon: '🏎️', price: 15000000, cost: 120000, happy: 13, color: 0xffb703 },
  { id: 'hyper', name: 'Hypercar', icon: '🏁', price: 120000000, cost: 600000, happy: 16, color: 0x7b2cbf },
  { id: 'heli', name: 'Helicopter', icon: '🚁', price: 400000000, cost: 2500000, happy: 20, color: 0x111111 },
];

// rent = monthly rent. Homes you own but don't live in are rented out and earn this.
export const PROPERTIES = [
  { id: 'footpath', name: 'Footpath', icon: '🛏️', price: 0, rent: 0, happy: 0, desc: 'Ek tarpaulin aur cardboard. Free!' },
  { id: 'shack', name: 'Jhopdi', icon: '🛖', price: 120000, rent: 1500, happy: 12, desc: 'Tin ki chhat, par chhat to hai.' },
  { id: 'room', name: '1RK Chawl Room', icon: '🚪', price: 1500000, rent: 6000, happy: 22, desc: 'Ek kamra, bade sapne.' },
  { id: 'flat', name: '2BHK Flat', icon: '🏢', price: 9000000, rent: 28000, happy: 34, desc: 'Society, lift aur watchman.' },
  { id: 'villa', name: 'Sea-View Villa', icon: '🏡', price: 60000000, rent: 220000, happy: 46, desc: 'Pool, garden aur samundar.' },
  { id: 'penthouse', name: 'Sky Penthouse', icon: '🌆', price: 250000000, rent: 900000, happy: 55, desc: 'Sabse oonchi building ka top floor.' },
  { id: 'mansion', name: 'Royal Mansion', icon: '🏰', price: 1200000000, rent: 3500000, happy: 64, desc: 'Marble, sone ka gumbad, helipad.' },
  { id: 'island', name: 'Private Island', icon: '🏝️', price: 5000000000, rent: 12000000, happy: 72, desc: 'Poora island aapka.' },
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
  { id: 'phone', cat: 'gadget', name: 'Smartphone', icon: '📱', price: 12000, happy: 3, desc: 'Delivery job, YouTube, dating app aur share market.' },
  { id: 'laptop', cat: 'gadget', name: 'Laptop', icon: '💻', price: 60000, happy: 2, smarts: 5, desc: 'Software job ke liye zaroori.' },
  { id: 'camera', cat: 'gadget', name: 'DSLR Camera + Mic', icon: '📷', price: 90000, happy: 2, desc: 'YouTube videos ki quality badhao.' },
  { id: 'console', cat: 'gadget', name: 'Gaming Console', icon: '🎮', price: 55000, happy: 5, desc: 'Weekend sorted.' },
  { id: 'tv', cat: 'gadget', name: '85" Smart TV', icon: '📺', price: 350000, happy: 4, desc: 'Ghar pe cinema.' },
  { id: 'clothes', cat: 'fashion', name: 'Branded Kapde', icon: '👕', price: 15000, happy: 3, looks: 8, desc: 'Phate kapdon ko bye-bye.' },
  { id: 'sneakers', cat: 'fashion', name: 'Designer Sneakers', icon: '👟', price: 40000, happy: 2, looks: 3, desc: 'Chalne me bhi style.' },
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
  { id: 'cheap', name: 'Sasta Khana', icon: '🍞', cost: 1800, health: -1.2, happy: -4, desc: 'Langar aur sukhi roti.' },
  { id: 'home', name: 'Ghar ka Khana', icon: '🍛', cost: 5000, health: 0, happy: 0, desc: 'Daal-chawal, sabzi-roti.' },
  { id: 'healthy', name: 'Healthy Diet', icon: '🥗', cost: 15000, health: 0.8, happy: 2, desc: 'Fal, salad, protein.' },
  { id: 'premium', name: 'Personal Chef', icon: '👨‍🍳', cost: 150000, health: 1.5, happy: 6, desc: 'Jo mann kare, taaza.' },
];
// one-off treats (one per month)
export const TREATS = [
  { id: 'street', name: 'Street Food Masti', icon: '🌮', cost: 200, happy: 4 },
  { id: 'biryani', name: 'Biryani Party', icon: '🍚', cost: 800, happy: 6 },
  { id: 'pizza', name: 'Pizza + Movie', icon: '🍕', cost: 2500, happy: 8 },
  { id: 'fine', name: '5-Star Fine Dining', icon: '🦞', cost: 25000, happy: 12 },
];

// gym memberships (monthly)
export const GYMS = [
  { id: 'none', name: 'Koi gym nahi', icon: '🛋️', cost: 0, health: 0, looks: 0, happy: 0 },
  { id: 'akhada', name: 'Desi Akhada', icon: '🤼', cost: 500, health: 0.6, looks: 4, happy: 1 },
  { id: 'gym', name: 'Local Gym', icon: '🏋️', cost: 2500, health: 1.2, looks: 10, happy: 2 },
  { id: 'club', name: 'Premium Fitness Club', icon: '🏊', cost: 15000, health: 1.8, looks: 16, happy: 4 },
  { id: 'trainer', name: 'Celebrity Personal Trainer', icon: '🦾', cost: 200000, health: 2.5, looks: 24, happy: 6 },
];
// competitions: need = min health/looks; chance grows with the stat
export const CONTESTS = [
  { id: 'marathon', name: 'City Marathon', icon: '🏃', fee: 500, prize: 50000, stat: 'health', min: 55, desc: 'Health se jeet ka chance.' },
  { id: 'boxing', name: 'Boxing Championship', icon: '🥊', fee: 5000, prize: 500000, stat: 'health', min: 70, risk: true, desc: 'Haare to chot lagegi!' },
  { id: 'mrindia', name: 'Mr. India Contest', icon: '🏆', fee: 50000, prize: 5000000, stat: 'looks', min: 75, desc: 'Looks se jeet ka chance. Jeete to fame!' },
];

export const VACATIONS = [
  { id: 'teerth', name: 'Teerth Yatra (Varanasi)', icon: '🛕', cost: 15000, happy: 18 },
  { id: 'goa', name: 'Goa Trip', icon: '🏖️', cost: 35000, happy: 22 },
  { id: 'manali', name: 'Manali Snow Trip', icon: '🏔️', cost: 60000, happy: 26 },
  { id: 'dubai', name: 'Dubai Shopping', icon: '🏙️', cost: 250000, happy: 32, abroad: true },
  { id: 'europe', name: 'Europe Tour', icon: '🗼', cost: 900000, happy: 40, abroad: true },
  { id: 'maldives', name: 'Maldives Water Villa', icon: '🏝️', cost: 2500000, happy: 48, abroad: true },
  { id: 'space', name: 'Space Tourism', icon: '🚀', cost: 2000000000, happy: 80, abroad: true },
];

// YouTube video quality tiers
export const VIDEO = [
  { id: 'phone', name: 'Phone se video', icon: '📱', cost: 0, base: 150 },
  { id: 'camera', name: 'DSLR + editing', icon: '📷', cost: 15000, base: 1500, item: 'camera' },
  { id: 'studio', name: 'Pro Studio + team', icon: '🎬', cost: 500000, base: 15000, item: 'camera' },
];

export const HORSES = [
  { name: 'Toofan', odds: 2, p: 0.42 }, { name: 'Bijli', odds: 3, p: 0.27 }, { name: 'Sultan', odds: 5, p: 0.16 },
  { name: 'Chetak', odds: 8, p: 0.1 }, { name: 'Kaala Ghoda', odds: 15, p: 0.05 },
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
  { id: 'landlord', name: 'Makaan Malik', icon: '🏘️', desc: 'Ek ghar kiraye pe do.' },
  { id: 'boss', name: 'Malik', icon: '🏪', desc: 'Pehla business kharido.' },
  { id: 'tycoon', name: 'Tycoon', icon: '🏭', desc: '5 alag business ke malik bano.' },
  { id: 'lakh', name: 'Lakhpati', icon: '💵', desc: '₹1 Lakh net worth.' },
  { id: 'crore', name: 'Crorepati', icon: '💰', desc: '₹1 Crore net worth.' },
  { id: 'arab', name: 'Arabpati', icon: '👑', desc: '₹100 Crore net worth — JEET GAYE!' },
  { id: 'love', name: 'Shaadi Mubarak', icon: '💒', desc: 'Shaadi karo.' },
  { id: 'parent', name: 'Maa/Baap Bane', icon: '👶', desc: 'Pehla bachcha.' },
  { id: 'adopt', name: 'Kisi ka Sahara', icon: '🤲', desc: 'Anathalay se ek bachcha god lo.' },
  { id: 'daan', name: 'Daanveer', icon: '🙏', desc: 'Anathalay ko ₹10 Lakh daan karo.' },
  { id: 'travel', name: 'Videsh Yatra', icon: '✈️', desc: 'Videsh ghoom ke aao.' },
  { id: 'space', name: 'Antariksh', icon: '🚀', desc: 'Space me ghoom ke aao.' },
  { id: 'trader', name: 'Dalal Street', icon: '📈', desc: 'Stocks se ₹1 Lakh profit.' },
  { id: 'mba', name: 'Padha Likha', icon: '🎓', desc: 'MBA poora karo.' },
  { id: 'pilot', name: 'Aasmaan ka Raja', icon: '👨‍✈️', desc: 'Pilot bano.' },
  { id: 'yt', name: 'Silver Play Button', icon: '▶️', desc: 'YouTube pe 1 Lakh subscribers.' },
  { id: 'ytgold', name: 'Gold Play Button', icon: '🏅', desc: 'YouTube pe 10 Lakh subscribers.' },
  { id: 'fit', name: 'Fit India', icon: '💪', desc: 'Health 90+ karo.' },
  { id: 'champ', name: 'Champion', icon: '🥇', desc: 'Koi competition jeeto.' },
  { id: 'sky', name: 'Sky King', icon: '🚁', desc: 'Helicopter kharido.' },
  { id: 'jackpot', name: 'Jackpot!', icon: '🎰', desc: 'Casino me jackpot jeeto.' },
  { id: 'honest', name: 'Imaandaar', icon: '😇', desc: 'Mila hua wallet wapas karo.' },
  { id: 'island', name: 'Island Owner', icon: '🏝️', desc: 'Private island kharido.' },
  { id: 'old', name: 'Lambi Umar', icon: '👴', desc: '80 saal tak jiyo.' },
  { id: 'legacy', name: 'Khandaan', icon: '🧬', desc: 'Agli peedhi ke roop me khelo.' },
];

export const TIPS = [
  'Tip: Har mahine salary + business profit aata hai, aur kharche (kiraya, khana, gaadi, tax) katte hain.',
  'Tip: Jo ghar aapke paas hai par aap usme nahi rehte, wo apne aap kiraye pe chala jata hai.',
  'Tip: Ek hi job me har saal 8% increment milta hai.',
  'Tip: Scooty/car ke liye pehle Driving License banwao (Padhai tab).',
  'Tip: FD me paisa 12 mahine lock hota hai par 7.5% byaaj milta hai.',
  'Tip: Health insurance lo — bimaari me 90% kharcha bachega.',
  'Tip: YouTube pe har mahine video daalo, warna subscribers ghatne lagte hain.',
  'Tip: ⏩ button se time tez chalao.',
];
