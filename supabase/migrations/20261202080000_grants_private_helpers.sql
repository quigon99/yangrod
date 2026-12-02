-- ยังรอด — สิทธิ์ตาราง + ย้ายฟังก์ชันช่วย RLS ไป schema private (M3-1 ต่อ)
--
-- ทำไม: โปรเจกต์ Supabase จริงไม่ให้สิทธิ์ select/insert/update/delete บนตารางใหม่อัตโนมัติ
-- จึงต้อง GRANT เองเท่าที่ใช้ (แถวไหนเห็น/แก้ได้ยังคุมด้วย RLS เหมือนเดิม)

-- ════════════════════════════════════════════════════════════════
-- 1) ถอนสิทธิ์ที่ไม่ใช้ (TRUNCATE ข้าม RLS ได้)
-- ════════════════════════════════════════════════════════════════

revoke truncate, references, trigger, maintain on all tables in schema public from anon, authenticated;

-- ════════════════════════════════════════════════════════════════
-- 2) authenticated (ผู้ใช้ที่ล็อกอิน)
--    update รายคอลัมน์ของ profiles / gangs / checkins ให้ไว้แล้วใน init
--    insert ให้เฉพาะคอลัมน์ที่ผู้ใช้กำหนดเองได้ (id, created_at, invite_code, max_members, freeze_used ใช้ค่าเริ่มต้น/trigger)
-- ════════════════════════════════════════════════════════════════

grant select on
  public.profiles, public.gangs, public.gang_members, public.checkins, public.cards, public.posts,
  public.reactions, public.xp_events, public.badges, public.reports, public.hidden_posts, public.blocks
  to authenticated;

grant insert (name, category, roast_level, missing_days, owner_id) on public.gangs to authenticated;
grant insert (user_id, category, local_date, status) on public.checkins to authenticated;
grant insert (user_id, day_number, text, theme, image_url) on public.cards to authenticated;
grant insert (gang_id, author_id, kind, card_id, body) on public.posts to authenticated;
grant insert (post_id, user_id, kind) on public.reactions to authenticated;
grant insert (reporter_id, target_user_id, target_post_id, reason) on public.reports to authenticated;
grant insert (user_id, post_id) on public.hidden_posts to authenticated;
grant insert (user_id, blocked_user_id) on public.blocks to authenticated;

grant delete on
  public.gangs, public.gang_members, public.checkins, public.cards, public.posts,
  public.reactions, public.hidden_posts, public.blocks
  to authenticated;

-- ════════════════════════════════════════════════════════════════
-- 3) service_role (Edge Function / webhook / cron เท่านั้น)
--    ลบบัญชี = ลบ auth.users แล้ว cascade เอง ไม่ต้องมีสิทธิ์ delete ทุกตาราง
-- ════════════════════════════════════════════════════════════════

grant select on
  public.profiles, public.gangs, public.gang_members, public.checkins, public.cards, public.posts,
  public.reactions, public.xp_events, public.badges, public.reports, public.hidden_posts, public.blocks
  to service_role;

grant update on public.profiles to service_role;                 -- is_pro (webhook), xp / level / xp_week, freeze_week
grant insert, update on public.checkins to service_role;         -- บัตรตุยฟรี (freeze_used)
grant insert, delete on public.posts to service_role;            -- โพสต์บอท · ลบโพสต์ที่ถูกรายงาน
grant insert on public.xp_events, public.badges to service_role; -- XP / badge
grant execute on function public.bangkok_today() to service_role;

-- ════════════════════════════════════════════════════════════════
-- 4) ฟังก์ชันช่วย RLS → schema private (ไม่อยู่ใน schema ที่ Data API เปิด จึงเรียกผ่าน /rpc ไม่ได้)
--    policy อ้างฟังก์ชันด้วย OID → ย้าย schema แล้ว policy ตามไปเอง (ตรวจซ้ำท้ายไฟล์)
--    สิทธิ์ execute ของ authenticated ติดไปด้วย · join_gang_by_code คงอยู่ใน public (แอปเรียกตรง)
-- ════════════════════════════════════════════════════════════════

create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated; -- policy ทำงานในสิทธิ์ผู้ใช้

alter function public.is_gang_member(uuid) set schema private;
alter function public.is_blocked_with(uuid) set schema private;
alter function public.shares_gang_with(uuid, text) set schema private;

-- เนื้อฟังก์ชันนี้เรียก is_blocked_with ด้วยชื่อ → ต้องแก้เป็น private (create or replace คงสิทธิ์เดิม)
create or replace function private.shares_gang_with(p_user_id uuid, p_category text default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not private.is_blocked_with(p_user_id) and exists (
    select 1
    from public.gang_members mine
    join public.gang_members theirs on theirs.gang_id = mine.gang_id
    join public.gangs g on g.id = mine.gang_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = p_user_id
      and (p_category is null or g.category = p_category)
  );
$$;

-- ไม่มี policy ไหนอ้างฟังก์ชันเดิมใน public ค้างอยู่ (ถ้ามี = ยกเลิกทั้งไฟล์)
do $$
begin
  if exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public'
      and concat(qual, ' ', with_check) ~ '(^|[^.a-z_])(public\.)?(is_gang_member|is_blocked_with|shares_gang_with)\('
  ) then
    raise exception 'policy ยังอ้างฟังก์ชันช่วย RLS นอก schema private';
  end if;
end;
$$;
