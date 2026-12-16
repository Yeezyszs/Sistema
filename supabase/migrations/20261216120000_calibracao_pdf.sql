-- PDF do certificado de calibração. O certificado continua sem edição: só as
-- colunas do anexo podem ser alteradas (e só por Qualidade/Gestão/Manutenção).
alter table qualidade.calibracoes
  add column if not exists arquivo_path text,
  add column if not exists arquivo_nome text;

grant update (arquivo_path, arquivo_nome) on qualidade.calibracoes to authenticated;
drop policy if exists anexo_update on qualidade.calibracoes;
create policy anexo_update on qualidade.calibracoes for update to authenticated
  using (org_id = core.current_org() and core.tem_perfil(array['qualidade','gestao','manutencao','administrador']))
  with check (org_id = core.current_org());

insert into storage.buckets (id, name, public) values ('calibracao', 'calibracao', false)
  on conflict (id) do nothing;
drop policy if exists calibracao_ler on storage.objects;
create policy calibracao_ler on storage.objects for select to authenticated
  using (bucket_id = 'calibracao');
drop policy if exists calibracao_enviar on storage.objects;
create policy calibracao_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'calibracao' and core.tem_perfil(array['qualidade','gestao','manutencao','administrador']));
drop policy if exists calibracao_apagar on storage.objects;
create policy calibracao_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'calibracao' and core.tem_perfil(array['qualidade','gestao','manutencao','administrador']));
