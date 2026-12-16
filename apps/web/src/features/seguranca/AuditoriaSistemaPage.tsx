import { Fragment, useState } from 'react';
import { useAsync } from '../../lib/useAsync';
import {
  listTrilha, listAcessos, listArquivosRegistro, listArquivosArmazenados, hashDoArmazenado,
  registrarArquivoAntigo, sha256Hex, type ArquivoRegistro,
} from '../../lib/db';
import { useAuth } from '../../lib/auth';
import { PageHeader, Card, Button, Field, TextInput, Select, Spinner, ErroCarregamento } from '../../components/ui';
import { ArrastarRolagem } from '../../components/ArrastarRolagem';

type Aba = 'alteracoes' | 'acessos' | 'arquivos';
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
const ACAO: Record<string, string> = { inclusao: 'Inclusão', alteracao: 'Alteração', exclusao: 'Exclusão' };
const EVENTO: Record<string, string> = {
  login: 'Entrou', logout: 'Saiu', senha_alterada: 'Trocou a senha',
  duas_etapas_ativada: 'Ativou duas etapas', duas_etapas_removida: 'Desligou duas etapas',
};
const BUCKET: Record<string, string> = { fornecedores: 'Fornecedores', 'os-anexos': 'Ordens de serviço', 'documentos-empresa': 'Documentos da empresa', calibracao: 'Calibração' };

export function AuditoriaSistemaPage() {
  const { perfis } = useAuth();
  const [aba, setAba] = useState<Aba>('alteracoes');
  if (!perfis.some((p) => ['gestao', 'qualidade', 'administrador'].includes(p))) {
    return <><PageHeader title="Auditoria do sistema" /><Card className="p-6 text-sm text-slate-600">Disponível para Gestão, Qualidade e Administrador.</Card></>;
  }
  return (
    <>
      <PageHeader title="Auditoria do sistema" subtitle="Quem alterou o quê, quem entrou no sistema e a integridade dos arquivos anexados" />
      <div className="mb-4 flex flex-wrap gap-2">
        {([['alteracoes', 'Trilha de alterações'], ['acessos', 'Acessos'], ['arquivos', 'Integridade dos arquivos']] as [Aba, string][]).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setAba(k)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${aba === k ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>{l}</button>
        ))}
      </div>
      {aba === 'alteracoes' && <Trilha />}
      {aba === 'acessos' && <Acessos />}
      {aba === 'arquivos' && <Arquivos />}
    </>
  );
}

function Trilha() {
  const [f, setF] = useState({ de: '', ate: '', tabela: '', acao: '', usuario: '' });
  const [pag, setPag] = useState(0);
  const [aberto, setAberto] = useState<number | null>(null);
  const { data, loading, error } = useAsync(() => listTrilha(f, pag), [f, pag]);
  const mudar = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setPag(0); };
  if (error) return <ErroCarregamento mensagem={error} />;
  const paginas = Math.max(1, Math.ceil((data?.total ?? 0) / 100));
  return (
    <>
      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="De"><TextInput type="date" value={f.de} onChange={(e) => mudar({ de: e.target.value })} /></Field>
          <Field label="Até"><TextInput type="date" value={f.ate} onChange={(e) => mudar({ ate: e.target.value })} /></Field>
          <Field label="Tabela"><TextInput placeholder="ex.: ordens, lotes" value={f.tabela} onChange={(e) => mudar({ tabela: e.target.value.trim() })} /></Field>
          <Field label="Ação"><Select value={f.acao} onChange={(e) => mudar({ acao: e.target.value })}><option value="">Todas</option><option value="inclusao">Inclusão</option><option value="alteracao">Alteração</option><option value="exclusao">Exclusão</option></Select></Field>
          <Field label="Usuário"><TextInput placeholder="e-mail ou nome" value={f.usuario} onChange={(e) => mudar({ usuario: e.target.value })} /></Field>
        </div>
      </Card>
      <Card className="p-0">
        {loading && !data ? <div className="flex justify-center py-10"><Spinner className="h-6 w-6 text-brand-600" /></div> : (
          <ArrastarRolagem className="max-h-[70vh]">
            <table className="min-w-full whitespace-nowrap text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>
                <th className="px-3 py-2 text-left">Quando</th><th className="px-3 py-2 text-left">Usuário</th><th className="px-3 py-2 text-left">Ação</th><th className="px-3 py-2 text-left">Onde</th><th className="px-3 py-2 text-left">Campos</th>
              </tr></thead>
              <tbody>{data?.linhas.map((r) => (
                <Fragment key={r.id}>
                  <tr className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" onClick={() => setAberto(aberto === r.id ? null : r.id)}>
                    <td className="px-3 py-1.5 tabular-nums">{dataHora(r.em)}</td>
                    <td className="px-3 py-1.5">{r.usuario_nome ?? '—'}</td>
                    <td className="px-3 py-1.5"><span className={`rounded-full px-2 text-xs font-semibold ${r.acao === 'exclusao' ? 'bg-red-100 text-red-700' : r.acao === 'inclusao' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}`}>{ACAO[r.acao]}</span></td>
                    <td className="px-3 py-1.5 text-slate-600">{r.esquema}.{r.tabela}</td>
                    <td className="max-w-[360px] truncate px-3 py-1.5 text-slate-500">{r.campos?.join(', ') ?? '—'}</td>
                  </tr>
                  {aberto === r.id && (
                    <tr className="bg-slate-50"><td colSpan={5} className="whitespace-normal px-3 py-2 text-xs">
                      <p className="mb-1 text-slate-500">Registro {r.registro_id}</p>
                      <table className="w-full"><tbody>
                        {(r.acao === 'alteracao' ? r.campos ?? [] : Object.keys((r.depois ?? r.antes) ?? {})).map((c) => (
                          <tr key={c} className="border-t border-slate-200"><td className="py-1 pr-3 font-semibold text-slate-700">{c}</td>
                            <td className="py-1 pr-3 text-red-700">{r.antes ? JSON.stringify(r.antes[c]) : ''}</td>
                            <td className="py-1 text-emerald-700">{r.depois ? JSON.stringify(r.depois[c]) : ''}</td></tr>
                        ))}
                      </tbody></table>
                    </td></tr>
                  )}
                </Fragment>
              ))}</tbody>
            </table>
          </ArrastarRolagem>
        )}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
          <span>{data?.total ?? 0} registro(s) · clique numa linha para ver antes e depois · só inclusão: ninguém apaga nem altera esta trilha pelo sistema</span>
          <span className="flex items-center gap-2">
            <Button variant="outline" disabled={pag === 0} onClick={() => setPag(pag - 1)}>‹</Button>{pag + 1}/{paginas}
            <Button variant="outline" disabled={pag >= paginas - 1} onClick={() => setPag(pag + 1)}>›</Button>
          </span>
        </div>
      </Card>
    </>
  );
}

