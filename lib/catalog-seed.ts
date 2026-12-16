export type Swatch = { name: string; hex: string };

export type AdminProduct = {
  id?: string;
  slug: string;
  name: string;
  category: string;
  colour: string;
  price: number;
  mrp: number;
  image: string;
  images?: string[];
  swatches: Swatch[];
  rating: number;
  reviews: number;
  label?: string;
  description: string;
  highlights: string[];
  fabric: string;
  fit: "Oversized" | "Classic" | "Relaxed";
  active: boolean;
};

export type AdminCategory = {
  handle: string;
  title: string;
  note: string;
};

export type StoreSettings = {
  brandName: string;
  tagline: string;
  whatsappNumber: string;
  supportEmail: string;
  supportHours: string;
  location: string;
  instagramHandle: string;
  freeShippingAt: number;
  shippingFee: number;
  codEnabled: boolean;
  upiOnWhatsAppEnabled: boolean;
  exchangeWindowDays: number;
  taxInclusive: boolean;
};

export type RecentWhatsAppOrder = {
  id: string;
  customer: string;
  phone?: string;
  city: string;
  itemsSummary: string;
  total: number;
  payment: "Cash on Delivery" | "UPI on WhatsApp";
  status: "Confirmed" | "Dispatched" | "Pending Chat" | "Delivered" | "Cancelled" | "Expired";
  date: string;
};

const CDN = "https://kelvo.in/cdn/shop/files";
export const PLACEHOLDER_PHOTOS = [
  { label: "Acid Wash", url: `${CDN}/234.png` },
  { label: "Onyx", url: `${CDN}/Untitled-1_0012_DSC07074_7b6aa698-a284-468f-a807-36688fdf93fc.jpg` },
  { label: "Sand", url: `${CDN}/HALFSLEEVETSHIRTSBEIGH_6.png` },
  { label: "Olive", url: `${CDN}/HOODIEGREEN.png` },
];

export const FABRIC_SHADES: Swatch[] = [
  { name: "Red", hex: "#cd232e" },
  { name: "Maroon", hex: "#632e3a" },
  { name: "Ice Blue", hex: "#b0d3e7" },
  { name: "Rama Blue", hex: "#2b3a57" },
  { name: "Lemon Yellow", hex: "#f2df8f" },
  { name: "Black", hex: "#191920" },
  { name: "Baby Pink", hex: "#e3acbd" },
  { name: "White", hex: "#ebe9ee" },
];

const shade = (name: string) => FABRIC_SHADES.find((s) => s.name === name) ?? FABRIC_SHADES[5];

export const SEED_CATEGORIES: AdminCategory[] = [
  { handle: "premium-cotton-polo-tshirts", title: "Premium Cotton Polo Tshirts", note: "Combed cotton · Classic collar" },
  { handle: "premium-polyester-stripes-polo-tshirts", title: "Premium Polyester Stripes Polo Tshirts", note: "Yarn-dyed stripes · Performance knit" },
  { handle: "premium-shorts", title: "Premium Shorts", note: "Relaxed cut · Everyday" },
];

