create table public.sparky_mcp_access_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check (expires_at > created_at)
);

create index sparky_mcp_access_tokens_owner_idx
  on public.sparky_mcp_access_tokens (user_id, created_at desc);

alter table public.sparky_mcp_access_tokens enable row level security;
revoke all on public.sparky_mcp_access_tokens from public, anon, authenticated;
grant select, insert, update on public.sparky_mcp_access_tokens to service_role;

create table public.sparky_mcp_task_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  notes text check (char_length(notes) <= 2000),
  due_date date,
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  task_id uuid references public.todo_items(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (user_id, request_id)
);

create index sparky_mcp_pending_tasks_idx
  on public.sparky_mcp_task_requests (user_id, created_at desc) where status = 'pending';

alter table public.sparky_mcp_task_requests enable row level security;
revoke all on public.sparky_mcp_task_requests from public, anon, authenticated;
grant select, insert, update on public.sparky_mcp_task_requests to service_role;

create function public.resolve_sparky_mcp_task(p_user_id uuid, p_id uuid, p_decision text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  proposal public.sparky_mcp_task_requests%rowtype;
begin
  if p_decision is null or p_decision not in ('approved', 'denied') then
    raise exception 'Invalid decision' using errcode = '22023';
  end if;

  select * into proposal
  from public.sparky_mcp_task_requests
  where user_id = p_user_id and id = p_id
  for update;

  if not found then return null; end if;
  if proposal.status = 'pending' then
    if p_decision = 'approved' then
      insert into public.todo_items (user_id, title, notes, due_date, status)
      values (p_user_id, proposal.title, proposal.notes, proposal.due_date, 'open')
      returning id into proposal.task_id;
    end if;
    update public.sparky_mcp_task_requests
    set status = p_decision, task_id = proposal.task_id, resolved_at = now()
    where id = proposal.id
    returning * into proposal;
  end if;

  return jsonb_build_object('id', proposal.id, 'status', proposal.status, 'task_id', proposal.task_id);
end;
$$;

revoke all on function public.resolve_sparky_mcp_task(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.resolve_sparky_mcp_task(uuid, uuid, text) to service_role;
