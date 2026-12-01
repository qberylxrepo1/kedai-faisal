"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  FolderPlus,
  LogOut,
  Package,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { formatRM } from "@/lib/format";
import type { Category, OrderRecord, Product, ShopSettings } from "@/lib/types";

type AdminTab = "products" | "categories" | "orders" | "settings";

export function AdminDashboardClient({
  initialAuthenticated,
  initialUsername,
}: {
  initialAuthenticated: boolean;
  initialUsername?: string;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [username, setUsername] = useState(initialUsername || "");
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [pName, setPName] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pPriceRM, setPPriceRM] = useState("2.00");
  const [pCatId, setPCatId] = useState<number>(1);
  const [pImageUrl, setPImageUrl] = useState("/images/products/kuih-lapis.jpg");
  const [pAvailable, setPAvailable] = useState(true);
  const [pPopular, setPPopular] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Category Form State
  const [newCatName, setNewCatName] = useState("");

  // Settings Form State
  const [sName, setSName] = useState("");
  const [sWhatsapp, setSWhatsapp] = useState("");
  const [sAddress, setSAddress] = useState("");
  const [sPhone, setSPhone] = useState("");
  const [sHours, setSHours] = useState("");
  const [sDeliveryFeeRM, setSDeliveryFeeRM] = useState("3.00");
  const [sPromoTitle, setSPromoTitle] = useState("");
  const [sPromoText, setSPromoText] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadAll = useCallback(async () => {
    try {
      const [pRes, cRes, oRes, sRes] = await Promise.all([
        fetch("/api/products?all=1"),
        fetch("/api/categories"),
        fetch("/api/orders"),
        fetch("/api/settings"),
      ]);

      if (pRes.ok) {
        const pd = await pRes.json();
        setProducts(pd.products || []);
      }
      if (cRes.ok) {
        const cd = await cRes.json();
        setCategories(cd.categories || []);
      }
      if (oRes.ok) {
        const od = await oRes.json();
        setOrders(od.orders || []);
      }
      if (sRes.ok) {
        const sd = await sRes.json();
        const s = sd.settings as ShopSettings;
        setSettings(s);
        setSName(s.shop_name);
        setSWhatsapp(s.whatsapp_number);
        setSAddress(s.shop_address);
        setSPhone(s.shop_phone);
        setSHours(s.operating_hours);
        setSDeliveryFeeRM((s.delivery_fee_cents / 100).toFixed(2));
        setSPromoTitle(s.promo_banner_title);
        setSPromoText(s.promo_banner_text);
      }
    } catch (err) {
      console.error("Failed to load admin data:", err);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadAll();
    }
  }, [authenticated, loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Login gagal");
        return;
      }
      setAuthenticated(true);
      setUsername(data.username);
    } catch {
      setLoginError("Ralat rangkaian");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthenticated(false);
    setUsername("");
  };

  const openCreateProduct = () => {
    setEditingProduct(null);
    setPName("");
    setPDesc("");
    setPPriceRM("2.00");
    setPCatId(categories[0]?.id || 1);
    setPImageUrl("/images/products/kuih-lapis.jpg");
    setPAvailable(true);
    setPPopular(false);
    setShowProductForm(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPDesc(p.description);
    setPPriceRM((p.price_cents / 100).toFixed(2));
    setPCatId(p.category_id);
    setPImageUrl(p.image_url);
    setPAvailable(p.is_available);
    setPPopular(p.is_popular);
    setShowProductForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Gagal muat naik gambar");
        return;
      }
      setPImageUrl(data.url);
      notify("Gambar berjaya dimuat naik!");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: pName,
      description: pDesc,
      price_rm: Number(pPriceRM),
      category_id: Number(pCatId),
      image_url: pImageUrl,
      is_available: pAvailable,
      is_popular: pPopular,
    };

    const url = editingProduct
      ? `/api/products/${editingProduct.id}`
      : "/api/products";
    const method = editingProduct ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowProductForm(false);
      await loadAll();
      notify(editingProduct ? "Produk dikemaskini!" : "Produk ditambah!");
    } else {
      const d = await res.json();
      notify(d.error || "Gagal menyimpan produk");
    }
  };

  const handleToggleAvailability = async (p: Product) => {
    const res = await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_available: !p.is_available }),
    });
    if (res.ok) {
      await loadAll();
      notify(`${p.name}: ${!p.is_available ? "Tersedia" : "Habis"}`);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!confirm(`Padam produk "${p.name}"?`)) return;
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAll();
      notify("Produk dipadam.");
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName }),
    });
    if (res.ok) {
      setNewCatName("");
      await loadAll();
      notify("Kategori ditambah!");
    } else {
      const d = await res.json();
      notify(d.error || "Gagal menambah kategori");
    }
  };

  const handleDeleteCategory = async (c: Category) => {
    const res = await fetch(`/api/categories?id=${c.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadAll();
      notify("Kategori dipadam.");
    } else {
      const d = await res.json();
      notify(d.error || "Kategori masih digunakan oleh produk.");
    }
  };

  const handleOrderStatusChange = async (
    orderId: number,
    status: OrderRecord["status"]
  ) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAll();
      notify("Status pesanan dikemaskini.");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shop_name: sName,
        whatsapp_number: sWhatsapp,
        shop_address: sAddress,
        shop_phone: sPhone,
        operating_hours: sHours,
        delivery_fee_rm: Number(sDeliveryFeeRM),
        promo_banner_title: sPromoTitle,
        promo_banner_text: sPromoText,
      }),
    });
    if (res.ok) {
      await loadAll();
      notify("Tetapan kedai disimpan!");
    } else {
      const d = await res.json();
      notify(d.error || "Gagal menyimpan tetapan");
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFDF5] p-4">
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-7 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F59E0B] text-[#3E2723]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#3E2723]">
                Admin Kedai Faisal
              </h1>
              <p className="text-xs text-[#6D4C41]">
                Log masuk untuk mengurus produk, harga &amp; pesanan
              </p>
            </div>
          </div>

          {loginError && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-sm font-semibold text-red-700">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#3E2723] mb-1">
                Username
              </label>
              <input
                type="text"
                required
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-amber-200 px-4 py-3 text-sm outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#3E2723] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-amber-200 px-4 py-3 text-sm outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-2xl bg-[#3E2723] py-3.5 text-sm font-extrabold text-white hover:bg-[#5D4037] disabled:opacity-60 cursor-pointer"
            >
              {loggingIn ? "Mengesahkan..." : "Log Masuk Admin"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D4C41] hover:text-[#3E2723]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Kedai</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF5]">
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 rounded-2xl bg-[#3E2723] px-4 py-3 text-sm font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#FBBF24]" />
          <span>{toast}</span>
        </div>
      )}

      <header className="border-b border-amber-200 bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-amber-200 p-2 text-[#3E2723] hover:bg-amber-50"
              title="Lihat Kedai"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-extrabold text-[#3E2723]">
                Panel Admin – {settings?.shop_name || "Kedai Faisal"}
              </h1>
              <p className="text-xs text-[#6D4C41]">
                Log masuk sebagai <strong>{username}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Log Keluar</span>
          </button>
        </div>

        {/* Admin Tabs */}
        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3 overflow-x-auto">
          {(
            [
              { id: "products", label: "Produk", icon: Package },
              { id: "categories", label: "Kategori", icon: FolderPlus },
              { id: "orders", label: "Rekod Pesanan", icon: ClipboardList },
              { id: "settings", label: "Tetapan Kedai", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer ${
                  tab === item.id
                    ? "bg-[#F59E0B] text-[#3E2723] shadow-xs"
                    : "bg-[#FEF9E7] text-[#6D4C41] hover:bg-amber-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {/* PRODUCTS TAB */}
        {tab === "products" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#3E2723]">
                Senarai Produk ({products.length})
              </h2>
              <button
                type="button"
                onClick={openCreateProduct}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3E2723] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#5D4037] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Produk</span>
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col rounded-2xl border border-amber-200 bg-white overflow-hidden shadow-xs"
                >
                  <div className="flex gap-3 p-4">
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="h-20 w-20 shrink-0 rounded-xl object-cover bg-amber-50"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] font-bold uppercase text-amber-700">
                        {p.category_name}
                      </span>
                      <h3 className="font-extrabold text-[#3E2723] truncate">
                        {p.name}
                      </h3>
                      <p className="text-base font-extrabold text-amber-700">
                        {formatRM(p.price_cents)}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(p)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                            p.is_available
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {p.is_available ? "Tersedia" : "Habis"}
                        </button>
                        {p.is_popular && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                            Popular
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-auto flex border-t border-amber-100 divide-x divide-amber-100 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="flex flex-1 items-center justify-center gap-1.5 py-2.5 text-[#3E2723] hover:bg-amber-50 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p)}
                      className="flex flex-1 items-center justify-center gap-1.5 py-2.5 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Padam</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {tab === "categories" && (
          <div className="max-w-xl space-y-5">
            <h2 className="text-xl font-extrabold text-[#3E2723]">
              Urus Kategori Produk
            </h2>

            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nama kategori baharu..."
                className="flex-1 rounded-xl border border-amber-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#F59E0B]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#3E2723] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5D4037] cursor-pointer"
              >
                Tambah
              </button>
            </form>

            <div className="rounded-2xl border border-amber-200 bg-white divide-y divide-amber-100">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between px-4 py-3"
                >
                  <div>
                    <p className="font-bold text-[#3E2723]">{c.name}</p>
                    <p className="text-xs text-[#6D4C41]">Slug: {c.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c)}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label={`Padam ${c.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#3E2723]">
              Rekod Pesanan ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-amber-200 bg-white p-8 text-center text-sm text-[#6D4C41]">
                Belum ada pesanan direkodkan.
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-amber-200 bg-white p-4 sm:p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-base font-extrabold text-[#3E2723]">
                          {order.order_no}
                        </span>
                        <span className="ml-2 text-xs text-[#6D4C41]">
                          {order.created_at}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatusChange(
                              order.id,
                              e.target.value as OrderRecord["status"]
                            )
                          }
                          className="rounded-xl border border-amber-200 bg-[#FEF9E7] px-3 py-1.5 text-xs font-bold text-[#3E2723]"
                        >
                          <option value="pending_whatsapp">
                            Pending WhatsApp
                          </option>
                          <option value="confirmed">Disahkan</option>
                          <option value="completed">Selesai</option>
                          <option value="cancelled">Dibatalkan</option>
                        </select>
                        <span className="font-extrabold text-amber-700">
                          {formatRM(order.grand_total_cents)}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2 text-xs text-[#5D4037] bg-[#FEF9E7] rounded-xl p-3">
                      <div>
                        <strong>Pelanggan:</strong> {order.customer_name} (
                        {order.customer_phone})
                      </div>
                      <div>
                        <strong>Kaedah:</strong>{" "}
                        {order.delivery_method === "delivery"
                          ? `Delivery — ${order.delivery_address}`
                          : "Self Pickup"}
                      </div>
                      {(order.preferred_date || order.preferred_time) && (
                        <div>
                          <strong>Masa Pilihan:</strong> {order.preferred_date}{" "}
                          {order.preferred_time}
                        </div>
                      )}
                      {order.remarks && (
                        <div>
                          <strong>Catatan:</strong> {order.remarks}
                        </div>
                      )}
                    </div>

                    <div className="text-xs text-[#3E2723] space-y-1">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {item.quantity}x {item.name} (
                            {formatRM(item.price_cents)})
                          </span>
                          <span className="font-bold">
                            {formatRM(item.subtotal_cents)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-2xl border border-amber-200 bg-white p-6 space-y-4 shadow-xs"
          >
            <h2 className="text-xl font-extrabold text-[#3E2723]">
              Tetapan Kedai &amp; WhatsApp
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#3E2723] mb-1">
                  Nama Kedai
                </label>
                <input
                  type="text"
                  required
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3E2723] mb-1">
                  Nombor WhatsApp Kedai (cth: 60123456789)
                </label>
                <input
                  type="text"
                  required
                  value={sWhatsapp}
                  onChange={(e) => setSWhatsapp(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#3E2723] mb-1">
                  No. Telefon Paparan
                </label>
                <input
                  type="text"
                  value={sPhone}
                  onChange={(e) => setSPhone(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3E2723] mb-1">
                  Caj Penghantaran (RM)
                </label>
                <input
                  type="number"
                  step="0.10"
                  min="0"
                  value={sDeliveryFeeRM}
                  onChange={(e) => setSDeliveryFeeRM(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3E2723] mb-1">
                Alamat Kedai
              </label>
              <input
                type="text"
                value={sAddress}
                onChange={(e) => setSAddress(e.target.value)}
                className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3E2723] mb-1">
                Waktu Operasi
              </label>
              <input
                type="text"
                value={sHours}
                onChange={(e) => setSHours(e.target.value)}
                className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3E2723] mb-1">
                Tajuk Promosi
              </label>
              <input
                type="text"
                value={sPromoTitle}
                onChange={(e) => setSPromoTitle(e.target.value)}
                className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3E2723] mb-1">
                Teks Promosi
              </label>
              <textarea
                rows={2}
                value={sPromoText}
                onChange={(e) => setSPromoText(e.target.value)}
                className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              className="rounded-2xl bg-[#F59E0B] px-6 py-3 text-sm font-extrabold text-[#3E2723] shadow-sm hover:bg-amber-400 cursor-pointer"
            >
              Simpan Tetapan
            </button>
          </form>
        )}
      </main>

      {/* Product Add/Edit Modal */}
      {showProductForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowProductForm(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-[#3E2723] mb-4">
              {editingProduct ? "Edit Produk" : "Tambah Produk Baharu"}
            </h3>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3E2723] mb-1">
                  Nama Produk *
                </label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#3E2723] mb-1">
                    Harga (RM) *
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    required
                    value={pPriceRM}
                    onChange={(e) => setPPriceRM(e.target.value)}
                    className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3E2723] mb-1">
                    Kategori *
                  </label>
                  <select
                    value={pCatId}
                    onChange={(e) => setPCatId(Number(e.target.value))}
                    className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3E2723] mb-1">
                  Penerangan
                </label>
                <textarea
                  rows={2}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3E2723] mb-1">
                  Gambar Produk
                </label>
                <div className="flex items-center gap-3">
                  <img
                    src={pImageUrl}
                    alt="Preview"
                    className="h-14 w-14 rounded-xl object-cover border border-amber-200"
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-[#FEF9E7] px-3.5 py-2 text-xs font-bold text-[#3E2723] hover:bg-amber-100 cursor-pointer">
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? "Memuat naik..." : "Upload Gambar"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={pImageUrl}
                  onChange={(e) => setPImageUrl(e.target.value)}
                  placeholder="/images/products/..."
                  className="mt-2 w-full rounded-xl border border-amber-200 px-3.5 py-2 text-xs"
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="inline-flex items-center gap-2 text-sm font-bold text-[#3E2723] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pAvailable}
                    onChange={(e) => setPAvailable(e.target.checked)}
                    className="h-4 w-4 accent-[#F59E0B]"
                  />
                  <span>Tersedia (Available)</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-bold text-[#3E2723] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pPopular}
                    onChange={(e) => setPPopular(e.target.checked)}
                    className="h-4 w-4 accent-[#F59E0B]"
                  />
                  <span>Menu Popular</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="rounded-xl border border-amber-200 px-4 py-2.5 text-sm font-bold text-[#3E2723] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#F59E0B] px-5 py-2.5 text-sm font-extrabold text-[#3E2723] hover:bg-amber-400 cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
