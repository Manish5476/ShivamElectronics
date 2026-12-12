import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { ApiResponse } from '../types/electronics';
import type { CompanyProfile } from '../types/business';

export interface GalleryItem {
  id: string;
  title: string;
  category: 'showroom' | 'televisions' | 'appliances' | 'furniture' | 'deliveries';
  imageUrl: string;
  thumbnailUrl?: string;
  description: string;
  locationTag: string;
  featured?: boolean;
  aspectRatio?: 'landscape' | 'portrait' | 'square';
  source: 'GOOGLE_MAPS' | 'STORE_CAMERA';
  likesCount?: number;
}

export interface GooglePlaceInfo {
  name: string;
  subtitle: string;
  address: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  rating: number;
  reviewsCount: number;
  googleMapsUrl: string;
  directionsUrl: string;
  embedMapUrl: string;
  phone: string;
  timings: string;
  coordinates: {
    lat: number;
    lng: number;
  };
}

export const GOOGLE_MAPS_STORE_INFO: GooglePlaceInfo = {
  name: 'SHIVAM ELECTRONICS JOLVA',
  subtitle: 'Electronics, Home Appliances & Furniture Superstore',
  address: 'Panchratna Complex, Kadodara - Bardoli Road, Near Jolva Cross Road',
  area: 'Jolva',
  city: 'Surat',
  state: 'Gujarat',
  pincode: '394305',
  rating: 4.9,
  reviewsCount: 128,
  googleMapsUrl: 'https://maps.app.goo.gl/yaPUQR26M6jbg49F9',
  directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=21.1587948,72.9991155',
  embedMapUrl: 'https://maps.google.com/maps?q=21.1587948,72.9991155&t=&z=16&ie=UTF8&iwloc=&output=embed',
  phone: '+91 95742 19663',
  timings: 'Monday – Sunday: 09:30 AM – 09:30 PM (Open All 7 Days)',
  coordinates: {
    lat: 21.1587948,
    lng: 72.9991155,
  },
};

export function mapCompanyToStoreInfo(profile?: CompanyProfile | null): GooglePlaceInfo {
  if (!profile) return GOOGLE_MAPS_STORE_INFO;
  const lat = profile.latitude ?? GOOGLE_MAPS_STORE_INFO.coordinates.lat;
  const lng = profile.longitude ?? GOOGLE_MAPS_STORE_INFO.coordinates.lng;
  return {
    name: (profile.displayName || GOOGLE_MAPS_STORE_INFO.name).toUpperCase(),
    subtitle: profile.tagline || GOOGLE_MAPS_STORE_INFO.subtitle,
    address: [profile.addressLine1, profile.addressLine2].filter(Boolean).join(', ') || GOOGLE_MAPS_STORE_INFO.address,
    area: profile.area || GOOGLE_MAPS_STORE_INFO.area,
    city: profile.city || GOOGLE_MAPS_STORE_INFO.city,
    state: profile.state || GOOGLE_MAPS_STORE_INFO.state,
    pincode: profile.postalCode || GOOGLE_MAPS_STORE_INFO.pincode,
    rating: GOOGLE_MAPS_STORE_INFO.rating,
    reviewsCount: GOOGLE_MAPS_STORE_INFO.reviewsCount,
    googleMapsUrl: profile.googleMapsUrl || GOOGLE_MAPS_STORE_INFO.googleMapsUrl,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    embedMapUrl: `https://maps.google.com/maps?q=${lat},${lng}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
    phone: profile.phone || GOOGLE_MAPS_STORE_INFO.phone,
    timings: profile.openingHours || GOOGLE_MAPS_STORE_INFO.timings,
    coordinates: { lat, lng },
  };
}

export const galleryApi = {
  async getItems(category?: string): Promise<ApiResponse<GalleryItem[]>> {
    if (!isSupabaseConfigured()) return { success: true, data: [] };

    try {
      let query = supabase
        .from('gallery_items')
        .select('*')
        .eq('active', true)
        .order('sort_order', { ascending: true });

      if (category && category !== 'all') {
        query = query.eq('category', category);
      }

      const { data, error } = await query;
      if (error) {
        return { success: false, data: [], error: error.message };
      }

      const mapped: GalleryItem[] = (data || []).map((d: any) => ({
        id: d.id,
        title: d.title,
        category: d.category || 'showroom',
        imageUrl: d.image_url,
        thumbnailUrl: d.thumbnail_url,
        description: d.description || '',
        locationTag: d.location_tag || 'Shivam Electronics Jolva',
        featured: Boolean(d.featured),
        aspectRatio: d.aspect_ratio || 'landscape',
        source: d.source === 'GOOGLE_MAPS' ? 'GOOGLE_MAPS' : 'STORE_CAMERA',
        likesCount: d.likes_count ?? 0,
      }));

      return { success: true, data: mapped };
    } catch (e: any) {
      return { success: false, data: [], error: e.message };
    }
  },

  async addItem(item: Omit<GalleryItem, 'id'>): Promise<ApiResponse<GalleryItem>> {
    if (!isSupabaseConfigured()) return { success: false, error: 'Supabase not configured' };

    try {
      const { data, error } = await supabase
        .from('gallery_items')
        .insert({
          title: item.title,
          category: item.category,
          image_url: item.imageUrl,
          thumbnail_url: item.thumbnailUrl,
          description: item.description,
          location_tag: item.locationTag,
          featured: item.featured ?? false,
          aspect_ratio: item.aspectRatio || 'landscape',
          source: item.source || 'STORE_CAMERA',
          likes_count: item.likesCount ?? 0,
          active: true,
        })
        .select()
        .single();

      if (error) return { success: false, error: error.message };
      return {
        success: true,
        data: {
          id: data.id,
          title: data.title,
          category: data.category,
          imageUrl: data.image_url,
          thumbnailUrl: data.thumbnail_url,
          description: data.description,
          locationTag: data.location_tag,
          featured: data.featured,
          aspectRatio: data.aspect_ratio,
          source: data.source,
          likesCount: data.likes_count,
        },
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async deleteItem(id: string): Promise<ApiResponse<boolean>> {
    if (!isSupabaseConfigured()) return { success: false, data: false, error: 'Supabase not configured' };

    try {
      const { error } = await supabase.from('gallery_items').delete().eq('id', id);
      if (error) return { success: false, data: false, error: error.message };
      return { success: true, data: true };
    } catch (e: any) {
      return { success: false, data: false, error: e.message };
    }
  },

  getStorePlaceInfo(): GooglePlaceInfo {
    return GOOGLE_MAPS_STORE_INFO;
  },
};
