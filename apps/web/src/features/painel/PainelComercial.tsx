// Painel de Vendas: alimentado pelo faturamento do Único (Comercial →
// Importar do Único) — o mesmo dado do Resumo e da Relação de faturamento.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { clientes8020 } from '@sistema/domain';
import { useAsync } from '../../lib/useAsync';
import { Card, CardTitle, Spinner, ErroCarregamento, EmptyState, Select } from '../../components/ui';
import { Kpi } from './comum';
import { carregarFaturamento, MESES, reais, numero, dataBR, type DadosFaturamento } from '../comercial/faturamento/comum';

const DIA = 86400000;
const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);
const varTxt = (v: number | null, ref: string) => (v == null ? `sem base em ${ref}` : `${v >= 0 ? '+' : ''}${numero(v, 1)}% vs ${ref}`);

export function PainelComercial() {
  const { data, loading, error } = useAsync(carregarFaturamento, []);
  if (error) return <ErroCarregamento mensagem={error} />;
  if (loading || !data) return <div className="flex justify-center py-20"><Spinner className="h-7 w-7 text-brand-600" /></div>;
  if (!data.notas.length) {
    return <EmptyState title="Nenhuma nota importada" description="O painel de vendas usa o faturamento do Único. Importe o relatório em Comercial → Importar do Único." />;
  }
  return <Painel d={data} />;
}

