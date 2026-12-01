-- Profile claim: lets a signed-in user complete their own profile once.
-- Run this in Supabase SQL Editor after 08_er_seed.sql.
-- Access codes are stored as MD5 hashes inside the function below.
-- The plaintext codes are shared only with authorised users.

create or replace function claim_profile(p_name text, p_section text default null, p_code text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_role text; v_name text; v_section text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  v_name := nullif(btrim(coalesce(p_name,'')),'');
  if v_name is null then raise exception 'Name is required'; end if;
  v_section := nullif(btrim(coalesce(p_section,'')),'');

  -- Codes are stored as MD5 hashes so the public repo does not reveal them.
  case md5(btrim(coalesce(p_code,'')))
    when 'dc5c7986daef50c1e02ab09b442ee34f' then v_role := 'admin';
    when '9f9cee5b98b2e350d739b5ebea4576a6' then v_role := 'coord';
    when '21addf589817401ad295073cf611e4b9' then v_role := 'coord';
    when '31b7b72368bd13d8bfca653ccbae5693' then v_role := 'teacher';
    when 'f899139df5e1059396431415e770c6dd' then v_role := 'student';
    else raise exception 'Invalid access code';
  end case;

  if v_role = 'student' and v_section is null then
    raise exception 'Section is required for students';
  end if;

  insert into profiles(id, full_name, role, batch)
  values (auth.uid(), v_name, v_role, v_section)
  on conflict (id) do update set
    full_name = v_name,
    role = v_role,
    batch = coalesce(v_section, profiles.batch);
end $$;

grant execute on function claim_profile(text,text,text) to authenticated;