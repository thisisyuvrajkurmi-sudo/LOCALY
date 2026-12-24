import { useEffect, useState, FormEvent } from 'react';
import { supabase } from '../lib/supabase';
export default function Extras({ table, row, uid }: { table: string; row: any; uid: string }) {
  const db = supabase!, community = table === 'community_posts';
  const [likes, setLikes] = useState<string[]>([]), [comments, setComments] = useState<any[] | null>(null), [apply, setApply] = useState(false);
  const loadLikes = async () => { const r = await db.from('likes').select('user_id').eq('post_id', row.id); setLikes(r.data?.map(x => x.user_id) ?? []); };
  const loadComments = async () => { const r = await db.from('comments').select('*').eq('post_id', row.id).order('created_at'); setComments(r.data ?? []); };
  useEffect(() => { if (community) loadLikes(); }, []);
  const say = (e: { message: string } | null, ok: string) => alert(e ? e.message : ok);
  async function like() { const t = db.from('likes'); await (likes.includes(uid) ? t.delete().eq('post_id', row.id).eq('user_id', uid) : t.insert({ post_id: row.id })); loadLikes(); }
  async function share() { const text = `${row.title} (${row.location}) on LOCALY ${location.origin}`; if (navigator.share) await navigator.share({ text }).catch(() => {}); else { await navigator.clipboard.writeText(text); alert('Copied'); } }
  async function report() { const reason = prompt('Why are you reporting this?'); if (reason) say((await db.from('reports').insert({ tbl: table, post_id: row.id, reason })).error, 'Reported'); }
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, v = Object.fromEntries(new FormData(form));
    const { error } = apply ? await db.from('job_applications').insert({ ...v, job_id: row.id }) : await db.from('comments').insert({ ...v, post_id: row.id });
    if (error) return alert(error.message);
    form.reset(); if (apply) { setApply(false); alert('Application sent'); } else loadComments();
  }
  return <div className="space-y-2 pt-2 text-sm">
    <div className="flex flex-wrap gap-4 underline">
      {community && <><button onClick={like}>{likes.includes(uid) ? 'Unlike' : 'Like'} ({likes.length})</button><button onClick={() => comments ? setComments(null) : loadComments()}>Comments</button></>}
      {table === 'jobs' && row.user_id !== uid && <button onClick={() => setApply(!apply)}>Apply</button>}
      <button onClick={async () => say((await db.from('saved_items').upsert({ tbl: table, post_id: row.id, title: row.title, user_id: uid })).error, 'Saved')}>Save</button>
      <button onClick={share}>Share</button><button onClick={report}>Report</button></div>
    {apply && <form onSubmit={send} className="space-y-2"><textarea className="field" name="note" placeholder="Your experience" required /><input className="field" name="phone" placeholder="Mobile number" pattern="[6-9][0-9]{9}" required /><button className="btn">Send application</button></form>}
    {comments && <>{comments.map(c => <p key={c.id}><b>{c.author}</b> {c.body}</p>)}<form onSubmit={send} className="flex gap-2"><input className="field" name="body" placeholder="Write a comment" required maxLength={500} /><button className="btn">Send</button></form></>}
  </div>;
}
