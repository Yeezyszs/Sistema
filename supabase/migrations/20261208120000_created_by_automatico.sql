-- Preenche created_by com o usuário logado em toda inclusão (a tela não
-- mandava, e a O.S. ficava sem "criado por").
create or replace function core.set_created_by()
returns trigger language plpgsql security definer set search_path = core, public as $$
begin
  if new.created_by is null then
    select id into new.created_by from core.usuarios where auth_user_id = auth.uid() limit 1;
  end if;
  return new;
end $$;
revoke execute on function core.set_created_by() from public, anon, authenticated;

do $$
declare t record;
begin
  for t in
    select c.table_schema s, c.table_name n
      from information_schema.columns c
      join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
     where c.column_name = 'created_by' and c.data_type = 'uuid'
       and c.table_schema in ('core','producao','qualidade','manutencao')
  loop
    execute format('drop trigger if exists trg_set_created_by on %I.%I', t.s, t.n);
    execute format('create trigger trg_set_created_by before insert on %I.%I for each row execute function core.set_created_by()', t.s, t.n);
  end loop;
end $$;
