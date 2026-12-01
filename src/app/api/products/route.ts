import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createProduct, getProducts } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const includeAll = req.nextUrl.searchParams.get("all") === "1";
    if (includeAll) {
      const session = await getAdminSession();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      return NextResponse.json({ products: getProducts(false) });
    }
    return NextResponse.json({ products: getProducts(false) });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json(
      { error: "Failed to load products" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const priceRM = Number(body.price_rm);
    const categoryId = Number(body.category_id);
    const imageUrl = String(body.image_url || "").trim();
    const isAvailable = body.is_available !== false;
    const isPopular = Boolean(body.is_popular);

    if (!name) {
      return NextResponse.json(
        { error: "Product name is required" },
        { status: 400 }
      );
    }
    if (!Number.isFinite(priceRM) || priceRM < 0) {
      return NextResponse.json(
        { error: "Valid price in RM is required" },
        { status: 400 }
      );
    }
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { error: "Valid category is required" },
        { status: 400 }
      );
    }

    const product = createProduct({
      name,
      description,
      price_cents: Math.round(priceRM * 100),
      category_id: categoryId,
      image_url: imageUrl || "/images/products/kuih-lapis.jpg",
      is_available: isAvailable,
      is_popular: isPopular,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("POST /api/products error:", err);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
