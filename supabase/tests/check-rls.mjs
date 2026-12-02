import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ทดสอบ migration + RLS ในเครื่องด้วย PGlite (Postgres ใน Node — ไม่ต้องมี Docker/Supabase CLI)
// รัน: npm run test:db  · เพิ่ม migration ใหม่เมื่อไร ให้เพิ่มกรณีทดสอบที่นี่ด้วย
// จำลองสภาพแวดล้อม Supabase เท่าที่ migration ใช้: roles, schema auth, auth.uid()/auth.role(), default privileges
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '..', 'migrations');
const migration = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => fs.readFileSync(path.join(dir, f), 'utf8'))
  .join('\n');
const db = new PGlite();

await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`);

await db.exec(migration);
console.log('✓ migration ran');

const U = (n) => `00000000-0000-0000-0000-00000000000${n}`;
let fails = 0;
async function as(user, fn) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${user ?? ''}', false); select set_config('request.jwt.claim.role', '${user ? 'authenticated' : 'anon'}', false); set role ${user ? 'authenticated' : 'anon'};`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claim.role', '', false);");
  }
}
async function expectOk(name, fn) {
  try {
    await fn();
    console.log('✓', name);
  } catch (e) {
    fails++;
    console.log('✗', name, '→', e.message);
  }
}
async function expectErr(name, fn, match) {
  try {
    await fn();
    fails++;
    console.log('✗', name, '→ ควร error แต่ผ่าน');
  } catch (e) {
    if (match && !e.message.includes(match)) {
      fails++;
      console.log('✗', name, '→ error ผิด:', e.message);
    } else console.log('✓', name, `(${e.message})`);
  }
}
const q = (sql, params) => db.query(sql, params);

// ผู้ใช้ 1..9 สมัคร → profiles ถูกสร้างเอง
for (let i = 1; i <= 9; i++) {
  await q(`insert into auth.users (id, raw_user_meta_data) values ($1, $2)`, [U(i), { full_name: `คน${i}` }]);
}
await expectOk('สมัครแล้วมี profiles อัตโนมัติ (ชื่อจาก Apple/Google)', async () => {
  const r = await q(`select display_name from public.profiles where id = $1`, [U(1)]);
  if (r.rows[0]?.display_name !== 'คน1') throw new Error(JSON.stringify(r.rows));
});

// ─── แก๊ง ───
let gangId;
await expectOk('สร้างแก๊ง → หัวหน้าเป็นสมาชิกอัตโนมัติ + โค้ดชวน 6 ตัว', () =>
  as(U(1), async () => {
    const r = await q(`insert into public.gangs (name, category, owner_id) values ('แก๊งวิ่ง', 'run', $1) returning id, invite_code, max_members`, [U(1)]);
    gangId = r.rows[0].id;
    if (!/^[A-Z2-9]{6}$/.test(r.rows[0].invite_code)) throw new Error('code ' + r.rows[0].invite_code);
    if (r.rows[0].max_members !== 10) throw new Error('max ' + r.rows[0].max_members);
    const m = await q(`select role from public.gang_members where gang_id = $1`, [gangId]);
    if (m.rows[0]?.role !== 'owner') throw new Error(JSON.stringify(m.rows));
  }),
);
await expectErr('หมวดยังรอดต้องมุกสุภาพ', () =>
  as(U(1), () => q(`insert into public.gangs (name, category, roast_level, owner_id) values ('x', 'alive', 2, $1)`, [U(1)])), 'alive_is_polite');
await expectErr('สร้างแก๊งในชื่อคนอื่นไม่ได้', () =>
  as(U(1), () => q(`insert into public.gangs (name, category, owner_id) values ('x', 'run', $1)`, [U(2)])));
await expectErr('ฟรีสร้างแก๊งได้ 2 แก๊ง', () =>
  as(U(1), async () => {
    await q(`insert into public.gangs (name, category, owner_id) values ('แก๊ง2', 'wake', $1)`, [U(1)]);
    await q(`insert into public.gangs (name, category, owner_id) values ('แก๊ง3', 'wake', $1)`, [U(1)]);
  }), 'gang_limit');
await expectErr('เพิ่มสมาชิกเองตรง ๆ ไม่ได้ (ต้องผ่านโค้ดชวน)', () =>
  as(U(2), () => q(`insert into public.gang_members (gang_id, user_id) values ($1, $2)`, [gangId, U(2)])));

const code = (await q(`select invite_code from public.gangs where id = $1`, [gangId])).rows[0].invite_code;
await expectOk('เข้าแก๊งด้วยโค้ดชวน (ตัวพิมพ์เล็ก/เว้นวรรคได้)', () =>
  as(U(2), () => q(`select public.join_gang_by_code($1)`, ['  ' + code.toLowerCase() + ' '])));
