import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { CartItem } from '../contexts/CartContext';
import type { CustomerUser } from '../contexts/AuthContext';

export interface PurchaseToken {
  id: string;
  tokenCode: string;
  createdAt: string;
  expiresAt: string;
  status: 'ACTIVE' | 'REDEEMED' | 'EXPIRED';
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
    address?: string;
  };
  items: CartItem[];
  totalAmount: number;
  totalMrp: number;
  totalSavings: number;
  estimatedMonthlyEmi: number | null;
  fulfillmentType: 'SHOWROOM_PICKUP' | 'DOORSTEP_DELIVERY';
  paymentPreference: 'PAY_AT_SHOWROOM' | 'ZERO_COST_EMI' | 'UPI_ONLINE';
  fulfillment?: 'SHOWROOM_PICKUP' | 'DOORSTEP_DELIVERY';
  paymentMode?: 'PAY_AT_SHOWROOM' | 'ZERO_COST_EMI' | 'UPI_ONLINE';
  notes?: string;
}

export interface CreateTokenPayload {
  customer: CustomerUser;
  items: CartItem[];
  totalAmount: number;
  totalMrp: number;
  totalSavings: number;
  estimatedMonthlyEmi: number | null;
  fulfillmentType: 'SHOWROOM_PICKUP' | 'DOORSTEP_DELIVERY';
  paymentPreference: 'PAY_AT_SHOWROOM' | 'ZERO_COST_EMI' | 'UPI_ONLINE';
  deliveryAddress?: string;
  notes?: string;
}

function mapRow(d: any): PurchaseToken {
  return {
    id: d.id,
    tokenCode: d.token_code,
    createdAt: d.created_at,
    expiresAt: d.expires_at,
    status: d.status || 'ACTIVE',
    customer: {
      id: d.customer_id || '',
      name: d.customer_name,
      email: d.customer_email,
      phone: d.customer_phone || '',
      address: d.customer_address || undefined,
    },
    items: Array.isArray(d.items) ? d.items : [],
    totalAmount: Number(d.total_amount || 0),
    totalMrp: Number(d.total_mrp || 0),
    totalSavings: Number(d.total_savings || 0),
    estimatedMonthlyEmi: d.estimated_monthly_emi !== null && d.estimated_monthly_emi !== undefined
      ? Number(d.estimated_monthly_emi)
      : null,
    fulfillmentType: d.fulfillment_type || 'SHOWROOM_PICKUP',
    paymentPreference: d.payment_preference || 'PAY_AT_SHOWROOM',
    notes: d.notes || undefined,
  };
}

