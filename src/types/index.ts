export type Locale = "bn" | "en";

export interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  regular_price: number;
  on_sale: boolean;
  discount_percent: number;
  categories: string[];
  category_slugs: string[];
  images: string[];
  thumbnail: string;
  rating: number;
  review_count: number;
  in_stock: boolean;
  cost_price?: number;
  short_description: string;
  description: string;
  variants_json?: string;
  trust_meta_json?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  count: number;
  image: string;
}

export interface HeroSlider {
  image: string;
  title: string;
  title_en?: string;
  subtitle: string;
  subtitle_en?: string;
}

export interface TrustFeature {
  icon: string;
  title: string;
  title_en?: string;
  desc: string;
  desc_en?: string;
}

export interface SiteConfig {
  site_name: string;
  site_name_bn?: string;
  tagline: string;
  tagline_en?: string;
  phone: string;
  phone_display: string;
  whatsapp: string;
  whatsapp_url: string;
  email: string;
  address: string;
  address_en?: string;
  currency: string;
  delivery_inside_dhaka: number;
  delivery_outside_dhaka: number;
  free_delivery_threshold?: number;
  hero_sliders: HeroSlider[];
  features: TrustFeature[];
  social_links: {
    facebook?: string;
    twitter?: string;
    youtube?: string;
    instagram?: string;
  };
}