await expectErr('โค้ดผิด', () => as(U(3), () => q(`select public.join_gang_by_code('ZZZZZZ')`)), 'invalid_code');

// เต็ม 10 คน
await q(`update public.gangs set max_members = 3 where id = $1`, [gangId]); // ย่อเพื่อทดสอบ
await expectOk('คนที่ 3 เข้าได้', () => as(U(3), () => q(`select public.join_gang_by_code($1)`, [code])));
await expectErr('แก๊งเต็ม → ถูกปฏิเสธที่ฐานข้อมูล', () => as(U(4), () => q(`select public.join_gang_by_code($1)`, [code])), 'gang_full');
await q(`update public.gangs set max_members = 10 where id = $1`, [gangId]);
await expectOk('หัวหน้าเป็น Pro → เพดาน 50', async () => {
  await q(`update public.profiles set is_pro = true where id = $1`, [U(1)]);
  const r = await q(`select max_members from public.gangs where id = $1`, [gangId]);
  if (r.rows[0].max_members !== 50) throw new Error(String(r.rows[0].max_members));
  await q(`update public.profiles set is_pro = false where id = $1`, [U(1)]);
});

// ─── RLS: มองเห็น ───
await expectOk('คนนอกแก๊งไม่เห็นแก๊ง/สมาชิก/โปรไฟล์', () =>
  as(U(5), async () => {
    const g = await q(`select count(*)::int n from public.gangs`);
    const p = await q(`select count(*)::int n from public.profiles`);
    if (g.rows[0].n !== 0 || p.rows[0].n !== 1) throw new Error(`gangs ${g.rows[0].n} profiles ${p.rows[0].n}`);
  }),
);
await expectOk('สมาชิกเห็นโปรไฟล์เพื่อนร่วมแก๊ง', () =>
  as(U(2), async () => {
    const p = await q(`select count(*)::int n from public.profiles`);
    if (p.rows[0].n !== 3) throw new Error(String(p.rows[0].n));
  }),
);
await expectOk('ไม่ล็อกอิน (anon) อ่านอะไรไม่ได้เลย', () =>
  as(null, async () => {
    try {
      const r = await q(`select count(*)::int n from public.profiles`);
      if (r.rows[0].n !== 0) throw new Error('anon เห็น ' + r.rows[0].n);
    } catch (e) {
      if (!/permission denied/.test(e.message)) throw e;
    }
  }),
);

// ─── profiles: คอลัมน์ต้องห้าม / กรอบ ───
await expectErr('ผู้ใช้ตั้ง is_pro เองไม่ได้', () => as(U(1), () => q(`update public.profiles set is_pro = true where id = $1`, [U(1)])), 'permission denied');
await expectErr('กรอบเงินต้อง Lv.20', () => as(U(1), () => q(`update public.profiles set frame = 'silver' where id = $1`, [U(1)])), 'frame_locked');
await expectErr('กรอบทองต้อง Pro', () => as(U(1), () => q(`update public.profiles set level = 60, frame = 'gold' where id = $1`, [U(1)])), 'frame_locked');
await expectOk('Lv.20 ใส่กรอบเงินได้', () => as(U(1), () => q(`update public.profiles set level = 20, frame = 'silver' where id = $1`, [U(1)])));
await expectOk('แก้โปรไฟล์คนอื่นไม่มีผล', () =>
  as(U(2), async () => {
    const r = await q(`update public.profiles set display_name = 'แฮก' where id = $1`, [U(1)]);
    if (r.affectedRows !== 0) throw new Error('แก้ได้ ' + r.affectedRows);
  }),
);
await expectOk('เลิก Pro → กรอบทองกลับเป็นปกติ', async () => {
  await q(`update public.profiles set is_pro = true where id = $1`, [U(9)]);
  await q(`update public.profiles set frame = 'gold' where id = $1`, [U(9)]);
  await q(`update public.profiles set is_pro = false where id = $1`, [U(9)]);
  const r = await q(`select frame from public.profiles where id = $1`, [U(9)]);
  if (r.rows[0].frame !== 'basic') throw new Error(r.rows[0].frame);
});

// ─── checkins ───
const today = (await q(`select public.bangkok_today()::text d`)).rows[0].d;
await expectOk('ตอบวันนี้ได้ + เปลี่ยนใจได้', () =>
  as(U(2), async () => {
    await q(`insert into public.checkins (category, local_date, status) values ('run', $1, 'done')`, [today]);
    await q(`update public.checkins set status = 'tui' where user_id = $1 and local_date = $2`, [U(2), today]);
  }),
);
await expectErr('ตอบวันอื่นไม่ได้', () =>
  as(U(2), () => q(`insert into public.checkins (category, local_date, status) values ('run', $1::date - 1, 'done')`, [today])), 'checkin_locked');
await expectErr('ตอบซ้ำหมวดเดิมวันเดิมไม่ได้ (ต้อง update)', () =>
  as(U(2), () => q(`insert into public.checkins (category, local_date, status) values ('run', $1, 'done')`, [today])), 'unique');
