-- O.S.: só quem abriu (created_by) edita os dados da solicitação ou exclui.
-- O andamento (execução pela Manutenção, liberação pela Qualidade) continua
-- aberto a quem já podia fazê-lo. O.S. antigas, sem autor registrado, só
-- Gestão/Administrador editam ou excluem.
create or replace function manutencao.os_so_requisitante()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid;
  v_dono boolean;
begin
  select id into v_eu from core.usuarios where auth_user_id = auth.uid() limit 1;
  v_dono := case when old.created_by is null then core.tem_perfil(array['gestao','administrador'])
                 else old.created_by = v_eu end;
  if v_dono then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Só quem abriu a O.S. pode excluí-la.';
  end if;
  -- Fora do dono, só os campos de andamento podem mudar.
  if (to_jsonb(new) - array['status','realizado','exec','data_concl','liberado_em','liberado_por','liberacao_obs'])
     is distinct from (to_jsonb(old) - array['status','realizado','exec','data_concl','liberado_em','liberado_por','liberacao_obs']) then
    raise exception 'Só quem abriu a O.S. pode editar os dados da solicitação.';
  end if;
  return new;
end $$;

drop trigger if exists trg_os_so_requisitante on manutencao.ordens;
create trigger trg_os_so_requisitante before update or delete on manutencao.ordens
  for each row execute function manutencao.os_so_requisitante();
