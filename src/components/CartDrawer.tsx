"use client";

import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from "lucide-react";
import { formatRM } from "@/lib/format";
import type { CartItem } from "@/lib/types";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: number, delta: number) => void;
  onRemove: (productId: number) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.price_cents * item.quantity,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#FFFDF5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-amber-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#3E2723]">
                Troli Pesanan
              </h2>
              <p className="text-xs text-[#6D4C41]">
                {totalItems} item dipilih
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#6D4C41] hover:bg-amber-50 cursor-pointer"
            aria-label="Tutup troli"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-100/70 text-amber-600 mb-4">
                <ShoppingBag className="h-10 w-10" />
              </div>
              <p className="text-base font-bold text-[#3E2723]">
                Troli anda masih kosong
              </p>
              <p className="mt-1 text-sm text-[#6D4C41] max-w-xs">
                Pilih kuih tradisional atau makanan segera kegemaran anda dari
                menu kami.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.product_id}
                className="flex items-center gap-3 rounded-2xl border border-amber-100 bg-white p-3 shadow-xs"
              >
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover bg-amber-50"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-[#3E2723] truncate">
                      {item.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemove(item.product_id)}
                      className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                      aria-label={`Buang ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#6D4C41]">
                    {formatRM(item.price_cents)} / unit
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-xl border border-amber-200 bg-[#FEF9E7]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product_id, -1)}
                        className="flex h-8 w-8 items-center justify-center text-[#3E2723] hover:bg-amber-200/60 rounded-l-xl cursor-pointer"
                        aria-label="Kurangkan kuantiti"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold text-[#3E2723]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product_id, 1)}
                        className="flex h-8 w-8 items-center justify-center text-[#3E2723] hover:bg-amber-200/60 rounded-r-xl cursor-pointer"
                        aria-label="Tambah kuantiti"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="font-extrabold text-[#3E2723]">
                      {formatRM(item.price_cents * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-amber-200 bg-white p-5 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6D4C41]">
                <span>Jumlah Item</span>
                <span className="font-semibold text-[#3E2723]">
                  {totalItems} item
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#3E2723]">
                <span>Jumlah Anggaran</span>
                <span className="text-lg text-amber-700">
                  {formatRM(subtotalCents)}
                </span>
              </div>
              <p className="text-xs text-[#6D4C41]">
                * Caj penghantaran (jika Delivery) akan dikira di halaman
                checkout.
              </p>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] py-4 text-base font-extrabold text-[#3E2723] shadow-md transition hover:bg-amber-400 active:scale-[0.99] cursor-pointer"
            >
              <span>Teruskan ke Checkout</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
