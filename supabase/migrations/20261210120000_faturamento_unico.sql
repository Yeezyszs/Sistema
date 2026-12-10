-- Faturamento importado do Único (notas, devoluções e cadastro de clientes).
-- Base do CRM comercial: Resumo de faturamento e Relação de faturamento.
-- Códigos de cliente e produto são os do Único (não ligam em core.clientes).

create table if not exists producao.fat_clientes (
  org_id     uuid not null references core.organizacoes(id) default core.current_org(),
  codigo     integer not null,
  nome       text not null,
  cnpj       text,
  cidade     text,
  uf         text,
  segmento   text,
  paletizado boolean,
  primary key (org_id, codigo)
);

create table if not exists producao.fat_notas (
  id              bigint generated always as identity primary key,
  org_id          uuid not null references core.organizacoes(id) default core.current_org(),
  controle        text not null,
  numero          integer,
  data            date not null,
  cliente_codigo  integer not null,
  cliente_nome    text,
  produto_codigo  integer,
  produto_nome    text,
  quantidade      numeric,
  unidade         text,
  preco_unitario  numeric,
  valor_total     numeric not null default 0,
  kg              numeric not null default 0,
  com_nf          boolean not null default true,
  created_at      timestamptz not null default now(),
  unique (org_id, controle)
);
create index if not exists fat_notas_data on producao.fat_notas (org_id, data);
create index if not exists fat_notas_cli on producao.fat_notas (org_id, cliente_codigo, data);

create table if not exists producao.fat_devolucoes (
  id              bigint generated always as identity primary key,
  org_id          uuid not null references core.organizacoes(id) default core.current_org(),
  controle        text not null,
  data            date not null,
  cliente_codigo  integer not null,
  valor           numeric not null,
  created_at      timestamptz not null default now(),
  unique (org_id, controle)
);

do $$ declare t text; begin
  foreach t in array array['fat_clientes','fat_notas','fat_devolucoes'] loop
    execute format('alter table producao.%I enable row level security', t);
    execute format('drop policy if exists leitura on producao.%I', t);
    execute format('create policy leitura on producao.%I for select to authenticated using (org_id = core.current_org() and core.tem_perfil(array[''comercial'',''gestao'',''administrador'']))', t);
    execute format('drop policy if exists escrita on producao.%I', t);
    execute format('create policy escrita on producao.%I for all to authenticated using (org_id = core.current_org() and core.tem_perfil(array[''comercial'',''gestao'',''administrador''])) with check (org_id = core.current_org() and core.tem_perfil(array[''comercial'',''gestao'',''administrador'']))', t);
    execute format('grant select, insert, update, delete on producao.%I to authenticated', t);
  end loop;
end $$;

create table if not exists producao.fat_produtos (
  org_id uuid not null references core.organizacoes(id) default core.current_org(),
  codigo integer not null,
  nome   text not null,
  primary key (org_id, codigo)
);
alter table producao.fat_produtos enable row level security;
create policy leitura on producao.fat_produtos for select to authenticated using (org_id = core.current_org() and core.tem_perfil(array['comercial','gestao','administrador']));
create policy escrita on producao.fat_produtos for all to authenticated using (org_id = core.current_org() and core.tem_perfil(array['comercial','gestao','administrador'])) with check (org_id = core.current_org() and core.tem_perfil(array['comercial','gestao','administrador']));
grant select, insert, update, delete on producao.fat_produtos to authenticated;
-- Carga inicial (clientes, produtos, devoluções de 2026) feita a partir da
-- planilha RELAÇÃO DE FATURAMENTO; as notas entram pelo importador do Único.
