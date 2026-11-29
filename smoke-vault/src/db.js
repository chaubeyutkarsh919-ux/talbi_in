import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function getInitialSeedData() {
  const adminSalt = bcrypt.genSaltSync(10);
  const adminHash = bcrypt.hashSync('admin123', adminSalt);
  
  const customerSalt = bcrypt.genSaltSync(10);
  const customerHash = bcrypt.hashSync('demo123', customerSalt);

  const brands = [
    {
      id: "brand_marlboro",
      name: "Marlboro",
      slug: "marlboro",
      origin: "United States (Richmond, VA)",
      founded: 1924,
      tagline: "The world's standard in rich American blend tobacco",
      description: "Crafted with premium flue-cured Virginia, toasted Burley, and Turkish Oriental tobaccos. Renowned worldwide for iconic chevron styling and satisfying depth.",
      color: "#d92626",
      accentColor: "#7f1d1d",
      badge: "Global #1",
      iconName: "crown"
    },
    {
      id: "brand_camel",
      name: "Camel",
      slug: "camel",
      origin: "United States (Winston-Salem, NC)",
      founded: 1913,
      tagline: "Distinctive Turkish and Domestic Blend since 1913",
      description: "Famous for blending sun-cured Turkish tobaccos with American flue-cured leaves for a distinctively smooth, aromatic, and spicy profile.",
      color: "#d97706",
      accentColor: "#78350f",
      badge: "Heritage Blend",
      iconName: "flame"
    },
    {
      id: "brand_lucky_strike",
      name: "Lucky Strike",
      slug: "lucky-strike",
      origin: "United States",
      founded: 1871,
      tagline: "It's Toasted – Since 1871",
      description: "Legendary for toasted tobacco leaf processing which produces an unmistakable rich, roasted aroma and full-bodied smoothness.",
      color: "#dc2626",
      accentColor: "#991b1b",
      badge: "Toasted Classic",
      iconName: "target"
    },
    {
      id: "brand_american_spirit",
      name: "Natural American Spirit",
      slug: "american-spirit",
      origin: "Santa Fe, New Mexico, USA",
      founded: 1982,
      tagline: "100% Additive-Free Natural Whole Leaf Tobacco",
      description: "Packed with up to 25% more premium whole-leaf tobacco per stick with zero chemical additives or burn accelerants. Long, clean burn.",
      color: "#0284c7",
      accentColor: "#075985",
      badge: "100% Additive-Free",
      iconName: "feather"
    },
    {
      id: "brand_dunhill",
      name: "Dunhill",
      slug: "dunhill",
      origin: "London, United Kingdom",
      founded: 1907,
      tagline: "The Royal Warrant of British Luxury Tobacco",
      description: "Finest quality Virginia leaf aged to perfection in bespoke humidified packaging. Delivers an impeccably refined and velvety smoke.",
      color: "#1e3a8a",
      accentColor: "#172554",
      badge: "Royal Luxury",
      iconName: "shield"
    },
    {
      id: "brand_parliament",
      name: "Parliament",
      slug: "parliament",
      origin: "United States / Switzerland",
      founded: 1931,
      tagline: "Only the finest tobacco touches the signature recessed filter",
      description: "Patented recessed filter tip creates a cooler airflow chamber, preserving pure tobacco taste and providing a silky, clean pull.",
      color: "#2563eb",
      accentColor: "#1d4ed8",
      badge: "Recessed Filter",
      iconName: "sparkles"
    },
    {
      id: "brand_newport",
      name: "Newport",
      slug: "newport",
      origin: "United States",
      founded: 1957,
      tagline: "Alive with Pleasure – The Pinnacle of Menthol",
      description: "Renowned as America's favorite menthol cigarette, expertly blending rich Virginia tobaccos with natural cooling peppermint crystals.",
      color: "#059669",
      accentColor: "#065f46",
      badge: "Menthol Leader",
      iconName: "zap"
    },
    {
      id: "brand_sobranie",
      name: "Sobranie",
      slug: "sobranie",
      origin: "London, St. James",
      founded: 1879,
      tagline: "Supplier to the Imperial Courts of Europe",
      description: "Artisanal Russian style luxury cigarettes wrapped in pitch black or pastel paper finished with handcrafted 24k gold foil filter tips.",
      color: "#854d0e",
      accentColor: "#422006",
      badge: "Artisanal Imperial",
      iconName: "award"
    }
  ];

  const products = [
    // MARLBORO
    {
      id: "prod_marlboro_red",
      brandId: "brand_marlboro",
      brandName: "Marlboro",
      name: "Marlboro Red (Original)",
      type: "Full Flavor",
      format: "King Size (84mm)",
      filterType: "Standard Cork Acetate",
      tar: "10 mg",
      nicotine: "0.8 mg",
      carbonMonoxide: "10 mg",
      flavorProfile: "Bold, robust toasted Burley with deep Virginia sweetness.",
      price: 13.99,
      cartonPrice: 129.99,
      stock: 450,
      inStock: true,
      rating: 4.9,
      reviewsCount: 382,
      packTheme: {
        bg: "linear-gradient(145deg, #b91c1c, #7f1d1d)",
        accent: "#ffffff",
        border: "#ef4444",
        badge: "RED"
      },
      tags: ["Bestseller", "Full Flavor", "King Size", "American Blend"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_marlboro_gold",
      brandId: "brand_marlboro",
      brandName: "Marlboro",
      name: "Marlboro Gold (Lights)",
      type: "Light / Smooth",
      format: "King Size (84mm)",
      filterType: "White Filter with Micro-Perforations",
      tar: "6 mg",
      nicotine: "0.5 mg",
      carbonMonoxide: "7 mg",
      flavorProfile: "Silky smooth pull with delicate aromatic notes and mild finish.",
      price: 14.25,
      cartonPrice: 132.50,
      stock: 380,
      inStock: true,
      rating: 4.8,
      reviewsCount: 295,
      packTheme: {
        bg: "linear-gradient(145deg, #d97706, #b45309)",
        accent: "#ffffff",
        border: "#f59e0b",
        badge: "GOLD"
      },
      tags: ["Popular", "Smooth", "Light", "King Size"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_marlboro_ice_blast",
      brandId: "brand_marlboro",
      brandName: "Marlboro",
      name: "Marlboro Ice Blast Crush",
      type: "Menthol / Capsule",
      format: "King Size (84mm)",
      filterType: "Ice Ball Click Capsule Filter",
      tar: "8 mg",
      nicotine: "0.6 mg",
      carbonMonoxide: "9 mg",
      flavorProfile: "Crisp menthol baseline that unleashes an extreme Arctic frost upon pressing the capsule.",
      price: 14.75,
      cartonPrice: 138.00,
      stock: 190,
      inStock: true,
      rating: 4.9,
      reviewsCount: 184,
      packTheme: {
        bg: "linear-gradient(145deg, #0284c7, #0369a1)",
        accent: "#38bdf8",
        border: "#38bdf8",
        badge: "ICE CLICK"
      },
      tags: ["Capsule", "Menthol", "Extreme Cold"],
      isBestseller: false,
      isNew: true
    },
    {
      id: "prod_marlboro_touch",
      brandId: "brand_marlboro",
      brandName: "Marlboro",
      name: "Marlboro Touch Black",
      type: "Slim / Charcoal",
      format: "Demi-Slim (7.2mm)",
      filterType: "Active Charcoal Recessed Core",
      tar: "7 mg",
      nicotine: "0.6 mg",
      carbonMonoxide: "7 mg",
      flavorProfile: "Modern charcoal-purified smoke delivering clean, refined aroma with less lingering smell.",
      price: 13.50,
      cartonPrice: 125.00,
      stock: 120,
      inStock: true,
      rating: 4.7,
      reviewsCount: 92,
      packTheme: {
        bg: "linear-gradient(145deg, #18181b, #27272a)",
        accent: "#ef4444",
        border: "#3f3f46",
        badge: "TOUCH"
      },
      tags: ["Slim", "Less Smell", "Charcoal"],
      isBestseller: false,
      isNew: true
    },
    {
      id: "prod_marlboro_silver",
      brandId: "brand_marlboro",
      brandName: "Marlboro",
      name: "Marlboro Silver (Ultra Lights)",
      type: "Ultra Light",
      format: "King Size (84mm)",
      filterType: "Dual Zone Laser Ventilated",
      tar: "4 mg",
      nicotine: "0.3 mg",
      carbonMonoxide: "4 mg",
      flavorProfile: "Airy, ultra-mild draw designed for smokers seeking minimal intensity.",
      price: 14.25,
      cartonPrice: 132.50,
      stock: 210,
      inStock: true,
      rating: 4.6,
      reviewsCount: 110,
      packTheme: {
        bg: "linear-gradient(145deg, #9ca3af, #4b5563)",
        accent: "#f3f4f6",
        border: "#cbd5e1",
        badge: "SILVER"
      },
      tags: ["Ultra Light", "Mild", "Low Tar"],
      isBestseller: false,
      isNew: false
    },

    // CAMEL
    {
      id: "prod_camel_filters",
      brandId: "brand_camel",
      brandName: "Camel",
      name: "Camel Filters (Yellow)",
      type: "Full Flavor",
      format: "King Size (84mm)",
      filterType: "Signature Cork Acetate",
      tar: "10 mg",
      nicotine: "0.8 mg",
      carbonMonoxide: "10 mg",
      flavorProfile: "Exotic Turkish Izmir & Samsun leaf blended with cured Virginia for a distinctive sweet-spicy kick.",
      price: 13.20,
      cartonPrice: 122.00,
      stock: 310,
      inStock: true,
      rating: 4.8,
      reviewsCount: 240,
      packTheme: {
        bg: "linear-gradient(145deg, #b45309, #78350f)",
        accent: "#fef3c7",
        border: "#d97706",
        badge: "FILTERS"
      },
      tags: ["Classic", "Turkish Blend", "Full Flavor"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_camel_blue",
      brandId: "brand_camel",
      brandName: "Camel",
      name: "Camel Blue (Lights)",
      type: "Light / Smooth",
      format: "King Size (84mm)",
      filterType: "Laser Perforated White Filter",
      tar: "6 mg",
      nicotine: "0.5 mg",
      carbonMonoxide: "7 mg",
      flavorProfile: "Mellow and fragrant Turkish domestic blend with smooth lingering undertones.",
      price: 13.20,
      cartonPrice: 122.00,
      stock: 275,
      inStock: true,
      rating: 4.7,
      reviewsCount: 198,
      packTheme: {
        bg: "linear-gradient(145deg, #1d4ed8, #1e3a8a)",
        accent: "#dbeafe",
        border: "#3b82f6",
        badge: "BLUE"
      },
      tags: ["Smooth", "Turkish Blend", "Light"],
      isBestseller: false,
      isNew: false
    },
    {
      id: "prod_camel_crush",
      brandId: "brand_camel",
      brandName: "Camel",
      name: "Camel Crush Bold",
      type: "Menthol / Capsule",
      format: "King Size (84mm)",
      filterType: "Crush Capsule inside Filter",
      tar: "9 mg",
      nicotine: "0.7 mg",
      carbonMonoxide: "9 mg",
      flavorProfile: "Rich full-flavored regular tobacco that shifts to fresh spearmint cooling whenever crushed.",
      price: 14.10,
      cartonPrice: 131.00,
      stock: 185,
      inStock: true,
      rating: 4.9,
      reviewsCount: 220,
      packTheme: {
        bg: "linear-gradient(145deg, #047857, #064e3b)",
        accent: "#6ee7b7",
        border: "#10b981",
        badge: "CRUSH"
      },
      tags: ["Crush", "2-in-1", "Menthol Option"],
      isBestseller: true,
      isNew: false
    },

    // LUCKY STRIKE
    {
      id: "prod_lucky_strike_red",
      brandId: "brand_lucky_strike",
      brandName: "Lucky Strike",
      name: "Lucky Strike Original Red",
      type: "Full Flavor",
      format: "King Size (84mm)",
      filterType: "Classic Red Band Filter",
      tar: "10 mg",
      nicotine: "0.9 mg",
      carbonMonoxide: "10 mg",
      flavorProfile: "Toasted Kentucky Burley giving a warm campfire toastiness with substantial body.",
      price: 12.80,
      cartonPrice: 119.00,
      stock: 340,
      inStock: true,
      rating: 4.8,
      reviewsCount: 310,
      packTheme: {
        bg: "linear-gradient(145deg, #991b1b, #7f1d1d)",
        accent: "#ffffff",
        border: "#ef4444",
        badge: "TOASTED"
      },
      tags: ["Heritage", "Toasted", "Bestseller"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_lucky_strike_amber",
      brandId: "brand_lucky_strike",
      brandName: "Lucky Strike",
      name: "Lucky Strike Amber Flow",
      type: "Light / Smooth",
      format: "King Size (84mm)",
      filterType: "Flow Filter with Aerated Tip",
      tar: "6 mg",
      nicotine: "0.5 mg",
      carbonMonoxide: "6 mg",
      flavorProfile: "Balanced medium roasted profile with a hollow core filter providing smooth suction.",
      price: 12.80,
      cartonPrice: 119.00,
      stock: 195,
      inStock: true,
      rating: 4.7,
      reviewsCount: 142,
      packTheme: {
        bg: "linear-gradient(145deg, #d97706, #92400e)",
        accent: "#fef3c7",
        border: "#f59e0b",
        badge: "AMBER"
      },
      tags: ["Flow Filter", "Light", "Smooth"],
      isBestseller: false,
      isNew: false
    },

    // AMERICAN SPIRIT
    {
      id: "prod_spirit_blue",
      brandId: "brand_american_spirit",
      brandName: "Natural American Spirit",
      name: "American Spirit Blue (Full-Bodied)",
      type: "Additive-Free / Full Flavor",
      format: "King Size (84mm)",
      filterType: "Dense Cellulose Acetate Filter",
      tar: "11 mg",
      nicotine: "1.2 mg",
      carbonMonoxide: "11 mg",
      flavorProfile: "100% whole leaf natural tobacco. Intense, long-lasting pure tobacco taste with dense smoke.",
      price: 15.50,
      cartonPrice: 145.00,
      stock: 260,
      inStock: true,
      rating: 4.9,
      reviewsCount: 420,
      packTheme: {
        bg: "linear-gradient(145deg, #0369a1, #075985)",
        accent: "#e0f2fe",
        border: "#38bdf8",
        badge: "BLUE"
      },
      tags: ["100% Additive Free", "Dense Pack", "Slow Burn"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_spirit_yellow",
      brandId: "brand_american_spirit",
      brandName: "Natural American Spirit",
      name: "American Spirit Yellow (Mellow)",
      type: "Additive-Free / Light",
      format: "King Size (84mm)",
      filterType: "Ventilated Cellulose Filter",
      tar: "7 mg",
      nicotine: "0.8 mg",
      carbonMonoxide: "7 mg",
      flavorProfile: "Clean, mellow natural tobacco without pesticides or burn agents. Subtle natural sweetness.",
      price: 15.50,
      cartonPrice: 145.00,
      stock: 220,
      inStock: true,
      rating: 4.8,
      reviewsCount: 280,
      packTheme: {
        bg: "linear-gradient(145deg, #ca8a04, #854d0e)",
        accent: "#fef9c3",
        border: "#eab308",
        badge: "YELLOW"
      },
      tags: ["Mellow", "Additive Free", "Natural"],
      isBestseller: false,
      isNew: false
    },
    {
      id: "prod_spirit_turquoise",
      brandId: "brand_american_spirit",
      brandName: "Natural American Spirit",
      name: "American Spirit Turquoise (Organic)",
      type: "Additive-Free / Organic",
      format: "King Size (84mm)",
      filterType: "Unbleached Cotton/Cellulose",
      tar: "10 mg",
      nicotine: "1.0 mg",
      carbonMonoxide: "10 mg",
      flavorProfile: "Certified USDA Organic tobacco. Rich, untamed earthy notes with unmatched purity.",
      price: 16.50,
      cartonPrice: 155.00,
      stock: 140,
      inStock: true,
      rating: 5.0,
      reviewsCount: 310,
      packTheme: {
        bg: "linear-gradient(145deg, #0d9488, #115e59)",
        accent: "#ccfbf1",
        border: "#14b8a6",
        badge: "ORGANIC"
      },
      tags: ["Certified Organic", "Eco", "Top Rated"],
      isBestseller: true,
      isNew: true
    },

    // DUNHILL
    {
      id: "prod_dunhill_international",
      brandId: "brand_dunhill",
      brandName: "Dunhill",
      name: "Dunhill International Red",
      type: "Luxury / Full Flavor",
      format: "International Wide Box (94mm)",
      filterType: "Fine Embossed Monogram Filter",
      tar: "10 mg",
      nicotine: "0.9 mg",
      carbonMonoxide: "10 mg",
      flavorProfile: "Aristocratic Virginia blend packaged in iconic double-compartment wide bevel-edge box.",
      price: 17.50,
      cartonPrice: 165.00,
      stock: 150,
      inStock: true,
      rating: 4.9,
      reviewsCount: 175,
      packTheme: {
        bg: "linear-gradient(145deg, #7f1d1d, #450a0a)",
        accent: "#fef2f2",
        border: "#b91c1c",
        badge: "INTERNATIONAL"
      },
      tags: ["Luxury Box", "Wide Format", "British Heritage"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_dunhill_fine_cut",
      brandId: "brand_dunhill",
      brandName: "Dunhill",
      name: "Dunhill Fine Cut Master Blend",
      type: "Light / Fine Cut",
      format: "King Size (84mm)",
      filterType: "Flow Channel Purifying Filter",
      tar: "6 mg",
      nicotine: "0.6 mg",
      carbonMonoxide: "6 mg",
      flavorProfile: "46 precision cuts per inch produce an ultra-even burn and velvety smooth aroma.",
      price: 16.80,
      cartonPrice: 158.00,
      stock: 130,
      inStock: true,
      rating: 4.8,
      reviewsCount: 115,
      packTheme: {
        bg: "linear-gradient(145deg, #1e3a8a, #172554)",
        accent: "#dbeafe",
        border: "#3b82f6",
        badge: "FINE CUT"
      },
      tags: ["Precision Cut", "Smooth", "Premium"],
      isBestseller: false,
      isNew: false
    },
    {
      id: "prod_dunhill_switch",
      brandId: "brand_dunhill",
      brandName: "Dunhill",
      name: "Dunhill Switch Menthol",
      type: "Menthol / Capsule",
      format: "King Size (84mm)",
      filterType: "Relocube Switch Capsule Filter",
      tar: "7 mg",
      nicotine: "0.6 mg",
      carbonMonoxide: "7 mg",
      flavorProfile: "Classic English tobacco foundation with a crisp botanical peppermint pop upon click.",
      price: 16.90,
      cartonPrice: 159.00,
      stock: 110,
      inStock: true,
      rating: 4.8,
      reviewsCount: 88,
      packTheme: {
        bg: "linear-gradient(145deg, #065f46, #022c22)",
        accent: "#6ee7b7",
        border: "#10b981",
        badge: "SWITCH"
      },
      tags: ["Capsule", "English Tobacco", "Crisp Mint"],
      isBestseller: false,
      isNew: true
    },

    // PARLIAMENT
    {
      id: "prod_parliament_night_blue",
      brandId: "brand_parliament",
      brandName: "Parliament",
      name: "Parliament Night Blue",
      type: "Full Flavor / Recessed",
      format: "King Size (84mm)",
      filterType: "Patented Recessed Filter Tip",
      tar: "9 mg",
      nicotine: "0.7 mg",
      carbonMonoxide: "9 mg",
      flavorProfile: "Deep, refined tobacco smoke cooled naturally in the 5mm recessed hollow filter tip.",
      price: 15.20,
      cartonPrice: 142.00,
      stock: 240,
      inStock: true,
      rating: 4.9,
      reviewsCount: 205,
      packTheme: {
        bg: "linear-gradient(145deg, #1e3a8a, #0f172a)",
        accent: "#60a5fa",
        border: "#2563eb",
        badge: "NIGHT BLUE"
      },
      tags: ["Recessed Filter", "Cool Smoke", "Premium"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_parliament_aqua_blue",
      brandId: "brand_parliament",
      brandName: "Parliament",
      name: "Parliament Aqua Blue (Lights)",
      type: "Light / Smooth",
      format: "King Size (84mm)",
      filterType: "Patented Recessed Filter Tip",
      tar: "6 mg",
      nicotine: "0.5 mg",
      carbonMonoxide: "6 mg",
      flavorProfile: "Medium-light draw with pristine filtration that preserves nuanced herbal notes.",
      price: 15.20,
      cartonPrice: 142.00,
      stock: 280,
      inStock: true,
      rating: 4.8,
      reviewsCount: 230,
      packTheme: {
        bg: "linear-gradient(145deg, #0284c7, #075985)",
        accent: "#bae6fd",
        border: "#38bdf8",
        badge: "AQUA BLUE"
      },
      tags: ["Recessed Filter", "Lights", "Smooth"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_parliament_silver_blue",
      brandId: "brand_parliament",
      brandName: "Parliament",
      name: "Parliament Silver Blue",
      type: "Ultra Light",
      format: "King Size (84mm)",
      filterType: "Patented Recessed Filter Tip",
      tar: "4 mg",
      nicotine: "0.3 mg",
      carbonMonoxide: "4 mg",
      flavorProfile: "Delicate, whisper-light vapor with minimal throat hit and cool recessed finish.",
      price: 15.20,
      cartonPrice: 142.00,
      stock: 160,
      inStock: true,
      rating: 4.7,
      reviewsCount: 94,
      packTheme: {
        bg: "linear-gradient(145deg, #64748b, #334155)",
        accent: "#e2e8f0",
        border: "#94a3b8",
        badge: "SILVER BLUE"
      },
      tags: ["Ultra Light", "Recessed Filter"],
      isBestseller: false,
      isNew: false
    },

    // NEWPORT
    {
      id: "prod_newport_classic_menthol",
      brandId: "brand_newport",
      brandName: "Newport",
      name: "Newport Classic Menthol 100s",
      type: "Menthol / Full Flavor",
      format: "100s Long (100mm)",
      filterType: "Dense Menthol Infused Cellulose",
      tar: "10 mg",
      nicotine: "0.8 mg",
      carbonMonoxide: "11 mg",
      flavorProfile: "Potent natural menthol kick combined with a heavy-bodied southern tobacco punch.",
      price: 14.50,
      cartonPrice: 135.00,
      stock: 390,
      inStock: true,
      rating: 4.9,
      reviewsCount: 360,
      packTheme: {
        bg: "linear-gradient(145deg, #059669, #064e3b)",
        accent: "#a7f3d0",
        border: "#10b981",
        badge: "MENTHOL 100s"
      },
      tags: ["Bestseller", "Menthol", "100s"],
      isBestseller: true,
      isNew: false
    },

    // SOBRANIE
    {
      id: "prod_sobranie_black_russian",
      brandId: "brand_sobranie",
      brandName: "Sobranie",
      name: "Sobranie Black Russian",
      type: "Luxury / Artisanal",
      format: "100mm Luxury Russian Style",
      filterType: "24k Gold Foil Filter Tip",
      tar: "9 mg",
      nicotine: "0.8 mg",
      carbonMonoxide: "9 mg",
      flavorProfile: "Wrapped in sleek obsidian paper with brilliant gold leaf tipping. Rich Oriental aroma.",
      price: 24.50,
      cartonPrice: 230.00,
      stock: 95,
      inStock: true,
      rating: 5.0,
      reviewsCount: 165,
      packTheme: {
        bg: "linear-gradient(145deg, #09090b, #1c1917)",
        accent: "#facc15",
        border: "#ca8a04",
        badge: "BLACK RUSSIAN"
      },
      tags: ["Luxury", "Gold Foil", "Collector Choice"],
      isBestseller: true,
      isNew: false
    },
    {
      id: "prod_sobranie_cocktail",
      brandId: "brand_sobranie",
      brandName: "Sobranie",
      name: "Sobranie Cocktail Pastel",
      type: "Luxury / Slims",
      format: "100mm Multicolor Slims",
      filterType: "Gold Foil Filter Tip",
      tar: "6 mg",
      nicotine: "0.5 mg",
      carbonMonoxide: "6 mg",
      flavorProfile: "Vibrant pastel colored papers (pink, cyan, violet, yellow) with pure Virginia blend.",
      price: 26.00,
      cartonPrice: 245.00,
      stock: 70,
      inStock: true,
      rating: 4.9,
      reviewsCount: 140,
      packTheme: {
        bg: "linear-gradient(145deg, #ec4899, #8b5cf6)",
        accent: "#fef08a",
        border: "#e879f9",
        badge: "COCKTAIL"
      },
      tags: ["Multicolor", "Gold Tip", "Luxury"],
      isBestseller: false,
      isNew: true
    }
  ];

  const users = [
    {
      id: "usr_admin",
      name: "Master Tobacconist (Admin)",
      email: "admin@smokevault.com",
      password: adminHash,
      role: "admin",
      createdAt: new Date().toISOString()
    },
    {
      id: "usr_customer",
      name: "James Sterling",
      email: "customer@smokevault.com",
      password: customerHash,
      role: "customer",
      createdAt: new Date().toISOString()
    }
  ];

  const orders = [
    {
      id: "ORD-94821",
      userId: "usr_customer",
      userEmail: "customer@smokevault.com",
      customerName: "James Sterling",
      items: [
        {
          productId: "prod_marlboro_red",
          name: "Marlboro Red (Original)",
          brandName: "Marlboro",
          type: "Full Flavor",
          packType: "carton",
          quantity: 1,
          unitPrice: 129.99,
          lineTotal: 129.99
        },
        {
          productId: "prod_sobranie_black_russian",
          name: "Sobranie Black Russian",
          brandName: "Sobranie",
          type: "Luxury / Artisanal",
          packType: "pack",
          quantity: 2,
          unitPrice: 24.50,
          lineTotal: 49.00
        }
      ],
      subtotal: 178.99,
      exciseTax: 14.32,
      shippingFee: 0.00,
      total: 193.31,
      shippingAddress: {
        street: "742 Evergreen Terrace",
        city: "Seattle",
        state: "WA",
        postalCode: "98101",
        country: "USA",
        phone: "+1 (555) 234-5678"
      },
      paymentMethod: "Cash on Delivery (Age Verified)",
      ageVerified: true,
      status: "Shipped",
      trackingNumber: "TRK-9832104-US",
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString()
    }
  ];

  return { users, brands, products, orders };
}

export function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    const seed = getInitialSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading DB file, recreating seed:', err);
    const seed = getInitialSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

export function writeDb(data) {
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
  return data;
}

// User Methods
export function findUserByEmail(email) {
  const db = readDb();
  return db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
}

export function findUserById(id) {
  const db = readDb();
  return db.users.find(u => u.id === id);
}

export function createUser({ name, email, password, role = 'customer' }) {
  const db = readDb();
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(password, salt);
  const newUser = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    email: email.toLowerCase(),
    password: hash,
    role,
    createdAt: new Date().toISOString()
  };
  db.users.push(newUser);
  writeDb(db);
  const { password: _, ...safeUser } = newUser;
  return safeUser;
}

// Brand Methods
export function getBrands() {
  const db = readDb();
  // enrich with count of products
  return db.brands.map(b => {
    const count = db.products.filter(p => p.brandId === b.id).length;
    return { ...b, productCount: count };
  });
}

export function getBrandById(id) {
  const db = readDb();
  return db.brands.find(b => b.id === id);
}

export function createBrand(brandData) {
  const db = readDb();
  const id = `brand_${(brandData.name || 'brand').toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`;
  const slug = (brandData.name || 'brand').toLowerCase().replace(/[^a-z0-9]/g, '-');
  const newBrand = {
    id,
    slug,
    name: brandData.name,
    origin: brandData.origin || 'Imported',
    founded: Number(brandData.founded) || new Date().getFullYear(),
    tagline: brandData.tagline || '',
    description: brandData.description || '',
    color: brandData.color || '#d92626',
    accentColor: brandData.accentColor || '#7f1d1d',
    badge: brandData.badge || 'Premium',
    iconName: brandData.iconName || 'shield'
  };
  db.brands.push(newBrand);
  writeDb(db);
  return newBrand;
}

export function updateBrand(id, updates) {
  const db = readDb();
  const idx = db.brands.findIndex(b => b.id === id);
  if (idx === -1) return null;
  db.brands[idx] = { ...db.brands[idx], ...updates, id };
  // Update brandName in products if name changed
  if (updates.name) {
    db.products.forEach(p => {
      if (p.brandId === id) {
        p.brandName = updates.name;
      }
    });
  }
  writeDb(db);
  return db.brands[idx];
}

export function deleteBrand(id) {
  const db = readDb();
  db.brands = db.brands.filter(b => b.id !== id);
  // Also delete or mark associated products
  db.products = db.products.filter(p => p.brandId !== id);
  writeDb(db);
  return true;
}

// Product Methods
export function getProducts(filters = {}) {
  const db = readDb();
  let list = [...db.products];

  if (filters.brandId && filters.brandId !== 'all') {
    list = list.filter(p => p.brandId === filters.brandId);
  }

  if (filters.type && filters.type !== 'all') {
    list = list.filter(p => p.type.toLowerCase().includes(filters.type.toLowerCase()));
  }

  if (filters.search) {
    const q = filters.search.toLowerCase();
    list = list.filter(p => 
      p.name.toLowerCase().includes(q) ||
      p.brandName.toLowerCase().includes(q) ||
      p.type.toLowerCase().includes(q) ||
      (p.flavorProfile && p.flavorProfile.toLowerCase().includes(q))
    );
  }

  // Sorting
  if (filters.sortBy) {
    switch (filters.sortBy) {
      case 'brand-asc':
        list.sort((a, b) => a.brandName.localeCompare(b.brandName));
        break;
      case 'brand-desc':
        list.sort((a, b) => b.brandName.localeCompare(a.brandName));
        break;
      case 'price-low':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'tar-low':
        list.sort((a, b) => parseFloat(a.tar) - parseFloat(b.tar));
        break;
      case 'tar-high':
        list.sort((a, b) => parseFloat(b.tar) - parseFloat(a.tar));
        break;
      case 'rating':
        list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'name':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        // Default bestseller / relevance
        list.sort((a, b) => (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0));
    }
  }

  return list;
}

export function getProductById(id) {
  const db = readDb();
  return db.products.find(p => p.id === id);
}

export function createProduct(prodData) {
  const db = readDb();
  const brand = db.brands.find(b => b.id === prodData.brandId);
  const brandName = brand ? brand.name : (prodData.brandName || 'Special Selection');

  const id = `prod_${(prodData.name || 'product').toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`;
  
  const bgStart = prodData.bgStart || (brand ? brand.color : '#3f3f46');
  const bgEnd = prodData.bgEnd || (brand ? brand.accentColor : '#18181b');
  const borderColor = prodData.borderColor || (brand ? brand.color : '#ef4444');
  const badgeText = (prodData.badgeText || prodData.type || 'CLASSIC').toUpperCase();

  const newProduct = {
    id,
    brandId: prodData.brandId,
    brandName,
    name: prodData.name,
    type: prodData.type || 'Full Flavor',
    format: prodData.format || 'King Size (84mm)',
    filterType: prodData.filterType || 'Standard Cork Acetate',
    tar: prodData.tar || '10 mg',
    nicotine: prodData.nicotine || '0.8 mg',
    carbonMonoxide: prodData.carbonMonoxide || '10 mg',
    flavorProfile: prodData.flavorProfile || 'Rich full tobacco taste.',
    price: Number(prodData.price) || 12.99,
    cartonPrice: Number(prodData.cartonPrice) || ((Number(prodData.price) || 12.99) * 9.2).toFixed(2),
    stock: Number(prodData.stock) || 100,
    inStock: prodData.inStock !== undefined ? Boolean(prodData.inStock) : (Number(prodData.stock) > 0),
    rating: Number(prodData.rating) || 4.8,
    reviewsCount: Number(prodData.reviewsCount) || 1,
    packTheme: {
      bg: prodData.packBg || `linear-gradient(145deg, ${bgStart}, ${bgEnd})`,
      bgStart,
      bgEnd,
      accent: '#ffffff',
      border: borderColor,
      badge: badgeText
    },
    tags: prodData.tags || [prodData.type || 'Full Flavor', brandName],
    isBestseller: !!prodData.isBestseller,
    isNew: true
  };

  db.products.push(newProduct);
  writeDb(db);
  return newProduct;
}

export function updateProduct(id, updates) {
  const db = readDb();
  const idx = db.products.findIndex(p => p.id === id);
  if (idx === -1) return null;

  const current = db.products[idx];

  // If brand changed, update brandName
  if (updates.brandId && updates.brandId !== current.brandId) {
    const brand = db.brands.find(b => b.id === updates.brandId);
    if (brand) updates.brandName = brand.name;
  }

  // Stock and inStock handling
  if (updates.stock !== undefined) {
    updates.stock = Number(updates.stock);
    if (updates.inStock === undefined) {
      updates.inStock = updates.stock > 0;
    }
  }
  if (updates.inStock !== undefined) {
    updates.inStock = Boolean(updates.inStock);
  }

  // Price handling
  if (updates.price !== undefined) updates.price = Number(updates.price);
  if (updates.cartonPrice !== undefined) updates.cartonPrice = Number(updates.cartonPrice);

  // Pack theme / visual attributes handling
  const existingTheme = current.packTheme || {};
  const bgStart = updates.bgStart || existingTheme.bgStart || '#3f3f46';
  const bgEnd = updates.bgEnd || existingTheme.bgEnd || '#18181b';
  const borderColor = updates.borderColor || existingTheme.border || '#ef4444';
  const badgeText = updates.badgeText !== undefined ? updates.badgeText.toUpperCase() : (existingTheme.badge || (updates.type || current.type || 'CLASSIC').toUpperCase());

  const packTheme = {
    ...existingTheme,
    bg: (updates.bgStart || updates.bgEnd) ? `linear-gradient(145deg, ${bgStart}, ${bgEnd})` : (updates.packBg || existingTheme.bg || `linear-gradient(145deg, ${bgStart}, ${bgEnd})`),
    bgStart,
    bgEnd,
    accent: '#ffffff',
    border: borderColor,
    badge: badgeText
  };

  db.products[idx] = {
    ...current,
    ...updates,
    packTheme,
    id
  };

  writeDb(db);
  return db.products[idx];
}

export function deleteProduct(id) {
  const db = readDb();
  db.products = db.products.filter(p => p.id !== id);
  writeDb(db);
  return true;
}

// Order Methods
export function getOrders(userId = null) {
  const db = readDb();
  if (userId) {
    return db.orders.filter(o => o.userId === userId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return [...db.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function createOrder({ userId, userEmail, customerName, items, shippingAddress, paymentMethod }) {
  const db = readDb();
  
  let subtotal = 0;
  const processedItems = items.map(item => {
    const prod = db.products.find(p => p.id === item.productId);
    const unitPrice = item.packType === 'carton' ? (prod ? prod.cartonPrice : item.price) : (prod ? prod.price : item.price);
    const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
    subtotal += lineTotal;

    // Reduce stock
    if (prod) {
      const stockDeduction = item.packType === 'carton' ? item.quantity * 10 : item.quantity;
      prod.stock = Math.max(0, prod.stock - stockDeduction);
      prod.inStock = prod.stock > 0;
    }

    return {
      productId: item.productId,
      name: prod ? prod.name : item.name,
      brandName: prod ? prod.brandName : item.brandName,
      type: prod ? prod.type : item.type,
      packType: item.packType || 'pack',
      quantity: item.quantity,
      unitPrice,
      lineTotal
    };
  });

  const exciseTax = Number((subtotal * 0.08).toFixed(2)); // 8% tobacco excise
  const shippingFee = subtotal > 100 ? 0 : 9.99;
  const total = Number((subtotal + exciseTax + shippingFee).toFixed(2));

  const orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;

  const newOrder = {
    id: orderId,
    userId,
    userEmail,
    customerName,
    items: processedItems,
    subtotal: Number(subtotal.toFixed(2)),
    exciseTax,
    shippingFee,
    total,
    shippingAddress,
    paymentMethod: paymentMethod || 'Cash on Delivery (Age Verified)',
    ageVerified: true,
    status: 'Processing',
    trackingNumber: `TRK-${Math.floor(1000000 + Math.random() * 9000000)}-US`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.orders.unshift(newOrder);
  writeDb(db);
  return newOrder;
}

export function updateOrderStatus(orderId, status) {
  const db = readDb();
  const order = db.orders.find(o => o.id === orderId);
  if (!order) return null;
  order.status = status;
  order.updatedAt = new Date().toISOString();
  writeDb(db);
  return order;
}

export function resetDatabase() {
  const seed = getInitialSeedData();
  writeDb(seed);
  return seed;
}
