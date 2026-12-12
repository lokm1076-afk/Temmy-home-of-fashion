export interface Variant { id: string; product_id: string; size: string; color: string; stock: number }
export interface Product {
  id: string; name: string; slug: string; description: string | null; sku: string | null;
  price: number; sale_price: number | null; images: string[]; status: string;
  is_featured: boolean; is_new: boolean; is_best_seller: boolean; sales_count: number;
  category_id: string | null; related_ids: string[]; created_at: string;
  product_variants?: Variant[];
}
export interface Category { id: string; name: string; slug: string; image_url: string | null; sort_order: number; parent_id: string | null }
export interface Section { id: string; type: string; title: string | null; subtitle: string | null; config: Record<string, any>; sort_order: number; is_visible: boolean }
export interface SocialLink { platform: string; url: string | null; icon_url: string | null; is_enabled: boolean; show_header: boolean; show_footer: boolean; show_contact: boolean }
export interface Zone { id: string; state: string; city: string | null; fee: number; est_days_min: number; est_days_max: number; is_active: boolean }
export interface ShippingSettings { free_delivery_threshold: number | null; min_order_amount: number; pickup_enabled: boolean; pickup_address: string | null; promo_text: string | null }
export interface CartLine { variantId: string; productId: string; slug: string; name: string; image: string | null; size: string; color: string; price: number; qty: number; maxStock: number }