export const SEED_PRODUCTS: AdminProduct[] = [
  {
    slug: "acid-wash-oversized-tee",
    name: "Acid Wash Oversized Tee",
    category: "Premium Cotton Polo Tshirts",
    colour: "Black",
    price: 1299,
    mrp: 1799,
    image: PLACEHOLDER_PHOTOS[0].url,
    swatches: [shade("Black"), shade("Rama Blue"), shade("Maroon")],
    rating: 4.8,
    reviews: 731,
    label: "New",
    description: "Hand bio-washed so every piece carries its own pattern — no two are alike.",
    highlights: ["240 GSM heavyweight cotton", "Hand bio-washed, one of one", "Dropped shoulder, boxy body", "Pre-shrunk & colour-locked"],
    fabric: "100% combed ring-spun cotton, 240 GSM single jersey.",
    fit: "Oversized",
    active: true,
  },
  {
    slug: "heavyweight-oversized-tee",
    name: "Heavyweight Oversized Tee",
    category: "Premium Polyester Stripes Polo Tshirts",
    colour: "Black",
    price: 999,
    mrp: 1399,
    image: PLACEHOLDER_PHOTOS[1].url,
    swatches: [shade("Black"), shade("White"), shade("Rama Blue")],
    rating: 4.9,
    reviews: 1240,
    label: "Bestseller",
    description: "Dense 240 GSM cotton with a structured drape, dropped shoulders and a slightly longer hem.",
    highlights: ["240 GSM heavyweight cotton", "Structured drape", "Double-stitched seams", "Pre-shrunk & colour-locked"],
    fabric: "100% combed ring-spun cotton, 240 GSM single jersey.",
    fit: "Oversized",
    active: true,
  },
  {
    slug: "essential-crew-tee",
    name: "Essential Crew Tee",
    category: "Premium Cotton Polo Tshirts",
    colour: "White",
    price: 799,
    mrp: 1099,
    image: PLACEHOLDER_PHOTOS[2].url,
    swatches: [shade("White"), shade("Black"), shade("Ice Blue")],
    rating: 4.7,
    reviews: 986,
    description: "A clean classic fit in soft combed cotton — tidy shoulder seam and flat-lying rib neckline.",
    highlights: ["200 GSM combed cotton", "Classic true-to-size fit", "Flat-lying rib neckline", "Bio-washed softness"],
    fabric: "100% combed cotton, 200 GSM single jersey.",
    fit: "Classic",
    active: true,
  },
  {
    slug: "fleece-pullover-hoodie",
    name: "Fleece Pullover Hoodie",
    category: "Premium Shorts",
    colour: "Maroon",
    price: 1899,
    mrp: 2599,
    image: PLACEHOLDER_PHOTOS[3].url,
    swatches: [shade("Maroon"), shade("Black"), shade("Red")],
    rating: 4.9,
    reviews: 655,
    label: "New",
    description: "380 GSM brushed fleece, soft inside and built for cooler evenings.",
    highlights: ["380 GSM brushed fleece", "Double-lined hood", "Kangaroo pocket", "Ribbed cuffs & hem"],
    fabric: "80% cotton, 20% polyester brushed fleece, 380 GSM.",
    fit: "Relaxed",
    active: true,
  },
  {
    slug: "vintage-wash-boxy-tee",
    name: "Vintage Wash Boxy Tee",
    category: "Premium Polyester Stripes Polo Tshirts",
    colour: "Rama Blue",
    price: 1199,
    mrp: 1699,
    image: PLACEHOLDER_PHOTOS[0].url,
    swatches: [shade("Rama Blue"), shade("Ice Blue")],
    rating: 4.6,
    reviews: 288,
    description: "A softer, sun-faded take on our acid wash — cropped a touch shorter for a boxy silhouette.",
    highlights: ["240 GSM heavyweight cotton", "Vintage stone wash", "Boxy cropped fit", "Pre-shrunk"],
    fabric: "100% combed ring-spun cotton, 240 GSM.",
    fit: "Oversized",
    active: true,
  },
  {
    slug: "signature-drop-shoulder-tee",
    name: "Signature Drop Shoulder Tee",
    category: "Premium Polyester Stripes Polo Tshirts",
    colour: "Red",
    price: 1099,
    mrp: 1499,
    image: PLACEHOLDER_PHOTOS[1].url,
    swatches: [shade("Red"), shade("Black"), shade("White")],
    rating: 4.8,
    reviews: 512,
    description: "Heavyweight tee with a deeper drop shoulder and tonal embroidered Protees crest.",
    highlights: ["260 GSM heavyweight cotton", "Tonal crest embroidery", "Deep drop shoulder", "Double-stitched seams"],
    fabric: "100% combed ring-spun cotton, 260 GSM.",
    fit: "Oversized",
    active: true,
  },
  {
    slug: "supima-classic-tee",
    name: "Supima Classic Tee",
    category: "Premium Cotton Polo Tshirts",
    colour: "Lemon Yellow",
    price: 899,
    mrp: 1299,
    image: PLACEHOLDER_PHOTOS[2].url,
    swatches: [shade("Lemon Yellow"), shade("Baby Pink"), shade("White")],
    rating: 4.7,
    reviews: 341,
    label: "Limited",
    description: "Long-staple Supima cotton for an exceptionally smooth hand-feel and subtle sheen.",
    highlights: ["Supima long-staple cotton", "Silky smooth hand-feel", "Classic fit", "Resists pilling"],
    fabric: "100% Supima cotton, 180 GSM.",
    fit: "Classic",
    active: true,
  },
  {
    slug: "brushed-fleece-hoodie",
    name: "Brushed Fleece Hoodie",
    category: "Premium Shorts",
    colour: "Baby Pink",
    price: 1999,
    mrp: 2799,
    image: PLACEHOLDER_PHOTOS[3].url,
    swatches: [shade("Baby Pink"), shade("Lemon Yellow"), shade("Maroon")],
    rating: 4.8,
    reviews: 402,
    description: "Extra-dense fleece with a structured hood and relaxed body for layering.",
    highlights: ["400 GSM brushed fleece", "Structured hood", "Relaxed layering fit", "Ribbed cuffs & hem"],
    fabric: "80% cotton, 20% polyester brushed fleece, 400 GSM.",
    fit: "Relaxed",
    active: true,
  },
  {
    slug: "everyday-cotton-shorts",
    name: "Everyday Cotton Shorts",
    category: "Premium Shorts",
    colour: "Ice Blue",
    price: 999,
    mrp: 1399,
    image: PLACEHOLDER_PHOTOS[3].url,
    swatches: [shade("Ice Blue"), shade("Black"), shade("Maroon")],
    rating: 4.8,
    reviews: 318,
    label: "New",
    description: "Heavyweight French terry shorts with elasticated drawstring waist and deep side pockets.",
    highlights: ["300 GSM French terry cotton", "Elasticated waist with drawcord", "Deep side & back pockets", "Pre-shrunk & colour-locked"],
    fabric: "100% combed ring-spun cotton French terry, 300 GSM.",
    fit: "Relaxed",
    active: true,
  },
];

