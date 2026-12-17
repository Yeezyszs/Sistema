import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Spinner } from '../components/ui';
import { useAuth } from '../lib/auth';
import type { Modulo } from '@sistema/domain';
import {
  IconLotes, IconRecebimento, IconLogout, IconLeaf, IconShield, IconClipboard, IconDoc,
  IconFlask, IconBox, IconCheck, IconClock, IconTruck, IconArrowLeft,
  IconGrid, IconFactory, IconWrench, IconUser, IconLock,
  IconSearch, IconChevronRight,
} from '../components/icons';

interface SubItem {
  to: string;
  icon: ReactNode;
  label: string;
  modulo: Modulo;
}

// ── Itens por grupo ────────────────────────────────────────────
const ITENS_PRODUCAO: SubItem[] = [
  { to: '/lotes', icon: <IconLotes width={16} height={16} />, label: 'Lotes', modulo: 'lotes' },
  { to: '/programacao', icon: <IconClipboard width={16} height={16} />, label: 'Programação', modulo: 'pcp' },
  { to: '/apontamento', icon: <IconCheck width={16} height={16} />, label: 'Apontamento', modulo: 'pcp' },
  { to: '/ordens', icon: <IconClipboard width={16} height={16} />, label: 'Ordens de produção', modulo: 'ordens' },
  { to: '/produtos', icon: <IconBox width={16} height={16} />, label: 'Produtos', modulo: 'produtos' },
];

const ITENS_ALMOX: SubItem[] = [
  { to: '/almoxarifado', icon: <IconBox width={16} height={16} />, label: 'Consumíveis', modulo: 'almoxarifado' },
  { to: '/embalagens', icon: <IconBox width={16} height={16} />, label: 'Embalagens', modulo: 'embalagens' },
  { to: '/pallets', icon: <IconBox width={16} height={16} />, label: 'Pallets', modulo: 'pallets' },
];

const ITENS_LOGISTICA: SubItem[] = [
  { to: '/estoque', icon: <IconBox width={16} height={16} />, label: 'Estoque', modulo: 'estoque' },
  { to: '/expedicao', icon: <IconTruck width={16} height={16} />, label: 'Expedição', modulo: 'expedicao' },
];

const ITENS_SUPRIMENTOS: SubItem[] = [
  { to: '/semana', icon: <IconGrid width={16} height={16} />, label: 'Previsão da semana', modulo: 'suprimentos' },
  { to: '/produtores', icon: <IconUser width={16} height={16} />, label: 'Produtores', modulo: 'suprimentos' },
  { to: '/recebimentos', icon: <IconRecebimento width={16} height={16} />, label: 'Chegada da carga', modulo: 'recebimentos' },
  { to: '/fornecedores', icon: <IconUser width={16} height={16} />, label: 'Fornecedores & QA', modulo: 'fornecedores' },
];

const ITENS_COMERCIAL: SubItem[] = [
  { to: '/resumo-faturamento', icon: <IconGrid width={16} height={16} />, label: 'Resumo de faturamento', modulo: 'comercial' },
  { to: '/relacao-faturamento', icon: <IconDoc width={16} height={16} />, label: 'Relação de faturamento', modulo: 'comercial' },
  { to: '/carteira', icon: <IconDoc width={16} height={16} />, label: 'Carteira de pedidos', modulo: 'comercial' },
  { to: '/pedidos', icon: <IconDoc width={16} height={16} />, label: 'Pedidos', modulo: 'pedidos' },
  { to: '/devolucoes', icon: <IconDoc width={16} height={16} />, label: 'Devoluções', modulo: 'comercial' },
  { to: '/analise-vendas', icon: <IconGrid width={16} height={16} />, label: 'Análise de vendas', modulo: 'comercial' },
  { to: '/clientes', icon: <IconUser width={16} height={16} />, label: 'Clientes', modulo: 'comercial' },
  { to: '/importar-unico', icon: <IconDoc width={16} height={16} />, label: 'Importar do Único', modulo: 'comercial' },
];

