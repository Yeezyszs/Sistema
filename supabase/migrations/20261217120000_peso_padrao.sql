-- FOR-POP 5 1.9 — Planilha de monitoramento do peso padrão (balanças dos
-- ensaques, 1x por semana). Só inclusão: correção é um novo registro.
create table if not exists qualidade.peso_padrao_verificacoes (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null default core.current_org() references core.organizacoes(id),
  instrumento_id  uuid not null references qualidade.instrumentos(id),
  data            date not null,
  hora            time not null,
  peso_padrao     numeric not null default 5,
  peso_verificado numeric not null,
  responsavel     text not null,
  observacao      text,
  created_at      timestamptz not null default now(),
  created_by      uuid
);
create index if not exists peso_padrao_data on qualidade.peso_padrao_verificacoes (org_id, data desc);
alter table qualidade.peso_padrao_verificacoes enable row level security;
create policy ler on qualidade.peso_padrao_verificacoes for select to authenticated using (org_id = core.current_org());
create policy inserir on qualidade.peso_padrao_verificacoes for insert to authenticated
  with check (org_id = core.current_org() and core.tem_perfil(array['qualidade','gestao','encarregado','operador','manutencao']));
grant select, insert on qualidade.peso_padrao_verificacoes to authenticated;
create trigger trg_set_created_by before insert on qualidade.peso_padrao_verificacoes for each row execute function core.set_created_by();
create trigger trg_zz_auditoria after insert or update or delete on qualidade.peso_padrao_verificacoes for each row execute function core.registrar_auditoria();