export const SEED_SETTINGS: StoreSettings = {
  brandName: "Protees Premium Polo",
  tagline: "Premium polos and heavyweight essentials, made properly and priced honestly.",
  whatsappNumber: "919080899255",
  supportEmail: "care@protees.in",
  supportHours: "Mon–Sat, 10–7 IST",
  location: "Chennai, Tamil Nadu, India",
  instagramHandle: "@proteespremiumpolo",
  freeShippingAt: 999,
  shippingFee: 79,
  codEnabled: true,
  upiOnWhatsAppEnabled: true,
  exchangeWindowDays: 7,
  taxInclusive: true,
};

export const RECENT_ORDERS: RecentWhatsAppOrder[] = [
  {
    id: "PRO-84K2M",
    customer: "Arjun Menon",
    city: "Bengaluru",
    itemsSummary: "Acid Wash Oversized Tee (L) × 1, Everyday Cotton Shorts (L) × 1",
    total: 2298,
    payment: "UPI on WhatsApp",
    status: "Confirmed",
    date: "Today, 12:15 PM",
  },
  {
    id: "PRO-71P9C",
    customer: "Sneha Ramesh",
    city: "Chennai",
    itemsSummary: "Supima Classic Tee (M) × 2",
    total: 1798,
    payment: "Cash on Delivery",
    status: "Dispatched",
    date: "Today, 10:40 AM",
  },
  {
    id: "PRO-59D4X",
    customer: "Karthik Velu",
    city: "Hyderabad",
    itemsSummary: "Essential Crew Tee (XL) × 1",
    total: 878,
    payment: "Cash on Delivery",
    status: "Pending Chat",
    date: "Yesterday, 6:50 PM",
  },
  {
    id: "PRO-43R7N",
    customer: "Vikram Nair",
    city: "Kochi",
    itemsSummary: "Heavyweight Oversized Tee (XXL) × 1, Signature Drop Shoulder Tee (XL) × 1",
    total: 2098,
    payment: "UPI on WhatsApp",
    status: "Dispatched",
    date: "Yesterday, 3:20 PM",
  },
];

export const rupee = (n: number) => `₹${n.toLocaleString("en-IN")}`;
