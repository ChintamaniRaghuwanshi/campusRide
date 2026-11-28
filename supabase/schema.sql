create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text,
  avatar_url text,
  academic_year text check (academic_year in ('1st','2nd','3rd','4th')),
  branch text check (branch in ('CSE','ECE','EEE','Mech','Civil','ISE','AI/ML','Other')),
  gender text check (gender in ('Male','Female','Other','Prefer not to say')),
  phone text,
  profile_completed boolean not null default false,
  reliability_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.otp_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  locked boolean not null default false,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists otp_codes_email_created_idx on public.otp_codes(email, created_at desc);

create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.users(id) on delete cascade,
  direction text not null check (direction in ('campus_to_hub','hub_to_campus')),
  hub text not null,
  landmark text,
  departure_at timestamptz not null,
  flexible boolean not null default false,
  ride_mode text not null check (ride_mode in ('auto_cab','offer_seat','walking')),
  capacity integer not null check (capacity between 1 and 6),
  filled_seats integer not null default 0 check (filled_seats >= 0),
  gender_preference text not null check (gender_preference in ('open','same_gender')),
  status text not null default 'open' check (status in ('open','full','in_progress','completed','expired','cancelled')),
  cancelled_at timestamptz,
  completed_at timestamptz,
  started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rides_feed_idx on public.rides(status, departure_at, hub);
create index if not exists rides_creator_idx on public.rides(creator_id);

create table if not exists public.ride_requests (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.rides(id) on delete cascade,
  requester_id uuid not null references public.users(id) on delete cascade,
  note text check (char_length(note) <= 200),
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(ride_id, requester_id)
);
create index if not exists ride_requests_ride_idx on public.ride_requests(ride_id, status);
create index if not exists ride_requests_user_idx on public.ride_requests(requester_id, status);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  ride_id uuid references public.rides(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, is_read, created_at desc);

create table if not exists public.reliability_votes (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.rides(id) on delete cascade,
  voter_id uuid not null references public.users(id) on delete cascade,
  voted_user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(ride_id, voter_id, voted_user_id),
  check (voter_id <> voted_user_id)
);

alter table public.users enable row level security;
alter table public.otp_codes enable row level security;
alter table public.rides enable row level security;
alter table public.ride_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.reliability_votes enable row level security;

-- Supabase service-role access is used only from Netlify Functions.
-- These grants allow that server role to use tables while RLS remains enabled.
grant usage on schema public to service_role;
grant all privileges on table public.users, public.otp_codes, public.rides, public.ride_requests, public.notifications, public.reliability_votes to service_role;

create or replace function public.accept_ride_request(p_request_id uuid, p_creator_id uuid)
returns table(request_id uuid, ride_id uuid, accepted boolean)
language plpgsql security definer set search_path = public as $$
declare v_ride public.rides%rowtype; v_request public.ride_requests%rowtype;
begin
  select * into v_request from public.ride_requests where id=p_request_id for update;
  if not found or v_request.status <> 'pending' then return query select p_request_id,null,false; return; end if;
  select * into v_ride from public.rides where id=v_request.ride_id for update;
  if v_ride.creator_id <> p_creator_id or v_ride.status not in ('open','full') or v_ride.departure_at <= now() or v_ride.filled_seats >= v_ride.capacity then
    return query select p_request_id,v_ride.id,false; return;
  end if;
  update public.ride_requests set status='accepted', updated_at=now() where id=p_request_id;
  update public.rides set filled_seats=filled_seats+1,
    status=case when filled_seats+1 >= capacity then 'full' else 'open' end,
    updated_at=now() where id=v_ride.id;
  insert into public.notifications(user_id,type,title,body,ride_id)
    values(v_request.requester_id,'request_accepted','Request accepted','You can now view the ride contact details.',v_ride.id);
  return query select p_request_id,v_ride.id,true;
end $$;

create or replace function public.cancel_ride_request(p_request_id uuid, p_user_id uuid)
returns table(request_id uuid, ride_id uuid, cancelled boolean)
language plpgsql security definer set search_path = public as $$
declare v_request public.ride_requests%rowtype; v_ride public.rides%rowtype;
begin
  select * into v_request from public.ride_requests where id=p_request_id for update;
  if not found or v_request.requester_id<>p_user_id or v_request.status='cancelled' then
    return query select p_request_id,null,false; return;
  end if;
  select * into v_ride from public.rides where id=v_request.ride_id for update;
  if v_request.status='accepted' and v_ride.status not in ('completed','cancelled','expired') then
    update public.rides set filled_seats=greatest(filled_seats-1,0),
      status=case when status='full' and filled_seats-1 < capacity then 'open' else status end,
      updated_at=now() where id=v_ride.id;
  end if;
  update public.ride_requests set status='cancelled',updated_at=now() where id=p_request_id;
  return query select p_request_id,v_ride.id,true;
end $$;

insert into storage.buckets(id,name,public)
values ('avatars','avatars',true)
on conflict (id) do nothing;
