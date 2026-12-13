import { useState } from 'react';
import { CheckCircle2, AlertCircle, RefreshCw, ExternalLink, Database } from 'lucide-react';
import { getSupabaseStatus, supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

type Check = { name: string; state: 'ok' | 'failed'; description: string };
export default function SetupGuide() {
  const configured = getSupabaseStatus();
  const { profile, user } = useAuth();
  const [checks, setChecks] = useState<Check[]>([]);
  const [checking, setChecking] = useState(false);
  const authenticated = !!user && profile?.id === user.id && profile.status === 'ACTIVE';
  const projectId = configured.configured ? new URL(configured.url).hostname.split('.')[0] : '';
  const run = async () => {
    setChecking(true);
    const probes = [
      ['ERP summary', () => supabase.rpc('retail_dashboard')],
      ['Published homepage', () => supabase.from('homepage_sections').select('id', { head: true }).limit(1)],
      ['Cart access', () => supabase.from('user_carts').select('user_id', { head: true }).limit(1)],
    ] as const;
    const results = await Promise.all(probes.map(async ([name, probe]): Promise<Check> => {
      try {
        const { error } = await probe();
        return error
          ? { name, state: 'failed', description: 'Request failed. Check schema, connectivity and assigned permissions. This does not necessarily mean the table is missing.' }
          : { name, state: 'ok', description: 'Endpoint reachable with the current session.' };
      } catch {
        return { name, state: 'failed', description: 'Network request failed. Check connectivity and retry.' };
      }
    }));
    setChecks(results);
    setChecking(false);
  };
  return <div className="erp-page">
    <header className="erp-heading"><div><p className="erp-eyebrow">System / Readiness</p><h1>Setup Guide</h1><p>Read-only connection checks and safe deployment guidance.</p></div><button className="erp-secondary inline-flex items-center gap-2" onClick={run} disabled={!configured.configured || checking}><RefreshCw size={16} className={checking ? 'animate-spin' : ''}/>{checking ? 'Checking…' : 'Run diagnostics'}</button></header>
    <section className="erp-panel space-y-4"><h2>Application readiness</h2>{[
      { name: 'Supabase configuration', state: configured.configured, text: configured.configured ? 'Project URL and public client key configured.' : 'Configure the project URL and public client key through the environment.' },
      { name: 'Administrative session', state: authenticated, text: authenticated ? 'Active database-verified staff profile.' : 'Sign in with an assigned staff account.' }
    ].map(item => <div key={item.name} className="flex items-start gap-3 border-b pb-3">{item.state ? <CheckCircle2 size={20} className="shrink-0 text-emerald-600"/> : <AlertCircle size={20} className="shrink-0 text-amber-600"/>}<div className="min-w-0"><strong className="text-sm">{item.name}</strong><p className="text-xs opacity-75 mt-1 break-words">{item.text}</p></div></div>)}
      {!checks.length && <p className="text-sm opacity-75">Run diagnostics to check the three core endpoints. No business records are changed.</p>}
      {checks.map(c => <div key={c.name} className="flex gap-3 items-start">{c.state === 'ok' ? <CheckCircle2 size={20} className="text-emerald-600 shrink-0"/> : <AlertCircle size={20} className="text-amber-600 shrink-0"/>}<div><strong className="text-sm">{c.name}</strong><p className="text-xs opacity-75 mt-1">{c.description}</p></div></div>)}
    </section>
    <section className="erp-panel space-y-3"><h2 className="flex items-center gap-2"><Database size={17}/> Database and storage</h2><p className="text-sm leading-relaxed">This application uses versioned migrations. Do not rerun legacy setup SQL on an existing business database. Verify migration history, review pending migrations and apply only reviewed changes.</p><p className="text-sm opacity-75">Storage bucket existence, access policies and authentication settings must be checked in the project dashboard. The browser's restricted access cannot establish their absence.</p>{projectId && <div className="flex flex-wrap gap-2">{[['Database','database/tables'],['Storage','storage/buckets'],['Authentication','auth/users']].map(([label,path])=><a key={path} target="_blank" rel="noopener noreferrer" className="erp-secondary inline-flex items-center gap-2" href={'https://supabase.com/dashboard/project/'+projectId+'/'+path}>{label}<ExternalLink size={13}/></a>)}</div>}</section>
  </div>;
}
