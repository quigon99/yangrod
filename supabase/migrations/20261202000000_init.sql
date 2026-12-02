-- ยังรอด — ฐานข้อมูลเริ่มต้น (M3-1)
-- ตาม Data model ใน CLAUDE.md + docs/V2-DECISIONS.md ข้อ 6
--
-- หลักการ:
-- - เปิด RLS ทุกตาราง: เห็นเฉพาะข้อมูลตัวเอง + สมาชิกแก๊งเดียวกัน และไม่เห็นของคนที่บล็อก (ทั้งสองทาง)
-- - แอปใช้ publishable key → ทำงานในสิทธิ์ `authenticated` เสมอ (ห้ามใช้ secret key ในแอป)
-- - งานที่ผู้ใช้ห้ามทำเอง (โพสต์บอท, xp_events, badge, is_pro, ใช้บัตรตุยฟรี) ทำผ่าน Edge Function / webhook เท่านั้น
-- - จำกัดสมาชิกแก๊ง 10 / 50 (หัวหน้า Pro) ตรวจที่ฐานข้อมูลด้วย trigger
-- - checkins แก้ได้เฉพาะ "วันนี้" ตามเวลาไทย (Asia/Bangkok)

-- ════════════════════════════════════════════════════════════════
-- ฟังก์ชันพื้นฐาน
-- ════════════════════════════════════════════════════════════════

-- วันนี้ตามเวลาไทย
create or replace function public.bangkok_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Bangkok')::date;
$$;

-- อัปเดต updated_at อัตโนมัติ
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- โค้ดชวน 6 ตัว (ไม่มีตัวที่สับสนง่าย: 0 O 1 I L)
create or replace function public.gen_invite_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', (floor(random() * 31) + 1)::int, 1), '')
  from generate_series(1, 6);
$$;

-- ════════════════════════════════════════════════════════════════
-- ตาราง
-- ════════════════════════════════════════════════════════════════

-- โปรไฟล์ (1 แถวต่อผู้ใช้ — สร้างอัตโนมัติเมื่อสมัคร ดู handle_new_user)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  avatar_url text,
  avatar_source text check (avatar_source in ('apple', 'google', 'line', 'facebook', 'upload')),
  level integer not null default 1 check (level >= 1),
  xp integer not null default 0 check (xp >= 0),
  xp_week integer not null default 0 check (xp_week >= 0),
  remind_time time not null default '08:00',
  allow_roast boolean not null default true,
  consent_at timestamptz, -- เวลาที่กดยินยอม PDPA (null = ยังไม่ยินยอม → เข้าแอปไม่ได้)
  frame text not null default 'basic' check (frame in ('basic', 'silver', 'fire', 'gold')),
  is_pro boolean not null default false, -- อัปเดตจาก RevenueCat webhook (M6) เท่านั้น
  freeze_week date, -- วันจันทร์ของสัปดาห์ที่ใช้บัตรตุยฟรีไปแล้ว
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- แก๊ง (v1 ส่วนตัวเท่านั้น)
create table public.gangs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  category text not null check (char_length(category) between 1 and 40), -- alive | run | wake | หมวด Pro (M6)
  roast_level smallint not null default 0 check (roast_level between 0 and 2), -- 0 สุภาพ · 1 ฮา · 2 แรง
  missing_days smallint not null default 2 check (missing_days between 1 and 7),
  invite_code text not null unique default public.gen_invite_code(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  visibility text not null default 'private' check (visibility in ('private')),
  max_members smallint not null default 10, -- ตั้งโดย trigger: 50 ถ้าหัวหน้าเป็น Pro ไม่งั้น 10
  created_at timestamptz not null default now(),
  -- หมวด "ยังรอด" ใช้มุกระดับสุภาพเสมอ
  constraint alive_is_polite check (category <> 'alive' or roast_level = 0)
);

create table public.gang_members (
  gang_id uuid not null references public.gangs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (gang_id, user_id)
);
create index gang_members_user_idx on public.gang_members (user_id);

