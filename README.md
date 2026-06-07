# Forse API — waitlist backend

Fastify + TypeScript + Supabase. Simpan email waitlist. Rate-limited + honeypot.

## 1. Supabase
1. Buka project Supabase lo > SQL Editor
2. Paste isi `schema.sql`, Run. (bikin tabel `forse_waitlist` + RLS dikunci)
3. Settings > API, copy:
   - **Project URL** -> `SUPABASE_URL`
   - **service_role key** (BUKAN anon!) -> `SUPABASE_SERVICE_KEY`

## 2. Railway
1. Push folder ini ke repo GitHub baru (mis. `forse/forse-api`)
2. Railway > New Project > Deploy from GitHub > pilih repo
3. Variables, isi:
   ```
   SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SERVICE_KEY=eyJ...   (service_role)
   ALLOWED_ORIGINS=https://askforse.xyz,https://www.askforse.xyz
   ```
   (PORT otomatis dari Railway, jangan di-set manual)
4. Railway auto-detect build via nixpacks (Node 20 udah di-pin).
   Build: `npm run build` | Start: `npm start`
   Kalau perlu set manual: Settings > Deploy.
5. Settings > Networking > Generate Domain. Copy URL-nya.

## 3. Frontend
Di `index.html`, ganti baris:
```js
var API = 'https://forse-api-production.up.railway.app';
```
jadi URL Railway lo. Re-upload ke Hostinger.

## 4. Tes
```bash
# health
curl https://URL-RAILWAY/health
# -> {"ok":true,"service":"forse-api"}

# submit
curl -X POST https://URL-RAILWAY/waitlist \
  -H "Content-Type: application/json" \
  -d '{"email":"test@forse.xyz"}'
# -> {"ok":true}
```
Cek di Supabase: `select * from forse_waitlist;`

## Endpoints
- `GET  /health`   — healthcheck
- `POST /waitlist` — body `{ email }`. honeypot: field `website` harus kosong.
  - 200 `{ok:true}` sukses / `{ok:true,already:true}` udah ada
  - 400 `{ok:false,error:"invalid_email"}`
  - 429 rate limited (5/menit/IP di endpoint ini, 30/menit global)

## Lihat signup
```sql
select count(*) from forse_waitlist;
select email, created_at from forse_waitlist order by created_at desc limit 50;
```
Export CSV: Supabase Table Editor > forse_waitlist > Export.
