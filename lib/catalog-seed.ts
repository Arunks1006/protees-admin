export const PRODUCT_SIZES = ["S", "M", "L", "XL", "XXL", "3XL"] as const;
export type ProductSize = (typeof PRODUCT_SIZES)[number];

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
  sizes?: ProductSize[];
  rating: number;
  reviews: number;
  label?: string;
  description: string;
  highlights: string[];
  fabric: string;
  fit: "Oversized" | "Classic" | "Relaxed";
  active: boolean;
  createdAt?: string;
};

export function pickDefaultSpotlightProduct(products: AdminProduct[]): AdminProduct | undefined {
  const active = products.filter((p) => p.active);
  if (active.length === 0) return undefined;

  let oldest = active[0];
  let oldestTs = oldest.createdAt ? Date.parse(oldest.createdAt) : Number.NaN;

  for (let i = 1; i < active.length; i++) {
    const candidate = active[i];
    const ts = candidate.createdAt ? Date.parse(candidate.createdAt) : Number.NaN;
    if (Number.isFinite(ts) && (!Number.isFinite(oldestTs) || ts < oldestTs)) {
      oldest = candidate;
      oldestTs = ts;
    }
  }

  return oldest;
}

export type AdminCategory = {
  handle: string;
  title: string;
  note: string;
  image?: string;
};

export type HeroSlide = {
  word: string;
  title: string;
  text: string;
  productSlug: string;
  cutout: string;
};

export type WhatsAppTemplates = {
  orderCheckout: string;
  returnRequest: string;
  exchangeInquiry: string;
  orderInquiry: string;
  supportInquiry: string;
  adminOrderReply: string;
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
  productOfTheWeekSlug?: string;
  heroEyebrow?: string;
  heroSlides?: HeroSlide[];
  whatsappTemplates?: WhatsAppTemplates;
};

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplates = {
  orderCheckout: [
    "*{{brand}} — NEW ORDER REQUEST*",
    "----------------------------------------",
    "*Order Ref:* {{orderId}}",
    "{{placedLine}}",
    "",
    "*ITEMIZED BAG ({{totalUnits}} {{unitLabel}})*",
    "{{itemsList}}",
    "",
    "*PRICING SUMMARY*",
    "Subtotal: {{subtotal}}",
    "Shipping: {{shipping}}",
    "*Total Payable:* *{{total}}*",
    "",
    "{{customerSection}}",
    "",
    "{{addressSection}}",
    "",
    "{{noteSection}}",
    "----------------------------------------",
    "_Payment:_ {{paymentSummary}}",
    "Please confirm stock availability and share payment/dispatch details.",
  ].join("\n"),
  returnRequest: [
    "*{{brand}} — {{requestTypeUpper}} REQUEST*",
    "----------------------------------------",
    "*Order Ref:* {{orderId}}",
    "*Request Type:* {{requestType}}",
    "*Item:* {{itemName}}",
    "{{sizeLines}}",
    "",
    "*CUSTOMER & PICKUP DETAILS*",
    "Name: {{customerName}}",
    "Phone: {{phone}}",
    "Pickup Address: {{pickupAddress}}",
    "",
    "{{notesSection}}",
    "----------------------------------------",
    "Please confirm pickup scheduling and next steps for this request.",
  ].join("\n"),
  exchangeInquiry: [
    "*{{brand}} — {{exchangeDays}}-DAY SIZE EXCHANGE*",
    "----------------------------------------",
    "*Order Ref:* {{orderId}}",
    "",
    "Hi {{brandName}} team, I would like to request a size exchange under the {{exchangeDays}}-day exchange policy.",
    "Please share the pickup and replacement availability details.",
  ].join("\n"),
  orderInquiry: [
    "*{{brand}} — ORDER STATUS INQUIRY*",
    "----------------------------------------",
    "*Order Ref:* {{orderId}}",
    "",
    "Hi {{brandName}} team, I am following up on my order status and dispatch timeline.",
  ].join("\n"),
  supportInquiry: [
    "*{{brand}} — CUSTOMER SUPPORT*",
    "----------------------------------------",
    "Hi {{brandName}} team, I would like assistance with sizing, product details, or an order.",
  ].join("\n"),
  adminOrderReply:
    "Hi {{customerName}}, regarding your {{brandName}} order {{orderId}} ({{itemsSummary}}): ",
};