-- การตอบรายหมวดรายวัน (ต่อหมวด ไม่ใช่ต่อแก๊ง — สถานะในแก๊ง = join gang_members + gangs.category)
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  local_date date not null, -- วันที่ตามเวลาไทย
  status text not null check (status in ('done', 'tui')),
  freeze_used boolean not null default false, -- ตั้งโดย server เท่านั้น
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category, local_date)
);
create index checkins_category_date_idx on public.checkins (category, local_date);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day_number integer not null check (day_number >= 0),
  text text not null check (char_length(text) <= 60),
  theme text not null default 'lime',
  image_url text,
  created_at timestamptz not null default now()
);
create index cards_user_idx on public.cards (user_id, created_at desc);

-- ฟีดแก๊ง: author_id null = "ยังรอดบอท"
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  gang_id uuid not null references public.gangs (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('done', 'card', 'tui', 'levelup', 'missing', 'roast')),
  card_id uuid references public.cards (id) on delete set null,
  body text not null default '' check (char_length(body) <= 500),
  created_at timestamptz not null default now()
);
create index posts_gang_idx on public.posts (gang_id, created_at desc);

create table public.reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('fire', 'skull', 'laugh')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, kind)
);

create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  amount integer not null,
  ref_id uuid,
  created_at timestamptz not null default now()
);
create index xp_events_user_idx on public.xp_events (user_id, created_at desc);

create table public.badges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_key text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_key)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_user_id uuid references public.profiles (id) on delete set null,
  target_post_id uuid references public.posts (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now(),
  constraint report_has_target check (target_user_id is not null or target_post_id is not null)
);

create table public.hidden_posts (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table public.blocks (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_user_id),
  constraint no_self_block check (user_id <> blocked_user_id)
);

-- ════════════════════════════════════════════════════════════════
-- ฟังก์ชันช่วย RLS (security definer = อ่านตารางได้โดยไม่ติด RLS ซ้อนกันเอง)
-- ════════════════════════════════════════════════════════════════

-- ฉันเป็นสมาชิกแก๊งนี้ไหม
create or replace function public.is_gang_member(p_gang_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.gang_members m
    where m.gang_id = p_gang_id and m.user_id = (select auth.uid())
  );
$$;

-- ฉันกับคนนี้บล็อกกันไหม (ทางใดทางหนึ่ง)
create or replace function public.is_blocked_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks b
    where (b.user_id = (select auth.uid()) and b.blocked_user_id = p_user_id)
       or (b.user_id = p_user_id and b.blocked_user_id = (select auth.uid()))
  );
$$;

-- ฉันกับคนนี้อยู่แก๊งเดียวกัน (และไม่ได้บล็อกกัน) ไหม · p_category = จำกัดเฉพาะแก๊งหมวดนั้น (null = ทุกหมวด)
create or replace function public.shares_gang_with(p_user_id uuid, p_category text default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not public.is_blocked_with(p_user_id) and exists (
    select 1
    from public.gang_members mine
    join public.gang_members theirs on theirs.gang_id = mine.gang_id
    join public.gangs g on g.id = mine.gang_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = p_user_id
      and (p_category is null or g.category = p_category)
  );
$$;

-- ════════════════════════════════════════════════════════════════
-- Trigger
-- ════════════════════════════════════════════════════════════════

-- สมัครใหม่ → สร้างแถว profiles (ดึงชื่อ/รูปจาก Apple/Google ถ้ามี)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 40),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- กรอบโปรไฟล์: เงิน = Lv.20 ขึ้นไป · ไฟ = Lv.50 ขึ้นไป · ทอง = Pro เท่านั้น
create or replace function public.check_profile_frame()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.frame = 'silver' and new.level < 20 then
    raise exception 'frame_locked' using hint = 'กรอบเงินปลดล็อกที่ Lv.20';
  elsif new.frame = 'fire' and new.level < 50 then
    raise exception 'frame_locked' using hint = 'กรอบไฟปลดล็อกที่ Lv.50';
  elsif new.frame = 'gold' and not new.is_pro then
    raise exception 'frame_locked' using hint = 'กรอบทองสำหรับ Pro หัวหน้าแก๊ง';
  end if;
  return new;
end;
$$;

