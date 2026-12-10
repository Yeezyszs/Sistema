import { useMemo, useState } from 'react';
import { useAsync } from '../../../lib/useAsync';
import type { FatNota } from '../../../lib/db';
import { PageHeader, Card, Spinner, EmptyState, Field, Select, TextInput, Button, ErroCarregamento } from '../../../components/ui';
import { ArrastarRolagem } from '../../../components/ArrastarRolagem';
import { carregarFaturamento, useFiltros, Kpi, reais, numero, dataBR, type DadosFaturamento } from './comum';

export function RelacaoFaturamentoPage() {
  const { data, loading, error } = useAsync(carregarFaturamento, []);
  if (error) return <ErroCarregamento mensagem={error} />;
  return (
    <>
      <PageHeader grupo="Comercial" title="Relação de faturamento" subtitle="Todas as notas, linha a linha. Os totais acompanham os filtros." />
      {loading || !data ? <div className="flex justify-center py-20"><Spinner className="h-7 w-7 text-brand-600" /></div>
        : data.notas.length === 0 ? <EmptyState title="Nenhuma nota importada" description="Importe o relatório de vendas do Único em Comercial → Importar do Único." />
          : <Relacao d={data} />}
    </>
  );
}

type Col = 'data' | 'cc' | 'cli' | 'pc' | 'prod' | 'q' | 'un' | 'pu' | 'v' | 'kg' | 'vk' | 'num' | 'nf';
const COLS: [Col, string, boolean][] = [
  ['data', 'Data', false], ['cc', 'Cód. cliente', false], ['cli', 'Cliente', false], ['pc', 'Cód. produto', false], ['prod', 'Descrição do produto', false],
  ['q', 'Qtde.', true], ['un', 'Un.', false], ['pu', 'Valor un.', true], ['v', 'Valor total', true], ['kg', 'Qtde. kg', true], ['vk', 'Valor kg', true], ['num', 'Número', true], ['nf', 'NF', false],
];
const POR_PAGINA = 100;