export const purchaseTokenService = {
  generateTokenCode(): string {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let rand = '';
    for (let i = 0; i < 4; i++) {
      rand += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const num = Math.floor(1000 + Math.random() * 9000);
    return `SE-${rand}-${num}`;
  },

  async createToken(payload: CreateTokenPayload): Promise<{ success: boolean; token?: PurchaseToken; error?: string }> {
    if (!payload.items || payload.items.length === 0) {
      return { success: false, error: 'Cannot create token for an empty cart' };
    }
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase is not configured' };
    }

    const tokenCode = this.generateTokenCode();
    const now = new Date();
    const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    try {
      const { data, error } = await supabase
        .from('purchase_tokens')
        .insert({
          token_code: tokenCode,
          customer_id: payload.customer.id,
          customer_name: payload.customer.name,
          customer_email: payload.customer.email,
          customer_phone: payload.customer.phone || '',
          customer_address: payload.deliveryAddress || payload.customer.address || null,
          items: payload.items,
          total_amount: payload.totalAmount,
          total_mrp: payload.totalMrp,
          total_savings: payload.totalSavings,
          estimated_monthly_emi: payload.estimatedMonthlyEmi,
          fulfillment_type: payload.fulfillmentType,
          payment_preference: payload.paymentPreference,
          status: 'ACTIVE',
          notes: payload.notes || null,
          expires_at: expires.toISOString(),
        })
        .select()
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      // Also create an enquiry CRM record for showroom staff visibility
      const itemsSummary = payload.items
        .map(i => `${i.name} (x${i.quantity}) - ₹${(i.sellingPrice * i.quantity).toLocaleString('en-IN')}`)
        .join('\n');

      await supabase.from('enquiries').insert({
        customer_name: payload.customer.name,
        customer_email: payload.customer.email,
        customer_phone: payload.customer.phone || '9574219663',
        enquiry_type: 'PRODUCT',
        quantity: payload.items.reduce((acc, i) => acc + i.quantity, 0),
        status: 'NEW',
        message:
          `[PURCHASE TOKEN: ${tokenCode}]\n` +
          `Total: ₹${payload.totalAmount.toLocaleString('en-IN')} (Saved ₹${payload.totalSavings.toLocaleString('en-IN')})\n` +
          `Fulfillment: ${payload.fulfillmentType === 'SHOWROOM_PICKUP' ? 'Showroom Pickup (Jolva)' : 'Doorstep Delivery'}\n` +
          `Payment Mode: ${payload.paymentPreference}\n` +
          (payload.deliveryAddress ? `Delivery Address: ${payload.deliveryAddress}\n` : '') +
          `Items:\n${itemsSummary}`,
        notes: `Token: ${tokenCode} | Valid until: ${expires.toLocaleDateString('en-IN')}`,
      });

      return { success: true, token: mapRow(data) };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to save purchase token' };
    }
  },

  async getAllTokens(): Promise<PurchaseToken[]> {
    if (!isSupabaseConfigured()) return [];
    try {
      const { data, error } = await supabase
        .from('purchase_tokens')
        .select('*')
        .order('created_at', { ascending: false });
      if (error || !data) return [];
      return data.map(mapRow);
    } catch {
      return [];
    }
  },

  async getUserTokens(userEmail?: string, customerId?: string): Promise<PurchaseToken[]> {
    if (!isSupabaseConfigured() || (!userEmail && !customerId)) return [];
    try {
      let query = supabase
        .from('purchase_tokens')
        .select('*')
        .order('created_at', { ascending: false });

      if (userEmail && customerId) {
        query = query.or(`customer_email.ilike.${userEmail.trim()},customer_id.eq.${customerId}`);
      } else if (userEmail) {
        query = query.ilike('customer_email', userEmail.trim());
      } else if (customerId) {
        query = query.eq('customer_id', customerId);
      }

      const { data, error } = await query;
      if (error || !data) return [];
      return data.map(mapRow);
    } catch {
      return [];
    }
  },

  async searchByCode(tokenCode: string): Promise<PurchaseToken[]> {
    const clean = tokenCode.trim();
    if (!isSupabaseConfigured() || clean.length < 4) return [];
    try {
      const { data, error } = await supabase
        .from('purchase_tokens')
        .select('*')
        .ilike('token_code', `%${clean}%`)
        .order('created_at', { ascending: false });
      if (error || !data) return [];
      return data.map(mapRow);
    } catch {
      return [];
    }
  },

  async updateTokenStatus(
    idOrCode: string,
    status: 'ACTIVE' | 'REDEEMED' | 'EXPIRED',
    notes?: string
  ): Promise<PurchaseToken | null> {
    if (!isSupabaseConfigured()) return null;
    try {
      const payload: Record<string, any> = {
        status,
        updated_at: new Date().toISOString(),
      };
      if (notes !== undefined) payload.notes = notes;

      const isCode = idOrCode.toUpperCase().startsWith('SE-');
      const query = supabase.from('purchase_tokens').update(payload);
      const { data, error } = await (isCode
        ? query.eq('token_code', idOrCode.toUpperCase())
        : query.eq('id', idOrCode)
      )
        .select()
        .single();

      if (error || !data) return null;
      return mapRow(data);
    } catch {
      return null;
    }
  },

  async deleteToken(idOrCode: string): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    try {
      const isCode = idOrCode.toUpperCase().startsWith('SE-');
      const query = supabase.from('purchase_tokens').delete();
      const { error } = await (isCode
        ? query.eq('token_code', idOrCode.toUpperCase())
        : query.eq('id', idOrCode));
      return !error;
    } catch {
      return false;
    }
  },

  getWhatsAppShareUrl(token: PurchaseToken, managerPhone: string = '9510082747'): string {
    const cleanPhone = managerPhone.replace(/[^0-9]/g, '');
    const targetPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const itemsList = token.items
      .map((item, idx) => `${idx + 1}. ${item.name} (Qty: ${item.quantity}) - ₹${(item.sellingPrice * item.quantity).toLocaleString('en-IN')}`)
      .join('\n');

    const message =
      `Namaste Shivam Electronics Jolva,\n\n` +
      `Here is my Official Purchase Reservation Token:\n` +
      `🎟️ *Token Code:* ${token.tokenCode}\n` +
      `👤 *Customer:* ${token.customer.name}\n` +
      `📞 *Phone:* ${token.customer.phone || 'Available on request'}\n\n` +
      `🛍️ *Reserved Items:*\n${itemsList}\n\n` +
      `💰 *Total Price:* ₹${token.totalAmount.toLocaleString('en-IN')} (Saved ₹${token.totalSavings.toLocaleString('en-IN')})\n` +
      `📦 *Fulfillment:* ${token.fulfillmentType === 'SHOWROOM_PICKUP' ? 'Showroom Pickup (Jolva)' : 'Doorstep Delivery'}\n` +
      `💳 *Payment Preference:* ${token.paymentPreference}\n\n` +
      `Please confirm stock availability and demo at the Jolva showroom. Thank you!`;

    return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
  },
};
