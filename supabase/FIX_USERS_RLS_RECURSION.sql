-- ====================================================================
-- FIX INFINITE RECURSION (HTTP 500 / Error 42P17) ON USERS AND ROLES
-- ====================================================================
-- INSTRUCTIONS:
-- 1. Open your Supabase project: https://supabase.com/dashboard/project/gnojncipluesigzwonch/sql
-- 2. Click "New Query" (or paste into SQL Editor)
-- 3. Run this ENTIRE script (takes ~1 second)
-- ====================================================================

-- Step 1: DYNAMICALLY DROP EVERY EXISTING POLICY ON RBAC TABLES
-- This completely eradicates any recursive policies regardless of what name was used.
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

-- Step 2: CREATE NON-RECURSIVE SECURITY DEFINER FUNCTION
-- In PostgreSQL, SECURITY DEFINER runs as the table owner (postgres)
-- and BYPASSES Row Level Security, completely breaking the recursive loop.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.roles r ON u.role_id = r.id
    WHERE u.id = auth.uid() AND r.name = 'SUPER_ADMIN'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, anon;

-- Step 3: ENSURE RLS IS ENABLED
ALTER TABLE IF EXISTS public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Step 4: CLEAN, NON-RECURSIVE POLICIES ON ROLES & PERMISSIONS
-- Any authenticated user can read role metadata (no subquery, no recursion!)
CREATE POLICY "Allow authenticated read roles" 
ON public.roles FOR SELECT TO authenticated 
USING (true);

CREATE POLICY "Allow super admin manage roles" 
ON public.roles FOR ALL TO authenticated 
USING (public.is_super_admin());

CREATE POLICY "Allow authenticated read permissions" 
ON public.permissions FOR SELECT TO authenticated 
USING (true);

CREATE POLICY "Allow super admin manage permissions" 
ON public.permissions FOR ALL TO authenticated 
USING (public.is_super_admin());

CREATE POLICY "Allow authenticated read role_permissions" 
ON public.role_permissions FOR SELECT TO authenticated 
USING (true);

CREATE POLICY "Allow super admin manage role_permissions" 
ON public.role_permissions FOR ALL TO authenticated 
USING (public.is_super_admin());

-- Step 5: CLEAN, NON-RECURSIVE POLICIES ON USERS
-- Users can read their own profile, or super admins can read all
CREATE POLICY "Allow users read own profile" 
ON public.users FOR SELECT TO authenticated 
USING (id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Allow users insert own profile" 
ON public.users FOR INSERT TO authenticated 
WITH CHECK (id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Allow users update own profile" 
ON public.users FOR UPDATE TO authenticated 
USING (id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Allow super admin delete users" 
ON public.users FOR DELETE TO authenticated 
USING (public.is_super_admin());

-- Step 6: CLEAN POLICIES ON AUDIT LOGS
CREATE POLICY "Allow authenticated read audit logs" 
ON public.audit_logs FOR SELECT TO authenticated 
USING (user_id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Allow authenticated insert audit logs" 
ON public.audit_logs FOR INSERT TO authenticated 
WITH CHECK (true);

-- Done! Confirm by testing a quick query:
SELECT count(*) AS total_roles FROM public.roles;
