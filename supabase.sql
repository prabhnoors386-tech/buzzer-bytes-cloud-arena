-- ============================================================================
-- BUZZER & BYTES: CLOUD ARENA — Supabase Schema (Run ONCE in SQL Editor)
-- Split into 3 separate tables by write-owner so Admin cache & Player submits
-- NEVER overwrite each other!
-- ============================================================================

-- 1. ROOM STATE TABLE (Admin writes only; Players read)
create table if not exists public.arena_rooms (
  room_code text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. TEAMS TABLE (Players create pending request / toggle ready / pick R4 mode;
--    Admin approves, issues Team ID + PIN, grades scores & releases reports)
create table if not exists public.arena_teams (
  id uuid primary key default gen_random_uuid(),
  room_code text not null,
  status text not null default 'pending', -- pending | approved | rejected
  team_id text,
  pin text,
  team_name text not null,
  size int not null default 4,
  members jsonb not null default '[]'::jsonb,
  ready boolean not null default false,
  r4_mode text,
  r4_claims jsonb not null default '{}'::jsonb,
  r4_override text not null default 'auto',
  bonus int not null default 0,
  scores jsonb not null default '{"round1":null,"round2":null,"round3":null,"round4":null,"bonus":0}'::jsonb,
  report jsonb,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_arena_teams_room on public.arena_teams (room_code);
create unique index if not exists idx_arena_teams_room_tid on public.arena_teams (room_code, team_id) where team_id is not null;

-- 3. SUBMISSIONS TABLE (Players insert answers; Admin updates graded_result)
--    Unique constraint guarantees database-level duplicate submission protection!
create table if not exists public.arena_submissions (
  id uuid primary key default gen_random_uuid(),
  room_code text not null,
  team_id text not null,
  round_id text not null, -- round1 | round2 | round2_lock | round3 | round4
  sub_key text not null default 'main',
  member_name text,
  payload jsonb not null default '{}'::jsonb,
  graded_result jsonb,
  created_at timestamptz not null default now(),
  unique (room_code, team_id, round_id, sub_key)
);

create index if not exists idx_arena_subs_room on public.arena_submissions (room_code);
create index if not exists idx_arena_subs_room_team on public.arena_submissions (room_code, team_id);

-- 4. ATOMIC ROUND 4 ROLE CLAIM RPC (Zero race conditions when 4 phones tap at once!)
--    Case-insensitive member check + strictly 1 unique role per teammate.
create or replace function public.claim_r4_track(
  p_room_code text,
  p_team_id text,
  p_track_id text,
  p_member_name text
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_team public.arena_teams%rowtype;
  v_claims jsonb;
  v_norm text;
  v_existing_owner text;
  v_other_track text;
  v_mode text;
  v_claimed_count int;
  v_already_submitted boolean;
begin
  select * into v_team
  from public.arena_teams
  where room_code = p_room_code and team_id = p_team_id and status = 'approved'
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Team not found.');
  end if;

  select exists(
    select 1 from public.arena_submissions
    where room_code = p_room_code and team_id = p_team_id and round_id = 'round4' and sub_key = p_track_id
  ) into v_already_submitted;

  if v_already_submitted then
    return jsonb_build_object('ok', false, 'error', 'This role has already been submitted!');
  end if;

  v_claims := coalesce(v_team.r4_claims, '{}'::jsonb);
  v_norm := lower(trim(coalesce(p_member_name, '')));
  v_existing_owner := v_claims ->> p_track_id;

  if v_existing_owner is not null and lower(trim(v_existing_owner)) <> v_norm then
    return jsonb_build_object('ok', false, 'error', 'Already claimed by ' || v_existing_owner || '. Pick another role!');
  end if;

  select key into v_other_track
  from jsonb_each_text(v_claims)
  where key <> p_track_id and lower(trim(value)) = v_norm
  limit 1;

  if v_other_track is not null then
    return jsonb_build_object('ok', false, 'error', 'You already locked another role ("' || v_other_track || '"). Each teammate takes only 1 role!');
  end if;

  v_mode := coalesce(v_team.r4_mode, case when v_team.size = 4 then '4S' else '3B' end);
  select count(*) into v_claimed_count from jsonb_object_keys(v_claims);

  if v_mode = '3B' and v_existing_owner is null and v_claimed_count >= 3 then
    return jsonb_build_object('ok', false, 'error', 'Mode 3B allows picking 3 of the 4 tracks.');
  end if;

  if v_existing_owner is null then
    v_claims := jsonb_set(v_claims, array[p_track_id], to_jsonb(trim(p_member_name)), true);
    update public.arena_teams set r4_claims = v_claims, last_seen = now() where id = v_team.id;
  end if;

  return jsonb_build_object('ok', true, 'trackId', p_track_id, 'claims', v_claims);
end;
$$;

-- 5. OPEN EVENT POLICIES (For static browser frontend; disable or drop tables after event)
alter table public.arena_rooms enable row level security;
alter table public.arena_teams enable row level security;
alter table public.arena_submissions enable row level security;

drop policy if exists "arena_rooms_all" on public.arena_rooms;
create policy "arena_rooms_all" on public.arena_rooms for all to anon, authenticated using (true) with check (true);

drop policy if exists "arena_teams_all" on public.arena_teams;
create policy "arena_teams_all" on public.arena_teams for all to anon, authenticated using (true) with check (true);

drop policy if exists "arena_submissions_all" on public.arena_submissions;
create policy "arena_submissions_all" on public.arena_submissions for all to anon, authenticated using (true) with check (true);

grant execute on function public.claim_r4_track(text, text, text, text) to anon, authenticated;