function Acessos() {
  const { data, loading, error } = useAsync(() => listAcessos(), []);
  if (error) return <ErroCarregamento mensagem={error} />;
  if (loading || !data) return <div className="flex justify-center py-10"><Spinner className="h-6 w-6 text-brand-600" /></div>;
  return (
    <Card className="p-0">
      <ArrastarRolagem className="max-h-[70vh]">
        <table className="min-w-full whitespace-nowrap text-sm">
          <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2 text-left">Quando</th><th className="px-3 py-2 text-left">Usuário</th><th className="px-3 py-2 text-left">Evento</th><th className="px-3 py-2 text-left">Navegador / aparelho</th></tr></thead>
          <tbody>{data.map((a, i) => (
            <tr key={i} className="border-t border-slate-100"><td className="px-3 py-1.5 tabular-nums">{dataHora(a.em)}</td><td className="px-3 py-1.5">{a.email ?? '—'}</td><td className="px-3 py-1.5">{EVENTO[a.evento] ?? a.evento}</td><td className="max-w-[420px] truncate px-3 py-1.5 text-xs text-slate-500" title={a.navegador ?? ''}>{a.navegador}</td></tr>
          ))}</tbody>
        </table>
        {!data.length && <p className="p-6 text-center text-sm text-slate-500">Nenhum acesso registrado ainda. Os registros começam a partir de agora.</p>}
      </ArrastarRolagem>
    </Card>
  );
}

