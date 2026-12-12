import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { InventoryLocation, InventoryItem, StockMovement, MovementType } from '../types/business';
import type { ApiResponse } from '../types/electronics';

const DEFAULT_LOCATIONS: InventoryLocation[] = [
  { id: 'loc-showroom-main', name: 'Main Showroom', code: 'SHW-01', address: 'Station Road, Main Market', locationType: 'SHOWROOM', status: 'ACTIVE', createdAt: new Date().toISOString() },
  { id: 'loc-warehouse-central', name: 'Central Warehouse', code: 'WH-01', address: 'Plot 4, Industrial Area', locationType: 'WAREHOUSE', status: 'ACTIVE', createdAt: new Date().toISOString() },
];

const STORAGE_KEY_LOCATIONS = 'shivam_inventory_locations_v1';
const STORAGE_KEY_ITEMS = 'shivam_inventory_items_v1';
const STORAGE_KEY_MOVEMENTS = 'shivam_inventory_movements_v1';

export const inventoryApi = {
  // ─── Locations ─────────────────────────────────────────────────────────────
  async getLocations(): Promise<ApiResponse<InventoryLocation[]>> {
    if (!isSupabaseConfigured()) {
      let list = [...DEFAULT_LOCATIONS];
      try {
        const cached = localStorage.getItem(STORAGE_KEY_LOCATIONS);
        if (cached) list = JSON.parse(cached);
      } catch {
        // ignore
      }
      return { success: true, data: list };
    }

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
    if (!isSupabaseConfigured()) {
      let items: InventoryItem[] = [];
      try {
        const cached = localStorage.getItem(STORAGE_KEY_ITEMS);
        if (cached) items = JSON.parse(cached);
      } catch {
        // ignore
      }
      const filtered = productId ? items.filter(i => i.productId === productId) : items;
      return { success: true, data: filtered };
    }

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
    const { productId, productName, locationId, movementType, quantity, reason, performedBy } = params;

    let delta = quantity;
    if (['STOCK_OUT', 'SALE', 'DAMAGE', 'RESERVATION'].includes(movementType)) {
      delta = -Math.abs(quantity);
    } else {
      delta = Math.abs(quantity);
    }

    if (!isSupabaseConfigured()) {
      const movement: StockMovement = {
        id: `mov-${Date.now()}`,
        productId,
        productName,
        locationId,
        movementType,
        quantity,
        reason: reason || `Manual adjustment (${movementType})`,
        performedBy: performedBy || 'Admin Staff',
        createdAt: new Date().toISOString(),
      };

      let currentItems: InventoryItem[] = [];
      try {
        const cached = localStorage.getItem(STORAGE_KEY_ITEMS);
        if (cached) currentItems = JSON.parse(cached);
      } catch {
        // ignore
      }

      let item = currentItems.find(i => i.productId === productId && i.locationId === locationId);
      let newQty = 0;
      if (item) {
        item.quantityOnHand = Math.max(0, item.quantityOnHand + delta);
        item.quantityAvailable = Math.max(0, item.quantityOnHand - item.quantityReserved);
        item.updatedAt = new Date().toISOString();
        newQty = item.quantityOnHand;
      } else {
        newQty = Math.max(0, delta);
        item = {
          id: `inv-${Date.now()}`,
          productId,
          productName,
          locationId,
          quantityOnHand: newQty,
          quantityReserved: 0,
          quantityAvailable: newQty,
          lowStockThreshold: 3,
          reorderLevel: 5,
          updatedAt: new Date().toISOString(),
        };
        currentItems.push(item);
      }
      localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(currentItems));

      let movements: StockMovement[] = [];
      try {
        const cachedMov = localStorage.getItem(STORAGE_KEY_MOVEMENTS);
        if (cachedMov) movements = JSON.parse(cachedMov);
      } catch {
        // ignore
      }
      movements.unshift(movement);
      localStorage.setItem(STORAGE_KEY_MOVEMENTS, JSON.stringify(movements.slice(0, 100)));

      return { success: true, data: { movement, newQuantity: newQty } };
    }

    try {
      const { data: existingItem, error: fetchErr } = await supabase
        .from('inventory_items')
        .select('*')
        .eq('product_id', productId)
        .eq('location_id', locationId)
        .maybeSingle();

      if (fetchErr) {
        return { success: false, error: fetchErr.message };
      }

      let baselineQty = existingItem?.quantity_on_hand;
      if (baselineQty === undefined || baselineQty === null) {
        const { data: productRow } = await supabase
          .from('products')
          .select('stock_quantity')
          .eq('id', productId)
          .maybeSingle();
        baselineQty = productRow?.stock_quantity ?? 0;
      }

      const newQty = Math.max(0, Number(baselineQty) + delta);
      const nowIso = new Date().toISOString();

      if (existingItem?.id) {
        const { error: updateInvErr } = await supabase
          .from('inventory_items')
          .update({
            quantity_on_hand: newQty,
            updated_at: nowIso,
          })
          .eq('id', existingItem.id);
        if (updateInvErr) {
          return { success: false, error: updateInvErr.message };
        }
      } else {
        const { error: insertInvErr } = await supabase
          .from('inventory_items')
          .insert({
            product_id: productId,
            location_id: locationId,
            quantity_on_hand: newQty,
            quantity_reserved: 0,
            low_stock_threshold: 3,
            reorder_level: 5,
            updated_at: nowIso,
          });
        if (insertInvErr) {
          return { success: false, error: insertInvErr.message };
        }
      }

      const { data: movData, error: movErr } = await supabase
        .from('stock_movements')
        .insert({
          product_id: productId,
          location_id: locationId,
          movement_type: movementType,
          quantity,
          reason: reason || `Manual adjustment (${movementType})`,
          performed_by: performedBy || 'Admin Staff',
        })
        .select('*, products(name)')
        .single();

      if (movErr) {
        return { success: false, error: movErr.message };
      }

      const { data: allLocRows } = await supabase
        .from('inventory_items')
        .select('quantity_on_hand')
        .eq('product_id', productId);

      const totalStockAcrossLocations = (allLocRows || []).reduce(
        (sum: number, row: any) => sum + Number(row.quantity_on_hand || 0),
        0
      );

      const { error: prodErr } = await supabase
        .from('products')
        .update({
          stock_quantity: totalStockAcrossLocations || newQty,
          updated_at: nowIso,
        })
        .eq('id', productId);

      if (prodErr) {
        return { success: false, error: prodErr.message };
      }

      const movement: StockMovement = {
        id: movData.id,
        productId: movData.product_id,
        productName: movData.products?.name || productName,
        locationId: movData.location_id,
        movementType: movData.movement_type,
        quantity: movData.quantity,
        referenceType: movData.reference_type,
        referenceId: movData.reference_id,
        reason: movData.reason,
        performedBy: movData.performed_by,
        createdAt: movData.created_at || nowIso,
      };

      return { success: true, data: { movement, newQuantity: newQty } };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to record stock movement in Supabase' };
    }
  },

  // ─── Stock Movement History ────────────────────────────────────────────────
  async getMovements(productId?: string): Promise<ApiResponse<StockMovement[]>> {
    if (!isSupabaseConfigured()) {
      let list: StockMovement[] = [];
      try {
        const cached = localStorage.getItem(STORAGE_KEY_MOVEMENTS);
        if (cached) list = JSON.parse(cached);
      } catch {
        // ignore
      }
      const filtered = productId ? list.filter(m => m.productId === productId) : list;
      return { success: true, data: filtered };
    }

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