await expectErr('ตั้ง freeze_used เองไม่ได้', () =>
  as(U(2), () => q(`update public.checkins set freeze_used = true where user_id = $1`, [U(2)])), 'permission denied');
await expectOk('ข้อมูลเมื่อวาน (server ใส่) แก้จากแอปไม่ได้', async () => {
  await q(`insert into public.checkins (user_id, category, local_date, status) values ($1, 'run', $2::date - 1, 'done')`, [U(2), today]);
  await as(U(2), async () => {
    try {
      await q(`update public.checkins set status = 'tui' where user_id = $1 and local_date = $2::date - 1`, [U(2), today]);
      throw new Error('แก้ได้');
    } catch (e) {
      if (!e.message.includes('checkin_locked')) throw e;
    }
  });
});
await expectOk('เพื่อนร่วมแก๊งหมวดวิ่งเห็นการตอบหมวดวิ่ง · คนนอกไม่เห็น', async () => {
  const mate = await as(U(1), () => q(`select count(*)::int n from public.checkins where user_id = $1`, [U(2)]));
  const outsider = await as(U(5), () => q(`select count(*)::int n from public.checkins where user_id = $1`, [U(2)]));
  if (mate.rows[0].n !== 2 || outsider.rows[0].n !== 0) throw new Error(`mate ${mate.rows[0].n} outsider ${outsider.rows[0].n}`);
});

// ─── posts / reactions / block / hide ───
let postId;
await expectOk('แชร์การ์ดเข้าแก๊ง', () =>
  as(U(2), async () => {
    const c = await q(`insert into public.cards (day_number, text) values (3, 'วิ่งหนีหมา') returning id`);
    const p = await q(`insert into public.posts (gang_id, author_id, kind, card_id, body) values ($1, $2, 'card', $3, 'วิ่งหนีหมา') returning id`, [gangId, U(2), c.rows[0].id]);
    postId = p.rows[0].id;
  }),
);
await expectErr('ผู้ใช้โพสต์แทนบอทไม่ได้', () =>
  as(U(2), () => q(`insert into public.posts (gang_id, author_id, kind, body) values ($1, null, 'roast', 'x')`, [gangId])));
await expectErr('คนนอกแก๊งโพสต์ไม่ได้', () =>
  as(U(5), () => q(`insert into public.posts (gang_id, author_id, kind) values ($1, $2, 'card')`, [gangId, U(5)])));
await expectOk('สมาชิกกดรีแอ็กชันได้', () => as(U(1), () => q(`insert into public.reactions (post_id, kind) values ($1, 'skull')`, [postId])));
await expectErr('รีแอ็กชันแบบอื่นไม่ได้', () => as(U(1), () => q(`insert into public.reactions (post_id, kind) values ($1, 'heart')`, [postId])));
await expectErr('คนนอกแก๊งรีแอ็กชันไม่ได้', () => as(U(5), () => q(`insert into public.reactions (post_id, kind) values ($1, 'fire')`, [postId])));
await expectOk('บล็อก → ไม่เห็นโพสต์และโปรไฟล์กัน (ทั้งสองทาง)', async () => {
  await as(U(3), () => q(`insert into public.blocks (blocked_user_id) values ($1)`, [U(2)]));
  const posts = await as(U(3), () => q(`select count(*)::int n from public.posts`));
  const prof = await as(U(2), () => q(`select count(*)::int n from public.profiles where id = $1`, [U(3)]));
  if (posts.rows[0].n !== 0 || prof.rows[0].n !== 0) throw new Error(`posts ${posts.rows[0].n} profile ${prof.rows[0].n}`);
});
await expectOk('ซ่อนโพสต์ → ไม่เห็นเฉพาะตัวเอง', async () => {
  await as(U(1), () => q(`insert into public.hidden_posts (post_id) values ($1)`, [postId]));
  const me = await as(U(1), () => q(`select count(*)::int n from public.posts`));
  const owner = await as(U(2), () => q(`select count(*)::int n from public.posts`));
  if (me.rows[0].n !== 0 || owner.rows[0].n !== 1) throw new Error(`me ${me.rows[0].n} owner ${owner.rows[0].n}`);
});
await expectOk('รายงานโพสต์ได้', () => as(U(1), () => q(`insert into public.reports (target_post_id, reason) values ($1, 'ไม่เหมาะสม')`, [postId])));
await expectErr('ผู้ใช้เขียน xp_events/badges เองไม่ได้', () =>
  as(U(1), () => q(`insert into public.badges (user_id, badge_key) values ($1, 'days100')`, [U(1)])), 'permission denied');

console.log(fails === 0 ? '\nALL PASSED' : `\n${fails} FAILED`);
process.exit(fails === 0 ? 0 : 1);