function Painel({ d }: { d: DadosFaturamento }) {
  const ultima = d.notas[d.notas.length - 1]!.data;
  const meses = [...new Set(d.notas.map((n) => n.data.slice(0, 7)))].sort().reverse();
  const [mes, setMes] = useState(ultima.slice(0, 7));
  const [ano, mm] = mes.split('-').map(Number) as [number, number];
  const mesAnt = `${ano - 1}-${String(mm).padStart(2, '0')}`;
  const rotMes = `${MESES[mm - 1]}/${ano}`;

  const noMes = d.notas.filter((n) => n.data.startsWith(mes));
  const bruto = noMes.reduce((s, n) => s + n.valor_total, 0);
  const kg = noMes.reduce((s, n) => s + n.kg, 0);
  // Mês ainda aberto (o último importado) compara só até o mesmo dia do ano anterior.
  const parcial = mes === ultima.slice(0, 7);
  const brutoAnoPassado = d.notas.filter((n) => n.data.startsWith(mesAnt) && (!parcial || n.data.slice(8) <= ultima.slice(8))).reduce((s, n) => s + n.valor_total, 0);
  const devol = d.devolucoes.filter((v) => v.data.startsWith(mes)).reduce((s, v) => s + v.valor, 0);
  // Acumulado do ano até o mesmo dia do ano anterior, para comparar igual com igual.
  const fimRef = mes === ultima.slice(0, 7) ? ultima.slice(5) : `${String(mm).padStart(2, '0')}-31`;
  const acum = d.notas.filter((n) => n.data.startsWith(String(ano)) && n.data.slice(5) <= fimRef).reduce((s, n) => s + n.valor_total, 0);
  const acumAnt = d.notas.filter((n) => n.data.startsWith(String(ano - 1)) && n.data.slice(5) <= fimRef).reduce((s, n) => s + n.valor_total, 0);

  // Mês a mês: ano selecionado x anterior.
  const serie = (a: number) => MESES.map((_, i) => d.notas.filter((n) => n.data.startsWith(`${a}-${String(i + 1).padStart(2, '0')}`)).reduce((s, n) => s + n.valor_total, 0));
  const atual = serie(ano), anterior = serie(ano - 1);
  const maxSerie = Math.max(1, ...atual, ...anterior);

  // Clientes do mês.
  const porCli = new Map<number, { v: number; kg: number }>();
  for (const n of noMes) { const o = porCli.get(n.cliente_codigo) ?? { v: 0, kg: 0 }; o.v += n.valor_total; o.kg += n.kg; porCli.set(n.cliente_codigo, o); }
  const topCli = [...porCli].sort((a, b) => b[1].v - a[1].v);

  // 80/20 dos últimos 12 meses.
  const ref = new Date(`${ultima}T12:00:00`).getTime();
  const doze = d.notas.filter((n) => ref - new Date(`${n.data}T12:00:00`).getTime() < 365 * DIA);
  const tot12 = new Map<number, number>();
  for (const n of doze) tot12.set(n.cliente_codigo, (tot12.get(n.cliente_codigo) ?? 0) + n.valor_total);
  const g8020 = clientes8020(tot12);
  const total12 = [...tot12.values()].reduce((s, v) => s + v, 0);

  // Recompra: quem passou do intervalo normal de compra (mín. 4 compras, padrão 15 dias).
  const datas = new Map<number, string[]>();
  for (const n of d.notas) { const a = datas.get(n.cliente_codigo) ?? []; if (a[a.length - 1] !== n.data) a.push(n.data); datas.set(n.cliente_codigo, a); }
  const alerta = [...datas].map(([cc, ds]) => {
    const gaps = ds.slice(1).map((x, i) => (new Date(x).getTime() - new Date(ds[i]!).getTime()) / DIA).sort((a, b) => a - b);
    const intervalo = gaps.length >= 3 ? Math.max(7, gaps[Math.floor(gaps.length / 2)]!) : 15;
    const sem = Math.round((ref - new Date(`${ds[ds.length - 1]}T12:00:00`).getTime()) / DIA);
    const status = sem > intervalo * 3 ? 'parado' : sem > intervalo * 1.5 ? 'risco' : 'ativo';
    return { cc, intervalo, sem, status, v12: tot12.get(cc) ?? 0 };
  }).filter((c) => c.status !== 'ativo' && c.v12 >= 10000).sort((a, b) => b.v12 - a.v12);

  // Produtos do mês.
  const porProd = new Map<string, { v: number; kg: number }>();
  for (const n of noMes) { const k = d.nomeProduto(n.produto_codigo, n.produto_nome); const o = porProd.get(k) ?? { v: 0, kg: 0 }; o.v += n.valor_total; o.kg += n.kg; porProd.set(k, o); }
  const topProd = [...porProd].sort((a, b) => b[1].v - a[1].v).slice(0, 6);

  const vMes = pct(bruto, brutoAnoPassado), vAcum = pct(acum, acumAnt);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Faturamento do Único até <b>{dataBR(ultima)}</b> · <Link to="/importar-unico" className="font-medium text-brand-700 hover:underline">atualizar</Link></p>
        <div className="w-40"><Select value={mes} onChange={(e) => setMes(e.target.value)}>{meses.map((m) => <option key={m} value={m}>{MESES[Number(m.slice(5)) - 1]}/{m.slice(0, 4)}</option>)}</Select></div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Kpi label={`Faturado em ${rotMes}`} valor={reais(bruto)} sub={varTxt(vMes, parcial ? `1–${Number(ultima.slice(8))}/${MESES[mm - 1]}/${ano - 1}` : `${MESES[mm - 1]}/${ano - 1}`)} tom={vMes != null && vMes < -10 ? 'alerta' : 'neutro'} />
        <Kpi label="Devolvido no mês" valor={reais(devol)} sub={devol ? `${numero((devol / (bruto || 1)) * 100, 1)}% do faturado` : 'nenhuma devolução'} tom={devol ? 'alerta' : 'neutro'} />
        <Kpi label="Líquido no mês" valor={reais(bruto - devol)} sub={`${noMes.length} item(ns) de nota · ${porCli.size} cliente(s)`} />
        <Kpi label={`Acumulado ${ano}`} valor={reais(acum)} sub={varTxt(vAcum, `mesmo período de ${ano - 1}`)} tom={vAcum != null && vAcum < -10 ? 'alerta' : 'neutro'} />
        <Kpi label="Volume · preço médio" valor={`${numero(kg / 1000, 1)} t`} sub={kg ? `${reais(bruto / kg)}/kg no mês` : 'sem volume no mês'} />
        <Kpi label="Clientes parados ou em risco" valor={String(alerta.length)} sub={`${reais(alerta.reduce((s, c) => s + c.v12, 0), 0)} faturados por eles em 12 meses`} tom={alerta.some((c) => c.status === 'parado') ? 'critico' : alerta.length ? 'alerta' : 'neutro'} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <CardTitle>Faturamento mês a mês</CardTitle>
          <p className="mb-3 text-xs text-slate-500"><span className="mr-1 inline-block h-2 w-3 rounded-sm bg-brand-600" />{ano} <span className="ml-3 mr-1 inline-block h-2 w-3 rounded-sm bg-slate-300" />{ano - 1}</p>
          <div className="grid h-44 grid-cols-12 items-end gap-1.5">
            {MESES.map((m, i) => (
              <div key={m} className="flex h-full flex-col items-center justify-end" title={`${m}: ${reais(atual[i]!)} (${ano - 1}: ${reais(anterior[i]!)})`}>
                <div className="flex h-full w-full items-end justify-center gap-0.5">
                  <span className="w-2/5 rounded-t bg-slate-300" style={{ height: `${(anterior[i]! / maxSerie) * 100}%` }} />
                  <span className={`w-2/5 rounded-t ${i === mm - 1 ? 'bg-brand-700' : 'bg-brand-500'}`} style={{ height: `${(atual[i]! / maxSerie) * 100}%` }} />
                </div>
                <span className={`mt-1 text-[11px] ${i === mm - 1 ? 'font-bold text-slate-800' : 'text-slate-500'}`}>{m}</span>
              </div>
            ))}
          </div>
          <Link to="/resumo-faturamento" className="mt-3 inline-block text-xs font-medium text-brand-700 hover:underline">Resumo de faturamento →</Link>
        </Card>

        <Card className="p-5">
          <CardTitle>Clientes de {rotMes}</CardTitle>
          {topCli.length === 0 ? <p className="mt-3 text-sm text-slate-500">Nenhuma venda neste mês.</p> : (
            <ul className="mt-3 space-y-2 text-sm">
              {topCli.slice(0, 8).map(([cc, o]) => (
                <li key={cc}>
                  <div className="flex justify-between gap-2"><span className="truncate" title={d.nomeCliente(cc)}>{d.nomeCliente(cc)}</span><span className="shrink-0 font-semibold tabular-nums">{reais(o.v, 0)}</span></div>
                  <div className="mt-0.5 h-1.5 rounded bg-slate-100"><div className="h-full rounded bg-brand-500" style={{ width: `${(o.v / topCli[0]![1].v) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
          {topCli.length > 8 && <p className="mt-2 text-xs text-slate-500">+ {topCli.length - 8} cliente(s)</p>}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <CardTitle>Recompra atrasada</CardTitle>
          <p className="mb-3 text-xs text-slate-500">Clientes (com R$ 10 mil ou mais em 12 meses) que passaram do intervalo normal de compra deles. Em risco: 1,5× o intervalo; parado: 3×.</p>
          {alerta.length === 0 ? <p className="text-sm text-slate-500">Todos dentro do ritmo normal.</p> : (
            <table className="w-full text-sm tabular-nums">
              <thead className="text-xs uppercase tracking-wide text-slate-400"><tr><th className="py-1 text-left">Cliente</th><th className="py-1 text-right">Compra a cada</th><th className="py-1 text-right">Sem comprar</th><th className="py-1 text-right">12 meses</th></tr></thead>
              <tbody>{alerta.slice(0, 10).map((c) => (
                <tr key={c.cc} className="border-t border-slate-100">
                  <td className="py-1.5"><span className={`mr-2 rounded-full px-2 text-[11px] font-semibold ${c.status === 'parado' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>{c.status === 'parado' ? 'Parado' : 'Em risco'}</span>{d.nomeCliente(c.cc)}</td>
                  <td className="py-1.5 text-right">{Math.round(c.intervalo)} dias</td>
                  <td className="py-1.5 text-right font-semibold">{c.sem} dias</td>
                  <td className="py-1.5 text-right">{reais(c.v12, 0)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <CardTitle>Concentração (12 meses)</CardTitle>
            <p className="mt-2 text-sm text-slate-600"><b>{g8020.size}</b> cliente(s) fazem 80% do faturamento:</p>
            <ul className="mt-2 space-y-1 text-sm">
              {[...g8020].map((cc) => <li key={cc} className="flex justify-between gap-2"><span className="truncate">{d.nomeCliente(cc)}</span><span className="shrink-0 tabular-nums text-slate-500">{numero(((tot12.get(cc) ?? 0) / total12) * 100, 1)}%</span></li>)}
            </ul>
          </Card>
          <Card className="p-5">
            <CardTitle>Produtos de {rotMes}</CardTitle>
            {topProd.length === 0 ? <p className="mt-2 text-sm text-slate-500">Nenhuma venda neste mês.</p> : (
              <ul className="mt-2 space-y-1 text-sm">
                {topProd.map(([p, o]) => <li key={p} className="flex justify-between gap-2"><span className="truncate" title={p}>{p}</span><span className="shrink-0 tabular-nums text-slate-500">{numero(o.kg / 1000, 1)} t</span></li>)}
              </ul>
            )}
            <Link to="/relacao-faturamento" className="mt-3 inline-block text-xs font-medium text-brand-700 hover:underline">Relação de faturamento →</Link>
          </Card>
        </div>
      </div>
    </>
  );
}
