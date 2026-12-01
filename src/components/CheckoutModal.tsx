"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Store,
  Truck,
  X,
} from "lucide-react";
import { formatRM } from "@/lib/format";
import type { CartItem, OrderRecord, ShopSettings } from "@/lib/types";

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: ShopSettings;
  onOrderCompleted: () => void;
}

export function CheckoutModal({
  open,
  onClose,
  items,
  settings,
  onOrderCompleted,
}: CheckoutModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">(
    "delivery"
  );
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [remarks, setRemarks] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedData, setConfirmedData] = useState<{
    order: OrderRecord;
    whatsappUrl: string;
    whatsappMessage: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.price_cents * item.quantity,
    0
  );
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryFeeCents =
    deliveryMethod === "delivery" ? settings.delivery_fee_cents : 0;
  const grandTotalCents = subtotalCents + deliveryFeeCents;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (customerName.trim().length < 2) {
      setError("Sila masukkan nama penuh anda.");
      return;
    }
    if (customerPhone.replace(/\D/g, "").length < 8) {
      setError("Sila masukkan nombor telefon yang sah (cth: 012-3456789).");
      return;
    }
    if (deliveryMethod === "delivery" && deliveryAddress.trim().length < 5) {
      setError("Sila masukkan alamat penghantaran lengkap anda.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          delivery_method: deliveryMethod,
          delivery_address:
            deliveryMethod === "delivery"
              ? deliveryAddress.trim()
              : "Self Pickup",
          preferred_date: preferredDate,
          preferred_time: preferredTime,
          remarks: remarks.trim(),
          items: items.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menghantar pesanan. Sila cuba lagi.");
        return;
      }

      setConfirmedData({
        order: data.order,
        whatsappUrl: data.whatsapp_url,
        whatsappMessage: data.whatsapp_message,
      });
      onOrderCompleted();
    } catch {
      setError("Ralat rangkaian. Sila pastikan sambungan internet anda aktif.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!confirmedData) return;
    await navigator.clipboard.writeText(confirmedData.whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCloseAll = () => {
    setConfirmedData(null);
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-xs"
      onClick={handleCloseAll}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl sm:rounded-3xl bg-[#FFFDF5] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-amber-200 bg-white px-5 py-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#3E2723]">
            {confirmedData ? "Sahkan & Hantar ke WhatsApp" : "Maklumat Pesanan"}
          </h2>
          <button
            type="button"
            onClick={handleCloseAll}
            className="rounded-full p-2 text-[#6D4C41] hover:bg-amber-50 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {confirmedData ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-[#3E2723]">
                <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <p className="font-extrabold text-base">
                    Langkah Terakhir: Tekan &ldquo;Send&rdquo; dalam WhatsApp!
                  </p>
                  <p className="text-[#5D4037]">
                    Nombor rujukan pesanan anda ialah{" "}
                    <strong>{confirmedData.order.order_no}</strong>. Pesanan
                    anda <strong>belum diterima oleh kedai</strong> sehingga anda
                    menekan butang <strong>Send (Hantar)</strong> di dalam
                    aplikasi WhatsApp.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6D4C41]">
                    Pratonton Mesej WhatsApp
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-[#3E2723] hover:bg-amber-100 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Disalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin Mesej</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl bg-[#FEF9E7] p-3 text-xs sm:text-sm font-mono text-[#3E2723] max-h-60 overflow-y-auto border border-amber-100">
                  {confirmedData.whatsappMessage}
                </pre>
              </div>

              <div className="space-y-3">
                <a
                  href={confirmedData.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#25D366] py-4 px-6 text-base font-extrabold text-white shadow-lg transition hover:bg-[#1EBE5D] active:scale-[0.99]"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>Hantar Pesanan ke WhatsApp Sekarang</span>
                  <ExternalLink className="h-4 w-4" />
                </a>

                <button
                  type="button"
                  onClick={handleCloseAll}
                  className="w-full rounded-2xl border border-amber-200 bg-white py-3 text-sm font-bold text-[#3E2723] hover:bg-amber-50 cursor-pointer"
                >
                  Kembali ke Menu Utama
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
                  {error}
                </div>
              )}

              {/* Delivery / Pickup Toggle */}
              <div>
                <label className="block text-sm font-bold text-[#3E2723] mb-2">
                  Kaedah Penerimaan *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("delivery")}
                    className={`flex items-center justify-center gap-2 rounded-2xl border-2 p-3.5 text-sm font-bold transition cursor-pointer ${
                      deliveryMethod === "delivery"
                        ? "border-[#F59E0B] bg-amber-50 text-[#3E2723]"
                        : "border-amber-100 bg-white text-[#6D4C41] hover:border-amber-200"
                    }`}
                  >
                    <Truck className="h-5 w-5 text-amber-600" />
                    <span>Delivery (Hantar)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("pickup")}
                    className={`flex items-center justify-center gap-2 rounded-2xl border-2 p-3.5 text-sm font-bold transition cursor-pointer ${
                      deliveryMethod === "pickup"
                        ? "border-[#F59E0B] bg-amber-50 text-[#3E2723]"
                        : "border-amber-100 bg-white text-[#6D4C41] hover:border-amber-200"
                    }`}
                  >
                    <Store className="h-5 w-5 text-amber-600" />
                    <span>Self Pickup</span>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-bold text-[#3E2723] mb-1.5">
                    Nama Penuh *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Ahmad bin Ali"
                    className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3 text-base text-[#3E2723] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#3E2723] mb-1.5">
                    Nombor Telefon (WhatsApp) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Contoh: 012-3456789"
                    className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3 text-base text-[#3E2723] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
                  />
                </div>
              </div>

              {deliveryMethod === "delivery" ? (
                <div>
                  <label className="block text-sm font-bold text-[#3E2723] mb-1.5">
                    Alamat Penghantaran *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="No. rumah, nama jalan, taman/kampung, poskod..."
                    className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3 text-base text-[#3E2723] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
                  />
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-[#FEF9E7] p-3.5 text-sm text-[#3E2723]">
                  <MapPin className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-bold">Lokasi Self Pickup:</p>
                    <p className="text-[#6D4C41]">{settings.shop_address}</p>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-bold text-[#3E2723] mb-1.5">
                    Tarikh Pilihan
                  </label>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3 text-base text-[#3E2723] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#3E2723] mb-1.5">
                    Masa Pilihan
                  </label>
                  <input
                    type="time"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3 text-base text-[#3E2723] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#3E2723] mb-1.5">
                  Catatan Tambahan (Remarks)
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Contoh: Tolong telefon sebelum sampai"
                  className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3 text-base text-[#3E2723] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-amber-200"
                />
              </div>

              {/* Order Summary */}
              <div className="rounded-2xl border border-amber-200 bg-white p-4 space-y-2.5">
                <h3 className="font-extrabold text-[#3E2723] text-sm uppercase tracking-wide">
                  Ringkasan Pesanan ({totalItems} item)
                </h3>
                <div className="divide-y divide-amber-100 text-sm">
                  {items.map((item) => (
                    <div
                      key={item.product_id}
                      className="flex justify-between py-1.5"
                    >
                      <span className="text-[#3E2723]">
                        {item.quantity}x {item.name}
                      </span>
                      <span className="font-semibold text-[#3E2723]">
                        {formatRM(item.price_cents * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-amber-200 pt-2.5 space-y-1 text-sm">
                  <div className="flex justify-between text-[#6D4C41]">
                    <span>Subtotal</span>
                    <span>{formatRM(subtotalCents)}</span>
                  </div>
                  {deliveryMethod === "delivery" && (
                    <div className="flex justify-between text-[#6D4C41]">
                      <span>Caj Penghantaran</span>
                      <span>
                        {deliveryFeeCents > 0
                          ? formatRM(deliveryFeeCents)
                          : "Percuma"}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-[#3E2723] pt-1">
                    <span>Jumlah Besar (Grand Total)</span>
                    <span className="text-lg text-amber-700">
                      {formatRM(grandTotalCents)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] py-4 text-base font-extrabold text-[#3E2723] shadow-md transition hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
              >
                <MessageCircle className="h-5 w-5" />
                <span>
                  {submitting
                    ? "Menyediakan Pesanan..."
                    : "Sahkan Pesanan & Sedia ke WhatsApp"}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
