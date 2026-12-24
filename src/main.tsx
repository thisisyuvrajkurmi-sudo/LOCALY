import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import { Home, Compass, PlusCircle, Briefcase, User } from 'lucide-react';
import { supabase } from './lib/supabase';
import { modules, Key } from './lib/modules';
import Auth from './pages/Auth';
import List from './pages/List';
import MapView from './pages/Map';
import Account from './pages/Account';
import Admin from './pages/Admin';
import './index.css';
const Cards = ({ title }: { title: string }) => <><h1 className="mb-4 text-3xl font-extrabold">{title}</h1><div className="grid grid-cols-2 gap-3">{Object.entries(modules).map(([k, m]) => <Link key={k} to={'/' + k} className="card font-semibold">{m.title}</Link>)}</div></>;
function App() {
  const [uid, setUid] = useState<string>(), [admin, setAdmin] = useState(false), [recovery, setRecovery] = useState(false);
  const [city, setCity] = useState(localStorage.getItem('city') || 'Jharsuguda');
  useEffect(() => {
    const sub = supabase?.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') setRecovery(true); setUid(s?.user.id); });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => { setAdmin(false); if (uid) supabase!.from('profiles').select('role').eq('id', uid).single().then(r => setAdmin(r.data?.role === 'admin')); }, [uid]);
  if (!supabase) return <p className="p-6">Add your Supabase keys to .env (see README.md), then restart.</p>;
  if (!uid || recovery) return <Auth recovery={recovery} done={() => setRecovery(false)} />;
  const nav = [['/', 'Home', Home], ['/explore', 'Explore', Compass], ['/post', 'Post', PlusCircle], ['/jobs', 'Jobs', Briefcase], ['/profile', 'Profile', User]] as const;
  return <BrowserRouter>
    <header className="flex items-center justify-between bg-ink p-4 text-white"><b className="text-xl">LOCALY</b>
      <select className="rounded-lg bg-white p-1 text-ink" value={city} onChange={e => { setCity(e.target.value); localStorage.setItem('city', e.target.value); }}>{['Jharsuguda','Sambalpur','Rourkela','Bhubaneswar'].map(c => <option key={c}>{c}</option>)}</select></header>
    <main className="mx-auto max-w-2xl p-4 pb-28"><Routes>
      <Route path="/" element={<Cards title={`Welcome to ${city}`} />} />
      <Route path="/explore" element={<><Cards title="Explore" /><Link className="btn mt-4 block" to="/map">Open map</Link></>} />
      <Route path="/post" element={<Cards title="Where do you want to post?" />} />
      <Route path="/profile" element={<Account uid={uid} admin={admin} />} />
      <Route path="/map" element={<MapView city={city} />} />
      {admin && <Route path="/admin" element={<Admin />} />}
      {(Object.keys(modules) as Key[]).map(k => <Route key={k} path={'/' + k} element={<List key={k} k={k} uid={uid} admin={admin} city={city} />} />)}
    </Routes></main>
    <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t bg-white py-2 text-xs dark:border-slate-800 dark:bg-slate-900">{nav.map(([to, label, Icon]) => <NavLink key={to} to={to} end className={({ isActive }) => `flex flex-col items-center ${isActive ? 'text-sun' : ''}`}><Icon size={22} />{label}</NavLink>)}</nav>
  </BrowserRouter>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
