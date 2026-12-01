"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Home as HomeIcon,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  UserCog,
  UtensilsCrossed,
} from "lucide-react";
import { CartDrawer } from "./CartDrawer";
import { CheckoutModal } from "./CheckoutModal";
import { PwaInstaller } from "./PwaInstaller";
import { formatRM, sanitizeWhatsAppNumber } from "@/lib/format";
import type { CartItem, Category, Product, ShopSettings } from "@/lib/types";

const CART_STORAGE_KEY = "kedai_faisal_cart_v1";

interface StorefrontClientProps {
  initialProducts: Product[];
  categories: Category[];
  settings: ShopSettings;
}

export function StorefrontClient({
  initialProducts,
  categories,
  settings,
}: StorefrontClientProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Hydrate cart from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) {
          setCart(parsed);
        }
      }
    } catch {
      // ignore storage parse error
    } finally {
      setCartHydrated(true);
    }
  }, []);

  // Persist cart to localStorage
  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota error
    }
  }, [cart, cartHydrated]);

  const popularProducts = useMemo(
    () => initialProducts.filter((p) => p.is_popular && p.is_available),
    [initialProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialProducts.filter((p) => {
      const matchesCat =
        selectedCategory === "all" || p.category_slug === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [initialProducts, selectedCategory, searchQuery]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cart) {
      map.set(item.product_id, item.quantity);
    }
    return map;
  }, [cart]);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotalCents = useMemo(
    () => cart.reduce((sum, item) => sum + item.price_cents * item.quantity, 0),
    [cart]
  );

  const addToCart = (product: Product) => {
    if (!product.is_available) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product_id === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          price_cents: product.price_cents,
          image_url: product.image_url,
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product_id === productId
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const directWhatsAppUrl = `https://wa.me/${sanitizeWhatsAppNumber(
    settings.whatsapp_number
  )}?text=${encodeURIComponent(
    `Salam ${settings.shop_name}, saya ingin bertanya mengenai tempahan kuih & makanan.`
  )}`;

  return (
    <div id="home" className="min-h-screen flex flex-col pb-24 md:pb-0">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-amber-200/80 bg-[#FFFDF5]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="#home" className="flex items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt={settings.shop_name}
              className="h-11 w-11 rounded-2xl border border-amber-200 shadow-xs"
            />
            <div>
              <span className="block text-lg sm:text-xl font-extrabold tracking-tight text-[#3E2723] leading-tight">
                {settings.shop_name}
              </span>
              <span className="block text-xs font-medium text-[#6D4C41]">
                Kuih &amp; Makanan Segera
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#3E2723]">
            <a href="#home" className="hover:text-amber-600 transition">
              Home
            </a>
            <a href="#menu" className="hover:text-amber-600 transition">
              Menu
            </a>
            <a href="#promosi" className="hover:text-amber-600 transition">
              Promosi
            </a>
            <a href="#contact" className="hover:text-amber-600 transition">
              Hubungi Kami
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <PwaInstaller variant="button" />
            </div>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-full bg-[#F59E0B] px-4 py-2 text-sm font-extrabold text-[#3E2723] shadow-sm transition hover:bg-amber-400 active:scale-95 cursor-pointer"
              aria-label="Buka troli pesanan"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Troli</span>
              {totalItems > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#3E2723] px-1.5 text-xs font-bold text-white">
                  {totalItems}
                </span>
              )}
            </button>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white px-3 py-2 text-xs font-bold text-[#3E2723] hover:bg-amber-50 transition"
              title="Admin Dashboard"
            >
              <UserCog className="h-4 w-4 text-amber-700" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Banner */}
        <section className="mx-auto max-w-6xl px-4 pt-5 pb-6">
          <div className="relative overflow-hidden rounded-3xl bg-[#3E2723] shadow-xl">
            <img
              src="/images/hero-banner.jpg"
              alt="Kuih tradisional dan makanan segera Kedai Faisal"
              className="h-[340px] sm:h-[420px] w-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#2A1814]/90 via-[#3E2723]/70 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-12 max-w-2xl">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-bold text-amber-200 backdrop-blur-xs mb-3">
                <Sparkles className="h-3.5 w-3.5" />
                Segar Setiap Hari • Tempah Terus ke WhatsApp
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
                Selamat Datang ke{" "}
                <span className="text-[#FBBF24]">{settings.shop_name}</span>
              </h1>
              <p className="mt-3 text-base sm:text-xl font-medium text-amber-50/95">
                Kuih &amp; Makanan Segera yang Sedap dan Menyelerakan!
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#menu"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#F59E0B] px-7 py-4 text-base font-extrabold text-[#3E2723] shadow-lg transition hover:bg-amber-400 active:scale-95"
                >
                  <span>Order Sekarang</span>
                  <span>→</span>
                </a>
                <a
                  href={directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white/15 border border-white/30 px-5 py-4 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/25"
                >
                  <MessageCircle className="h-4 w-4 text-[#25D366]" />
                  <span>Tanya di WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Special Promotions */}
        {settings.promo_banner_title && (
          <section id="promosi" className="mx-auto max-w-6xl px-4 pb-6">
            <div className="rounded-2xl border border-amber-200 bg-[#FEF3C7] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B] text-[#3E2723] font-extrabold">
                  %
                </span>
                <div>
                  <h2 className="font-extrabold text-[#3E2723]">
                    {settings.promo_banner_title}
                  </h2>
                  <p className="text-sm text-[#5D4037]">
                    {settings.promo_banner_text}
                  </p>
                </div>
              </div>
              <a
                href="#menu"
                className="shrink-0 text-sm font-extrabold text-amber-800 underline underline-offset-4 hover:text-[#3E2723]"
              >
                Lihat Menu →
              </a>
            </div>
          </section>
        )}

        {/* Popular Products */}
        {popularProducts.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 py-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-extrabold text-[#3E2723]">
                  Menu Popular
                </h2>
                <p className="text-sm text-[#6D4C41]">
                  Pilihan kegemaran pelanggan kami setiap hari
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {popularProducts.slice(0, 4).map((product) => {
                const qty = cartQtyMap.get(product.id) || 0;
                return (
                  <ProductCard
                    key={`pop-${product.id}`}
                    product={product}
                    qtyInCart={qty}
                    onAdd={() => addToCart(product)}
                    onUpdateQty={(d) => updateCartQty(product.id, d)}
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Full Menu & Categories */}
        <section id="menu" className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#3E2723]">
                Menu Kami
              </h2>
              <p className="text-sm text-[#6D4C41] mt-1">
                Pilih kategori atau cari kuih &amp; makanan kegemaran anda
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6D4C41]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kuih, nasi lemak..."
                className="w-full rounded-2xl border border-amber-200 bg-white pl-10 pr-4 py-2.5 text-sm text-[#3E2723] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
              />
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-[#3E2723] text-white shadow-sm"
                  : "bg-white border border-amber-200 text-[#3E2723] hover:bg-amber-50"
              }`}
            >
              Semua Menu
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
                  selectedCategory === cat.slug
                    ? "bg-[#3E2723] text-white shadow-sm"
                    : "bg-white border border-amber-200 text-[#3E2723] hover:bg-amber-50"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-amber-200 bg-white p-10 text-center">
              <p className="text-base font-bold text-[#3E2723]">
                Tiada produk dijumpai
              </p>
              <p className="text-sm text-[#6D4C41] mt-1">
                Cuba pilih kategori lain atau tukar kata carian anda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {filteredProducts.map((product) => {
                const qty = cartQtyMap.get(product.id) || 0;
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    qtyInCart={qty}
                    onAdd={() => addToCart(product)}
                    onUpdateQty={(d) => updateCartQty(product.id, d)}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* PWA Install Section */}
        <PwaInstaller variant="banner" />

        {/* Contact & WhatsApp Section */}
        <section id="contact" className="mx-auto max-w-6xl px-4 py-8">
          <div className="rounded-3xl border border-amber-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="grid gap-6 md:grid-cols-2 items-center">
              <div className="space-y-4">
                <h2 className="text-2xl font-extrabold text-[#3E2723]">
                  Hubungi {settings.shop_name}
                </h2>
                <p className="text-sm text-[#6D4C41]">
                  Ada pertanyaan tentang tempahan majlis, kuih frozen, atau
                  penghantaran? Hubungi kami terus melalui WhatsApp atau kunjungi
                  kedai kami.
                </p>
                <div className="space-y-3 text-sm text-[#3E2723]">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                    <span>{settings.shop_address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 shrink-0 text-amber-600" />
                    <span>{settings.shop_phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 shrink-0 text-amber-600" />
                    <span>{settings.operating_hours}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FEF9E7] border border-amber-200 p-6 space-y-4">
                <h3 className="text-lg font-extrabold text-[#3E2723]">
                  Tempahan &amp; Pertanyaan Pantas
                </h3>
                <p className="text-sm text-[#6D4C41]">
                  Kami sedia membantu anda membuat tempahan harian atau katering
                  kuih-muih.
                </p>
                <a
                  href={directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 px-5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1EBE5D]"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>Chat di WhatsApp Sekarang</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-amber-200 bg-[#3E2723] text-amber-50">
        <div className="mx-auto max-w-6xl px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="text-center sm:text-left">
            <p className="font-extrabold text-white text-base">
              {settings.shop_name}
            </p>
            <p className="text-amber-200/80 text-xs mt-1">
              Kuih Tradisional • Kuih Frozen • Makanan Segera
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-amber-200/90">
            <a href="#home" className="hover:text-white">
              Home
            </a>
            <a href="#menu" className="hover:text-white">
              Menu
            </a>
            <a href="#contact" className="hover:text-white">
              Hubungi Kami
            </a>
            <Link href="/admin" className="hover:text-white">
              Admin Panel
            </Link>
          </div>
          <p className="text-xs text-amber-200/70">
            © {new Date().getFullYear()} {settings.shop_name}. Hak Cipta
            Terpelihara.
          </p>
        </div>
      </footer>

      {/* Floating Mobile Cart Bar (above bottom nav) */}
      {totalItems > 0 && (
        <div className="fixed bottom-18 left-4 right-4 z-40 md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#3E2723] px-5 py-3.5 text-white shadow-xl border border-amber-400/30 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-extrabold text-[#3E2723]">
                {totalItems}
              </span>
              <span className="text-sm font-bold">Lihat Troli Pesanan</span>
            </div>
            <span className="text-base font-extrabold text-[#FBBF24]">
              {formatRM(subtotalCents)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-amber-200 bg-white/95 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-4 h-16">
          <a
            href="#home"
            className="flex flex-col items-center justify-center gap-1 text-xs font-bold text-[#3E2723] hover:text-amber-600"
          >
            <HomeIcon className="h-5 w-5" />
            <span>Home</span>
          </a>
          <a
            href="#menu"
            className="flex flex-col items-center justify-center gap-1 text-xs font-bold text-[#3E2723] hover:text-amber-600"
          >
            <UtensilsCrossed className="h-5 w-5" />
            <span>Menu</span>
          </a>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center justify-center gap-1 text-xs font-bold text-[#3E2723] hover:text-amber-600 cursor-pointer"
          >
            <div className="relative">
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[10px] font-extrabold text-[#3E2723]">
                  {totalItems}
                </span>
              )}
            </div>
            <span>Cart</span>
          </button>
          <a
            href="#contact"
            className="flex flex-col items-center justify-center gap-1 text-xs font-bold text-[#3E2723] hover:text-amber-600"
          >
            <Phone className="h-5 w-5" />
            <span>Contact</span>
          </a>
        </div>
      </nav>

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={updateCartQty}
        onRemove={removeFromCart}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      {/* Checkout & WhatsApp Confirmation Modal */}
      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cart}
        settings={settings}
        onOrderCompleted={clearCart}
      />
    </div>
  );
}

function ProductCard({
  product,
  qtyInCart,
  onAdd,
  onUpdateQty,
}: {
  product: Product;
  qtyInCart: number;
  onAdd: () => void;
  onUpdateQty: (delta: number) => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-sm transition hover:shadow-md">
      <div className="relative aspect-square w-full overflow-hidden bg-amber-50">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span
          className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs ${
            product.is_available
              ? "bg-emerald-500/95 text-white"
              : "bg-gray-800/85 text-white"
          }`}
        >
          {product.is_available ? "Tersedia" : "Habis"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
          {product.category_name}
        </span>
        <h3 className="mt-0.5 text-base sm:text-lg font-extrabold text-[#3E2723] leading-snug">
          {product.name}
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-[#6D4C41] line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="mt-3 pt-3 border-t border-amber-100 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-lg font-extrabold text-[#3E2723]">
              {formatRM(product.price_cents)}
            </span>
          </div>

          {!product.is_available ? (
            <button
              type="button"
              disabled
              className="w-full rounded-xl bg-gray-100 py-2.5 text-xs sm:text-sm font-bold text-gray-400 cursor-not-allowed"
            >
              Stok Habis
            </button>
          ) : qtyInCart > 0 ? (
            <div className="flex items-center justify-between rounded-xl border border-[#F59E0B] bg-[#FEF9E7] p-1">
              <button
                type="button"
                onClick={() => onUpdateQty(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#3E2723] shadow-xs hover:bg-amber-100 cursor-pointer"
                aria-label="Kurangkan"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-extrabold text-[#3E2723]">
                {qtyInCart} dlm troli
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F59E0B] text-[#3E2723] shadow-xs hover:bg-amber-400 cursor-pointer"
                aria-label="Tambah"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAdd}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#F59E0B] py-2.5 px-3 text-xs sm:text-sm font-extrabold text-[#3E2723] shadow-xs transition hover:bg-amber-400 active:scale-95 cursor-pointer"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Add to Cart</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
