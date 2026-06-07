import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { createClient } from '@supabase/supabase-js';

// ---- env ----
const {
  SUPABASE_URL,
  SUPABASE_SERVICE_KEY,
  PORT = '3000',
  ALLOWED_ORIGINS = 'https://askforse.xyz,https://www.askforse.xyz',
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

const origins = ALLOWED_ORIGINS.split(',').map((o) => o.trim());

const app = Fastify({
  logger: true,
  trustProxy: true, // Railway sits behind a proxy -> real IP for rate limit
});

await app.register(cors, {
  origin: origins,
  methods: ['POST', 'GET'],
});

// global rate limit: 30 req / menit / IP
await app.register(rateLimit, {
  max: 30,
  timeWindow: '1 minute',
});

// ---- helpers ----
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---- routes ----
app.get('/health', async () => ({ ok: true, service: 'forse-api' }));

app.post<{
  Body: { email?: string; website?: string };
}>(
  '/waitlist',
  {
    // tambahan: max 5 submit / menit / IP khusus endpoint ini
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
  },
  async (req, reply) => {
    const body = req.body ?? {};
    const email = (body.email ?? '').trim().toLowerCase();

    // honeypot: field "website" harus kosong. kalau keisi -> bot.
    if (body.website && body.website.length > 0) {
      // pura-pura sukses biar bot nggak tau
      return reply.send({ ok: true });
    }

    if (!email || !EMAIL_RE.test(email) || email.length > 254) {
      return reply.code(400).send({ ok: false, error: 'invalid_email' });
    }

    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip;

    const { error } = await supabase
      .from('forse_waitlist')
      .insert({ email, ip });

    if (error) {
      // 23505 = unique violation -> email udah ada, anggap sukses
      if (error.code === '23505') {
        return reply.send({ ok: true, already: true });
      }
      req.log.error(error);
      return reply.code(500).send({ ok: false, error: 'server_error' });
    }

    return reply.send({ ok: true });
  }
);

// ---- start ----
app
  .listen({ port: Number(PORT), host: '0.0.0.0' })
  .then((addr) => app.log.info(`forse-api on ${addr}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
