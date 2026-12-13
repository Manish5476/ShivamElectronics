import { positiveInteger } from '../lib/retailValidation';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { InventoryLocation, InventoryItem, StockMovement, MovementType } from '../types/business';
import type { ApiResponse } from '../types/electronics';

export const inventoryApi = {
  // ─── Locations ─────────────────────────────────────────────────────────────
  async getLocations(): Promise<ApiResponse<InventoryLocation[]>> {
    if (!isSupabaseConfigured()) return {success:false,error:'Database connection required'};

    try {
      const { data, error } = await supabase
        .from('inventory_locations')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('name', { ascending: true });

      if (error) {
        return { success: false, error: error.message };
      }

      const mapped = (data || []).map((d: any) => ({
        id: d.id,
        name: d.name,
        code: d.code,
        address: d.address,
        locationType: d.location_type || 'SHOWROOM',
        status: d.status || 'ACTIVE',
        createdAt: d.created_at || new Date().toISOString(),
      }));
      return { success: true, data: mapped };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to load inventory locations' };
    }
  },

  // ─── Stock Inventory Levels ────────────────────────────────────────────────
  async getInventory(productId?: string): Promise<ApiResponse<InventoryItem[]>> {
    if (!isSupabaseConfigured()) return {success:false,error:'Database connection required'};

    try {
      let query = supabase.from('inventory_items').select('*, products(name, sku), inventory_locations(name)');
      if (productId) query = query.eq('product_id', productId);

      const { data, error } = await query;
      if (error) {
        return { success: false, error: error.message };
      }

      const mapped: InventoryItem[] = (data || []).map((d: any) => ({
        id: d.id,
        productId: d.product_id,
        locationId: d.location_id,
        productName: d.products?.name,
        productSku: d.products?.sku,
        locationName: d.inventory_locations?.name,
        quantityOnHand: d.quantity_on_hand || 0,
        quantityReserved: d.quantity_reserved || 0,
        quantityAvailable: Math.max(0, (d.quantity_on_hand || 0) - (d.quantity_reserved || 0)),
        lowStockThreshold: d.low_stock_threshold || 3,
        reorderLevel: d.reorder_level || 5,
        updatedAt: d.updated_at || new Date().toISOString(),
      }));
      return { success: true, data: mapped };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to fetch inventory from Supabase' };
    }
  },

  // ─── Record Stock Movement & Adjust Balance ────────────────────────────────
  async adjustStock(params: {
    productId: string;
    productName?: string;
    locationId: string;
    movementType: MovementType;
    quantity: number;
    reason?: string;
    performedBy?: string;
  }): Promise<ApiResponse<{ movement: StockMovement; newQuantity: number }>> {
    if (!isSupabaseConfigured()) return { success: false, error: 'Database connection required' };
    const { productId, productName, locationId, movementType, quantity, reason } = params;
    if (!positiveInteger(quantity) || !reason?.trim()) return { success: false, error: 'Positive whole quantity and reason required' };
    const { data, error } = await supabase.rpc('adjust_retail_stock', { p_product: productId, p_location: locationId, p_type: movementType, p_quantity: quantity, p_reason: reason });
    if (error || !data) return { success: false, error: error?.message || 'Stock adjustment failed' };
    const m = data.movement;
    return { success: true, data: { newQuantity: data.newQuantity, movement: { id: m.id, productId: m.product_id, productName, locationId: m.location_id, movementType: m.movement_type, quantity: m.quantity, reason: m.reason, performedBy: m.performed_by, createdAt: m.created_at } } };
  },

  async getMovements(productId?: string): Promise<ApiResponse<StockMovement[]>> {
    if (!isSupabaseConfigured()) return {success:false,error:'Database connection required'};

    try {
      let query = supabase
        .from('stock_movements')
        .select('*, products(name)')
        .order('created_at', { ascending: false })
        .limit(50);
      if (productId) query = query.eq('product_id', productId);

      const { data, error } = await query;
      if (error) {
        return { success: false, error: error.message };
      }

      const mapped: StockMovement[] = (data || []).map((d: any) => ({
        id: d.id,
        productId: d.product_id,
        productName: d.products?.name,
        locationId: d.location_id,
        movementType: d.movement_type,
        quantity: d.quantity,
        referenceType: d.reference_type,
        referenceId: d.reference_id,
        reason: d.reason,
        performedBy: d.performed_by,
        createdAt: d.created_at,
      }));
      return { success: true, data: mapped };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to fetch stock movements from Supabase' };
    }
  },
};
