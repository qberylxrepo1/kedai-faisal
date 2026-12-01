import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  Category,
  OrderItemSnapshot,
  OrderRecord,
  Product,
  ShopSettings,
} from "./types";

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);
const DATA_DIR = IS_SERVERLESS
  ? path.join("/tmp", "kedai-faisal-data")
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "kedai-faisal.db");

declare global {
  var __kfDb: DatabaseSync | undefined;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function getDb(): DatabaseSync {
  if (!global.__kfDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");
    initSchema(db);
    seedDefaults(db);
    global.__kfDb = db;
  }
  return global.__kfDb;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price_cents INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      image_url TEXT NOT NULL DEFAULT '/images/products/kuih-lapis.jpg',
      is_available INTEGER NOT NULL DEFAULT 1,
      is_popular INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS shop_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_method TEXT NOT NULL,
      delivery_address TEXT NOT NULL DEFAULT '',
      preferred_date TEXT NOT NULL DEFAULT '',
      preferred_time TEXT NOT NULL DEFAULT '',
      remarks TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL,
      total_items INTEGER NOT NULL,
      subtotal_cents INTEGER NOT NULL,
      delivery_fee_cents INTEGER NOT NULL DEFAULT 0,
      grand_total_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending_whatsapp',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function seedDefaults(db: DatabaseSync) {
  const catCount = db.prepare("SELECT COUNT(*) as c FROM categories").get() as {
    c: number;
  };
  if (catCount.c === 0) {
    const insertCat = db.prepare(
      "INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?)"
    );
    const categories = [
      ["Kuih Tradisional", "kuih-tradisional", 1],
      ["Kuih Frozen", "kuih-frozen", 2],
      ["Makanan Segera", "makanan-segera", 3],
      ["Frozen Food", "frozen-food", 4],
      ["Lain-lain", "lain-lain", 5],
    ];
    for (const [name, slug, order] of categories) {
      insertCat.run(name, slug, order);
    }
  }

  const prodCount = db.prepare("SELECT COUNT(*) as c FROM products").get() as {
    c: number;
  };
  if (prodCount.c === 0) {
    const getCatId = db.prepare("SELECT id FROM categories WHERE slug = ?");
    const kuihTrad = (getCatId.get("kuih-tradisional") as { id: number }).id;
    const kuihFrozen = (getCatId.get("kuih-frozen") as { id: number }).id;
    const makananSegera = (getCatId.get("makanan-segera") as { id: number })
      .id;
    const frozenFood = (getCatId.get("frozen-food") as { id: number }).id;

    const insertProd = db.prepare(`
      INSERT INTO products (name, description, price_cents, category_id, image_url, is_available, is_popular, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const products = [
      [
        "Kuih Lapis",
        "Kuih lapis pandan dan santan berlapis-lapis yang lembut, wangi dan lemak manis.",
        200,
        kuihTrad,
        "/images/products/kuih-lapis.jpg",
        1,
        1,
        1,
      ],
      [
        "Kuih Seri Muka",
        "Pulut kukus lembut di bawah dengan lapisan seri muka pandan berkrim di atas.",
        250,
        kuihTrad,
        "/images/products/kuih-seri-muka.jpg",
        1,
        1,
        2,
      ],
      [
        "Karipap",
        "Karipap rangup berintikan kentang dan ayam berempah tradisional (3 biji/pek).",
        150,
        kuihTrad,
        "/images/products/karipap.jpg",
        1,
        1,
        3,
      ],
      [
        "Samosa",
        "Samosa rangup berinti daging dan rempah ratus pilihan, sedia digoreng atau dimakan.",
        300,
        kuihFrozen,
        "/images/products/samosa.jpg",
        1,
        1,
        4,
      ],
      [
        "Nugget Ayam",
        "Nugget ayam rangup dan juicy, sesuai untuk hidangan cepat seisi keluarga.",
        400,
        frozenFood,
        "/images/products/nugget-ayam.jpg",
        1,
        1,
        5,
      ],
      [
        "Popia",
        "Popia goreng rangup berintikan sayur segar dengan sos cili manis istimewa.",
        300,
        makananSegera,
        "/images/products/popia.jpg",
        1,
        0,
        6,
      ],
      [
        "Nasi Lemak",
        "Nasi lemak santan wangi bersama sambal tumis, ikan bilis, kacang, telur dan timun.",
        700,
        makananSegera,
        "/images/products/nasi-lemak.jpg",
        1,
        1,
        7,
      ],
    ];

    for (const p of products) {
      insertProd.run(...p);
    }
  }

  const defaultSettings: Record<string, string> = {
    shop_name: "Kedai Faisal",
    whatsapp_number: "60123456789",
    shop_address: "No. 12, Jalan Harmoni, Taman Melawati, 53100 Kuala Lumpur",
    shop_phone: "012-345 6789",
    operating_hours: "Setiap Hari: 7:30 PG – 9:00 MLM",
    delivery_fee_cents: "300",
    promo_banner_title: "Promosi Istimewa Minggu Ini!",
    promo_banner_text:
      "Tempah kuih tradisional segar & makanan segera terus dari dapur kami. Penghantaran pantas sekitar kawasan!",
    next_order_seq: "1",
    session_secret: crypto.randomBytes(32).toString("hex"),
  };

  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO shop_settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  const adminCount = db
    .prepare("SELECT COUNT(*) as c FROM admin_users")
    .get() as { c: number };
  if (adminCount.c === 0) {
    const username = process.env.ADMIN_USERNAME || "admin";
    const password = process.env.ADMIN_PASSWORD || "kedaifaisal2026";
    db.prepare(
      "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)"
    ).run(username, hashPassword(password));
  }
}

export function getSessionSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM shop_settings WHERE key = 'session_secret'")
    .get() as { value: string } | undefined;
  return row?.value || "kedai-faisal-fallback-secret";
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const db = getDb();
  const row = db
    .prepare("SELECT password_hash FROM admin_users WHERE username = ?")
    .get(username) as { password_hash: string } | undefined;
  if (!row) return false;
  return verifyPassword(password, row.password_hash);
}

export function getCategories(): Category[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, name, slug, sort_order FROM categories ORDER BY sort_order ASC, id ASC"
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    slug: String(r.slug),
    sort_order: Number(r.sort_order),
  }));
}

export function createCategory(name: string): Category {
  const db = getDb();
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const maxOrder = db
    .prepare("SELECT COALESCE(MAX(sort_order), 0) as m FROM categories")
    .get() as { m: number };
  const result = db
    .prepare("INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?)")
    .run(name.trim(), slug, maxOrder.m + 1);
  return {
    id: Number(result.lastInsertRowid),
    name: name.trim(),
    slug,
    sort_order: maxOrder.m + 1,
  };
}

export function deleteCategory(id: number): { ok: boolean; error?: string } {
  const db = getDb();
  const used = db
    .prepare("SELECT COUNT(*) as c FROM products WHERE category_id = ?")
    .get(id) as { c: number };
  if (used.c > 0) {
    return {
      ok: false,
      error: "Cannot delete category that still has products assigned.",
    };
  }
  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  return { ok: true };
}

export function getProducts(onlyAvailable = false): Product[] {
  const db = getDb();
  const where = onlyAvailable ? "WHERE p.is_available = 1" : "";
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY p.sort_order ASC, p.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    description: String(r.description),
    price_cents: Number(r.price_cents),
    category_id: Number(r.category_id),
    category_name: String(r.category_name),
    category_slug: String(r.category_slug),
    image_url: String(r.image_url),
    is_available: Boolean(r.is_available),
    is_popular: Boolean(r.is_popular),
    sort_order: Number(r.sort_order),
  }));
}

export function getProductById(id: number): Product | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: Number(r.id),
    name: String(r.name),
    description: String(r.description),
    price_cents: Number(r.price_cents),
    category_id: Number(r.category_id),
    category_name: String(r.category_name),
    category_slug: String(r.category_slug),
    image_url: String(r.image_url),
    is_available: Boolean(r.is_available),
    is_popular: Boolean(r.is_popular),
    sort_order: Number(r.sort_order),
  };
}

export function createProduct(input: {
  name: string;
  description: string;
  price_cents: number;
  category_id: number;
  image_url: string;
  is_available: boolean;
  is_popular: boolean;
}): Product {
  const db = getDb();
  const maxOrder = db
    .prepare("SELECT COALESCE(MAX(sort_order), 0) as m FROM products")
    .get() as { m: number };
  const result = db
    .prepare(
      `INSERT INTO products (name, description, price_cents, category_id, image_url, is_available, is_popular, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.name.trim(),
      input.description.trim(),
      Math.round(input.price_cents),
      input.category_id,
      input.image_url.trim() || "/images/products/kuih-lapis.jpg",
      input.is_available ? 1 : 0,
      input.is_popular ? 1 : 0,
      maxOrder.m + 1
    );
  return getProductById(Number(result.lastInsertRowid))!;
}

export function updateProduct(
  id: number,
  input: Partial<{
    name: string;
    description: string;
    price_cents: number;
    category_id: number;
    image_url: string;
    is_available: boolean;
    is_popular: boolean;
  }>
): Product | null {
  const existing = getProductById(id);
  if (!existing) return null;

  const db = getDb();
  db.prepare(
    `UPDATE products
     SET name = ?, description = ?, price_cents = ?, category_id = ?, image_url = ?, is_available = ?, is_popular = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    input.name !== undefined ? input.name.trim() : existing.name,
    input.description !== undefined
      ? input.description.trim()
      : existing.description,
    input.price_cents !== undefined
      ? Math.round(input.price_cents)
      : existing.price_cents,
    input.category_id !== undefined ? input.category_id : existing.category_id,
    input.image_url !== undefined ? input.image_url.trim() : existing.image_url,
    input.is_available !== undefined
      ? input.is_available
        ? 1
        : 0
      : existing.is_available
        ? 1
        : 0,
    input.is_popular !== undefined
      ? input.is_popular
        ? 1
        : 0
      : existing.is_popular
        ? 1
        : 0,
    id
  );
  return getProductById(id);
}

export function deleteProduct(id: number): boolean {
  const db = getDb();
  const res = db.prepare("DELETE FROM products WHERE id = ?").run(id);
  return res.changes > 0;
}

export function getShopSettings(): ShopSettings {
  const db = getDb();
  const rows = db
    .prepare("SELECT key, value FROM shop_settings")
    .all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return {
    shop_name: map.shop_name || "Kedai Faisal",
    whatsapp_number: map.whatsapp_number || "60123456789",
    shop_address: map.shop_address || "",
    shop_phone: map.shop_phone || "",
    operating_hours: map.operating_hours || "",
    delivery_fee_cents: Number(map.delivery_fee_cents || "0"),
    promo_banner_title: map.promo_banner_title || "",
    promo_banner_text: map.promo_banner_text || "",
  };
}

export function updateShopSettings(
  updates: Partial<ShopSettings>
): ShopSettings {
  const db = getDb();
  const upsert = db.prepare(
    "INSERT INTO shop_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  );
  if (updates.shop_name !== undefined)
    upsert.run("shop_name", updates.shop_name.trim());
  if (updates.whatsapp_number !== undefined)
    upsert.run("whatsapp_number", updates.whatsapp_number.replace(/\D/g, ""));
  if (updates.shop_address !== undefined)
    upsert.run("shop_address", updates.shop_address.trim());
  if (updates.shop_phone !== undefined)
    upsert.run("shop_phone", updates.shop_phone.trim());
  if (updates.operating_hours !== undefined)
    upsert.run("operating_hours", updates.operating_hours.trim());
  if (updates.delivery_fee_cents !== undefined)
    upsert.run(
      "delivery_fee_cents",
      String(Math.max(0, Math.round(updates.delivery_fee_cents)))
    );
  if (updates.promo_banner_title !== undefined)
    upsert.run("promo_banner_title", updates.promo_banner_title.trim());
  if (updates.promo_banner_text !== undefined)
    upsert.run("promo_banner_text", updates.promo_banner_text.trim());

  return getShopSettings();
}

export function createValidatedOrder(input: {
  customer_name: string;
  customer_phone: string;
  delivery_method: "delivery" | "pickup";
  delivery_address: string;
  preferred_date: string;
  preferred_time: string;
  remarks: string;
  items: Array<{ product_id: number; quantity: number }>;
}): { ok: true; order: OrderRecord } | { ok: false; error: string } {
  const db = getDb();

  if (!input.items || input.items.length === 0) {
    return { ok: false, error: "Cart is empty." };
  }

  const verifiedItems: OrderItemSnapshot[] = [];
  let totalItems = 0;
  let subtotalCents = 0;

  for (const reqItem of input.items) {
    const qty = Math.floor(Number(reqItem.quantity));
    if (!Number.isFinite(qty) || qty <= 0 || qty > 500) {
      return { ok: false, error: "Invalid item quantity." };
    }
    const product = getProductById(Number(reqItem.product_id));
    if (!product) {
      return {
        ok: false,
        error: `Product #${reqItem.product_id} no longer exists.`,
      };
    }
    if (!product.is_available) {
      return {
        ok: false,
        error: `Sorry, "${product.name}" is currently unavailable.`,
      };
    }
    const lineSubtotal = product.price_cents * qty;
    verifiedItems.push({
      product_id: product.id,
      name: product.name,
      quantity: qty,
      price_cents: product.price_cents,
      subtotal_cents: lineSubtotal,
    });
    totalItems += qty;
    subtotalCents += lineSubtotal;
  }

  const settings = getShopSettings();
  const deliveryFeeCents =
    input.delivery_method === "delivery" ? settings.delivery_fee_cents : 0;
  const grandTotalCents = subtotalCents + deliveryFeeCents;

  // Generate sequential order number atomically
  db.exec("BEGIN IMMEDIATE");
  try {
    const seqRow = db
      .prepare("SELECT value FROM shop_settings WHERE key = 'next_order_seq'")
      .get() as { value: string } | undefined;
    const seq = Number(seqRow?.value || "1");
    const orderNo = `KF${String(seq).padStart(4, "0")}`;

    db.prepare(
      "INSERT INTO shop_settings (key, value) VALUES ('next_order_seq', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).run(String(seq + 1));

    const res = db
      .prepare(
        `INSERT INTO orders (
          order_no, customer_name, customer_phone, delivery_method,
          delivery_address, preferred_date, preferred_time, remarks,
          items_json, total_items, subtotal_cents, delivery_fee_cents,
          grand_total_cents, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_whatsapp')`
      )
      .run(
        orderNo,
        input.customer_name.trim(),
        input.customer_phone.trim(),
        input.delivery_method,
        input.delivery_address.trim(),
        input.preferred_date.trim(),
        input.preferred_time.trim(),
        input.remarks.trim(),
        JSON.stringify(verifiedItems),
        totalItems,
        subtotalCents,
        deliveryFeeCents,
        grandTotalCents
      );

    db.exec("COMMIT");

    const created = getOrderById(Number(res.lastInsertRowid))!;
    return { ok: true, order: created };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function mapOrderRow(r: Record<string, unknown>): OrderRecord {
  return {
    id: Number(r.id),
    order_no: String(r.order_no),
    customer_name: String(r.customer_name),
    customer_phone: String(r.customer_phone),
    delivery_method:
      r.delivery_method === "pickup" ? "pickup" : "delivery",
    delivery_address: String(r.delivery_address),
    preferred_date: String(r.preferred_date),
    preferred_time: String(r.preferred_time),
    remarks: String(r.remarks),
    items: JSON.parse(String(r.items_json)) as OrderItemSnapshot[],
    total_items: Number(r.total_items),
    subtotal_cents: Number(r.subtotal_cents),
    delivery_fee_cents: Number(r.delivery_fee_cents),
    grand_total_cents: Number(r.grand_total_cents),
    status: String(r.status) as OrderRecord["status"],
    created_at: String(r.created_at),
  };
}

export function getOrderById(id: number): OrderRecord | null {
  const db = getDb();
  const r = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  return r ? mapOrderRow(r) : null;
}

export function getOrders(limit = 100): OrderRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM orders ORDER BY id DESC LIMIT ?")
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map(mapOrderRow);
}

export function updateOrderStatus(
  id: number,
  status: OrderRecord["status"]
): OrderRecord | null {
  const db = getDb();
  db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
  return getOrderById(id);
}
