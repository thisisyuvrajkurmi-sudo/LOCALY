import { useEffect, useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
export default function Account({ uid, admin }: { uid: string; admin: boolean }) {
  const db = supabase!; const [d, setD] = useState<any>();
  async function load() {
    const [p, n, s, a] = await Promise.all([db.from('profiles').select('*').eq('id', uid).single(), db.from('notifications').select('*').order('created_at', { ascending: false }).limit(20), db.from('saved_items').select('*'), db.from('job_applications').select('*, jobs(title,user_id)')]);
    setD({ p: p.data, n: n.data ?? [], s: s.data ?? [], a: a.data ?? [] });
  }
  useEffect(() => { load(); }, []);
  async function save(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const f = new FormData(e.currentTarget); const r = await db.from('profiles').update({ name: f.get('name'), phone: f.get('phone') || null }).eq('id', uid); alert(r.error?.message ?? 'Saved'); }
  async function mark(id: number, status: string) { const r = await db.from('job_applications').update({ status }).eq('id', id); if (r.error) alert(r.error.message); load(); }
  if (!d) return <div className="card h-24 animate-pulse" />;
  const route: any = { jobs: 'jobs', marketplace_listings: 'market', deals: 'deals', services: 'services', lost_found: 'lost', community_posts: 'community' };
  return <div className="space-y-4">
    <form onSubmit={save} className="card space-y-2"><p>{d.p?.email}</p><input className="field" name="name" placeholder="Name" defaultValue={d.p?.name} maxLength={60} /><input className="field" name="phone" placeholder="Phone (optional)" pattern="[6-9][0-9]{9}" defaultValue={d.p?.phone ?? ''} /><button className="btn">Save profile</button></form>
    <h2 className="text-xl font-semibold">Notifications</h2>{d.n.length ? d.n.map((x: any) => <p key={x.id}>{x.body}</p>) : <p>No notifications yet.</p>}
    <h2 className="text-xl font-semibold">Saved</h2>{d.s.length ? d.s.map((x: any) => <Link key={x.post_id} className="block underline" to={'/' + route[x.tbl]}>{x.title}</Link>) : <p>Save a post to see it here.</p>}
    <h2 className="text-xl font-semibold">Job applications</h2>{d.a.map((x: any) => <div key={x.id} className="card"><b>{x.jobs?.title}</b><p>{x.note}</p><p>{x.phone}, {x.status}</p>
      {x.jobs?.user_id === uid && <div className="flex gap-4 underline"><button onClick={() => mark(x.id, 'shortlisted')}>Shortlist</button><button onClick={() => mark(x.id, 'rejected')}>Reject</button></div>}</div>)}
    {admin && <Link className="btn block" to="/admin">Admin panel</Link>}
    <button className="btn" onClick={() => db.auth.signOut()}>Log out</button></div>;
}
