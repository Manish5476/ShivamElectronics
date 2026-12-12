import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { CompanyProfile, ContactChannel, BusinessHighlight } from '../types/business';
import type { ApiResponse } from '../types/electronics';

// Default authentic company configuration for Shivam Electronics Jolva
export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  id: 'shivam-electronics-primary',
  legalName: 'Shivam Electronics & Furniture',
  displayName: 'Shivam Electronics Jolva',
  shortName: 'Shivam Electronics',
  tagline: 'Technology for your home · Products for everyday living',
  description: 'Welcome to Shivam Electronics Jolva – your premier retail showroom in Jolva (Surat, Gujarat) for 4K Smart TVs, Refrigerators, Washing Machines, Air Conditioners, Inverters, and Quality Home Furniture (Beds, Wardrobes & Mandirs).',
  foundedYear: 2012,
  logoUrl: '',
  logoLightUrl: '',
  logoDarkUrl: '',
  faviconUrl: '',
  coverImageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1800&q=88',
  
  phone: '+91 98765 43210',
  alternatePhone: '+91 98765 43211',
  whatsapp: '+91 98765 43210',
  email: 'info@shivamelectronicsjolva.com',
  alternateEmail: 'support@shivamelectronicsjolva.com',
  website: 'https://maps.app.goo.gl/yaPUQR26M6jbg49F9',
  
  addressLine1: 'Panchratna Complex, Kadodara - Bardoli Road',
  addressLine2: 'Near Jolva Cross Road',
  area: 'Jolva',
  city: 'Jolva, Surat',
  state: 'Gujarat',
  postalCode: '394305',
  country: 'India',
  latitude: 21.1587948,
  longitude: 72.9991155,
  googleMapsUrl: 'https://maps.app.goo.gl/yaPUQR26M6jbg49F9',
  
  openingHours: 'Monday – Sunday: 09:30 AM – 09:30 PM (Open 7 Days)',
  holidayInfo: 'Open 7 days a week for in-person demos, live comparisons & doorstep delivery.',
  gstNumber: '24AAACS1234F1Z5',
  businessRegistrationNumber: 'GJ-SRT-2012-0041234',
  supportContact: '+91 98765 43210',
  salesContact: '+91 98765 43210',
  
  socialLinks: {
    facebook: 'https://facebook.com/shivamelectronicsjolva',
    instagram: 'https://instagram.com/shivamelectronicsjolva',
    youtube: 'https://youtube.com/@shivamelectronicsjolva',
    whatsapp: 'https://wa.me/919876543210',
  },
  
  status: 'ACTIVE',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const STORAGE_KEY = 'shivam_company_profile_v1';

