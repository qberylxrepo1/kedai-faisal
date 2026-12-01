import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getShopSettings, updateShopSettings } from "@/lib/db";

export async function GET() {
  try {
    return NextResponse.json({ settings: getShopSettings() });
  } catch (err) {
    console.error("GET /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updates: Parameters<typeof updateShopSettings>[0] = {};
    if (body.shop_name !== undefined) updates.shop_name = String(body.shop_name);
    if (body.whatsapp_number !== undefined)
      updates.whatsapp_number = String(body.whatsapp_number);
    if (body.shop_address !== undefined)
      updates.shop_address = String(body.shop_address);
    if (body.shop_phone !== undefined)
      updates.shop_phone = String(body.shop_phone);
    if (body.operating_hours !== undefined)
      updates.operating_hours = String(body.operating_hours);
    if (body.delivery_fee_rm !== undefined) {
      const feeRM = Number(body.delivery_fee_rm);
      if (!Number.isFinite(feeRM) || feeRM < 0) {
        return NextResponse.json(
          { error: "Invalid delivery fee" },
          { status: 400 }
        );
      }
      updates.delivery_fee_cents = Math.round(feeRM * 100);
    }
    if (body.promo_banner_title !== undefined)
      updates.promo_banner_title = String(body.promo_banner_title);
    if (body.promo_banner_text !== undefined)
      updates.promo_banner_text = String(body.promo_banner_text);

    const settings = updateShopSettings(updates);
    return NextResponse.json({ settings });
  } catch (err) {
    console.error("PUT /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