export function renderWhatsAppTemplate(
  template: string,
  variables: Record<string, string | number | undefined>,
  options?: { preserveTrailingSpace?: boolean },
): string {
  const rendered = template
    .replace(/\r\n/g, "\n")
    .replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key: string) => {
      const value = variables[key];
      return value === undefined ? "" : String(value);
    })
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\n+/, "");

  return options?.preserveTrailingSpace ? rendered : rendered.trim();
}

export const HERO_DEFAULT_SLIDES: HeroSlide[] = [
  {
    word: "Oversized",
    title: "The Heavyweight",
    text: "240 GSM drop-shoulder cotton with a structured drape that holds its shape.",
    productSlug: "heavyweight-oversized-tee",
    cutout: "/placeholder/onyx.webp",
  },
  {
    word: "Acid Wash",
    title: "One of One",
    text: "Hand bio-washed so every piece carries its own pattern. No two alike.",
    productSlug: "acid-wash-oversized-tee",
    cutout: "/placeholder/acid.webp",
  },
  {
    word: "Essential",
    title: "The Everyday Crew",
    text: "A clean classic fit in combed cotton — the tee you reach for first.",
    productSlug: "classic-crew-tee",
    cutout: "/placeholder/sand.webp",
  },
  {
    word: "Fleece",
    title: "The Pullover",
    text: "380 GSM brushed fleece, soft inside and built for cooler evenings.",
    productSlug: "signature-fleece-hoodie",
    cutout: "/placeholder/olive.webp",
  },
];

export type OrderLineItem = {
  slug: string;
  name: string;
  colour: string;
  size: string;
  qty: number;
  price: number;
  lineTotal: number;
  image?: string;
};

export type OrderTrackingInfo = {
  courier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
};

export type OrderStatus = "Enquiry" | "Confirmed" | "Delivered" | "Cancelled";

export type OrderStatusHistoryEntry = {
  status: OrderStatus;
  at: string;
  note?: string;
  updatedBy?: string;
};

export type RecentWhatsAppOrder = {
  id: string;
  customer: string;
  phone?: string;
  email?: string;
  recipient?: string;
  addressLabel?: string;
  addressPhone?: string;
  city: string;
  addressSummary?: string;
  itemsSummary: string;
  items?: OrderLineItem[];
  subtotal?: number;
  shipping?: number;
  total: number;
  payment: "Cash on Delivery" | "UPI on WhatsApp";
  status: OrderStatus;
  statusHistory?: OrderStatusHistoryEntry[];
  note?: string;
  tracking?: OrderTrackingInfo;
  date: string;
  createdAt?: string;
  confirmedAt?: string;
  updatedAt?: string;
  expiresAt?: string;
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
  heroEyebrow: "Season ’26 Collection",
  heroSlides: HERO_DEFAULT_SLIDES,
  whatsappTemplates: DEFAULT_WHATSAPP_TEMPLATES,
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
    status: "Confirmed",
    date: "Today, 10:40 AM",
  },
  {
    id: "PRO-59D4X",
    customer: "Karthik Velu",
    city: "Hyderabad",
    itemsSummary: "Essential Crew Tee (XL) × 1",
    total: 878,
    payment: "Cash on Delivery",
    status: "Enquiry",
    date: "Yesterday, 6:50 PM",
  },
  {
    id: "PRO-43R7N",
    customer: "Vikram Nair",
    city: "Kochi",
    itemsSummary: "Heavyweight Oversized Tee (XXL) × 1, Signature Drop Shoulder Tee (XL) × 1",
    total: 2098,
    payment: "UPI on WhatsApp",
    status: "Delivered",
    date: "Yesterday, 3:20 PM",
  },
];

export const rupee = (n: number) => `₹${n.toLocaleString("en-IN")}`;
