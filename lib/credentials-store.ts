import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getDefaultAdminAccount } from "@/lib/auth";

type StoredCredentials = {
  email: string;
  name: string;
  salt?: string;
  passwordHash?: string;
  updatedAt: string;
};

const STORE_PATH = path.join(process.cwd(), ".protees-admin-credentials.json");
let memoryOverride: StoredCredentials | null = null;

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString("hex");
}

function safeEqualHex(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, "hex");
  const b = Buffer.from(bHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function readStored(): StoredCredentials | null {
  if (memoryOverride) return memoryOverride;
  try {
    if (!fs.existsSync(STORE_PATH)) return null;
    const raw = JSON.parse(fs.readFileSync(STORE_PATH, "utf8")) as Partial<StoredCredentials>;
    if (!raw || typeof raw.email !== "string") return null;
    const parsed: StoredCredentials = {
      email: raw.email.trim().toLowerCase(),
      name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : "Protees Admin",
      salt: typeof raw.salt === "string" ? raw.salt : undefined,
      passwordHash: typeof raw.passwordHash === "string" ? raw.passwordHash : undefined,
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
    };
    memoryOverride = parsed;
    return parsed;
  } catch {
    return null;
  }
}

function writeStored(next: StoredCredentials) {
  memoryOverride = next;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // Keep memoryOverride on read-only filesystems.
  }
}

export function getAdminAccountSummary() {
  const stored = readStored();
  const defaults = getDefaultAdminAccount();
  return {
    email: stored?.email ?? defaults.email,
    name: stored?.name ?? defaults.name,
    source: stored ? ("custom" as const) : defaults.hasEnvOverride ? ("env" as const) : ("default" as const),
    updatedAt: stored?.updatedAt ?? null,
  };
}

export function verifyStoredPassword(password: string, email?: string): boolean {
  const stored = readStored();
  const defaults = getDefaultAdminAccount();
  const activeEmail = stored?.email ?? defaults.email;

  if (typeof email === "string" && email.trim().toLowerCase() !== activeEmail) {
    return false;
  }

  if (stored?.salt && stored.passwordHash) {
    const candidateHash = hashPassword(password, stored.salt);
    return safeEqualHex(candidateHash, stored.passwordHash);
  }

  return password === defaults.password;
}

export function updateStoredCredentials(input: {
  currentPassword: string;
  email: string;
  name: string;
  newPassword?: string;
}):
  | { ok: true; account: ReturnType<typeof getAdminAccountSummary> }
  | { ok: false; status: number; error: string } {
  if (!input.currentPassword || !verifyStoredPassword(input.currentPassword)) {
    return { ok: false, status: 403, error: "Current password is incorrect." };
  }

  const cleanEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, status: 400, error: "Enter a valid admin email address." };
  }

  const cleanName = input.name.trim() || "Protees Admin";
  const prev = readStored();
  let salt = prev?.salt;
  let passwordHash = prev?.passwordHash;

  if (input.newPassword && input.newPassword.length > 0) {
    if (input.newPassword.length < 6) {
      return { ok: false, status: 400, error: "New password must be at least 6 characters." };
    }
    salt = crypto.randomBytes(16).toString("hex");
    passwordHash = hashPassword(input.newPassword, salt);
  }

  writeStored({
    email: cleanEmail,
    name: cleanName,
    salt,
    passwordHash,
    updatedAt: new Date().toISOString(),
  });

  return { ok: true, account: getAdminAccountSummary() };
}