function Relacao({ d }: { d: DadosFaturamento }) {
  const anoAtual = d.notas[d.notas.length - 1]!.data.slice(0, 4);
  const inicial = { de: `${anoAtual}-01-01`, ate: '', cli: '', prod: '', un: '', nf: '', busca: '', ord: 'data' as Col, dir: -1 };
  const [f, set, limpar] = useFiltros('fat.relacao', inicial);
  const [pag, setPag] = useState(0);
  const filtrar = (p: Partial<typeof f>) => { set(p); setPag(0); };

  const chave = (n: FatNota, k: Col): string | number => {
    switch (k) {
      case 'cc': return n.cliente_codigo; case 'cli': return d.nomeCliente(n.cliente_codigo);
      case 'pc': return n.produto_codigo ?? 0; case 'prod': return d.nomeProduto(n.produto_codigo, n.produto_nome);
      case 'q': return n.quantidade ?? 0; case 'un': return n.unidade ?? ''; case 'pu': return n.preco_unitario ?? 0;
      case 'v': return n.valor_total; case 'kg': return n.kg; case 'vk': return n.kg ? n.valor_total / n.kg : 0;
      case 'num': return n.numero ?? 0; case 'nf': return n.com_nf ? 1 : 0; default: return n.data + n.controle;
    }
  };

  const rs = useMemo(() => {
    const b = f.busca.trim().toLowerCase();
    const x = d.notas.filter((n) => (!f.de || n.data >= f.de) && (!f.ate || n.data <= f.ate) && (!f.cli || String(n.cliente_codigo) === f.cli)
      && (!f.prod || String(n.produto_codigo) === f.prod) && (!f.un || n.unidade === f.un) && (!f.nf || (f.nf === 'S') === n.com_nf)
      && (!b || String(n.numero).includes(b) || d.nomeCliente(n.cliente_codigo).toLowerCase().includes(b) || d.nomeProduto(n.produto_codigo, n.produto_nome).toLowerCase().includes(b)));
    return x.sort((a, z) => { const p = chave(a, f.ord), q = chave(z, f.ord); return (p < q ? -1 : p > q ? 1 : 0) * f.dir; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, f]);

  const V = rs.reduce((s, n) => s + n.valor_total, 0), KG = rs.reduce((s, n) => s + n.kg, 0);
  const comNF = rs.filter((n) => n.com_nf).reduce((s, n) => s + n.valor_total, 0);
  const paginas = Math.max(1, Math.ceil(rs.length / POR_PAGINA)); const p = Math.min(pag, paginas - 1);
  const pagina = rs.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA);
  const clientes = [...new Set(d.notas.map((n) => n.cliente_codigo))].sort((a, b) => d.nomeCliente(a).localeCompare(d.nomeCliente(b)));
  const produtos = [...new Map(d.notas.filter((n) => n.produto_codigo != null).map((n) => [n.produto_codigo!, d.nomeProduto(n.produto_codigo, n.produto_nome)]))].sort((a, b) => a[1].localeCompare(b[1]));
  const unidades = [...new Set(d.notas.map((n) => n.unidade).filter(Boolean))].sort() as string[];

  const exportar = () => {
    const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const nn = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
    const linhas = [COLS.map((c) => c[1]).join(';')].concat(rs.map((n) => [dataBR(n.data), n.cliente_codigo, q(d.nomeCliente(n.cliente_codigo)), n.produto_codigo ?? '', q(d.nomeProduto(n.produto_codigo, n.produto_nome)),
      nn(n.quantidade ?? 0), n.unidade ?? '', nn(n.preco_unitario ?? 0), nn(n.valor_total), nn(n.kg), nn(n.kg ? n.valor_total / n.kg : 0), n.numero ?? '', n.com_nf ? 'SIM' : 'NÃO'].join(';')));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv' }));
    a.download = 'relacao-faturamento.csv'; a.click();
  };

  return (
    <>
      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field label="De"><TextInput type="date" value={f.de} onChange={(e) => filtrar({ de: e.target.value })} /></Field>
          <Field label="Até"><TextInput type="date" value={f.ate} onChange={(e) => filtrar({ ate: e.target.value })} /></Field>
          <div className="lg:col-span-2"><Field label="Cliente"><Select value={f.cli} onChange={(e) => filtrar({ cli: e.target.value })}><option value="">Todos os clientes</option>{clientes.map((c) => <option key={c} value={c}>{c} — {d.nomeCliente(c)}</option>)}</Select></Field></div>
          <div className="lg:col-span-2"><Field label="Produto"><Select value={f.prod} onChange={(e) => filtrar({ prod: e.target.value })}><option value="">Todos os produtos</option>{produtos.map(([c, nome]) => <option key={c} value={c}>{c} — {nome}</option>)}</Select></Field></div>
          <Field label="Unidade"><Select value={f.un} onChange={(e) => filtrar({ un: e.target.value })}><option value="">Todas</option>{unidades.map((u) => <option key={u}>{u}</option>)}</Select></Field>
          <Field label="NF"><Select value={f.nf} onChange={(e) => filtrar({ nf: e.target.value })}><option value="">Todas</option><option value="S">Com NF</option><option value="N">Sem NF</option></Select></Field>
          <div className="lg:col-span-2"><Field label="Buscar"><TextInput placeholder="nº da nota, cliente ou produto" value={f.busca} onChange={(e) => filtrar({ busca: e.target.value })} /></Field></div>
          <div className="flex items-end gap-2 lg:col-span-2">
            <Button variant="outline" onClick={() => { limpar(); setPag(0); }}>Limpar filtros</Button>
            <Button onClick={exportar}>Exportar CSV</Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi titulo="Subtotal quantidade" valor={`${numero(KG / 1000, 2)} t`} />
        <Kpi titulo="Subtotal valor" valor={reais(V)} tom="destaque" />
        <Kpi titulo="Preço médio" valor={KG ? `${reais(V / KG)}/kg` : '—'} />
        <Kpi titulo="Valor com NF" valor={reais(comNF)} />
        <Kpi titulo="Valor sem NF" valor={reais(V - comNF)} />
        <Kpi titulo="Notas" valor={numero(rs.length)} detalhe={`${new Set(rs.map((n) => n.cliente_codigo)).size} cliente(s)`} />
      </div>

      <Card className="mt-4 p-0">
        <ArrastarRolagem className="max-h-[70vh]">
          <table className="min-w-full whitespace-nowrap text-sm tabular-nums">
            <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>{COLS.map(([k, l, dir]) => (
                <th key={k} className={`cursor-pointer select-none px-2 py-2 ${dir ? 'text-right' : 'text-left'}`} onClick={() => set({ ord: k, dir: f.ord === k ? -f.dir : 1 })}>
                  {l}{f.ord === k ? (f.dir > 0 ? ' ▲' : ' ▼') : ''}
                </th>
              ))}</tr>
            </thead>
            <tbody>
              {pagina.map((n) => (
                <tr key={n.controle} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-2 py-1.5">{dataBR(n.data)}</td>
                  <td className="px-2 py-1.5 text-slate-500">{n.cliente_codigo}</td>
                  <td className="max-w-[300px] truncate px-2 py-1.5" title={d.nomeCliente(n.cliente_codigo)}>{d.nomeCliente(n.cliente_codigo)}</td>
                  <td className="px-2 py-1.5 text-slate-500">{n.produto_codigo}</td>
                  <td className="max-w-[360px] truncate px-2 py-1.5" title={d.nomeProduto(n.produto_codigo, n.produto_nome)}>{d.nomeProduto(n.produto_codigo, n.produto_nome)}</td>
                  <td className="px-2 py-1.5 text-right">{numero(n.quantidade ?? 0, (n.quantidade ?? 0) % 1 ? 2 : 0)}</td>
                  <td className="px-2 py-1.5">{n.unidade}</td>
                  <td className="px-2 py-1.5 text-right">{reais(n.preco_unitario ?? 0)}</td>
                  <td className="px-2 py-1.5 text-right font-semibold">{reais(n.valor_total)}</td>
                  <td className="px-2 py-1.5 text-right">{numero(n.kg)}</td>
                  <td className="px-2 py-1.5 text-right">{n.kg ? reais(n.valor_total / n.kg) : '—'}</td>
                  <td className="px-2 py-1.5 text-right">{n.numero}</td>
                  <td className="px-2 py-1.5">{n.com_nf ? 'SIM' : <span className="rounded-full bg-amber-100 px-2 text-xs font-semibold text-amber-800">NÃO</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!pagina.length && <p className="p-6 text-center text-sm text-slate-500">Nenhuma nota com esses filtros.</p>}
        </ArrastarRolagem>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
          <span>Mostrando {rs.length ? p * POR_PAGINA + 1 : 0}–{p * POR_PAGINA + pagina.length} de {numero(rs.length)} · clique e arraste a tabela · clique no título para ordenar</span>
          <span className="flex items-center gap-2">
            <Button variant="outline" disabled={p === 0} onClick={() => setPag(p - 1)}>‹ Anterior</Button>
            {p + 1}/{paginas}
            <Button variant="outline" disabled={p >= paginas - 1} onClick={() => setPag(p + 1)}>Próxima ›</Button>
          </span>
        </div>
      </Card>
    </>
  );
}
