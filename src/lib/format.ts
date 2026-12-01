import type { OrderRecord } from "./types";

export function formatRM(cents: number): string {
  const value = (cents / 100).toFixed(2);
  return `RM${value}`;
}

export function sanitizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `6${digits}`;
  }
  return digits;
}

export function buildWhatsAppOrderMessage(
  order: OrderRecord,
  shopName = "KEDAI FAISAL"
): string {
  const lines: string[] = [];

  lines.push(`NEW ORDER - ${shopName.toUpperCase()}`);
  lines.push("");
  lines.push(`Order No: ${order.order_no}`);
  lines.push("");
  lines.push("Customer Details:");
  lines.push(`Name: ${order.customer_name}`);
  lines.push(`Phone: ${order.customer_phone}`);
  lines.push("");
  lines.push("Delivery:");
  if (order.delivery_method === "delivery") {
    lines.push(`Address: ${order.delivery_address}`);
    lines.push("Method: Delivery");
  } else {
    lines.push("Address: Self Pickup at Kedai Faisal");
    lines.push("Method: Self Pickup");
  }
  if (order.preferred_date) {
    lines.push(`Preferred Date: ${order.preferred_date}`);
  }
  if (order.preferred_time) {
    lines.push(`Preferred Time: ${order.preferred_time}`);
  }
  lines.push("");
  lines.push("Order Details:");
  lines.push("");

  order.items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.name}`);
    lines.push(`   Quantity: ${item.quantity}`);
    lines.push(`   Price: ${formatRM(item.price_cents)}`);
    lines.push(`   Subtotal: ${formatRM(item.subtotal_cents)}`);
    lines.push("");
  });

  lines.push(`Total Items: ${order.total_items}`);
  if (order.delivery_method === "delivery" && order.delivery_fee_cents > 0) {
    lines.push(`Subtotal: ${formatRM(order.subtotal_cents)}`);
    lines.push(`Delivery Fee: ${formatRM(order.delivery_fee_cents)}`);
  }
  lines.push(`Grand Total: ${formatRM(order.grand_total_cents)}`);
  lines.push("");
  lines.push(`Remarks: ${order.remarks?.trim() ? order.remarks.trim() : "-"}`);
  lines.push("");
  lines.push("Please confirm this order.");

  return lines.join("\n");
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const cleanPhone = sanitizeWhatsAppNumber(phoneNumber);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