// Gestão de Documentos — homologação documental do fornecedor. Nada a ver com
// os laudos de matéria-prima, que ficam em Fornecedores & Recebimento.
const ITENS_DOCUMENTOS: SubItem[] = [
  { to: '/documentos-empresa', icon: <IconDoc width={16} height={16} />, label: 'Documentos da empresa', modulo: 'documentos_empresa' },
  { to: '/gestao-documentos', icon: <IconDoc width={16} height={16} />, label: 'Documentos de fornecedores', modulo: 'documentos' },
];

const ITENS_QUALIDADE: SubItem[] = [
  { to: '/qualidade', icon: <IconShield width={16} height={16} />, label: 'Qualidade', modulo: 'qualidade' },
  { to: '/rastrear', icon: <IconSearch width={16} height={16} />, label: 'Rastrear lote', modulo: 'qualidade' },
  { to: '/acompanhamento', icon: <IconFlask width={16} height={16} />, label: 'Acomp. de Processo', modulo: 'acompanhamento' },
  { to: '/pcc-fisico', icon: <IconBox width={16} height={16} />, label: 'Monitoramento de PCC', modulo: 'pcc_fisico' },
  { to: '/peso-padrao', icon: <IconBox width={16} height={16} />, label: 'Peso padrão (balanças)', modulo: 'pcc_fisico' },
  { to: '/especificacoes', icon: <IconFlask width={16} height={16} />, label: 'Especificações', modulo: 'especificacoes' },
  { to: '/calibracao', icon: <IconClock width={16} height={16} />, label: 'Calibração', modulo: 'calibracao' },
  { to: '/liberacao-os', icon: <IconCheck width={16} height={16} />, label: 'Liberação pós-manutenção', modulo: 'qualidade' },
  { to: '/reprocesso', icon: <IconClock width={16} height={16} />, label: 'Retidos', modulo: 'reprocesso' },
];

const ITENS_MANUTENCAO: SubItem[] = [
  { to: '/manutencao', icon: <IconClipboard width={16} height={16} />, label: 'Ordens de Serviço', modulo: 'ordens_servico' },
  { to: '/preventiva', icon: <IconCheck width={16} height={16} />, label: 'Preventiva', modulo: 'manutencao' },
  { to: '/lubrificacao', icon: <IconClock width={16} height={16} />, label: 'Lubrificação', modulo: 'manutencao' },
  { to: '/pcm-indicadores', icon: <IconGrid width={16} height={16} />, label: 'Indicadores', modulo: 'manutencao' },
  { to: '/pcm-checklist', icon: <IconCheck width={16} height={16} />, label: 'Checklist de ferramentas', modulo: 'manutencao' },
  { to: '/pcm-cadastros', icon: <IconBox width={16} height={16} />, label: 'Cadastros (PCM)', modulo: 'manutencao' },
];

const ITENS_ADMIN: SubItem[] = [
  { to: '/usuarios', icon: <IconUser width={16} height={16} />, label: 'Usuários & perfis', modulo: 'usuarios' },
];

interface Grupo {
  key: string;
  label: string;
  icon: ReactNode;
  itens: SubItem[];
  restrito?: boolean; // exibe cadeado (área de time específico)
}

const GRUPOS: Grupo[] = [
  { key: 'producao', label: 'Produção', icon: <IconFactory width={19} height={19} />, itens: ITENS_PRODUCAO },
  { key: 'almoxarifado', label: 'Almoxarifado', icon: <IconBox width={19} height={19} />, itens: ITENS_ALMOX },
  { key: 'logistica', label: 'Logística', icon: <IconTruck width={19} height={19} />, itens: ITENS_LOGISTICA },
  { key: 'suprimentos', label: 'Suprimentos', icon: <IconRecebimento width={19} height={19} />, itens: ITENS_SUPRIMENTOS },
  { key: 'comercial', label: 'Comercial', icon: <IconDoc width={19} height={19} />, itens: ITENS_COMERCIAL },
  { key: 'documentos', label: 'Gestão de Documentos', icon: <IconClipboard width={19} height={19} />, itens: ITENS_DOCUMENTOS },
  { key: 'qualidade', label: 'Qualidade', icon: <IconShield width={19} height={19} />, itens: ITENS_QUALIDADE, restrito: true },
  { key: 'manutencao', label: 'Manutenção', icon: <IconWrench width={19} height={19} />, itens: ITENS_MANUTENCAO },
  { key: 'admin', label: 'Administração', icon: <IconUser width={19} height={19} />, itens: ITENS_ADMIN, restrito: true },
];