create trigger profiles_frame before insert or update of frame, level, is_pro on public.profiles
  for each row execute function public.check_profile_frame();

-- เลิกเป็น Pro → กรอบทองกลับเป็นปกติ (ไม่งั้น trigger ด้านบนจะปฏิเสธ webhook)
create or replace function public.reset_gold_frame()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not new.is_pro and new.frame = 'gold' then
    new.frame := 'basic';
  end if;
  return new;
end;
$$;

-- ชื่อขึ้นต้นด้วย "profiles_downgrade" เพื่อให้ทำงานก่อน profiles_frame (Postgres เรียง trigger ตามชื่อ)
create trigger profiles_downgrade_gold before update of is_pro on public.profiles
  for each row execute function public.reset_gold_frame();

-- สร้างแก๊ง: ฟรีสร้างได้ 2 แก๊ง · ตั้ง max_members ตามสถานะ Pro ของหัวหน้า
create or replace function public.before_gang_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_pro boolean;
  owned integer;
begin
  select p.is_pro into owner_pro from public.profiles p where p.id = new.owner_id;
  if not coalesce(owner_pro, false) then
    select count(*) into owned from public.gangs g where g.owner_id = new.owner_id;
    if owned >= 2 then
      raise exception 'gang_limit' using hint = 'สร้างแก๊งได้ 2 แก๊ง (Pro ไม่จำกัด)';
    end if;
  end if;
  new.visibility := 'private';
  new.max_members := case when coalesce(owner_pro, false) then 50 else 10 end;
  return new;
end;
$$;

create trigger gangs_before_insert before insert on public.gangs
  for each row execute function public.before_gang_insert();

-- สร้างแก๊งแล้ว → หัวหน้าเป็นสมาชิกคนแรกอัตโนมัติ
create or replace function public.after_gang_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.gang_members (gang_id, user_id, role) values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger gangs_after_insert after insert on public.gangs
  for each row execute function public.after_gang_insert();

-- หัวหน้าเปลี่ยนสถานะ Pro → ปรับเพดานสมาชิกของแก๊งที่เป็นหัวหน้า (สมาชิกที่เกินอยู่แล้วไม่ถูกเตะ แค่รับเพิ่มไม่ได้)
create or replace function public.sync_gang_max_members()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.gangs
     set max_members = case when new.is_pro then 50 else 10 end
   where owner_id = new.id;
  return new;
end;
$$;

create trigger profiles_pro_changed after update of is_pro on public.profiles
  for each row when (old.is_pro is distinct from new.is_pro)
  execute function public.sync_gang_max_members();

-- เพิ่มสมาชิก: แก๊งเต็มแล้ว → ปฏิเสธที่ฐานข้อมูล (ล็อกแถวแก๊งกันสองคนเข้าพร้อมกันจนเกิน)
create or replace function public.check_gang_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cap smallint;
  current_count integer;
begin
  select g.max_members into cap from public.gangs g where g.id = new.gang_id for update;
  select count(*) into current_count from public.gang_members m where m.gang_id = new.gang_id;
  if current_count >= cap then
    raise exception 'gang_full' using hint = 'แก๊งเต็มแล้ว';
  end if;
  return new;
end;
$$;

create trigger gang_members_capacity before insert on public.gang_members
  for each row execute function public.check_gang_capacity();

-- checkins: แก้ได้เฉพาะวันนี้ (เวลาไทย) และผู้ใช้ตั้ง freeze_used เองไม่ได้ (server เท่านั้น)
create or replace function public.check_checkin_today()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.role()) = 'authenticated' then
    if tg_op = 'DELETE' then
      if old.local_date <> public.bangkok_today() then
        raise exception 'checkin_locked' using hint = 'แก้ได้เฉพาะวันนี้';
      end if;
      return old;
    end if;
    if new.local_date <> public.bangkok_today()
       or (tg_op = 'UPDATE' and old.local_date <> public.bangkok_today()) then
      raise exception 'checkin_locked' using hint = 'แก้ได้เฉพาะวันนี้';
    end if;
    if tg_op = 'INSERT' then
      new.freeze_used := false;
    else
      new.freeze_used := old.freeze_used;
    end if;
  end if;
  return new;
