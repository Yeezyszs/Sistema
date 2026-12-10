import { Fragment, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { clientes8020 } from '@sistema/domain';
import { useAsync } from '../../../lib/useAsync';
import { PageHeader, Card, Spinner, EmptyState, Field, Select, Button, ErroCarregamento } from '../../../components/ui';
import { ArrastarRolagem } from '../../../components/ArrastarRolagem';
import { carregarFaturamento, useFiltros, Kpi, BarrasMes, MESES, reais, reaisCel, numero, dataBR, type DadosFaturamento } from './comum';

interface Linha { cc: number; b: number[]; dv: number[]; kg: number; tb: number; tdv: number; tl: number }
const vazio = () => Array<number>(12).fill(0);
const soma = (a: number[]) => a.reduce((x, y) => x + y, 0);

export function ResumoFaturamentoPage() {
  const { data, loading, error } = useAsync(carregarFaturamento, []);
  if (error) return <ErroCarregamento mensagem={error} />;
  return (
    <>
      <PageHeader grupo="Comercial" title="Resumo de faturamento" subtitle="Bruto, devoluções e líquido por cliente e por mês" />
      {loading || !data ? <div className="flex justify-center py-20"><Spinner className="h-7 w-7 text-brand-600" /></div>
        : data.notas.length === 0 ? <EmptyState title="Nenhuma nota importada" description="Importe o relatório de vendas do Único em Comercial → Importar do Único." />
          : <Resumo d={data} />}
    </>
  );
}

function Resumo({ d }: { d: DadosFaturamento }) {
  const navigate = useNavigate();
  const anos = useMemo(() => [...new Set(d.notas.map((n) => Number(n.data.slice(0, 4))))].sort(), [d]);
  const [f, set] = useFiltros('fat.resumo', { ano: anos[anos.length - 1]!, grupo: '', seg: '', uf: '', cli: '', visao: 'liq', ordem: 'fat' });
  const ano = String(f.ano);
  const segs = [...new Set([...d.cli.values()].map((c) => c.segmento).filter(Boolean))].sort() as string[];
  const ufs = [...new Set([...d.cli.values()].map((c) => c.uf).filter(Boolean))].sort() as string[];

  const r = useMemo(() => {
    const por = new Map<number, Linha>();
    const get = (cc: number) => { let l = por.get(cc); if (!l) { l = { cc, b: vazio(), dv: vazio(), kg: 0, tb: 0, tdv: 0, tl: 0 }; por.set(cc, l); } return l; };
    for (const n of d.notas) if (n.data.startsWith(ano)) { const l = get(n.cliente_codigo); l.b[Number(n.data.slice(5, 7)) - 1]! += n.valor_total; l.kg += n.kg; }
    for (const v of d.devolucoes) if (v.data.startsWith(ano)) get(v.cliente_codigo).dv[Number(v.data.slice(5, 7)) - 1]! -= v.valor;
    for (const l of por.values()) { l.tb = soma(l.b); l.tdv = soma(l.dv); l.tl = l.tb + l.tdv; }
    // 80/20 calculado sobre o ano inteiro da empresa, antes dos filtros.
    const g8020 = clientes8020(new Map([...por.values()].map((l) => [l.cc, l.tb])));
    const passa = (cc: number) => {
      const c = d.cli.get(cc);
      return (!f.cli || String(cc) === f.cli) && (f.grupo !== '8020' || g8020.has(cc)) && (f.grupo !== 'demais' || !g8020.has(cc))
        && (!f.seg || c?.segmento === f.seg) && (!f.uf || c?.uf === f.uf);
    };
    const lin = [...por.values()].filter((l) => passa(l.cc));
    lin.sort(f.ordem === 'nome' ? (a, b) => d.nomeCliente(a.cc).localeCompare(d.nomeCliente(b.cc)) : f.ordem === 'cod' ? (a, b) => a.cc - b.cc : (a, b) => b.tl - a.tl);
    const tot = { b: vazio(), dv: vazio(), g: vazio() }; let kg = 0;
    for (const l of lin) { kg += l.kg; for (let m = 0; m < 12; m++) { tot.b[m]! += l.b[m]!; tot.dv[m]! += l.dv[m]!; if (g8020.has(l.cc)) tot.g[m]! += l.b[m]!; } }
    return { lin, tot, kg, g8020 };
  }, [d, ano, f.cli, f.grupo, f.seg, f.uf, f.ordem]);

  const { lin, tot, kg, g8020 } = r;
  const TB = soma(tot.b), TDV = soma(tot.dv), TG = soma(tot.g);
  const meses = MESES.map((_, m) => m).filter((m) => tot.b[m] || tot.dv[m]);
  const tudo = f.visao === 'tudo';
  const celulas = (b: number[], dv: number[], m: number) => tudo
    ? <Fragment key={m}><td className="px-2 py-1.5 text-right">{reaisCel(b[m]!)}</td><td className="px-2 py-1.5 text-right text-red-600">{reaisCel(dv[m]!)}</td><td className="px-2 py-1.5 text-right font-semibold">{reaisCel(b[m]! + dv[m]!)}</td></Fragment>
    : <td key={m} className="px-2 py-1.5 text-right">{reaisCel(f.visao === 'liq' ? b[m]! + dv[m]! : b[m]!)}</td>;
  const individual = f.cli && lin.length === 1 ? lin[0]! : null;
  const g8020Nomes = [...g8020].map((cc) => d.nomeCliente(cc)).join(', ');

  return (
    <>
      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
          <Field label="Ano"><Select value={f.ano} onChange={(e) => set({ ano: Number(e.target.value) })}>{anos.map((a) => <option key={a}>{a}</option>)}</Select></Field>
          <Field label="Grupo"><Select value={f.grupo} onChange={(e) => set({ grupo: e.target.value })}><option value="">Todos</option><option value="8020">80/20</option><option value="demais">Demais clientes</option></Select></Field>
          <Field label="Segmento"><Select value={f.seg} onChange={(e) => set({ seg: e.target.value })}><option value="">Todos</option>{segs.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="UF"><Select value={f.uf} onChange={(e) => set({ uf: e.target.value })}><option value="">Todas</option>{ufs.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <div className="sm:col-span-3 lg:col-span-3">
            <Field label="Cliente"><Select value={f.cli} onChange={(e) => set({ cli: e.target.value })}><option value="">Todos os clientes</option>
              {[...new Set([...d.notas.map((n) => n.cliente_codigo)])].sort((a, b) => d.nomeCliente(a).localeCompare(d.nomeCliente(b))).map((c) => <option key={c} value={c}>{c} — {d.nomeCliente(c)}</option>)}
            </Select></Field>
          </div>
          <Field label="Mostrar por mês"><Select value={f.visao} onChange={(e) => set({ visao: e.target.value })}><option value="liq">Só líquido</option><option value="bruto">Só bruto</option><option value="tudo">Bruto, devoluções e líquido</option></Select></Field>
          <Field label="Ordenar"><Select value={f.ordem} onChange={(e) => set({ ordem: e.target.value })}><option value="fat">Maior faturamento</option><option value="nome">Nome</option><option value="cod">Código</option></Select></Field>
          <div className="flex items-end"><Button variant="outline" onClick={() => set({ grupo: '', seg: '', uf: '', cli: '' })}>Limpar filtros</Button></div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi titulo="Faturamento bruto" valor={reais(TB)} tom="destaque" />
        <Kpi titulo="Devoluções" valor={reais(TDV)} tom={TDV ? 'erro' : undefined} />
        <Kpi titulo="Faturamento líquido" valor={reais(TB + TDV)} />
        <Kpi titulo="80/20" valor={reais(TG)} detalhe={<span title={g8020Nomes}>{g8020.size} cliente(s) fazem 80% do ano · {TB ? numero((TG / TB) * 100, 1) : 0}% aqui</span>} />
        <Kpi titulo="Demais clientes" valor={reais(TB - TG)} />
        <Kpi titulo="Volume · preço médio" valor={`${numero(kg / 1000, 1)} t`} detalhe={`${kg ? reais(TB / kg) : '—'}/kg · ${lin.length} cliente(s)`} />
      </div>

      {individual && <FichaCliente d={d} l={individual} ano={ano} anos={anos} onNotas={() => {
        try { localStorage.setItem('fat.relacao', JSON.stringify({ de: `${ano}-01-01`, ate: `${ano}-12-31`, cli: String(individual.cc) })); } catch { /* */ }
        navigate('/relacao-faturamento');
      }} />}

      <Card className="mt-4 p-5">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Faturamento bruto por mês — {ano}</h2>
        <BarrasMes valores={tot.b} rotulo={(v) => `${numero(v / 1e6, 2)} mi`} />
      </Card>

      <Card className="mt-4 p-0">
        <ArrastarRolagem className="max-h-[70vh]">
          <table className="min-w-full whitespace-nowrap text-sm tabular-nums">
            <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th rowSpan={tudo ? 2 : 1} className="px-2 py-2 text-left">Cód.</th>
                <th rowSpan={tudo ? 2 : 1} className="px-2 py-2 text-left">Cliente</th>
                <th rowSpan={tudo ? 2 : 1} className="px-2 py-2 text-right">Fat. bruto</th>
                <th rowSpan={tudo ? 2 : 1} className="px-2 py-2 text-right">Devoluções</th>
                <th rowSpan={tudo ? 2 : 1} className="px-2 py-2 text-right">Fat. líquido</th>
                {meses.map((m) => <th key={m} colSpan={tudo ? 3 : 1} className="border-l border-slate-200 px-2 py-2 text-right">{MESES[m]}</th>)}
              </tr>
              {tudo && <tr>{meses.map((m) => <th key={m} colSpan={3} className="border-l border-slate-200 px-2 pb-2 text-right font-normal">bruto · dev. · líq.</th>)}</tr>}
            </thead>
            <tbody>
              <tr className="bg-slate-100 font-bold">
                <td /><td className="px-2 py-1.5">TOTAL</td><td className="px-2 py-1.5 text-right">{reaisCel(TB)}</td><td className="px-2 py-1.5 text-right text-red-600">{reaisCel(TDV)}</td><td className="px-2 py-1.5 text-right">{reaisCel(TB + TDV)}</td>
                {meses.map((m) => celulas(tot.b, tot.dv, m))}
              </tr>
              {lin.map((l) => (
                <tr key={l.cc} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" onClick={() => set({ cli: String(l.cc) })}>
                  <td className="px-2 py-1.5 text-slate-500">{l.cc}</td>
                  <td className="max-w-[320px] truncate px-2 py-1.5" title={d.nomeCliente(l.cc)}>
                    {d.nomeCliente(l.cc)}{g8020.has(l.cc) && <span className="ml-1.5 rounded-full bg-brand-50 px-1.5 text-[10px] font-semibold text-brand-700">80/20</span>}
                  </td>
                  <td className="px-2 py-1.5 text-right">{reaisCel(l.tb)}</td>
                  <td className="px-2 py-1.5 text-right text-red-600">{reaisCel(l.tdv)}</td>
                  <td className="px-2 py-1.5 text-right font-semibold">{reaisCel(l.tl)}</td>
                  {meses.map((m) => celulas(l.b, l.dv, m))}
                </tr>
              ))}
            </tbody>
          </table>
        </ArrastarRolagem>
        <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">Clique e arraste a tabela para os lados. Clique num cliente para ver o resumo dele.</p>
      </Card>
      {!lin.length && <EmptyState title="Nenhum cliente com esses filtros" />}
    </>
  );
}

function FichaCliente({ d, l, ano, anos, onNotas }: { d: DadosFaturamento; l: Linha; ano: string; anos: number[]; onNotas: () => void }) {
  const ns = d.notas.filter((n) => n.cliente_codigo === l.cc && n.data.startsWith(ano));
  const pp = new Map<string, { nome: string; kg: number; v: number; n: number }>();
  for (const n of ns) {
    const k = String(n.produto_codigo);
    const o = pp.get(k) ?? { nome: d.nomeProduto(n.produto_codigo, n.produto_nome), kg: 0, v: 0, n: 0 };
    o.kg += n.kg; o.v += n.valor_total; o.n++; pp.set(k, o);
  }
  const anoAnt = Number(ano) - 1;
  const ant = d.notas.filter((n) => n.cliente_codigo === l.cc && n.data.startsWith(String(anoAnt))).reduce((s, n) => s + n.valor_total, 0);
  const c = d.cli.get(l.cc);
  return (
    <Card className="mt-4 p-5">
      <h2 className="text-base font-semibold text-slate-900">{d.nomeCliente(l.cc)} <span className="text-sm font-normal text-slate-500">· cód. {l.cc}{c?.segmento ? ` · ${c.segmento}` : ''}{c?.uf ? ` · ${c.uf}` : ''}</span></h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Kpi titulo="Notas no ano" valor={ns.length} />
        <Kpi titulo="Volume" valor={`${numero(l.kg / 1000, 1)} t`} />
        <Kpi titulo="Preço médio" valor={l.kg ? `${reais(l.tb / l.kg)}/kg` : '—'} />
        <Kpi titulo="Última nota" valor={ns.length ? dataBR(ns[ns.length - 1]!.data) : '—'} />
        <Kpi titulo={`Bruto ${anoAnt}`} valor={anos.includes(anoAnt) ? reais(ant, 0) : '—'} />
      </div>
      <div className="mt-4"><BarrasMes valores={l.b} rotulo={(v) => `${numero(v / 1000, 0)} mil`} /></div>
      <h3 className="mb-2 mt-5 text-sm font-semibold uppercase tracking-wide text-slate-400">Produtos comprados em {ano}</h3>
      <ArrastarRolagem>
        <table className="min-w-full whitespace-nowrap text-sm tabular-nums">
          <thead className="text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-2 py-1.5 text-left">Produto</th><th className="px-2 py-1.5 text-right">Notas</th><th className="px-2 py-1.5 text-right">Volume</th><th className="px-2 py-1.5 text-right">Valor</th><th className="px-2 py-1.5 text-right">R$/kg</th></tr></thead>
          <tbody>{[...pp.values()].sort((a, b) => b.v - a.v).map((o) => (
            <tr key={o.nome} className="border-t border-slate-100"><td className="px-2 py-1.5">{o.nome}</td><td className="px-2 py-1.5 text-right">{o.n}</td><td className="px-2 py-1.5 text-right">{numero(o.kg / 1000, 1)} t</td><td className="px-2 py-1.5 text-right">{reais(o.v)}</td><td className="px-2 py-1.5 text-right">{o.kg ? reais(o.v / o.kg) : '—'}</td></tr>
          ))}</tbody>
        </table>
      </ArrastarRolagem>
      <div className="mt-4 flex gap-2">
        <Button variant="outline" onClick={onNotas}>Ver as notas na Relação de faturamento</Button>
      </div>
    </Card>
  );
}
