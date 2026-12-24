# LOCALY
## Setup
1. Create a Supabase project. In SQL Editor, run `001_init.sql`, then `002_full.sql` from `supabase/migrations`.
2. Copy `.env.example` to `.env`; add the project URL and anon (public) key. Never use the service_role key.
3. In Authentication > URL Configuration, set the Site URL (http://localhost:5173, later your Vercel URL).
4. `npm install` then `npm run dev`.

## Make yourself admin
`update profiles set role='admin' where id=(select id from auth.users where email='you@example.com');`

## Deploy on Vercel
Push to GitHub, import in Vercel (Vite preset), add the two environment variables, deploy.

## Notes
- Uploaded photos are public to anyone with the link. Deleting a post does not delete its photo.
- Not yet built: business profiles, business and employer roles, category management, editing posts, profile pictures, toasts, home dashboard feeds, distance sorting.
