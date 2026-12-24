import { useCallback, useEffect, useState, FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { modules, Key } from '../lib/modules';
import Extras from './Extras';
import MapView from './Map';
const SIZE = 10;
export default function List({ k, uid, admin, city }: { k: Key; uid: string; admin: boolean; city: string }) {
  const m = modules[k], db = supabase!;
  const [rows, setRows] = useState<any[]>([]), [q, setQ] = useState(''), [cat, setCat] = useState('');
  const [page, setPage] = useState(1), [more, setMore] = useState(false), [open, setOpen] = useState(false);
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(true);
  const [area, setArea] = useState(''), [min, setMin] = useState(''), [pin, setPin] = useState<[number, number] | null>(null), [picking, setPicking] = useState(false);
  const load = useCallback(async () => {
    setBusy(true);
    let r = db.from(m.table).select('*').ilike('city', city).order('created_at', { ascending: false }).range(0, page * SIZE);
    if (q) r = r.ilike('title', `%${q}%`);
    if (cat) r = r.eq('category', cat);
    if (area) r = r.ilike('location', `%${area}%`);
    if (min) r = r.gte('price', Number(min));
    if (k === 'deals') r = r.or(`expires.is.null,expires.gte.${new Date().toLocaleDateString('en-CA')}`);
    const { data, error } = await r;
    setBusy(false); if (error) return setMsg(error.message);
    setMore(data.length > page * SIZE); setRows(data.slice(0, page * SIZE));
  }, [m.table, city, q, cat, page, area, min]);
  useEffect(() => { load(); }, [load]);
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg('');
    const f = new FormData(e.currentTarget), file = f.get('image') as File;
    let image_url: string | null = null;
    if (file.size) {
      if (file.size > 2e6) { setBusy(false); return setMsg('Choose a photo under 2 MB.'); }
      const path = `${uid}/${crypto.randomUUID()}`;
      const up = await db.storage.from('images').upload(path, file);
      if (up.error) { setBusy(false); return setMsg(up.error.message); }
      image_url = db.storage.from('images').getPublicUrl(path).data.publicUrl;
    }
    const s = (n: string) => String(f.get(n) ?? '').trim();
    const { error } = await db.from(m.table).insert({ title: s('title'), description: s('description'), category: s('category'), location: s('location'), contact: s('contact'), price: s('price') ? Number(s('price')) : null, city, image_url, lat: pin?.[0], lng: pin?.[1], ...(k === 'deals' && { expires: s('expires') || null }) });
    setBusy(false); if (error) return setMsg(error.message);
    setOpen(false); setPin(null); setPicking(false); setMsg(k === 'jobs' ? 'Sent for admin approval.' : 'Posted.'); load();
  }
  async function change(id: string, approve: boolean) {
    if (!approve && !confirm('Delete this post?')) return;
    const t = db.from(m.table);
    const { error } = await (approve ? t.update({ status: 'approved' }) : t.delete()).eq('id', id);
    if (error) setMsg(error.message); else load();
  }
  return <section className="space-y-3">
    <div className="flex items-center justify-between"><h1 className="text-3xl font-extrabold">{m.title}</h1><button className="btn" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Post'}</button></div>
    {open && <form onSubmit={add} className="card space-y-2">
      <input className="field" name="title" placeholder="Title" required minLength={3} maxLength={100} />
      <textarea className="field" name="description" placeholder={k === 'jobs' ? 'Company, work and requirements' : 'Description'} required maxLength={2000} />
      <select className="field" name="category">{m.cats.map(c => <option key={c}>{c}</option>)}</select>
      <input className="field" name="location" placeholder="Area or landmark" required />
      <input className="field" name="contact" type="tel" placeholder="10-digit mobile number" pattern="[6-9][0-9]{9}" required />
      {m.price && <input className="field" name="price" type="number" min="0" placeholder={`${m.price} in ₹ (optional)`} />}
      {k === 'deals' && <label className="block">Offer ends<input className="field" name="expires" type="date" /></label>}
      <button type="button" className="underline" onClick={() => { setPicking(!picking); setPin(null); }}>{picking ? 'Remove map pin' : 'Add a public map pin (optional)'}</button>
      {picking && <MapView city={city} onPick={setPin} />}
      <input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
      <button className="btn w-full" disabled={busy}>Publish</button></form>}
    <input className="field" placeholder="Search by title" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
    <select className="field" value={cat} onChange={e => { setCat(e.target.value); setPage(1); }}><option value="">All categories</option>{m.cats.map(c => <option key={c}>{c}</option>)}</select>
    <input className="field" placeholder="Filter by area" value={area} onChange={e => { setArea(e.target.value); setPage(1); }} />
    {m.price && <input className="field" type="number" min="0" placeholder={`Minimum ${m.price.toLowerCase()} (₹)`} value={min} onChange={e => { setMin(e.target.value); setPage(1); }} />}
    {msg && <p role="status">{msg}</p>}{busy && <div className="card h-24 animate-pulse" />}
    {!busy && !rows.length && <p>Nothing here yet in {city}. Be the first to post.</p>}
    {rows.map(r => <article key={r.id} className="card space-y-1">
      {r.image_url && <img src={r.image_url} alt="" className="mb-2 h-48 w-full rounded-xl object-cover" />}
      <h2 className="text-lg font-semibold">{r.title}</h2>
      <p className="text-sm opacity-70">{r.category}, {r.location}{r.price != null && `, ₹${r.price}`}{r.status === 'pending' && ' (awaiting approval)'}</p>
      <p className="whitespace-pre-wrap">{r.description}</p>
      <div className="flex gap-4 pt-2"><a className="btn" href={`tel:${r.contact}`}>{k === 'jobs' ? 'Call to apply' : 'Call'}</a>
        {admin && r.status === 'pending' && <button onClick={() => change(r.id, true)}>Approve</button>}
        {(admin || r.user_id === uid) && <button className="text-red-600" onClick={() => change(r.id, false)}>Delete</button>}</div>
      <Extras table={m.table} row={r} uid={uid} />
    </article>)}
    {more && <button className="btn w-full" onClick={() => setPage(page + 1)}>Load more</button>}
  </section>;
}
