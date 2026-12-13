import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useAdminTheme } from '../../contexts/AdminThemeContext';
import { usersApi } from '../../services/usersApi';
import { PermissionGuard } from '../../components/PermissionGuard';
import { PERMISSIONS } from '../../lib/permissions';
import { 
  Shield, 
  UserCheck, 
  UserX, 
  Edit2, 
  Save, 
  X, 
  Search, 
  User, 
  Filter, 
  AlertTriangle, 
  Copy, 
  Check, 
  ExternalLink, 
  RefreshCw,
  Eye,
  SlidersHorizontal,
  Lock,
  ChevronRight
} from 'lucide-react';

export default function UsersManager() {
  const { hasPermission } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRecursionDetected, setIsRecursionDetected] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  
  // Quick View / Drawer state
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<string>('');
  const [editStatus, setEditStatus] = useState<string>('');
  
  // Search & Filter
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [usersRes, rolesRes] = await Promise.all([
      usersApi.getAllUsers(),
      usersApi.getRoles(),
    ]);

    if (usersRes.success) {
      setUsers(usersRes.data || []);
      if ((usersRes as any).isRecursionError) {
        setIsRecursionDetected(true);
      }
    }
    if (rolesRes.success) setRoles(rolesRes.data || []);
    setLoading(false);
  };

  const startEdit = (user: any) => {
    setEditingId(user.id);
    setEditRole(user.roles?.[0]?.id || '');
    setEditStatus(user.status || 'ACTIVE');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditRole('');
    setEditStatus('');
  };

  const saveEdit = async () => {
    if (!editingId) return;
    
    if (editRole) {
      const result = await usersApi.updateUserRole(editingId, editRole);
      if (!result.success) { window.alert(result.error); return; }
    }
    if (editStatus) {
      const result = await usersApi.updateUserStatus(editingId, editStatus);
      if (!result.success) { window.alert(result.error); return; }
    }
    
    await usersApi.logAuditEvent('UPDATE', 'users', 'user', editingId, {
      role_id: editRole,
      status: editStatus,
    });
    
    await loadData();
    cancelEdit();
    if (selectedUser?.id === editingId) {
      setSelectedUser((prev: any) => ({
        ...prev,
        status: editStatus || prev.status,
      }));
    }
  };

  const handleCopySql = () => {
    const sqlText = `-- FIX INFINITE RECURSION ON USERS & ROLES IN SUPABASE
DO $$ 
DECLARE 
    pol record;
BEGIN 
    FOR pol IN 
        SELECT policyname, tablename 
        FROM pg_policies 
        WHERE schemaname = 'public' 
          AND tablename IN ('users', 'roles', 'permissions', 'role_permissions', 'audit_logs')
    LOOP 
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP; 
END $$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.roles r ON u.role_id = r.id
    WHERE u.id = auth.uid() AND r.name = 'SUPER_ADMIN'
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, anon;

ALTER TABLE IF EXISTS public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read roles" ON public.roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow super admin manage roles" ON public.roles FOR ALL TO authenticated USING (public.is_super_admin());

CREATE POLICY "Allow users read own profile" ON public.users FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_super_admin());
CREATE POLICY "Allow users insert own profile" ON public.users FOR INSERT TO authenticated WITH CHECK (id = auth.uid() OR public.is_super_admin());
CREATE POLICY "Allow users update own profile" ON public.users FOR UPDATE TO authenticated USING (id = auth.uid() OR public.is_super_admin());
CREATE POLICY "Allow super admin delete users" ON public.users FOR DELETE TO authenticated USING (public.is_super_admin());`;

    navigator.clipboard.writeText(sqlText);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
      case 'INVITED':
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800';
      case 'SUSPENDED':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
      case 'DISABLED':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
      default:
        return 'bg-stone-50 text-stone-700 border-stone-200 dark:bg-stone-800 dark:text-stone-300';
    }
  };

  const filtered = users.filter(u => {
    const matchesSearch = 
      (u.name || '').toLowerCase().includes(search.toLowerCase()) || 
      (u.email || '').toLowerCase().includes(search.toLowerCase());
    
    const roleName = u.roles?.[0]?.name || 'Unassigned';
    const matchesRole = roleFilter === 'ALL' || roleName === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.status === 'ACTIVE').length;
  const superAdmins = users.filter(u => u.roles?.[0]?.name === 'SUPER_ADMIN').length;

  return (
    <PermissionGuard permission={PERMISSIONS.USERS_VIEW}>
      <div 
        className="h-full flex flex-col min-h-0 overflow-hidden font-sans text-xs sm:text-sm"
        style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text)' }}
      >
        {/* TOP RECURSION BANNER IF DETECTED */}
        {isRecursionDetected && (
          <div className="shrink-0 p-3.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 animate-pulse" />
              <div>
                <p className="font-semibold text-xs tracking-tight">
                  Supabase PostgreSQL RLS Recursion (Code 42P17) Detected on Server
                </p>
                <p className="text-[11px] opacity-90">
                  Older mutually recursive policies on <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 font-mono text-[10px]">users</code> &amp; <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 font-mono text-[10px]">roles</code> triggered PostgreSQL recursion. Running the 1-click SQL fix resolves this permanently.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
              >
                {copiedSql ? <Check size={14} /> : <Copy size={14} />}
                {copiedSql ? 'Copied SQL!' : 'Copy SQL Fix'}
              </button>
              <a
                href="https://supabase.com/dashboard/project/gnojncipluesigzwonch/sql"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-stone-800 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 rounded-lg text-xs font-medium hover:bg-amber-100/50 transition-colors"
              >
                <span>Supabase SQL</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        )}

        {/* HEADER & METRICS BAR */}
        <div 
          className="shrink-0 p-4 sm:p-5 border-b"
          style={{ 
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)'
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                  User Management &amp; Access Control
                </h1>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                  {users.length} Users
                </span>
              </div>
              <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                Manage team directory, administrative role permissions, and user lifecycle.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={loadData}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 border rounded-lg text-xs font-medium transition-colors hover:bg-stone-100 dark:hover:bg-stone-800"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-text)' }}
                title="Refresh user data"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* KPI CARDS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div 
              className="p-3 rounded-xl border flex flex-col"
              style={{ backgroundColor: 'var(--color-surface-soft)', borderColor: 'var(--color-border)' }}
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Total Directory
              </span>
              <span className="text-xl font-bold mt-1">{totalUsers}</span>
            </div>

            <div 
              className="p-3 rounded-xl border flex flex-col"
              style={{ backgroundColor: 'var(--color-surface-soft)', borderColor: 'var(--color-border)' }}
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Active Users
              </span>
              <span className="text-xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">{activeUsers}</span>
            </div>

            <div 
              className="p-3 rounded-xl border flex flex-col"
              style={{ backgroundColor: 'var(--color-surface-soft)', borderColor: 'var(--color-border)' }}
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Super Admins
              </span>
              <span className="text-xl font-bold mt-1 text-amber-600 dark:text-amber-400">{superAdmins}</span>
            </div>

            <div 
              className="p-3 rounded-xl border flex flex-col"
              style={{ backgroundColor: 'var(--color-surface-soft)', borderColor: 'var(--color-border)' }}
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Roles Configured
              </span>
              <span className="text-xl font-bold mt-1 text-blue-600 dark:text-blue-400">{roles.length || 5}</span>
            </div>
          </div>
        </div>

        {/* SEARCH & FILTERS TOOLBAR */}
        <div 
          className="shrink-0 p-3 sm:px-5 border-b flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
          style={{ 
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)'
          }}
        >
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              placeholder="Search user by name or email address..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-xs focus:outline-none transition-shadow"
              style={{
                backgroundColor: 'var(--color-surface-soft)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="px-2.5 py-1.5 border rounded-lg text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-soft)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
            >
              <option value="ALL">All Roles ({users.length})</option>
              <option value="SUPER_ADMIN">Super Admins</option>
              <option value="ADMIN">Admins</option>
              <option value="STORE_MANAGER">Store Managers</option>
              <option value="SALES_EXECUTIVE">Sales Executives</option>
              <option value="SUPPORT_AGENT">Support Agents</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 border rounded-lg text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-soft)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INVITED">Invited</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DISABLED">Disabled</option>
            </select>
          </div>
        </div>

        {/* MAIN BODY: HIGH-DENSITY INTERNAL SCROLLING TABLE */}
        <div className="flex-1 min-h-0 overflow-auto relative">
          <table className="w-full border-collapse text-left">
            <thead 
              className="sticky top-0 z-10 border-b text-[11px] font-semibold uppercase tracking-wider backdrop-blur"
              style={{ 
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-muted)'
              }}
            >
              <tr>
                <th className="py-3 px-4 sm:px-6">Member Profile</th>
                <th className="py-3 px-4">Role Assignment</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 hidden md:table-cell">Last Login</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
              {filtered.map(user => {
                const userRole = user.roles?.[0]?.name || 'Unassigned';
                const isSelected = selectedUser?.id === user.id;

                return (
                  <tr 
                    key={user.id} 
                    className={`transition-colors cursor-pointer ${isSelected ? 'bg-amber-500/10' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}
                    onClick={() => setSelectedUser(user)}
                  >
                    {/* User profile */}
                    <td className="py-3.5 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs uppercase shrink-0 shadow-sm text-white"
                          style={{ backgroundColor: 'var(--color-brand)' }}
                        >
                          {(user.name || user.email || 'A').charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs sm:text-sm truncate" style={{ color: 'var(--color-text)' }}>
                            {user.name || 'Admin User'}
                          </p>
                          <p className="text-[11px] truncate opacity-70" style={{ color: 'var(--color-text-muted)' }}>
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-4">
                      {editingId === user.id ? (
                        <select
                          value={editRole}
                          onChange={e => setEditRole(e.target.value)}
                          onClick={e => e.stopPropagation()}
                          className="px-2 py-1 border rounded text-xs focus:outline-none"
                          style={{
                            backgroundColor: 'var(--color-surface)',
                            borderColor: 'var(--color-border)',
                            color: 'var(--color-text)'
                          }}
                        >
                          {roles.map(r => (
                            <option key={r.id} value={r.id}>{r.name.replace('_', ' ')}</option>
                          ))}
                        </select>
                      ) : (
                        <span 
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold tracking-wide"
                          style={{
                            backgroundColor: 'var(--color-brand-light)',
                            color: 'var(--color-brand)'
                          }}
                        >
                          <Shield size={12} />
                          {userRole.replace('_', ' ')}
                        </span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {editingId === user.id ? (
                        <select
                          value={editStatus}
                          onChange={e => setEditStatus(e.target.value)}
                          onClick={e => e.stopPropagation()}
                          className="px-2 py-1 border rounded text-xs focus:outline-none"
                          style={{
                            backgroundColor: 'var(--color-surface)',
                            borderColor: 'var(--color-border)',
                            color: 'var(--color-text)'
                          }}
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="INVITED">INVITED</option>
                          <option value="SUSPENDED">SUSPENDED</option>
                          <option value="DISABLED">DISABLED</option>
                        </select>
                      ) : (
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold tracking-wide ${getStatusBadge(user.status)}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-stone-400'}`} />
                          {user.status || 'ACTIVE'}
                        </span>
                      )}
                    </td>

                    {/* Last login */}
                    <td className="py-3.5 px-4 hidden md:table-cell text-xs" style={{ color: 'var(--color-text-muted)' }}>
                      {user.last_login ? new Date(user.last_login).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : 'Recent'}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                      {editingId === user.id ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={saveEdit}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-md transition-colors"
                            title="Save changes"
                          >
                            <Save size={15} />
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors"
                            title="Cancel"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-1"
                            style={{ borderColor: 'var(--color-border)', color: 'var(--color-text)' }}
                          >
                            <Eye size={12} />
                            <span>Quick View</span>
                          </button>
                          <button
                            onClick={() => startEdit(user)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                            title="Edit Role & Status"
                          >
                            <Edit2 size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <User size={36} className="mx-auto mb-2 opacity-30" />
                    <p className="font-semibold text-sm">No user matches this filter</p>
                    <p className="text-xs opacity-60 mt-0.5">Try searching with a different term.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* PINNED FOOTER */}
        <div 
          className="shrink-0 p-3 px-5 border-t flex items-center justify-between text-xs"
          style={{ 
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-muted)'
          }}
        >
          <span>Showing {filtered.length} of {users.length} users</span>
          <span className="font-mono text-[11px] opacity-75">Role-Based Access Control Active</span>
        </div>

        {/* QUICK VIEW SLIDE-OUT DRAWER */}
        {selectedUser && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in">
            <div 
              className="w-full max-w-md h-full flex flex-col shadow-2xl border-l animate-in slide-in-from-right duration-200"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)'
              }}
            >
              {/* Drawer Header */}
              <div 
                className="p-5 border-b flex items-center justify-between shrink-0"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm uppercase text-white shadow-sm"
                    style={{ backgroundColor: 'var(--color-brand)' }}
                  >
                    {(selectedUser.name || selectedUser.email || 'A').charAt(0)}
                  </div>
                  <div>
                    <h2 className="font-bold text-base tracking-tight">{selectedUser.name || 'Administrator'}</h2>
                    <p className="text-xs opacity-70" style={{ color: 'var(--color-text-muted)' }}>{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Status card */}
                <div 
                  className="p-4 rounded-xl border flex items-center justify-between"
                  style={{ backgroundColor: 'var(--color-surface-soft)', borderColor: 'var(--color-border)' }}
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider opacity-60">Status</p>
                    <p className="font-bold text-sm mt-0.5">{selectedUser.status || 'ACTIVE'}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${getStatusBadge(selectedUser.status)}`}>
                    {selectedUser.status || 'ACTIVE'}
                  </span>
                </div>

                {/* Role & Permissions details */}
                <div 
                  className="p-4 rounded-xl border space-y-3"
                  style={{ backgroundColor: 'var(--color-surface-soft)', borderColor: 'var(--color-border)' }}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider opacity-70">Role &amp; Permissions</p>
                    <span 
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold"
                      style={{ backgroundColor: 'var(--color-brand-light)', color: 'var(--color-brand)' }}
                    >
                      <Shield size={12} />
                      {selectedUser.roles?.[0]?.name?.replace('_', ' ') || 'Unassigned'}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
                    <div className="flex items-center gap-2 text-xs">
                      <Lock size={12} className="text-emerald-500" />
                      <span>Products &amp; Inventory Management</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Lock size={12} className="text-emerald-500" />
                      <span>Orders, Tokens &amp; Showroom Reservations</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Lock size={12} className="text-emerald-500" />
                      <span>Customer Enquiries &amp; CRM Pipeline</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Lock size={12} className="text-emerald-500" />
                      <span>Categories, Brands &amp; Media Studio</span>
                    </div>
                  </div>
                </div>

                {/* Account Metadata */}
                <div 
                  className="p-4 rounded-xl border space-y-2.5 text-xs"
                  style={{ backgroundColor: 'var(--color-surface-soft)', borderColor: 'var(--color-border)' }}
                >
                  <p className="font-bold uppercase tracking-wider opacity-70 text-[11px]">System Metadata</p>
                  <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--color-border)' }}>
                    <span className="opacity-60">User ID</span>
                    <span className="font-mono text-[11px] truncate max-w-[200px]">{selectedUser.id}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--color-border)' }}>
                    <span className="opacity-60">Created Date</span>
                    <span>{selectedUser.created_at ? new Date(selectedUser.created_at).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="opacity-60">Last Authenticated</span>
                    <span>{selectedUser.last_login ? new Date(selectedUser.last_login).toLocaleString() : 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div 
                className="p-4 border-t flex items-center justify-between gap-3 shrink-0"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <button
                  onClick={() => {
                    startEdit(selectedUser);
                    setSelectedUser(null);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
                  style={{ backgroundColor: 'var(--color-brand)' }}
                >
                  <Edit2 size={13} />
                  <span>Edit Role &amp; Status</span>
                </button>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="py-2 px-4 rounded-xl border text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PermissionGuard>
  );
}
