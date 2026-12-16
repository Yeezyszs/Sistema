-- Impressão digital (SHA-256) de cada anexo enviado, só inclusão: prova de
-- que o arquivo guardado é o original (fraude documental).
create table if not exists core.arquivos_registro (
  id            bigint generated always as identity primary key,
  org_id        uuid not null default core.current_org() references core.organizacoes(id),
  bucket        text not null,
  path          text not null,
  nome_original text,
  tamanho       bigint,
  sha256        text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  enviado_por   uuid default auth.uid(),
  enviado_em    timestamptz not null default now(),
  unique (bucket, path)
);
alter table core.arquivos_registro enable row level security;
create policy inserir on core.arquivos_registro for insert to authenticated
  with check (org_id = core.current_org() and enviado_por = auth.uid());
create policy ler on core.arquivos_registro for select to authenticated
  using (org_id = core.current_org());
revoke all on core.arquivos_registro from authenticated, anon;
grant select, insert on core.arquivos_registro to authenticated;

-- Histórico de acessos: o próprio sistema registra entrada e saída de cada
-- usuário (o log interno do Supabase Auth não fica disponível no plano atual).
-- Só inclusão; Gestão, Qualidade e Administrador consultam.
drop function if exists core.historico_acessos(int);
create table if not exists core.acessos (
  id         bigint generated always as identity primary key,
  org_id     uuid default core.current_org(),
  em         timestamptz not null default now(),
  usuario_id uuid not null default auth.uid(),
  email      text,
  evento     text not null check (evento in ('login','logout','senha_alterada','duas_etapas_ativada','duas_etapas_removida')),
  navegador  text
);
create index if not exists acessos_em on core.acessos (em desc);
alter table core.acessos enable row level security;
create policy inserir on core.acessos for insert to authenticated with check (usuario_id = auth.uid());
create policy ler on core.acessos for select to authenticated
  using (core.tem_perfil(array['gestao','qualidade','administrador']));
revoke all on core.acessos from authenticated, anon;
grant select, insert on core.acessos to authenticated;

-- Arquivos enviados antes da impressão digital existir: registrados depois,
-- marcados como tal (provam integridade a partir do registro, não do envio).
alter table core.arquivos_registro add column if not exists registrado_depois boolean not null default false;

create or replace function core.arquivos_armazenados()
returns table (bucket text, path text, criado_em timestamptz, tamanho bigint)
language sql stable security definer set search_path = '' as $$
  select o.bucket_id, o.name, o.created_at, (o.metadata->>'size')::bigint
    from storage.objects o
   where core.tem_perfil(array['gestao','qualidade','administrador'])
     and o.bucket_id in ('fornecedores','os-anexos','documentos-empresa','calibracao')
   order by o.created_at desc
$$;
revoke all on function core.arquivos_armazenados() from public, anon;
grant execute on function core.arquivos_armazenados() to authenticated;