export const companyApi = {
  // ─── Profile Operations ─────────────────────────────────────────
  async getProfile(): Promise<ApiResponse<CompanyProfile>> {
    if (!isSupabaseConfigured()) {
      let currentProfile = { ...DEFAULT_COMPANY_PROFILE };
      try {
        const cached = localStorage.getItem(STORAGE_KEY);
        if (cached) {
          currentProfile = { ...DEFAULT_COMPANY_PROFILE, ...JSON.parse(cached) };
        }
      } catch {
        // ignore
      }
      return { success: true, data: currentProfile };
    }

    try {
      const { data, error } = await supabase
        .from('company_profile')
        .select('*')
        .eq('status', 'ACTIVE')
        .limit(1)
        .maybeSingle();

      if (error) {
        return { success: false, error: error.message };
      }

      if (!data) {
        return { success: true, data: { ...DEFAULT_COMPANY_PROFILE } };
      }

      const mapped: CompanyProfile = {
        id: data.id,
        legalName: data.legal_name ?? DEFAULT_COMPANY_PROFILE.legalName,
        displayName: data.display_name ?? DEFAULT_COMPANY_PROFILE.displayName,
        shortName: data.short_name ?? DEFAULT_COMPANY_PROFILE.shortName,
        tagline: data.tagline ?? '',
        description: data.description ?? '',
        translations: data.translations || undefined,
        foundedYear: data.founded_year ?? DEFAULT_COMPANY_PROFILE.foundedYear,
        logoUrl: data.logo_url ?? '',
        logoLightUrl: data.logo_light_url ?? '',
        logoDarkUrl: data.logo_dark_url ?? '',
        faviconUrl: data.favicon_url ?? '',
        coverImageUrl: data.cover_image_url ?? '',
        phone: data.phone ?? '',
        alternatePhone: data.alternate_phone ?? '',
        whatsapp: data.whatsapp ?? '',
        email: data.email ?? '',
        alternateEmail: data.alternate_email ?? '',
        website: data.website ?? '',
        addressLine1: data.address_line_1 ?? '',
        addressLine2: data.address_line_2 ?? '',
        area: data.area ?? '',
        city: data.city ?? '',
        state: data.state ?? '',
        postalCode: data.postal_code ?? '',
        country: data.country ?? 'India',
        latitude: data.latitude != null ? Number(data.latitude) : DEFAULT_COMPANY_PROFILE.latitude,
        longitude: data.longitude != null ? Number(data.longitude) : DEFAULT_COMPANY_PROFILE.longitude,
        googleMapsUrl: data.google_maps_url ?? '',
        openingHours: data.opening_hours ?? '',
        holidayInfo: data.holiday_info ?? '',
        gstNumber: data.gst_number ?? '',
        businessRegistrationNumber: data.business_registration_number ?? '',
        supportContact: data.support_contact ?? '',
        salesContact: data.sales_contact ?? '',
        socialLinks: data.social_links || DEFAULT_COMPANY_PROFILE.socialLinks,
        status: data.status || 'ACTIVE',
        createdAt: data.created_at || DEFAULT_COMPANY_PROFILE.createdAt,
        updatedAt: data.updated_at || DEFAULT_COMPANY_PROFILE.updatedAt,
      };
      return { success: true, data: mapped };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to fetch company profile from Supabase' };
    }
  },

  async updateProfile(updates: Partial<CompanyProfile>): Promise<ApiResponse<CompanyProfile>> {
    if (!isSupabaseConfigured()) {
      let merged = { ...DEFAULT_COMPANY_PROFILE };
      try {
        const cached = localStorage.getItem(STORAGE_KEY);
        if (cached) merged = { ...DEFAULT_COMPANY_PROFILE, ...JSON.parse(cached) };
        merged = { ...merged, ...updates, updatedAt: new Date().toISOString() };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      return { success: true, data: merged };
    }

    try {
      const payload: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.legalName !== undefined) payload.legal_name = updates.legalName;
      if (updates.displayName !== undefined) payload.display_name = updates.displayName;
      if (updates.shortName !== undefined) payload.short_name = updates.shortName;
      if (updates.tagline !== undefined) payload.tagline = updates.tagline;
      if (updates.description !== undefined) payload.description = updates.description;
      if (updates.translations !== undefined) payload.translations = updates.translations;
      if (updates.foundedYear !== undefined) payload.founded_year = updates.foundedYear;
      if (updates.phone !== undefined) payload.phone = updates.phone;
      if (updates.alternatePhone !== undefined) payload.alternate_phone = updates.alternatePhone;
      if (updates.whatsapp !== undefined) payload.whatsapp = updates.whatsapp;
      if (updates.email !== undefined) payload.email = updates.email;
      if (updates.alternateEmail !== undefined) payload.alternate_email = updates.alternateEmail;
      if (updates.website !== undefined) payload.website = updates.website;
      if (updates.addressLine1 !== undefined) payload.address_line_1 = updates.addressLine1;
      if (updates.addressLine2 !== undefined) payload.address_line_2 = updates.addressLine2;
      if (updates.area !== undefined) payload.area = updates.area;
      if (updates.city !== undefined) payload.city = updates.city;
      if (updates.state !== undefined) payload.state = updates.state;
      if (updates.postalCode !== undefined) payload.postal_code = updates.postalCode;
      if (updates.country !== undefined) payload.country = updates.country;
      if (updates.latitude !== undefined) payload.latitude = updates.latitude;
      if (updates.longitude !== undefined) payload.longitude = updates.longitude;
      if (updates.openingHours !== undefined) payload.opening_hours = updates.openingHours;
      if (updates.holidayInfo !== undefined) payload.holiday_info = updates.holidayInfo;
      if (updates.gstNumber !== undefined) payload.gst_number = updates.gstNumber;
      if (updates.businessRegistrationNumber !== undefined) payload.business_registration_number = updates.businessRegistrationNumber;
      if (updates.supportContact !== undefined) payload.support_contact = updates.supportContact;
      if (updates.salesContact !== undefined) payload.sales_contact = updates.salesContact;
      if (updates.googleMapsUrl !== undefined) payload.google_maps_url = updates.googleMapsUrl;
      if (updates.socialLinks !== undefined) payload.social_links = updates.socialLinks;
      if (updates.logoUrl !== undefined) payload.logo_url = updates.logoUrl;
      if (updates.logoLightUrl !== undefined) payload.logo_light_url = updates.logoLightUrl;
      if (updates.logoDarkUrl !== undefined) payload.logo_dark_url = updates.logoDarkUrl;
      if (updates.faviconUrl !== undefined) payload.favicon_url = updates.faviconUrl;
      if (updates.coverImageUrl !== undefined) payload.cover_image_url = updates.coverImageUrl;

      const targetId = updates.id || DEFAULT_COMPANY_PROFILE.id;
      const { error } = await supabase
        .from('company_profile')
        .upsert({ id: targetId, ...payload })
        .select()
        .maybeSingle();

      if (error) {
        return { success: false, error: error.message };
      }

      return this.getProfile();
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to save company profile to Supabase' };
    }
  },
};
