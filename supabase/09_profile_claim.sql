-- Profile claim: lets a signed-in user complete their own profile once.
-- Run this in Supabase SQL Editor after 08_er_seed.sql.
-- Codes: 001 admin | 030 coord | 040 section office (coord role + Add routine)
--        080 teacher | 100 student

create or replace function claim_profile(p_name text, p_section text default null, p_code text default '100')
returns void language plpgsql security definer set search_path=public as $$
declare v_role text; v_name text; v_section text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  v_name := nullif(btrim(coalesce(p_name,'')),'');
  if v_name is null then raise exception 'Name is required'; end if;
  v_section := nullif(btrim(coalesce(p_section,'')),'');

  case btrim(coalesce(p_code,''))
    when '001' then v_role := 'admin';
    when '030' then v_role := 'coord';
    when '040' then v_role := 'coord'; -- Section Office uses coord role + Add routine
    when '080' then v_role := 'teacher';
    when '100' then v_role := 'student';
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