type Resultado = { reg: ArquivoRegistro; ok: boolean | null; erro?: string };
function Arquivos() {
  const [rec, setRec] = useState(0);
  const dados = useAsync(async () => {
    const [reg, arm] = await Promise.all([listArquivosRegistro(), listArquivosArmazenados()]);
    const chave = new Set(reg.map((r) => `${r.bucket}/${r.path}`));
    return { reg, semRegistro: arm.filter((a) => !chave.has(`${a.bucket}/${a.path}`)) };
  }, [rec]);
  const [progresso, setProgresso] = useState<string | null>(null);
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [conferido, setConferido] = useState<{ nome: string; hash: string; achado: ArquivoRegistro | null } | null>(null);

  if (dados.error) return <ErroCarregamento mensagem={dados.error} />;
  if (dados.loading || !dados.data) return <div className="flex justify-center py-10"><Spinner className="h-6 w-6 text-brand-600" /></div>;
  const { reg, semRegistro } = dados.data;

  const verificarTodos = async () => {
    const out: Resultado[] = [];
    for (let i = 0; i < reg.length; i++) {
      setProgresso(`Conferindo ${i + 1} de ${reg.length}…`);
      const r = reg[i]!;
      try { out.push({ reg: r, ok: (await hashDoArmazenado(r.bucket, r.path)) === r.sha256 }); }
      catch (e) { out.push({ reg: r, ok: null, erro: e instanceof Error ? e.message : String(e) }); }
    }
    setResultados(out); setProgresso(null);
  };
  const registrarAntigos = async () => {
    for (let i = 0; i < semRegistro.length; i++) {
      const a = semRegistro[i]!;
      setProgresso(`Registrando ${i + 1} de ${semRegistro.length}…`);
      try { await registrarArquivoAntigo(a.bucket, a.path, await hashDoArmazenado(a.bucket, a.path), a.tamanho); } catch { /* segue */ }
    }
    setProgresso(null); setRec((n) => n + 1);
  };
  const conferirLocal = async (file: File) => {
    const hash = await sha256Hex(await file.arrayBuffer());
    setConferido({ nome: file.name, hash, achado: reg.find((r) => r.sha256 === hash) ?? null });
  };
  const alterados = resultados?.filter((r) => r.ok === false) ?? [];

  return (
    <div className="space-y-4">
      <Card className="p-5 text-sm text-slate-700">
        <p>Cada anexo enviado ganha uma <b>impressão digital</b> (código SHA-256) no momento do envio. Se o arquivo guardado for trocado ou adulterado, a impressão digital deixa de bater.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs uppercase text-slate-400">Arquivos com impressão digital</p><p className="text-xl font-bold">{reg.length}</p></div>
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs uppercase text-slate-400">Anteriores, ainda sem registro</p><p className="text-xl font-bold">{semRegistro.length}</p></div>
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs uppercase text-slate-400">Última conferência</p><p className="text-xl font-bold">{resultados ? (alterados.length ? `${alterados.length} alterado(s)` : 'Tudo íntegro') : '—'}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => void verificarTodos()} disabled={!!progresso || !reg.length}>Conferir todos os arquivos</Button>
          {semRegistro.length > 0 && <Button variant="outline" onClick={() => void registrarAntigos()} disabled={!!progresso}>Registrar os {semRegistro.length} arquivos anteriores</Button>}
          <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Conferir um arquivo do computador
            <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void conferirLocal(f); e.target.value = ''; }} />
          </label>
          {progresso && <span className="self-center text-slate-500">{progresso}</span>}
        </div>
        {conferido && (
          <p className={`mt-3 rounded-lg p-3 ${conferido.achado ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
            {conferido.achado
              ? <>"{conferido.nome}" é <b>idêntico</b> ao arquivo anexado em {dataHora(conferido.achado.enviado_em)} ({BUCKET[conferido.achado.bucket] ?? conferido.achado.bucket}: {conferido.achado.nome_original}).</>
              : <>"{conferido.nome}" <b>não corresponde</b> a nenhum arquivo anexado no sistema — é diferente do original ou nunca foi enviado.</>}
          </p>
        )}
      </Card>
      {resultados && (
        <Card className="p-0">
          <ArrastarRolagem className="max-h-[60vh]">
            <table className="min-w-full whitespace-nowrap text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2 text-left">Situação</th><th className="px-3 py-2 text-left">Onde</th><th className="px-3 py-2 text-left">Arquivo</th><th className="px-3 py-2 text-left">Registrado em</th><th className="px-3 py-2 text-left">SHA-256</th></tr></thead>
              <tbody>{[...resultados].sort((a, b) => Number(a.ok) - Number(b.ok)).map((r) => (
                <tr key={`${r.reg.bucket}/${r.reg.path}`} className="border-t border-slate-100">
                  <td className="px-3 py-1.5">{r.ok === true ? <span className="rounded-full bg-emerald-100 px-2 text-xs font-semibold text-emerald-800">Íntegro</span> : r.ok === false ? <span className="rounded-full bg-red-100 px-2 text-xs font-semibold text-red-700">ALTERADO</span> : <span className="rounded-full bg-amber-100 px-2 text-xs font-semibold text-amber-800" title={r.erro}>Não encontrado</span>}</td>
                  <td className="px-3 py-1.5">{BUCKET[r.reg.bucket] ?? r.reg.bucket}</td>
                  <td className="max-w-[320px] truncate px-3 py-1.5">{r.reg.nome_original}</td>
                  <td className="px-3 py-1.5 tabular-nums">{dataHora(r.reg.enviado_em)}{r.reg.registrado_depois && <span className="ml-1 text-xs text-slate-400">(registro posterior)</span>}</td>
                  <td className="px-3 py-1.5 font-mono text-[11px] text-slate-400">{r.reg.sha256.slice(0, 16)}…</td>
                </tr>
              ))}</tbody>
            </table>
          </ArrastarRolagem>
        </Card>
      )}
    </div>
  );
}