export function Layout() {
  const { session, signOut, podeAcessarModulo, perfis } = useAuth();
  // Mostra o usuário (cargo), não o e-mail interno: qualidade1@sumare.com.br → qualidade1.
  const email = (session?.user.email ?? '').replace(/@sumare\.com\.br$/, '');
  const location = useLocation();
  const [aberto, setAberto] = useState<string | null>(null);
  // Barra expandida (ícone + nome) ou só ícones; a escolha fica guardada no
  // navegador de cada um.
  const [expandida, setExpandida] = useState(() => {
    try { return localStorage.getItem('menu-expandido') === '1'; } catch { return false; }
  });
  const alternarBarra = () => setExpandida((v) => {
    try { localStorage.setItem('menu-expandido', v ? '0' : '1'); } catch { /* sem armazenamento: só nesta aba */ }
    return !v;
  });

  // Fecha o flyout ao navegar, no Escape e no clique fora.
  useEffect(() => setAberto(null), [location.pathname]);
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [aberto]);

  const grupos = GRUPOS
    .map((g) => ({ ...g, itens: g.itens.filter((i) => podeAcessarModulo(i.modulo)) }))
    .filter((g) => g.itens.length > 0);

  const veePainel = podeAcessarModulo('painel');
  const mostrarVoltarPainel = veePainel && location.pathname !== '/painel';

  return (
    <div className="min-h-screen bg-slate-100 text-[13px] text-slate-900">
      {/* Camada que captura o clique fora do flyout */}
      {aberto && <div className="fixed inset-0 z-20" onClick={() => setAberto(null)} />}

      {expandida ? (
        <BarraExpandida
          grupos={grupos} veePainel={veePainel} pathname={location.pathname}
          email={email} perfis={perfis} onRecolher={alternarBarra} onSair={() => void signOut()}
        />
      ) : (
      /* ── RAIL ── */
      <nav className="fixed inset-y-0 left-0 z-30 flex w-14 flex-col items-center gap-1 bg-rail py-3.5">
        <Link to={veePainel ? '/painel' : '/lotes'}
          className="mb-4 flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-rail-hover text-emerald-300"
          title="Sumaré — MES">
          <IconLeaf width={19} height={19} />
        </Link>
        <button type="button" onClick={alternarBarra} aria-label="Expandir menu" title="Expandir menu"
          className="-mt-2 mb-2 flex h-6 w-10 items-center justify-center rounded-md text-rail-icon transition hover:bg-rail-hover hover:text-slate-100">
          <IconChevronRight width={16} height={16} />
        </button>

        {/* Painel (link direto) */}
        {veePainel && (
          <RailLink to="/painel" label="Painel" ativo={location.pathname === '/painel'}>
            <IconGrid width={19} height={19} />
          </RailLink>
        )}

        {/* Grupos (abrem flyout) */}
        {grupos.map((g) => {
          const ativo = g.itens.some((i) => location.pathname.startsWith(i.to));
          const estaAberto = aberto === g.key;
          return (
            <div key={g.key} className="relative">
              <button
                onClick={(e) => { e.stopPropagation(); setAberto(estaAberto ? null : g.key); }}
                aria-label={g.label}
                aria-expanded={estaAberto}
                className={`peer relative flex h-10 w-10 items-center justify-center rounded-lg transition ${
                  ativo || estaAberto ? 'bg-rail-active text-white' : 'text-rail-icon hover:bg-rail-hover hover:text-slate-100'
                }`}
              >
                {g.icon}
                {g.restrito && (
                  <IconLock width={10} height={10} strokeWidth={2.6} className="absolute bottom-0.5 right-0.5 text-slate-400" />
                )}
              </button>

              {/* Tooltip (só quando o flyout está fechado) */}
              {!estaAberto && (
                <span className="pointer-events-none absolute left-full top-1/2 z-40 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white opacity-0 transition-opacity peer-hover:opacity-100">
                  {g.label}{g.restrito ? ' · acesso restrito' : ''}
                </span>
              )}

              {/* Flyout */}
              {estaAberto && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-full top-0 z-40 ml-2 min-w-[210px] rounded-[10px] border border-slate-200 bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.14)]"
                >
                  <p className="px-2.5 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {g.label}
                  </p>
                  {g.itens.map((i) => (
                    <NavLink
                      key={i.to}
                      to={i.to}
                      onClick={() => setAberto(null)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13.5px] transition ${
                          isActive ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-800 hover:bg-slate-100'
                        }`
                      }
                    >
                      <span className="shrink-0 text-slate-400">{i.icon}</span>
                      {i.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Usuário / sair */}
        <div className="relative mt-auto">
          <button
            onClick={(e) => { e.stopPropagation(); setAberto(aberto === 'usuario' ? null : 'usuario'); }}
            aria-label="Conta"
            className={`peer flex h-10 w-10 items-center justify-center rounded-lg transition ${
              aberto === 'usuario' ? 'bg-rail-active text-white' : 'text-rail-icon hover:bg-rail-hover hover:text-slate-100'
            }`}
          >
            <IconUser width={19} height={19} />
          </button>
          {aberto !== 'usuario' && (
            <span className="pointer-events-none absolute bottom-1/2 left-full z-40 ml-2 translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white opacity-0 transition-opacity peer-hover:opacity-100">
              Conta
            </span>
          )}
          {aberto === 'usuario' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-0 left-full z-40 ml-2 min-w-[220px] rounded-[10px] border border-slate-200 bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.14)]"
            >
              <div className="px-2.5 py-2">
                <p className="truncate text-[13px] font-medium text-slate-800">{email}</p>
                {perfis.length > 0 && (
                  <p className="mt-0.5 truncate text-[11.5px] capitalize text-brand-700">{perfis.join(' · ')}</p>
                )}
              </div>
              <Link to="/seguranca-conta" onClick={() => setAberto(null)} className="block rounded-md px-2.5 py-2 text-[13.5px] text-slate-700 hover:bg-slate-100">Segurança da conta</Link>
              {perfis.some((p) => ['gestao', 'qualidade', 'administrador'].includes(p)) && (
                <Link to="/auditoria-sistema" onClick={() => setAberto(null)} className="block rounded-md px-2.5 py-2 text-[13.5px] text-slate-700 hover:bg-slate-100">Auditoria do sistema</Link>
              )}
              <button
                onClick={() => void signOut()}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13.5px] text-slate-700 transition hover:bg-slate-100"
              >
                <IconLogout width={16} height={16} className="text-slate-400" />
                Sair
              </button>
            </div>
          )}
        </div>
      </nav>
      )}

      {/* ── CONTEÚDO ── */}
      <main className={`${expandida ? 'ml-60' : 'ml-14'} px-5 pb-14 pt-6 transition-[margin] sm:px-8`}>
        <div className="mx-auto max-w-[1440px]">
          {mostrarVoltarPainel && (
            <Link
              to="/painel"
              className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500 transition hover:text-brand-700"
            >
              <IconArrowLeft width={15} height={15} />
              Voltar ao painel
            </Link>
          )}
          <Suspense fallback={<div className="flex justify-center py-20"><Spinner className="h-7 w-7 text-brand-600" /></div>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

// Item do rail que é um link direto (sem flyout).
function RailLink({ to, label, ativo, children }: {
  to: string; label: string; ativo: boolean; children: ReactNode;
}) {
  return (
    <div className="relative">
      <Link
        to={to}
        aria-label={label}
        className={`peer flex h-10 w-10 items-center justify-center rounded-lg transition ${
          ativo ? 'bg-rail-active text-white' : 'text-rail-icon hover:bg-rail-hover hover:text-slate-100'
        }`}
      >
        {children}
      </Link>
      <span className="pointer-events-none absolute left-full top-1/2 z-40 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white opacity-0 transition-opacity peer-hover:opacity-100">
        {label}
      </span>
    </div>
  );
}

// Barra aberta: nome de cada módulo à vista e grupos que abrem no lugar, sem
// flyout. O grupo da tela atual já vem aberto.
function BarraExpandida({ grupos, veePainel, pathname, email, perfis, onRecolher, onSair }: {
  grupos: Grupo[]; veePainel: boolean; pathname: string; email: string; perfis: string[];
  onRecolher: () => void; onSair: () => void;
}) {
  const grupoAtual = grupos.find((g) => g.itens.some((i) => pathname.startsWith(i.to)))?.key;
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(grupoAtual ? [grupoAtual] : []));
  const alternar = (k: string) => setAbertos((prev) => {
    const n = new Set(prev);
    if (n.has(k)) n.delete(k); else n.add(k);
    return n;
  });
  const linha = 'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition';

  return (
    <nav className="fixed inset-y-0 left-0 z-30 flex w-60 flex-col bg-rail px-2 py-3.5">
      <div className="mb-3 flex items-center justify-between px-1">
        <Link to={veePainel ? '/painel' : '/lotes'} className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-rail-hover text-emerald-300">
            <IconLeaf width={19} height={19} />
          </span>
          Sumaré — MES
        </Link>
        <button type="button" onClick={onRecolher} aria-label="Recolher menu" title="Recolher menu"
          className="flex h-8 w-8 items-center justify-center rounded-md text-rail-icon transition hover:bg-rail-hover hover:text-slate-100">
          <IconChevronRight width={16} height={16} className="rotate-180" />
        </button>
      </div>

      <div className="flex-1 space-y-0.5 overflow-y-auto">
        {veePainel && (
          <Link to="/painel" className={`${linha} ${pathname === '/painel' ? 'bg-rail-active text-white' : 'text-rail-icon hover:bg-rail-hover hover:text-slate-100'}`}>
            <IconGrid width={18} height={18} />Painel
          </Link>
        )}
        {grupos.map((g) => {
          const aberto = abertos.has(g.key);
          const ativo = g.key === grupoAtual;
          return (
            <div key={g.key}>
              <button type="button" onClick={() => alternar(g.key)} aria-expanded={aberto}
                className={`${linha} ${ativo ? 'text-white' : 'text-rail-icon hover:bg-rail-hover hover:text-slate-100'}`}>
                <span className="shrink-0">{g.icon}</span>
                <span className="flex-1 text-left">{g.label}</span>
                {g.restrito && <IconLock width={11} height={11} strokeWidth={2.4} className="text-slate-500" />}
                <IconChevronRight width={14} height={14} className={`transition-transform ${aberto ? 'rotate-90' : ''}`} />
              </button>
              {aberto && (
                <div className="mb-1 ml-[22px] border-l border-white/10 pl-2">
                  {g.itens.map((i) => (
                    <NavLink key={i.to} to={i.to}
                      className={({ isActive }) => `block rounded-md px-2.5 py-1.5 text-[12.5px] transition ${
                        isActive ? 'bg-rail-active font-semibold text-white' : 'text-slate-300 hover:bg-rail-hover hover:text-white'
                      }`}>
                      {i.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-2 border-t border-white/10 px-1 pt-3">
        <p className="truncate text-[12px] text-slate-200">{email}</p>
        {perfis.length > 0 && <p className="truncate text-[11px] capitalize text-emerald-300">{perfis.join(' · ')}</p>}
        <Link to="/seguranca-conta" className={`${linha} mt-1 px-1.5 text-rail-icon hover:bg-rail-hover hover:text-slate-100`}>Segurança da conta</Link>
        {perfis.some((p) => ['gestao', 'qualidade', 'administrador'].includes(p)) && (
          <Link to="/auditoria-sistema" className={`${linha} px-1.5 text-rail-icon hover:bg-rail-hover hover:text-slate-100`}>Auditoria do sistema</Link>
        )}
        <button type="button" onClick={onSair}
          className={`${linha} mt-1 px-1.5 text-rail-icon hover:bg-rail-hover hover:text-slate-100`}>
          <IconLogout width={16} height={16} />Sair
        </button>
      </div>
    </nav>
  );
}
