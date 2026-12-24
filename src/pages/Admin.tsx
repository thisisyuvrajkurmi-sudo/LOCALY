import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { modules } from '../lib/modules';
export default function Admin() {
  const db = supabase!; const [stats, setStats] = useState<string[]>([]), [reports, setReports] = useState<any[]>([]), [users, setUsers] = useState<any[]>([]);
  async function load() {
    setStats(await Promise.all(Object.values(modules).map(async m => `${m.title}: ${(await db.from(m.table).select('*', { count: 'exact', head: true })).count ?? 0}`)));
    setReports((await db.from('reports').select('*').limit(50)).data ?? []);
    setUsers((await db.from('profiles').select('*').order('created_at', { ascending: false }).limit(50)).data ?? []);
  }
  useEffect(() => { load(); }, []);
  const run = async (q: PromiseLike<{ error: any }>) => { const { error } = await q; if (error) alert(error.message); load(); };
  return <div className="space-y-3"><h1 className="text-3xl font-extrabold">Admin</h1>{stats.map(s => <p key={s}>{s}</p>)}
    <Link className="btn inline-block" to="/jobs">Review pending jobs</Link>
    <h2 className="text-xl font-semibold">Reports</h2>{reports.map(r => <div key={r.id} className="card"><p>{r.tbl}: {r.reason}</p><div className="flex gap-4 underline"><button onClick={() => confirm('Delete the reported post?') && run(db.from(r.tbl).delete().eq('id', r.post_id))}>Delete post</button><button onClick={() => run(db.from('reports').delete().eq('id', r.id))}>Dismiss</button></div></div>)}
    <h2 className="text-xl font-semibold">Users</h2>{users.map(u => <div key={u.id} className="card flex justify-between gap-2"><span className="break-all">{u.name || u.email}</span>{u.role !== 'admin' && <button className="underline" onClick={() => run(db.from('profiles').update({ suspended: !u.suspended }).eq('id', u.id))}>{u.suspended ? 'Restore' : 'Suspend'}</button>}</div>)}
  </div>;
}
