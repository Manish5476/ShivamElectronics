import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Permission, Role } from '../lib/permissions';
import { ROLE_PERMISSIONS, ROLES } from '../lib/permissions';

export interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  role: Role | null;
  permissions: Permission[];
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED' | 'DISABLED';
}

const isTableMissingError = (error: any): boolean => {
  if (!error) return false;
  // PostgREST schema-cache / table-not-found codes / 42P17 infinite recursion / 500
  if (
    error.code === 'PGRST205' || 
    error.code === 'PGRST200' || 
    error.code === '42P17' || 
    error.code === '500' ||
    error.status === 500
  ) return true;
  const msg = (error.message || '').toLowerCase();
  return msg.includes('does not exist') || 
         msg.includes('could not find') || 
         msg.includes('relation') ||
         msg.includes('schema cache') ||
         msg.includes('table') ||
         msg.includes('recursion') ||
         msg.includes('infinite') ||
         msg.includes('pgrst205') ||
         msg.includes('pgrst200') ||
         msg.includes('42p17');
};

export const usersApi = {
  // Get current user profile with permissions
  async getCurrentUserProfile(): Promise<{ success: boolean; data?: UserProfile; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      // Try to get user profile from users table
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select(`id, email, name, status, roles(id, name)`)
        .eq('id', user.id)
        .single();

      if (profileError || !profile) return { success: false, error: profileError?.message || 'No staff profile' };
      const relation = (profile as any).roles;
      const role = (Array.isArray(relation) ? relation[0]?.name : relation?.name) as Role | undefined;
      const { data: grants, error: grantsError } = await supabase.rpc('get_user_permissions', { user_id: user.id });
      if (grantsError) return { success: false, error: grantsError.message };
      const permissions = profile.status === 'ACTIVE' && role
        ? (Array.isArray(grants) ? grants.map((entry: any) => typeof entry === 'string' ? entry : entry.permission_name || entry.name).filter(Boolean) : []) as Permission[]
        : [];
      return {
        success: true,
        data: {
          id: profile.id,
          email: profile.email,
          name: profile.name,
          role: role || null,
          permissions,
          status: profile.status as any,
        },
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  // Get all users (admin only)
  async getAllUsers(): Promise<{ success: boolean; data?: any[]; error?: string; isRecursionError?: boolean }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const { data, error } = await supabase
        .from('users')
        .select(`id, email, name, status, last_login, created_at, roles(id, name)`)
        .order('created_at', { ascending: false });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: (data || []).map(u => ({ ...u, roles: Array.isArray(u.roles) ? u.roles : u.roles ? [u.roles] : [] })) };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Update user role
  async updateUserRole(userId: string, roleId: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured()) return { success: false, error: 'Supabase not configured' };

    try {
      const { error } = await supabase
        .from('users')
        .update({ role_id: roleId })
        .eq('id', userId).select('id').single();

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Update user status
  async updateUserStatus(userId: string, status: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured()) return { success: false, error: 'Supabase not configured' };

    try {
      const { error } = await supabase
        .from('users')
        .update({ status })
        .eq('id', userId).select('id').single();

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Get all roles
  async getRoles(): Promise<{ success: boolean; data?: any[]; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const { data, error } = await supabase
        .from('roles')
        .select('*')
        .order('name');

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Log audit event
  async logAuditEvent(
    action: string,
    module: string,
    objectType?: string,
    objectId?: string,
    details?: any
  ): Promise<void> {
    if (!isSupabaseConfigured()) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from('audit_logs').insert({
        user_id: user.id,
        user_email: user.email,
        action,
        module,
        object_type: objectType,
        object_id: objectId,
        details,
      });

      // Silently fail if table doesn't exist
      if (error && !isTableMissingError(error)) {
        console.error('Failed to log audit event:', error.message);
      }
    } catch (error) {
      // Silently fail - audit logging is not critical
      console.error('Failed to log audit event:', error);
    }
  },

  // Get audit logs
  async getAuditLogs(limit: number = 100): Promise<{ success: boolean; data?: any[]; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },
};
