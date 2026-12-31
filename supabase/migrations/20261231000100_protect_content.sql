-- Deploy the server-only Supabase key before revoking the legacy anon grants.
do $$
declare
    relation text;
begin
    foreach relation in array array[
        'course_grading', 'course_resources', 'course_reviews', 'donations',
        'higherstudies_resources', 'placement_ctcs', 'placement_resources',
        'ps1_responses', 'ps1_reviews', 'ps2_responses', 'ps2_reviews',
        'si_companies', 'confessions', 'confession_replies', 'contributions'
    ] loop
        -- Some installations predate contributions.
        if to_regclass('public.' || relation) is not null then
            execute format('alter table public.%I enable row level security', relation);
            execute format('revoke all on table public.%I from public, anon, authenticated', relation);
            execute format('grant select, insert, update, delete on table public.%I to service_role', relation);
        end if;
    end loop;
end $$;

-- One row per pseudonymous account and scope, independent of function instances.
create table if not exists public.read_limits (
    account_key text primary key,
    minute_start bigint not null,
    minute_count integer not null,
    hour_start bigint not null,
    hour_count integer not null
);
alter table public.read_limits enable row level security;
revoke all on public.read_limits from public, anon, authenticated;
grant select, insert, update on public.read_limits to service_role;

create or replace function public.consume_read(actor text, per_minute integer, per_hour integer)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
    seconds bigint := floor(extract(epoch from clock_timestamp()));
    counts public.read_limits;
begin
    insert into public.read_limits as r values (actor, seconds / 60, 1, seconds / 3600, 1)
    on conflict (account_key) do update set
        minute_start = excluded.minute_start,
        minute_count = case when r.minute_start = excluded.minute_start then r.minute_count + 1 else 1 end,
        hour_start = excluded.hour_start,
        hour_count = case when r.hour_start = excluded.hour_start then r.hour_count + 1 else 1 end
    returning * into counts;
    if counts.hour_count > per_hour then return 3600 - seconds % 3600; end if;
    if counts.minute_count > per_minute then return 60 - seconds % 60; end if;
    return 0;
end $$;
revoke all on function public.consume_read(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_read(text, integer, integer) to service_role;
