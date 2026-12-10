import { useState, type ReactNode } from 'react';
import { listFatNotas, listFatClientes, listFatProdutos, listFatDevolucoes, type FatCliente } from '../../../lib/db';
import { Card } from '../../../components/ui';

// O CRM olha de 2025 em diante (decisão do comercial).
export const DESDE = '2025-01-01';
export const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export async function carregarFaturamento() {
  const [notas, clientes, produtos, devolucoes] = await Promise.all([
    listFatNotas(DESDE), listFatClientes(), listFatProdutos(), listFatDevolucoes(DESDE),
  ]);
  const cli = new Map<number, FatCliente>(clientes.map((c) => [c.codigo, c]));
  const prod = new Map<number, string>(produtos.map((p) => [p.codigo, p.nome]));
  const nomeNota = new Map(notas.map((n) => [n.cliente_codigo, n.cliente_nome]));
  const nomeCliente = (cc: number) => cli.get(cc)?.nome ?? nomeNota.get(cc) ?? String(cc);
  const nomeProduto = (pc: number | null, curto?: string | null) => (pc == null ? curto ?? '—' : prod.get(pc) ?? curto ?? String(pc));
  return { notas, devolucoes, cli, nomeCliente, nomeProduto };
}
export type DadosFaturamento = Awaited<ReturnType<typeof carregarFaturamento>>;

export const reais = (v: number, casas = 2) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: casas, maximumFractionDigits: casas });
export const reaisCel = (v: number) => (v ? reais(v, 0) : '');
export const numero = (v: number, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const dataBR = (iso: string) => iso.split('-').reverse().join('/');

/** Filtros guardados por computador, para a tela abrir como foi deixada. */
export function useFiltros<T extends object>(chave: string, inicial: T): [T, (p: Partial<T>) => void, () => void] {
  const [f, setF] = useState<T>(() => {
    try { return { ...inicial, ...JSON.parse(localStorage.getItem(chave) ?? '{}') }; } catch { return inicial; }
  });
  const salvar = (novo: T) => { setF(novo); try { localStorage.setItem(chave, JSON.stringify(novo)); } catch { /* sem armazenamento */ } };
  return [f, (p) => salvar({ ...f, ...p }), () => salvar(inicial)];
}

export function Kpi({ titulo, valor, detalhe, tom }: { titulo: string; valor: ReactNode; detalhe?: ReactNode; tom?: 'destaque' | 'erro' }) {
  return (
    <Card className="relative overflow-hidden p-4">
      <span className={`absolute inset-y-0 left-0 w-1 ${tom === 'destaque' ? 'bg-brand-600' : tom === 'erro' ? 'bg-red-500' : 'bg-slate-300'}`} />
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{titulo}</p>
      <p className={`mt-1 whitespace-nowrap text-xl font-bold tabular-nums ${tom === 'erro' ? 'text-red-600' : 'text-slate-900'}`}>{valor}</p>
      {detalhe && <p className="mt-0.5 text-xs text-slate-500">{detalhe}</p>}
    </Card>
  );
}

export function BarrasMes({ valores, rotulo }: { valores: number[]; rotulo: (v: number) => string }) {
  const max = Math.max(1, ...valores);
  return (
    <div className="grid h-40 grid-cols-12 items-end gap-1.5">
      {valores.map((v, m) => (
        <div key={m} className="flex h-full flex-col items-center justify-end" title={`${MESES[m]}: ${reais(v)}`}>
          <span className="mb-1 text-[10px] tabular-nums text-slate-500">{v ? rotulo(v) : ''}</span>
          <span className="w-4/5 rounded-t bg-brand-600" style={{ height: `${(v / max) * 100}%` }} />
          <span className="mt-1 text-[11px] text-slate-500">{MESES[m]}</span>
        </div>
      ))}
    </div>
  );
}
