import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  createValidatedOrder,
  getOrders,
  getShopSettings,
} from "@/lib/db";
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from "@/lib/format";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json({ orders: getOrders(150) });
  } catch (err) {
    console.error("GET /api/orders error:", err);
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const customerName = String(body.customer_name || "").trim();
    const customerPhone = String(body.customer_phone || "").trim();
    const deliveryMethod =
      body.delivery_method === "pickup" ? "pickup" : "delivery";
    const deliveryAddress = String(body.delivery_address || "").trim();
    const preferredDate = String(body.preferred_date || "").trim();
    const preferredTime = String(body.preferred_time || "").trim();
    const remarks = String(body.remarks || "").trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your name." },
        { status: 400 }
      );
    }
    if (!customerPhone || customerPhone.replace(/\D/g, "").length < 8) {
      return NextResponse.json(
        { error: "Please enter a valid phone number." },
        { status: 400 }
      );
    }
    if (deliveryMethod === "delivery" && deliveryAddress.length < 5) {
      return NextResponse.json(
        { error: "Please enter your delivery address." },
        { status: 400 }
      );
    }

    const result = createValidatedOrder({
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_method: deliveryMethod,
      delivery_address: deliveryAddress,
      preferred_date: preferredDate,
      preferred_time: preferredTime,
      remarks,
      items,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const settings = getShopSettings();
    const message = buildWhatsAppOrderMessage(
      result.order,
      settings.shop_name
    );
    const whatsappUrl = buildWhatsAppUrl(settings.whatsapp_number, message);

    return NextResponse.json(
      {
        order: result.order,
        whatsapp_message: message,
        whatsapp_url: whatsappUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json(
      { error: "Failed to submit order" },
      { status: 500 }
    );
  }
}
