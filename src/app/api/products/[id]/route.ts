import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteProduct, updateProduct } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const body = await req.json();
    const updates: Parameters<typeof updateProduct>[1] = {};

    if (body.name !== undefined) updates.name = String(body.name);
    if (body.description !== undefined)
      updates.description = String(body.description);
    if (body.price_rm !== undefined) {
      const priceRM = Number(body.price_rm);
      if (!Number.isFinite(priceRM) || priceRM < 0) {
        return NextResponse.json({ error: "Invalid price" }, { status: 400 });
      }
      updates.price_cents = Math.round(priceRM * 100);
    }
    if (body.category_id !== undefined) {
      updates.category_id = Number(body.category_id);
    }
    if (body.image_url !== undefined)
      updates.image_url = String(body.image_url);
    if (body.is_available !== undefined)
      updates.is_available = Boolean(body.is_available);
    if (body.is_popular !== undefined)
      updates.is_popular = Boolean(body.is_popular);

    const updated = updateProduct(productId, updates);
    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error("PATCH /api/products/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const deleted = deleteProduct(productId);
    if (!deleted) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/products/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
