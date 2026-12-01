export interface Category {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price_cents: number;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  image_url: string;
  is_available: boolean;
  is_popular: boolean;
  sort_order: number;
}

export interface ShopSettings {
  shop_name: string;
  whatsapp_number: string;
  shop_address: string;
  shop_phone: string;
  operating_hours: string;
  delivery_fee_cents: number;
  promo_banner_title: string;
  promo_banner_text: string;
}

export interface CartItem {
  product_id: number;
  name: string;
  price_cents: number;
  image_url: string;
  quantity: number;
}

export interface OrderItemSnapshot {
  product_id: number;
  name: string;
  quantity: number;
  price_cents: number;
  subtotal_cents: number;
}

export interface OrderRecord {
  id: number;
  order_no: string;
  customer_name: string;
  customer_phone: string;
  delivery_method: "delivery" | "pickup";
  delivery_address: string;
  preferred_date: string;
  preferred_time: string;
  remarks: string;
  items: OrderItemSnapshot[];
  total_items: number;
  subtotal_cents: number;
  delivery_fee_cents: number;
  grand_total_cents: number;
  status: "pending_whatsapp" | "confirmed" | "completed" | "cancelled";
  created_at: string;
}