end;
$$;

create trigger checkins_today before insert or update or delete on public.checkins
  for each row execute function public.check_checkin_today();

create trigger checkins_touch before update on public.checkins
  for each row execute function public.touch_updated_at();

-- ════════════════════════════════════════════════════════════════
-- เข้าแก๊งด้วยโค้ดชวน (คนนอกแก๊งอ่านตาราง gangs ไม่ได้ จึงทำผ่านฟังก์ชันนี้)
-- ════════════════════════════════════════════════════════════════

create or replace function public.join_gang_by_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'not_signed_in';
  end if;
  select g.id into target from public.gangs g where g.invite_code = upper(trim(p_code));
  if target is null then
    raise exception 'invalid_code' using hint = 'ไม่พบโค้ดชวนนี้';
  end if;
  if exists (select 1 from public.gang_members m where m.gang_id = target and m.user_id = (select auth.uid())) then
    return target; -- เป็นสมาชิกอยู่แล้ว
  end if;
  insert into public.gang_members (gang_id, user_id) values (target, (select auth.uid())); -- เต็ม = gang_full
  return target;
end;
$$;

-- ════════════════════════════════════════════════════════════════
-- สิทธิ์ (ผู้ใช้ไม่ล็อกอิน = ไม่ได้อะไรเลย · คอลัมน์ที่ห้ามแก้เอง = ไม่ให้สิทธิ์ update)
-- ════════════════════════════════════════════════════════════════

revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon, public;
grant execute on function public.is_gang_member(uuid) to authenticated;
grant execute on function public.is_blocked_with(uuid) to authenticated;
grant execute on function public.shares_gang_with(uuid, text) to authenticated;
grant execute on function public.join_gang_by_code(text) to authenticated;
grant execute on function public.bangkok_today() to authenticated;
grant execute on function public.gen_invite_code() to authenticated; -- ใช้เป็นค่าเริ่มต้นของ gangs.invite_code (ทำงานในสิทธิ์ผู้ใช้)

-- profiles: แก้ได้เฉพาะคอลัมน์ทั่วไป · is_pro / freeze_week = server เท่านั้น
-- (level / xp / xp_week ยังให้แอปเขียนจนถึง M5-1 ที่ย้ายการคำนวณ XP ไป server)
revoke insert, update, delete on public.profiles from authenticated;
grant update (display_name, avatar_url, avatar_source, level, xp, xp_week, remind_time, allow_roast, consent_at, frame)
  on public.profiles to authenticated;

-- gangs: หัวหน้าแก้ได้เฉพาะชื่อ / ระดับมุก / จำนวนวันหาย
revoke update on public.gangs from authenticated;
grant update (name, roast_level, missing_days) on public.gangs to authenticated;

-- gang_members: เข้าแก๊งผ่าน join_gang_by_code / ตอนสร้างแก๊งเท่านั้น
revoke insert, update on public.gang_members from authenticated;

-- checkins: freeze_used ตั้งโดย server
revoke update on public.checkins from authenticated;
grant update (status) on public.checkins to authenticated;

-- ของที่ server เขียนเท่านั้น
revoke insert, update, delete on public.xp_events, public.badges from authenticated;
revoke update on public.posts, public.reactions, public.reports, public.hidden_posts, public.blocks, public.cards
  from authenticated;

-- ════════════════════════════════════════════════════════════════
-- RLS
-- ════════════════════════════════════════════════════════════════

alter table public.profiles enable row level security;
alter table public.gangs enable row level security;
alter table public.gang_members enable row level security;
alter table public.checkins enable row level security;
alter table public.cards enable row level security;
alter table public.posts enable row level security;
alter table public.reactions enable row level security;
alter table public.xp_events enable row level security;
alter table public.badges enable row level security;
alter table public.reports enable row level security;
alter table public.hidden_posts enable row level security;
alter table public.blocks enable row level security;

