export type ProductCategory = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  accent: string | null;
  sort_order: number;
};

export type ProductPerk = {
  id: string;
  product_id: string;
  label: string;
  icon: string | null;
  sort_order: number;
};

export type Product = {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  price_cents: number;
  compare_at_cents: number | null;
  image_url: string | null;
  badge: string | null;
  active: boolean;
  featured: boolean;
  metadata: Record<string, unknown>;
  sort_order: number;
  created_at?: string;
  product_categories?: ProductCategory | null;
  product_perks?: ProductPerk[];
};

export type CartItem = {
  product: Product;
  quantity: number;
};

export type OrderStatus =
  | "pending"
  | "paid"
  | "in_delivery"
  | "delivered"
  | "cancelled"
  | "refunded";

export type StaffMember = {
  id: string;
  user_id: string | null;
  email: string | null;
  display_name: string;
  role: "owner" | "admin" | "support";
  active: boolean;
  slug?: string | null;
  avatar_url?: string | null;
  short_bio?: string | null;
  bio?: string | null;
  discord_tag?: string | null;
  server_role?: string | null;
  sort_order?: number;
  public_profile?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type StaffApplicationStatus = "new" | "reviewing" | "approved" | "rejected" | "archived";

export type StaffApplication = {
  id: string;
  player_name: string;
  email: string | null;
  discord_tag: string;
  desired_role: string;
  experience: string;
  status: StaffApplicationStatus;
  notes: string | null;
  created_at: string;
  updated_at?: string;
};

export type StaffOrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price_cents: number;
  total_cents: number;
  payload: Record<string, unknown>;
};

export type StaffOrder = {
  id: string;
  created_at: string;
  updated_at?: string;
  customer_nick: string;
  customer_email: string;
  discord_username: string | null;
  payment_method: string;
  status: OrderStatus;
  total_cents: number;
  notes: string | null;
  order_items?: StaffOrderItem[];
};
