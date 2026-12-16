-- Documentos da empresa: só Gestão, Administrador, Compras e Qualidade veem.
drop policy if exists leitura on core.documentos_empresa;
create policy leitura on core.documentos_empresa for select to authenticated
  using (org_id = core.current_org() and core.tem_perfil(array['gestao','administrador','compras','qualidade']));
drop policy if exists doc_empresa_read on storage.objects;
create policy doc_empresa_read on storage.objects for select to authenticated
  using (bucket_id = 'documentos-empresa' and core.tem_perfil(array['gestao','administrador','compras','qualidade']));