-- profiles: ตัวเอง + คนในแก๊งเดียวกัน (ไม่นับคนที่บล็อกกัน)
create policy "profiles: read self and gang mates" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.shares_gang_with(id));
create policy "profiles: update self" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- gangs: เห็นเฉพาะแก๊งที่เป็นสมาชิก · สร้างได้ในชื่อตัวเอง · หัวหน้าแก้/ลบได้
-- (owner_id ด้วย: ตอน insert ... returning หัวหน้ายังไม่ถูกเพิ่มเป็นสมาชิก ณ จุดตรวจสิทธิ์อ่าน)
create policy "gangs: read my gangs" on public.gangs
  for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_gang_member(id));
create policy "gangs: create as owner" on public.gangs
  for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "gangs: owner updates" on public.gangs
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "gangs: owner deletes" on public.gangs
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- gang_members: เห็นสมาชิกแก๊งตัวเอง · ออกจากแก๊งเองได้ · หัวหน้าเอาคนออกได้
create policy "members: read my gangs" on public.gang_members
  for select to authenticated
  using (public.is_gang_member(gang_id));
create policy "members: leave or owner removes" on public.gang_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.gangs g where g.id = gang_members.gang_id and g.owner_id = (select auth.uid()))
  );

-- checkins: ของตัวเองทั้งหมด · ของเพื่อนเฉพาะหมวดที่อยู่แก๊งหมวดนั้นด้วยกัน · เขียนได้เฉพาะของตัวเอง (วันนี้ — ตรวจใน trigger)
create policy "checkins: read own and gang mates" on public.checkins
  for select to authenticated
  using (user_id = (select auth.uid()) or public.shares_gang_with(user_id, category));
create policy "checkins: insert own" on public.checkins
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "checkins: update own" on public.checkins
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "checkins: delete own" on public.checkins
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- cards: ของตัวเอง + การ์ดของเพื่อนร่วมแก๊ง (โชว์ในฟีด)
create policy "cards: read own and gang mates" on public.cards
  for select to authenticated
  using (user_id = (select auth.uid()) or public.shares_gang_with(user_id));
create policy "cards: insert own" on public.cards
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "cards: delete own" on public.cards
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- posts: สมาชิกแก๊งเห็น (ยกเว้นของคนที่บล็อกกัน และโพสต์ที่ซ่อนไว้) · ผู้ใช้โพสต์ได้แค่ "แชร์การ์ด" ของตัวเอง
create policy "posts: members read" on public.posts
  for select to authenticated
  using (
    public.is_gang_member(gang_id)
    and (author_id is null or not public.is_blocked_with(author_id))
    and not exists (
      select 1 from public.hidden_posts h where h.post_id = posts.id and h.user_id = (select auth.uid())
    )
  );
create policy "posts: share own card" on public.posts
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and kind = 'card'
    and public.is_gang_member(gang_id)
    and (card_id is null or exists (select 1 from public.cards c where c.id = posts.card_id and c.user_id = (select auth.uid())))
  );
create policy "posts: delete own" on public.posts
  for delete to authenticated
  using (author_id = (select auth.uid()));

-- reactions: เห็น/กดได้เฉพาะโพสต์ที่เห็น · ลบได้เฉพาะของตัวเอง
create policy "reactions: read visible posts" on public.reactions
  for select to authenticated
  using (
    exists (select 1 from public.posts p where p.id = reactions.post_id)
    and not public.is_blocked_with(user_id)
  );
create policy "reactions: react on visible posts" on public.reactions
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.posts p where p.id = reactions.post_id)
  );
create policy "reactions: remove own" on public.reactions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- xp_events / badges: อ่านได้ (ของตัวเอง / badge ของเพื่อนร่วมแก๊ง) — เขียนโดย server เท่านั้น
create policy "xp_events: read own" on public.xp_events
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "badges: read own and gang mates" on public.badges
  for select to authenticated
  using (user_id = (select auth.uid()) or public.shares_gang_with(user_id));

-- reports: ส่งได้ · อ่านได้เฉพาะที่ตัวเองส่ง
create policy "reports: create own" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()));
create policy "reports: read own" on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()));

-- hidden_posts / blocks: ของตัวเองเท่านั้น
create policy "hidden_posts: own" on public.hidden_posts
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "blocks: own" on public.blocks
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
