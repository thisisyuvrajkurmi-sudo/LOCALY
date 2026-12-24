import { useState, FormEvent } from 'react';
import { supabase } from '../lib/supabase';
export default function Auth({ recovery, done }: { recovery: boolean; done: () => void }) {
  const [mode, setMode] = useState<'in'|'up'|'forgot'>('in');
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg('');
    const f = new FormData(e.currentTarget), email = String(f.get('email')), password = String(f.get('password')), a = supabase!.auth;
    const { error } = recovery ? await a.updateUser({ password })
      : mode === 'in' ? await a.signInWithPassword({ email, password })
      : mode === 'up' ? await a.signUp({ email, password })
      : await a.resetPasswordForEmail(email, { redirectTo: location.origin });
    setBusy(false);
    if (error) return setMsg(error.message);
    if (recovery) done(); else if (mode !== 'in') setMsg('Check your email to continue.');
  }
  return <form onSubmit={submit} className="mx-auto mt-16 max-w-sm space-y-3 p-5">
    <h1 className="text-4xl font-extrabold">LOCALY</h1><p>Your City. Your Opportunities.</p>
    {!recovery && <input className="field" name="email" type="email" placeholder="Email" required />}
    {(recovery || mode !== 'forgot') && <input className="field" name="password" type="password" placeholder={recovery ? 'New password' : 'Password'} minLength={8} required />}
    <button className="btn w-full" disabled={busy}>{recovery ? 'Save password' : mode === 'in' ? 'Log in' : mode === 'up' ? 'Sign up' : 'Send reset link'}</button>
    {msg && <p role="status">{msg}</p>}
    {!recovery && <div className="flex justify-between text-sm underline">
      <button type="button" onClick={() => setMode(mode === 'up' ? 'in' : 'up')}>{mode === 'up' ? 'I have an account' : 'Create account'}</button>
      <button type="button" onClick={() => setMode('forgot')}>Forgot password</button></div>}
  </form>;
}
