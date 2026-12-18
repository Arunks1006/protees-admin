import {
  PRODUCT_SIZES,
  type AdminCategory,
  type AdminProduct,
  type ProductSize,
  type Swatch,
} from "@/lib/catalog-seed";
import { verifyImageLink } from "@/lib/read-image-file";

export const MAX_BULK_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_BULK_IMPORT_ROWS = 100;

const FIT_MAP = new Map<string, AdminProduct["fit"]>([
  ["oversized", "Oversized"],
  ["classic", "Classic"],
  ["relaxed", "Relaxed"],
]);

const LABEL_MAP = new Map<string, string>([
  ["new", "New"],
  ["bestseller", "Bestseller"],
  ["limited", "Limited"],
]);

const SIZE_MAP = new Map<string, ProductSize>(PRODUCT_SIZES.map((s) => [s.toLowerCase(), s]));

const NON_IMAGE_URL_EXT_RE =
  /\.(html?|php|aspx?|jsp|pdf|txt|csv|json|xml|zip|rar|7z|tar|gz|exe|msi|dmg|mp4|mov|avi|webm|mkv|mp3|wav|ogg|doc|docx|xls|xlsx|ppt|pptx|js|mjs|css|woff2?)$/i;

type CanonicalColumn =
  | "name"
  | "slug"
  | "category"
  | "colour"
  | "shades"
  | "sizes"
  | "price"
  | "mrp"
  | "images"
  | "fit"
  | "label"
  | "description"
  | "fabric"
  | "highlights"
  | "active";

const HEADER_ALIASES: Record<string, CanonicalColumn> = {
  name: "name",
  productname: "name",
  title: "name",
  slug: "slug",
  urlslug: "slug",
  category: "category",
  colour: "colour",
  color: "colour",
  primarycolour: "colour",
  primarycolor: "colour",
  shades: "shades",
  fabricshades: "shades",
  colors: "shades",
  colours: "shades",
  swatches: "shades",
  sizes: "sizes",
  availablesizes: "sizes",
  size: "sizes",
  price: "price",
  sellingprice: "price",
  mrp: "mrp",
  compareprice: "mrp",
  images: "images",
  image: "images",
  imageurl: "images",
  imageurls: "images",
  fit: "fit",
  label: "label",
  badge: "label",
  description: "description",
  desc: "description",
  fabric: "fabric",
  fabriccare: "fabric",
  highlights: "highlights",
  active: "active",
  visible: "active",
};

export type BulkImportRow = {
  rowNumber: number;
  rawName: string;
  rawCategory: string;
  slug: string;
  product: AdminProduct | null;
  errors: string[];
};

export type BulkImportParseResult = {
  rows: BulkImportRow[];
  fatalError?: string;
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function csvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildBulkImportCsvTemplate(
  categories: AdminCategory[],
  shades: Swatch[],
): string {
  const cat1 = categories[0]?.title ?? "Premium Cotton Polo Tshirts";
  const cat2 = categories[1]?.title ?? cat1;
  const shadeNames = shades.map((s) => s.name);
  const s1 = shadeNames[0] ?? "Black";
  const s2 = shadeNames[1] ?? s1;
  const s3 = shadeNames[2] ?? s1;

  const headers = [
    "name",
    "slug",
    "category",
    "colour",
    "shades",
    "sizes",
    "price",
    "mrp",
    "images",
    "fit",
    "label",
    "description",
    "fabric",
    "highlights",
    "active",
  ];

  const sampleRow1 = [
    "Sample Pique Collar Polo",
    "",
    cat1,
    s1,
    [s1, s2].filter((v, i, arr) => arr.indexOf(v) === i).join("|"),
    "S|M|L",
    "1199",
    "1599",
    "https://kelvo.in/cdn/shop/files/234.png",
    "Classic",
    "New",
    "Breathable combed cotton pique knit with structured collar.",
    "100% combed cotton.",
    "240 GSM pique knit|Pre-shrunk finish",
    "true",
  ];

  const sampleRow2 = [
    "Sample Heavyweight Knit Polo",
    "",
    cat2,
    s2,
    [s2, s3].filter((v, i, arr) => arr.indexOf(v) === i).join("|"),
    "S|M|L|XL|XXL|3XL",
    "1399",
    "1899",
    "https://kelvo.in/cdn/shop/files/HALFSLEEVETSHIRTSBEIGH_6.png",
    "Oversized",
    "Bestseller",
    "Relaxed drop-shoulder silhouette with durable rib cuffs.",
    "100% heavyweight combed cotton.",
    "Pre-shrunk & colour-locked|Clean ribbed collar",
    "true",
  ];

  return [
    headers.map(csvCell).join(","),
    sampleRow1.map(csvCell).join(","),
    sampleRow2.map(csvCell).join(","),
  ].join("\r\n");
}

export function parseCsvText(rawText: string): Array<{ rowNumber: number; cells: string[] }> {
  const text = rawText.replace(/^\uFEFF/, "");
  const records: Array<{ rowNumber: number; cells: string[] }> = [];

  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;
  let rowStartLine = 1;
  let currentLine = 1;

  const pushRow = () => {
    currentRow.push(currentField);
    const hasContent = currentRow.some((cell) => cell.trim() !== "");
    if (hasContent) {
      records.push({ rowNumber: rowStartLine, cells: currentRow });
    }
    currentRow = [];
    currentField = "";
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === "\n") currentLine++;
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (currentField.trim() !== "") {
        throw new Error(`Row ${currentLine}: Unexpected quote inside an unquoted cell.`);
      }
      currentField = "";
      inQuotes = true;
      continue;
    }

    if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      pushRow();
      currentLine++;
      rowStartLine = currentLine;
      continue;
    }

    currentField += ch;
  }

  if (inQuotes) {
    throw new Error(`Row ${rowStartLine}: Unclosed quotation mark in CSV.`);
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    pushRow();
  }

  return records;
}

function isValidHttpOrStorageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (trimmed.startsWith("/storage/") || trimmed.startsWith("/uploads/")) {
    return !NON_IMAGE_URL_EXT_RE.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || (!host.includes(".") && host !== "localhost")) return false;
    return !NON_IMAGE_URL_EXT_RE.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function validateBulkImportCsv(
  rawText: string,
  options: {
    existingProducts: AdminProduct[];
    categories: AdminCategory[];
    shades: Swatch[];
  },
): BulkImportParseResult {
  let records: Array<{ rowNumber: number; cells: string[] }>;
  try {
    records = parseCsvText(rawText);
  } catch (err) {
    return {
      rows: [],
      fatalError: err instanceof Error ? err.message : "Could not parse CSV file.",
    };
  }

  if (records.length === 0) {
    return { rows: [], fatalError: "The uploaded CSV file is empty." };
  }

  const headerRecord = records[0];
  const columnMap = new Map<CanonicalColumn, number>();
  const duplicateCols = new Set<string>();

  headerRecord.cells.forEach((rawHeader, idx) => {
    const key = rawHeader.trim().toLowerCase().replace(/[\s_-]+/g, "");
    const mapped = HEADER_ALIASES[key];
    if (!mapped) return;
    if (columnMap.has(mapped)) duplicateCols.add(rawHeader.trim());
    else columnMap.set(mapped, idx);
  });

  if (duplicateCols.size > 0) {
    return {
      rows: [],
      fatalError: `Duplicate column headers found: ${[...duplicateCols].join(", ")}.`,
    };
  }

  const requiredCols: CanonicalColumn[] = ["name", "category", "price", "mrp", "images"];
  const missingCols = requiredCols.filter((c) => !columnMap.has(c));
  if (!columnMap.has("shades") && !columnMap.has("colour")) {
    missingCols.push("shades");
  }
  if (missingCols.length > 0) {
    return {
      rows: [],
      fatalError: `Missing required CSV column(s): ${missingCols.join(", ")}. Download the sample template to see the expected format.`,
    };
  }

  const dataRecords = records.slice(1);
  if (dataRecords.length === 0) {
    return {
      rows: [],
      fatalError: "The CSV contains headers only and no product rows.",
    };
  }
  if (dataRecords.length > MAX_BULK_IMPORT_ROWS) {
    return {
      rows: [],
      fatalError: `Too many rows (${dataRecords.length}). Maximum ${MAX_BULK_IMPORT_ROWS} products can be imported at once.`,
    };
  }

  const existingSlugSet = new Set(options.existingProducts.map((p) => p.slug.trim().toLowerCase()));
  const categoryByLower = new Map(
    options.categories.map((c) => [c.title.trim().toLowerCase(), c.title.trim()]),
  );
  const shadeByLower = new Map(
    options.shades.map((s) => [s.name.trim().toLowerCase(), s]),
  );

  const seenCsvSlugs = new Map<string, number>();

  const getCell = (cells: string[], col: CanonicalColumn): string => {
    const idx = columnMap.get(col);
    return idx === undefined ? "" : (cells[idx] ?? "").trim();
  };

  const rows: BulkImportRow[] = dataRecords.map(({ rowNumber, cells }, index) => {
    const itemNumber = index + 1;
    const errors: string[] = [];

    const name = getCell(cells, "name");
    const rawSlug = getCell(cells, "slug");
    const rawCategory = getCell(cells, "category");
    const rawColour = getCell(cells, "colour");
    const rawShades = getCell(cells, "shades");
    const rawSizes = getCell(cells, "sizes");
    const rawPrice = getCell(cells, "price");
    const rawMrp = getCell(cells, "mrp");
    const rawImages = getCell(cells, "images");
    const rawFit = getCell(cells, "fit");
    const rawLabel = getCell(cells, "label");
    const description = getCell(cells, "description");
    const fabric = getCell(cells, "fabric");
    const rawHighlights = getCell(cells, "highlights");
    const rawActive = getCell(cells, "active");

    if (!name) errors.push("Missing product name.");

    let slug = "";
    if (rawSlug) {
      slug = slugify(rawSlug);
      if (!slug) {
        errors.push(`Invalid URL slug "${rawSlug}".`);
      } else {
        if (existingSlugSet.has(slug)) {
          errors.push(`Slug "${slug}" already exists in your catalog.`);
        }
        const prevRow = seenCsvSlugs.get(slug);
        if (prevRow !== undefined) {
          errors.push(`Duplicate slug "${slug}" (also on row ${prevRow}).`);
        } else {
          seenCsvSlugs.set(slug, itemNumber);
        }
      }
    } else {
      const baseSlug = slugify(name);
      if (!baseSlug) {
        errors.push("Could not auto-generate a valid URL slug from product name.");
      } else {
        let candidate = baseSlug;
        let suffix = 2;
        while (existingSlugSet.has(candidate) || seenCsvSlugs.has(candidate)) {
          candidate = `${baseSlug}-${suffix}`;
          suffix++;
        }
        slug = candidate;
        seenCsvSlugs.set(slug, itemNumber);
      }
    }

    const matchedCategory = categoryByLower.get(rawCategory.toLowerCase());
    if (!rawCategory) {
      errors.push("Missing category.");
    } else if (!matchedCategory) {
      errors.push(`Unknown category "${rawCategory}".`);
    }

    const price = Number(rawPrice.replace(/[₹,\s]/g, ""));
    const mrp = Number(rawMrp.replace(/[₹,\s]/g, ""));
    if (!rawPrice || !Number.isFinite(price) || price <= 0) {
      errors.push("Selling price must be a positive number.");
    }
    if (!rawMrp || !Number.isFinite(mrp) || mrp <= 0) {
      errors.push("MRP must be a positive number.");
    } else if (Number.isFinite(price) && price > 0 && mrp < price) {
      errors.push(`MRP (${mrp}) cannot be less than price (${price}).`);
    }

    const parsedSwatches = new Map<string, Swatch>();
    const shadeTokens = rawShades
      ? rawShades
          .split(/[|;]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    for (const token of shadeTokens) {
      const found = shadeByLower.get(token.toLowerCase());
      if (!found) {
        errors.push(`Unknown fabric shade "${token}" (add it in Settings first).`);
      } else {
        parsedSwatches.set(found.name, found);
      }
    }

    let primaryShade: Swatch | undefined;
    if (rawColour) {
      primaryShade = shadeByLower.get(rawColour.toLowerCase());
      if (!primaryShade) {
        errors.push(`Unknown primary colour "${rawColour}" (add it in Settings first).`);
      } else if (!parsedSwatches.has(primaryShade.name)) {
        parsedSwatches.set(primaryShade.name, primaryShade);
      }
    } else {
      primaryShade = [...parsedSwatches.values()][0];
    }

    if (parsedSwatches.size === 0 || !primaryShade) {
      errors.push("Provide at least one valid shade or primary colour.");
    }

    let sizes: ProductSize[] = [...PRODUCT_SIZES];
    if (rawSizes) {
      const sizeTokens = rawSizes
        .split(/[|;,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const selected = new Set<ProductSize>();
      for (const token of sizeTokens) {
        const canonical = SIZE_MAP.get(token.toLowerCase());
        if (!canonical) {
          errors.push(`Invalid size "${token}" (use S, M, L, XL, XXL, 3XL).`);
        } else {
          selected.add(canonical);
        }
      }
      sizes = PRODUCT_SIZES.filter((s) => selected.has(s));
      if (sizes.length === 0) {
        errors.push("Select at least one valid size.");
      }
    }

    const imageUrls = rawImages
      .split(/[|;]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (imageUrls.length === 0) {
      errors.push("At least one image URL is required.");
    } else {
      if (imageUrls.length > 4) {
        errors.push(`Too many image URLs (${imageUrls.length}); max 4 allowed.`);
      }
      for (const url of imageUrls.slice(0, 4)) {
        if (!isValidHttpOrStorageUrl(url)) {
          errors.push(`Invalid image URL "${url}".`);
        }
      }
    }

    let fit: AdminProduct["fit"] = "Classic";
    if (rawFit) {
      const matchedFit = FIT_MAP.get(rawFit.toLowerCase());
      if (!matchedFit) {
        errors.push(`Invalid fit "${rawFit}" (use Oversized, Classic, or Relaxed).`);
      } else {
        fit = matchedFit;
      }
    }

    let label: string | undefined;
    if (rawLabel && rawLabel.toLowerCase() !== "none") {
      const matchedLabel = LABEL_MAP.get(rawLabel.toLowerCase());
      if (!matchedLabel) {
        errors.push(`Invalid badge "${rawLabel}" (use New, Bestseller, Limited, or leave blank).`);
      } else {
        label = matchedLabel;
      }
    }

    let active = true;
    if (rawActive) {
      const v = rawActive.toLowerCase();
      if (["true", "yes", "1", "active"].includes(v)) active = true;
      else if (["false", "no", "0", "inactive", "hidden", "draft"].includes(v)) active = false;
      else errors.push(`Invalid active value "${rawActive}" (use true or false).`);
    }

    const highlights = rawHighlights
      ? rawHighlights
          .split("|")
          .map((h) => h.trim())
          .filter(Boolean)
      : ["Combed cotton construction", "Pre-shrunk & colour-locked"];

    const product: AdminProduct | null =
      errors.length === 0 && matchedCategory && primaryShade
        ? {
            slug,
            name,
            category: matchedCategory,
            colour: primaryShade.name,
            price: Math.round(price),
            mrp: Math.round(mrp),
            image: imageUrls[0],
            images: imageUrls.slice(0, 4),
            swatches: [...parsedSwatches.values()],
            sizes,
            rating: 4.8,
            reviews: 0,
            ...(label ? { label } : {}),
            description,
            highlights: highlights.length > 0 ? highlights : ["Combed cotton construction"],
            fabric: fabric || "100% combed cotton.",
            fit,
            active,
          }
        : null;

    return {
      rowNumber,
      rawName: name || "(Unnamed)",
      rawCategory: matchedCategory ?? (rawCategory || "—"),
      slug,
      product,
      errors,
    };
  });

  return { rows };
}

export async function verifyImportImageUrls(
  rows: BulkImportRow[],
  onProgress?: (checked: number, total: number) => void,
): Promise<BulkImportRow[]> {
  const uniqueUrls = new Set<string>();
  for (const row of rows) {
    if (!row.product) continue;
    for (const url of row.product.images ?? [row.product.image]) {
      if (url) uniqueUrls.add(url);
    }
  }

  const urlList = [...uniqueUrls];
  const urlErrors = new Map<string, string>();
  let completed = 0;

  if (urlList.length === 0) return rows;

  const CONCURRENCY = 4;
  let cursor = 0;

  async function worker() {
    while (cursor < urlList.length) {
      const idx = cursor++;
      const url = urlList[idx];
      try {
        await verifyImageLink(url);
      } catch (err) {
        urlErrors.set(url, err instanceof Error ? err.message : "Image link failed verification.");
      } finally {
        completed++;
        onProgress?.(completed, urlList.length);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urlList.length) }, () => worker()));

  if (urlErrors.size === 0) return rows;

  return rows.map((row) => {
    if (!row.product) return row;
    const failedMessages: string[] = [];
    for (const url of row.product.images ?? [row.product.image]) {
      const msg = urlErrors.get(url);
      if (msg) failedMessages.push(`Image (${url}): ${msg}`);
    }
    if (failedMessages.length === 0) return row;
    return {
      ...row,
      product: null,
      errors: [...row.errors, ...failedMessages],
    };
  });
}
