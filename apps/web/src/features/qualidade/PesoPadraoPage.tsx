// FOR-POP 5 1.9 — Planilha de monitoramento do peso padrão.
// Semanalmente, cada balança dos ensaques é conferida com o peso padrão (5 kg).
// Desvio acima de 10% do padrão (0,5 kg em 5 kg): balança fora de uso,
// avisar Manutenção e Qualidade.
import { useState, type FormEvent } from 'react';
import { listInstrumentos, listVerificacoesPesoPadrao, criarVerificacaoPesoPadrao } from '../../lib/db';
import { useAsync } from '../../lib/useAsync';
import { useAuth } from '../../lib/auth';
import { formatarData, hojeLocalISO } from '../../lib/format';
import { PageHeader, Card, Button, Field, TextInput, Select, Spinner, ErroCarregamento, EmptyState } from '../../components/ui';
import { ArrastarRolagem } from '../../components/ArrastarRolagem';
import { useToast } from '../../components/Toast';

const LIMITE = 0.1; // 10% do peso padrão
const DIA = 86_400_000;
const kg = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const foraDoLimite = (padrao: number, verificado: number) => Math.abs(verificado - padrao) > padrao * LIMITE + 1e-9;

export function PesoPadraoPage() {
  const { session } = useAuth();
  const toast = useToast();
  const [rec, setRec] = useState(0);
  const { data, loading, error } = useAsync(async () => {
    const [instr, regs] = await Promise.all([listInstrumentos(), listVerificacoesPesoPadrao()]);
    // Balanças de processo: as dos ensaques (as demais seguem só a calibração).
    const balancas = instr.filter((i) => /balan/i.test(i.nome) && /ensaque/i.test(i.area ?? ''));
    return { balancas, regs, porId: new Map(instr.map((i) => [i.id, i])) };
  }, [rec]);
  const agora = new Date();
  const [f, setF] = useState({ instrumento_id: '', data: hojeLocalISO(), hora: agora.toTimeString().slice(0, 5), peso_padrao: '5', peso_verificado: '', responsavel: '', observacao: '' });
  const [salvando, setSalvando] = useState(false);

  if (error) return <ErroCarregamento mensagem={error} />;
  if (loading || !data) return <div className="flex justify-center py-20"><Spinner className="h-7 w-7 text-brand-600" /></div>;
  const { balancas, regs, porId } = data;

  // Situação da semana: última verificação de cada balança.
  const ultima = new Map<string, (typeof regs)[number]>();
  for (const r of regs) if (!ultima.has(r.instrumento_id)) ultima.set(r.instrumento_id, r);
  const hoje = new Date(`${hojeLocalISO()}T12:00:00`).getTime();
  const situacao = balancas.map((b) => {
    const u = ultima.get(b.id);
    const dias = u ? Math.round((hoje - new Date(`${u.data}T12:00:00`).getTime()) / DIA) : null;
    return { b, u, dias, atrasada: dias == null || dias > 7, fora: u ? foraDoLimite(u.peso_padrao, u.peso_verificado) : false };
  });

  const padrao = Number(f.peso_padrao.replace(',', '.'));
  const verif = Number(f.peso_verificado.replace(',', '.'));
  const temValor = f.peso_verificado.trim() !== '' && Number.isFinite(verif);
  const desvio = temValor ? verif - padrao : null;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!f.instrumento_id || !temValor || !f.responsavel.trim()) { toast.erro('Preencha balança, peso verificado e responsável.'); return; }
    setSalvando(true);
    try {
      await criarVerificacaoPesoPadrao({
        instrumento_id: f.instrumento_id, data: f.data, hora: f.hora, peso_padrao: padrao, peso_verificado: verif,
        responsavel: f.responsavel.trim(), observacao: f.observacao.trim() || null,
      });
      toast.sucesso(foraDoLimite(padrao, verif) ? 'Registrado. Balança FORA do limite: tirar de uso e avisar Manutenção e Qualidade.' : 'Verificação registrada.');
      setF({ ...f, instrumento_id: '', peso_verificado: '', observacao: '' });
      setRec((n) => n + 1);
    } catch (err) { toast.erro(err instanceof Error ? err.message : 'Falha ao salvar.'); }
    finally { setSalvando(false); }
  }

  return (
    <>
      <PageHeader grupo="Qualidade" title="Monitoramento do peso padrão" subtitle="FOR-POP 5 1.9 — verificação das balanças dos ensaques (1x por semana)"
        action={<Button variant="outline" onClick={() => window.print()}>Imprimir</Button>} />

      <Card className="mb-4 p-4 text-sm text-slate-600 print:hidden">
        Semanalmente, verifique a calibragem das balanças dos ensaques com o peso padrão. Se o desvio for superior a <b>10% do peso padrão</b> (0,5 kg no peso de 5 kg),
        a balança deve ser <b>colocada em desuso</b> e a Manutenção e a Qualidade devem ser comunicadas imediatamente.
      </Card>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        {situacao.map(({ b, u, dias, atrasada, fora }) => (
          <Card key={b.id} className={`p-4 ${fora ? 'border-red-300 bg-red-50' : atrasada ? 'border-amber-300' : ''}`}>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{b.area}</p>
            <p className="font-mono text-sm text-slate-800">{b.codigo}</p>
            <p className={`mt-1 text-sm font-semibold ${fora ? 'text-red-700' : atrasada ? 'text-amber-700' : 'text-emerald-700'}`}>
              {fora ? 'Fora do limite — em desuso' : u ? (atrasada ? `Verificar: última há ${dias} dias` : `Em dia · ${formatarData(u.data)}`) : 'Nunca verificada'}
            </p>
          </Card>
        ))}
      </div>

      <Card className="mb-4 p-5 print:hidden">
        <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Balança"><Select value={f.instrumento_id} onChange={(e) => setF({ ...f, instrumento_id: e.target.value })}>
            <option value="">Escolha…</option>{balancas.map((b) => <option key={b.id} value={b.id}>{b.codigo} — {b.area}</option>)}
          </Select></Field>
          <Field label="Data"><TextInput type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} /></Field>
          <Field label="Hora"><TextInput type="time" value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })} /></Field>
          <Field label="Responsável"><TextInput value={f.responsavel} placeholder={session?.user.email?.split('@')[0]} onChange={(e) => setF({ ...f, responsavel: e.target.value })} /></Field>
          <Field label="Peso padrão (kg)"><TextInput inputMode="decimal" value={f.peso_padrao} onChange={(e) => setF({ ...f, peso_padrao: e.target.value })} /></Field>
          <Field label="Peso verificado (kg)"><TextInput inputMode="decimal" value={f.peso_verificado} onChange={(e) => setF({ ...f, peso_verificado: e.target.value })} /></Field>
          <Field label="Desvio (kg)">
            <p className={`rounded-lg border px-3 py-2 text-sm font-semibold tabular-nums ${desvio == null ? 'border-slate-200 text-slate-400' : foraDoLimite(padrao, verif) ? 'border-red-300 bg-red-50 text-red-700' : 'border-emerald-300 bg-emerald-50 text-emerald-700'}`}>
              {desvio == null ? '—' : `${desvio > 0 ? '+' : ''}${kg(desvio)} ${foraDoLimite(padrao, verif) ? '· FORA (desuso)' : '· OK'}`}
            </p>
          </Field>
          <Field label="Observação / ação"><TextInput value={f.observacao} onChange={(e) => setF({ ...f, observacao: e.target.value })} /></Field>
          <div className="sm:col-span-2 lg:col-span-4"><Button type="submit" loading={salvando}>Registrar verificação</Button></div>
        </form>
      </Card>

      <div className="mb-3 hidden print:block">
        <div className="flex items-start justify-between border border-slate-800 p-2 text-[11px]">
          <div><b>INDÚSTRIA E COMÉRCIO DE ALIMENTOS SUMARÉ</b><br />PLANILHA DE MONITORAMENTO DO PESO PADRÃO · FREQUÊNCIA: 1 X NA SEMANA</div>
          <div className="text-right"><b>FOR-POP 5 1.9</b><br />Rev. 00</div>
        </div>
      </div>

      {regs.length === 0 ? <EmptyState title="Nenhuma verificação registrada" /> : (
        <Card className="p-0">
          <ArrastarRolagem className="max-h-[60vh] print:max-h-none">
            <table className="min-w-full whitespace-nowrap text-sm tabular-nums">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>
                <th className="px-3 py-2 text-left">Data</th><th className="px-3 py-2 text-left">Hora</th><th className="px-3 py-2 text-left">Balança</th><th className="px-3 py-2 text-left">Setor</th>
                <th className="px-3 py-2 text-right">Peso padrão (kg)</th><th className="px-3 py-2 text-right">Peso verificado (kg)</th><th className="px-3 py-2 text-right">Desvio (kg)</th><th className="px-3 py-2 text-left">Responsável</th><th className="px-3 py-2 text-left">Observação</th>
              </tr></thead>
              <tbody>{regs.map((r) => {
                const b = porId.get(r.instrumento_id); const fora = foraDoLimite(r.peso_padrao, r.peso_verificado);
                return (
                  <tr key={r.id} className={`border-t border-slate-100 ${fora ? 'bg-red-50' : ''}`}>
                    <td className="px-3 py-1.5">{formatarData(r.data)}</td><td className="px-3 py-1.5">{r.hora.slice(0, 5)}</td>
                    <td className="px-3 py-1.5 font-mono text-xs">{b?.codigo ?? '—'}</td><td className="px-3 py-1.5">{b?.area ?? '—'}</td>
                    <td className="px-3 py-1.5 text-right">{kg(r.peso_padrao)}</td><td className="px-3 py-1.5 text-right">{kg(r.peso_verificado)}</td>
                    <td className={`px-3 py-1.5 text-right font-semibold ${fora ? 'text-red-700' : ''}`}>{kg(r.peso_verificado - r.peso_padrao)}{fora ? ' ⚠' : ''}</td>
                    <td className="px-3 py-1.5">{r.responsavel}</td><td className="px-3 py-1.5 text-slate-500">{r.observacao ?? ''}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </ArrastarRolagem>
        </Card>
      )}
    </>
  );
}
