// Impressão dos formulários da Qualidade no layout do papel: cabeçalho com a
// empresa, o código e a versão do formulário — o que a auditoria pede.
// Página cheia, fora do Layout, como a impressão do laudo.
//   /imprimir/forno/:registroId        FOR PQSA 8
//   /imprimir/detector/:dia            FOR PQSA 11 1.2
//   /imprimir/imas/:dia                FOR PQSA 09 1.3
//   /imprimir/carga/:recebimentoId     FOR POP 09 1.2 + 1.5
//   /imprimir/expedicao/:cargaId       FOR POP 14 1.1
//   /imprimir/homologacao/:id          FOR POP 07 1.1
//   /imprimir/ferramentas/:colab~ano-mes~lista  Check-list do uso de ferramentas (manutenção)
//   /imprimir/fechamento/:loteCodigo   FOR-CQ-001 (General Mills) / FOR-CQ-002 (Pódium)
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getFornoRegistro, listLeiturasForno, listPontosControle, getLote, listDetectoresMetais, listVerificacoesDmDoDia,
  listImas, listVerificacoesImaDoDia, getRecebimento, getCarregamento, getCliente, getHomologacao, getFornecedor,
  nomeDoUsuario, getFechamentoDoLote, listColaboradoresPcm, listFerramentasPcm, listEstadosChecklist,
} from '../../lib/db';
import { useAsync } from '../../lib/useAsync';
import { formatarData, formatarDataHora } from '../../lib/format';
import {
  desviosLeituraForno, TIPO_TESTE_DM_LABEL, AREAS_IMA, ITENS_INSPECAO_CARGA, TIPO_MP_LABEL, SECOES_EXPEDICAO,
  LIBERACAO_CARGA_LABEL, blocosAplicaveis, resumoHomologacao, STATUS_HOMOLOGACAO_LABEL,
  fechamentoDoLote, limiteTexto, diasNoMes, TIPO_FARINHA_LABEL, TURNO_ANALISE_LABEL,
} from '@sistema/domain';
import type { TipoFarinha, TurnoAnalise } from '@sistema/domain';
import { Spinner, ErroCarregamento } from '../../components/ui';
import logoBepi from '../../assets/logo-bepi.png';

const EMPRESA = 'INDÚSTRIA E COMÉRCIO DE ALIMENTOS SUMARÉ';
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const R = { c: 'C', nc: 'NC', na: 'N/A' } as const;

function Folha({ codigo, versao, titulo, children, paisagem = false }: { codigo: string; versao: string; titulo: string; children: ReactNode; paisagem?: boolean }) {
  const navegar = useNavigate();
  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      {paisagem && <style>{'@page { size: A4 landscape; margin: 8mm; }'}</style>}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 print:hidden">
        <button type="button" onClick={() => navegar(-1)} className="text-sm text-slate-500 hover:text-slate-800">← Voltar</button>
        <button type="button" onClick={() => window.print()}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Imprimir / Salvar PDF
        </button>
      </div>
      <div className={`mx-auto my-6 ${paisagem ? 'max-w-[297mm]' : 'max-w-[210mm]'} bg-white p-8 text-[12px] text-slate-900 shadow-sm print:my-0 print:p-4 print:shadow-none`}>
        <header className="mb-4 grid grid-cols-[1fr_auto] border border-slate-400">
          <div className="border-r border-slate-400 px-3 py-2">
            <p className="font-bold">{EMPRESA}</p>
            <p className="mt-1 text-[13px] font-semibold uppercase">{titulo}</p>
          </div>
          <div className="px-3 py-2 text-right">
            <p className="font-bold">{codigo}</p>
            <p>{versao}</p>
          </div>
        </header>
        {children}
        <p className="mt-6 text-[10px] text-slate-400">Emitido pelo sistema em {formatarDataHora(new Date().toISOString())}.</p>
      </div>
    </div>
  );
}

function Tabela({ cab, linhas }: { cab: string[]; linhas: ReactNode[][] }) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr>{cab.map((c) => <th key={c} className="border border-slate-400 bg-slate-100 px-1.5 py-1 text-left text-[10.5px] font-semibold uppercase">{c}</th>)}</tr>
      </thead>
      <tbody>
        {linhas.length === 0 && <tr><td colSpan={cab.length} className="border border-slate-400 px-1.5 py-2 text-center text-slate-400">Sem registros.</td></tr>}
        {linhas.map((l, i) => (
          <tr key={i}>{l.map((c, j) => <td key={j} className="border border-slate-400 px-1.5 py-1 align-top">{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

function Campos({ itens }: { itens: [string, ReactNode][] }) {
  return (
    <dl className="mb-3 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
      {itens.map(([t, v]) => (
        <div key={t} className="flex gap-1.5"><dt className="font-semibold">{t}:</dt><dd>{v || '—'}</dd></div>
      ))}
    </dl>
  );
}

function Assinatura({ rotulo, nome, quando }: { rotulo: string; nome?: string | null; quando?: string | null }) {
  return (
    <p className="mt-3"><span className="font-semibold">{rotulo}:</span> {nome ?? '______________________________'}{quando ? ` · ${formatarDataHora(quando)}` : ''}</p>
  );
}

export function ImprimirFormularioPage() {
  const { tipo = '', id = '' } = useParams();
  const { data, loading, error } = useAsync(() => carregar(tipo, id), [tipo, id]);
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner className="h-7 w-7 text-brand-600" /></div>;
  if (error) return <ErroCarregamento mensagem={error} />;
  if (!data) return <div className="p-10 text-sm text-red-600">Registro não encontrado.</div>;
  return data;
}

// Check-list do uso de ferramentas no modelo da planilha (BEPI Mataruco):
// uma única folha A4 em pé. A altura da linha sai do número de ferramentas,
// para a lista inteira caber numa página só.
const MESES_CK = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

function ChecklistFerramentasFolha({ colab, ano, mes, ferramentas, estados }: {
  colab: { nome: string; setor: string | null };
  ano: number;
  mes: number;
  ferramentas: { id: string; nome: string; qty: number | null }[];
  estados: { ferramenta_id: string; dia: number; estado: string }[];
}) {
  const navegar = useNavigate();
  // Ocupa a folha inteira: testa a letra das linhas de ferramentas da maior
  // para a menor e fica com a maior que ainda cabe na altura útil do A4 deitado
  // (297 mm − 12 mm de margem ≈ 1077 px, folha em pé). A medida é feita direto no DOM, antes
  // de pintar, então a tela não pisca.
  const ALTURA_UTIL = 1054;
  const folha = useRef<HTMLDivElement>(null);
  const [fonte, setFonte] = useState(10);
  useLayoutEffect(() => {
    const ajustar = () => {
      const el = folha.current;
      if (!el) return;
      // Na impressão a folha perde o respiro da tela; mede como impressa.
      const imprimindo = window.matchMedia('print').matches;
      const limite = imprimindo ? ALTURA_UTIL : ALTURA_UTIL + 23;
      let melhor = 7;
      for (let f = 22; f >= 7; f -= 0.5) {
        el.style.setProperty('--fl', `${f}px`);
        if (el.scrollHeight <= limite) { melhor = f; break; }
      }
      el.style.setProperty('--fl', `${melhor}px`);
      setFonte(melhor);
    };
    ajustar();
    window.addEventListener('beforeprint', ajustar);
    return () => window.removeEventListener('beforeprint', ajustar);
  }, [ferramentas.length]);
  const dias = Array.from({ length: 31 }, (_, i) => i + 1);
  const noMes = diasNoMes(ano, mes);
  const marca = new Map(estados.map((e) => [`${e.ferramenta_id}|${e.dia}`, e.estado]));
  const conformeNoDia = (d: number) => {
    const v = ferramentas.map((f) => marca.get(`${f.id}|${d}`));
    if (v.length === 0 || v.some((x) => !x)) return '';
    return v.every((x) => x === 'C') ? 'S' : v.some((x) => x === 'NC') ? 'N' : '';
  };
  // Área útil da folha em pé (297 mm − margens − cabeçalho − rodapé).
  // A fonte ocupa quase toda a altura da linha (1 mm ≈ 3,78 px na impressão).
  const b = 'border border-black';
  // Sem o respiro padrão das células (1 px em cima e embaixo): em 50 linhas
  // isso é ~100 px que viram letra maior.
  const cel = `${b} py-0 text-center align-middle`;
  const linha = { fontSize: 'var(--fl)', lineHeight: 1.05 };
  // Colunas dos dias são estreitas na folha em pé: "NC" precisa caber.
  const dia = { fontSize: 'min(var(--fl), 11px)' };
  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <style>{'@page { size: A4 portrait; margin: 6mm; }'}</style>
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 print:hidden">
        <button type="button" onClick={() => navegar(-1)} className="text-sm text-slate-500 hover:text-slate-800">← Voltar</button>
        <button type="button" onClick={() => window.print()} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Imprimir / Salvar PDF
        </button>
      </div>
      <div ref={folha} className="folha-ck mx-auto my-6 w-[204mm] bg-white p-[3mm] text-black shadow-sm print:m-0 print:w-full print:p-0 print:shadow-none" style={{ fontFamily: 'Arial, sans-serif' }}>
        <table className="w-full border-collapse" style={{ tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: `${Math.min(62, Math.max(42, fonte * 3.6))}mm` }} />
            <col style={{ width: '7mm' }} />
            {dias.map((d) => <col key={d} />)}
          </colgroup>
          <tbody>
            <tr>
              <td colSpan={2} className={`${b} p-1 text-center`} style={{ height: '13mm' }}><img src={logoBepi} alt="BEPI Mataruco" className="mx-auto h-[10mm]" /></td>
              <td colSpan={24} className={`${b} text-center text-[12px] font-bold`}>CHECK-LIST DO USO DE FERRAMENTAS</td>
              <td colSpan={7} className={`${b} text-center text-[12px]`}>FOR - POP 5 1.1</td>
            </tr>
            {([['NOME', colab.nome, 'MÊS', MESES_CK.map((m, i) => `${m}(${i + 1 === mes ? 'X' : ' '})`).join(' ')],
              ['MATRÍCULA', '', 'ANO', String(ano)], ['SETOR', colab.setor ?? '', 'UNIDADE', ''], ['RESPONSÁVEL', '', 'TURNO', '']] as const).map(([r1, v1, r2, v2]) => (
              <tr key={r1} style={{ fontSize: '10px', lineHeight: 1.2 }}>
                <td colSpan={17} className={`${b} px-0.5`}><b>{r1}:</b> {v1}</td>
                <td colSpan={16} className={`${b} px-0.5`}><b>{r2}:</b> {v2}</td>
              </tr>
            ))}
            <tr style={{ fontSize: '8px' }} className="font-bold">
              <td className={`${b} px-0.5`}>LISTA DE FERRAMENTAS</td>
              <td className={cel}>QTD</td>
              {dias.map((d) => <td key={d} className={cel}>{String(d).padStart(2, '0')}</td>)}
            </tr>
            {ferramentas.map((f) => (
              <tr key={f.id} style={linha}>
                <td className={`${b} overflow-hidden whitespace-nowrap px-0.5 py-0`}>{f.nome}</td>
                <td className={cel}>{f.qty ?? ''}</td>
                {dias.map((d) => {
                  const e = d <= noMes ? marca.get(`${f.id}|${d}`) : undefined;
                  return <td key={d} style={dia} className={`${cel} ${d > noMes ? 'bg-slate-200' : ''} ${e === 'NC' ? 'font-bold' : ''}`}>{e ?? ''}</td>;
                })}
              </tr>
            ))}
            <tr style={linha} className="font-bold">
              <td colSpan={2} className={`${b} overflow-hidden whitespace-nowrap px-0.5`}>TODAS CONFORMES?</td>
              {dias.map((d) => <td key={d} style={dia} className={cel}>{d <= noMes ? conformeNoDia(d) : ''}</td>)}
            </tr>
            <tr style={{ fontSize: '9px' }}>
              <td colSpan={33} className={`${b} text-center`}>
                Preencher os campos com <b>C (Conforme)</b>, <b>NC (Não Conforme)</b>, <b>F (Folga)</b>, <b>FE (Férias)</b>, <b>A (Atestado)</b> — quando houver <b>NC</b> reportar ao responsável o ocorrido
              </td>
            </tr>
            <tr style={{ fontSize: '10px', height: '6mm' }}><td colSpan={33} className={`${b} px-0.5 align-top`}>Observações:</td></tr>
            <tr style={{ fontSize: '10px', height: '12mm' }}>
              <td colSpan={33} className={`${b} px-1 align-bottom`}>
                <div className="flex flex-wrap justify-between gap-x-4">
                  <span>Assinatura Colaborador: ______________________________</span><span>Data: ___/___/______</span>
                  <span>Assinatura Responsável: ______________________________</span><span>Data: ___/___/______</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

const num = (v: number | null) => (v == null ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: 3 }));

async function carregar(tipo: string, id: string): Promise<ReactNode | null> {
  switch (tipo) {
    case 'ferramentas': {
      const [colabId = '', periodo = '', lista = 'todas'] = id.split('~');
      const [ano, mes] = periodo.split('-').map(Number);
      if (!ano || !mes) return null;
      const [colabs, todas, estados] = await Promise.all([listColaboradoresPcm(), listFerramentasPcm(), listEstadosChecklist(colabId, ano, mes)]);
      const colab = colabs.find((c) => c.id === colabId);
      if (!colab) return null;
      const ferramentas = todas.filter((f) => !f.caixa && (lista === 'todas' || f.tipo === lista));
      return <ChecklistFerramentasFolha colab={colab} ano={ano} mes={mes} ferramentas={ferramentas} estados={estados} />;
    }
    case 'fechamento': {
      const codigo = decodeURIComponent(id).toUpperCase();
      const { analises, valores } = await getFechamentoDoLote(codigo);
      if (analises.length === 0) return null;
      const a0 = analises[0]!;
      const cliente = a0.cliente_id ? await getCliente(a0.cliente_id) : null;
      const podium = /p[oó]dium/i.test(cliente?.nome ?? '');
      const resumo = fechamentoDoLote(analises, valores);
      const ensaios = resumo.ensaios.map((e) => e.ensaio);
      // Limite de cada ensaio como estava na análise (snapshot).
      const limite = new Map(valores.map((v) => [v.ensaio, limiteTexto(v)]));
      const porAnalise = new Map<string, Map<string, (typeof valores)[number]>>();
      for (const v of valores) {
        const m = porAnalise.get(v.analise_id) ?? new Map();
        m.set(v.ensaio, v);
        porAnalise.set(v.analise_id, m);
      }
      const datas = analises.map((a) => a.data).sort();
      return (
        <Folha codigo={podium ? 'FOR-CQ-002' : 'FOR-CQ-001'} versao={podium ? 'Ver 0.1' : 'Rev. 01'}
          titulo={`Controle de análise de fechamento de lote — ${codigo}`}>
          <Campos itens={[['Cliente', cliente?.nome], ['Produto', a0.tipo_farinha ? TIPO_FARINHA_LABEL[a0.tipo_farinha as TipoFarinha] : null],
            ['Lote', codigo], ['Período', datas[0] === datas[datas.length - 1] ? formatarData(datas[0]!) : `${formatarData(datas[0]!)} a ${formatarData(datas[datas.length - 1]!)}`],
            ['Análises', String(resumo.analises)], ['Reprovadas', String(resumo.reprovadas)]]} />
          <Tabela cab={['Data', 'Hora', 'Turno', 'Bag', ...ensaios.map((e) => `${e} (${limite.get(e) ?? ''})`), 'Cor', 'Odor', 'Aparência', 'Resultado']}
            linhas={analises.map((a) => {
              const vs = porAnalise.get(a.id);
              return [formatarData(a.data), a.horario?.slice(0, 5) ?? '', a.turno ? TURNO_ANALISE_LABEL[a.turno as TurnoAnalise] ?? a.turno : '', a.numero_bag ?? '',
                ...ensaios.map((e) => {
                  const v = vs?.get(e);
                  return v?.conforme === false ? <b className="text-red-700">{num(v.valor)}</b> : num(v?.valor ?? null);
                }),
                a.cor ?? '', a.odor ?? '', a.aparencia ?? '',
                a.conforme ? 'Aprovado' : <b className="text-red-700">{a.motivo ?? 'Reprovado'}</b>];
            })} />
          <p className="mb-1 mt-4 font-semibold uppercase">Resumo do lote</p>
          <Tabela cab={['Ensaio', 'Limite', 'Leituras', 'Mín.', 'Máx.', 'Média', 'Fora do limite']}
            linhas={resumo.ensaios.map((e) => [e.ensaio, limite.get(e.ensaio) ?? '', e.n, num(e.min), num(e.max), num(e.media), e.foraDoLimite || '—'])} />
          <p className="mt-3 text-[13px]"><span className="font-semibold">Conclusão:</span> {resumo.aprovado ? 'Lote APROVADO — todas as análises conformes.' : `Lote com ${resumo.reprovadas} análise(s) reprovada(s) — avaliar destino.`}</p>
          <Assinatura rotulo="Responsável pela Qualidade" />
        </Folha>
      );
    }
    case 'forno': {
      const reg = await getFornoRegistro(id);
      if (!reg) return null;
      const [leituras, pontos, lote, validador] = await Promise.all([
        listLeiturasForno([reg.id]), listPontosControle(), reg.lote_id ? getLote(reg.lote_id) : null,
        reg.validado_por ? nomeDoUsuario(reg.validado_por) : null,
      ]);
      const c1 = pontos.find((p) => p.codigo === 'CCP-01'); const c2 = pontos.find((p) => p.codigo === 'CCP-02');
      const lim = { tempSaidaMin: c1?.limite_min ?? null, tempSaidaMax: c1?.limite_max ?? null, umidadeMax: c2?.limite_max ?? null };
      return (
        <Folha codigo="FOR PQSA 8" versao="Rev. 10" titulo="Registro de monitoramento do forno">
          <Campos itens={[['Data', formatarData(reg.data)], ['Forno', reg.forno], ['Produto', reg.produto], ['Peneira', reg.peneira],
            ['Lote', lote?.codigo], ['Cliente', reg.cliente], ['Embalagem', reg.embalagem]]} />
          <Tabela cab={['Hora', `T. saída °C (PCC mín ${lim.tempSaidaMin ?? '—'})`, 'T. entrada °C', 'Dosadeira Hz', `Umidade % (PCC máx ${lim.umidadeMax ?? '—'})`, 'Nº emb.', 'Ação corretiva']}
            linhas={leituras.map((l) => {
              const dv = desviosLeituraForno(l, lim);
              return [hora(l.registrado_em), l.temp_saida ?? '—', l.temp_entrada ?? '—', l.hz_dosadeira ?? '—', l.umidade ?? '—', l.n_embalagem ?? '—',
                dv.length ? `${dv.join('; ')}. ${l.acao_corretiva ?? ''}` : ''];
            })} />
          <p className="mt-3"><span className="font-semibold">Ocorrências:</span> {reg.observacao ?? '—'}</p>
          <Assinatura rotulo="Validação da Qualidade" nome={validador} quando={reg.validado_em} />
        </Folha>
      );
    }
    case 'detector': {
      const [detectores, verifs] = await Promise.all([listDetectoresMetais(), listVerificacoesDmDoDia(id)]);
      const det = new Map(detectores.map((d) => [d.id, d]));
      const r = (b: boolean) => (b ? 'Detecta/rejeita' : 'NÃO detecta');
      return (
        <Folha codigo="FOR PQSA 11 1.2" versao="Ver 02" titulo={`Registro de verificação do detector de metais — ${formatarData(id)}`}>
          <p className="mb-2">Frequência: a cada 2 horas, início e fim da produção, após parada &gt; 8 h, troca de produto e manutenção. Tolerância de 15 min.</p>
          <Tabela cab={['Hora', 'Detector', 'Teste', 'Ferroso', 'Não ferroso', 'Inox', 'Observação / correção', 'Validado']}
            linhas={verifs.map((v) => [hora(v.registrado_em), det.get(v.detector_id)?.linha ?? '—',
              v.nhp ? 'NHP' : TIPO_TESTE_DM_LABEL[v.tipo_teste], v.nhp ? '—' : r(v.resultado_ferroso), v.nhp ? '—' : r(v.resultado_nao_ferroso), v.nhp ? '—' : r(v.resultado_inox),
              [v.observacao, !v.conforme && `Líder: ${v.lider_informado ?? '—'}; linha parada: ${v.linha_parada ? 'sim' : 'não'}; produção retida: ${v.producao_retida ? 'sim' : 'não'}; ação: ${v.acao_corretiva ?? '—'}`].filter(Boolean).join(' · '),
              v.validado_em ? formatarData(v.validado_em) : ''])} />
        </Folha>
      );
    }
    case 'imas': {
      const [imas, verifs] = await Promise.all([listImas(), listVerificacoesImaDoDia(id)]);
      const porIma = new Map(verifs.map((v) => [v.ima_id, v]));
      return (
        <Folha codigo="FOR PQSA 09 1.3" versao="Ver 01" titulo={`Verificação e limpeza dos ímãs — ${formatarData(id)}`}>
          {AREAS_IMA.map((area) => (
            <div key={area} className="mb-3 break-inside-avoid">
              <p className="mb-1 font-semibold uppercase">{area}</p>
              <Tabela cab={['Ponto', 'Hora', 'Material no ímã', 'Peso (g)', 'Material', 'Ação corretiva', 'Validado']}
                linhas={imas.filter((i) => i.area === area).map((i) => {
                  const v = porIma.get(i.id);
                  return [i.local, v ? hora(v.registrado_em) : '', v ? (v.nhp ? 'NHP' : v.tem_material ? 'Sim' : 'Não') : 'PENDENTE',
                    v?.peso_g ?? '', v?.material ?? '', v?.acao ?? '', v?.validado_em ? formatarData(v.validado_em) : ''];
                })} />
            </div>
          ))}
        </Folha>
      );
    }
    case 'carga': {
      const r = await getRecebimento(id);
      if (!r) return null;
      return (
        <Folha codigo="FOR POP 09 1.2 · 1.5" versao="Ver 02" titulo="Ficha de acompanhamento da descarga e checklist de inspeção da carga">
          <Campos itens={[['Data', formatarData(r.recebido_em)], ['Carga nº', r.numero], ['Turno', r.turno], ['Produtor', r.produtor],
            ['Variedade', r.variedade], ['Tipo de MP', r.tipo_mp ? TIPO_MP_LABEL[r.tipo_mp] : ''], ['Placa', r.placa], ['Ticket', r.ticket],
            ['Descarga', r.hora_inicio ? `${r.hora_inicio.slice(0, 5)} → ${r.hora_fim?.slice(0, 5) ?? '—'}` : ''], ['Toneladas', r.quantidade != null ? (r.quantidade / 1000).toFixed(2) : ''],
            ['Impureza %', r.impureza], ['Cancha (rosca)', r.cancha]]} />
          <Tabela cab={['Renda 1', 'Renda 2', 'Renda 3', 'Renda 4', 'Renda 5', 'Renda média']}
            linhas={[[...[0, 1, 2, 3, 4].map((i) => r.rendas?.[i] ?? ''), r.renda ?? '']]} />
          <p className="mb-1 mt-4 font-semibold uppercase">Checklist de inspeção da carga</p>
          <Tabela cab={['Nº', 'Item avaliado', 'Resultado']}
            linhas={ITENS_INSPECAO_CARGA.map((it, i) => [i + 1, it.texto, r.inspecao?.[it.chave] === 'c' ? 'Conforme' : r.inspecao?.[it.chave] === 'nc' ? 'NÃO CONFORME' : '—'])} />
          <p className="mt-3"><span className="font-semibold">Observações:</span> {r.inspecao_obs ?? '—'}</p>
          <Assinatura rotulo="Responsável pelo recebimento" />
        </Folha>
      );
    }
    case 'expedicao': {
      const c = await getCarregamento(id);
      if (!c) return null;
      const [cliente, lote, liberador] = await Promise.all([
        c.cliente_id ? getCliente(c.cliente_id) : null, c.lote_id ? getLote(c.lote_id) : null,
        c.liberado_por ? nomeDoUsuario(c.liberado_por) : null,
      ]);
      return (
        <Folha codigo="FOR POP 14 1.1" versao="Ver 05" titulo="Checklist de expedição">
          <Campos itens={[['Data', formatarData(c.data)], ['NF', c.nota_fiscal], ['Cliente', cliente?.nome], ['Lote', lote?.codigo],
            ['Quantidade (kg)', c.peso_kg], ['Placa', c.placa], ['Motorista', c.motorista], ['Transportadora', c.transportadora],
            ['Último produto transportado', c.ultimo_produto]]} />
          {SECOES_EXPEDICAO.map((s) => (
            <div key={s.titulo} className="mb-3 break-inside-avoid">
              <p className="mb-1 font-semibold uppercase">{s.titulo}</p>
              <Tabela cab={['Item', 'Critério', 'Avaliação']}
                linhas={s.itens.map((it, i) => [i + 1, it.texto, c.checklist?.[it.chave] ? R[c.checklist[it.chave]!] : '—'])} />
            </div>
          ))}
          <p><span className="font-semibold">Observação (Logística):</span> {c.checklist_obs ?? '—'}</p>
          <p><span className="font-semibold">Observação (Qualidade):</span> {c.inspecao_obs ?? '—'}</p>
          <p className="mt-2"><span className="font-semibold">Expedição aprovada?</span> {c.liberacao ? LIBERACAO_CARGA_LABEL[c.liberacao] : 'Aguardando a Qualidade'}
            {c.liberacao_justificativa ? ` — ${c.liberacao_justificativa}` : ''}</p>
          <Assinatura rotulo="Responsável pela liberação da carga" nome={liberador} quando={c.liberado_em} />
        </Folha>
      );
    }
    case 'homologacao': {
      const h = await getHomologacao(id);
      if (!h) return null;
      const f = await getFornecedor(h.fornecedor_id);
      const organico = h.dados?.tipo_producao === 'organica';
      const resumo = resumoHomologacao(h.questionario ?? {}, organico);
      const d = h.dados ?? {};
      return (
        <Folha codigo="FOR POP 07 1.1" versao="Ver 01" titulo="Homologação de matéria-prima">
          <Campos itens={[['Produtor', f?.razao_social], ['Propriedade', d.propriedade], ['Código do produtor', d.codigo_produtor],
            ['Localização', d.localizacao], ['Variedades cultivadas', d.variedades], ['Comprador', d.comprador],
            ['Tipo de produção', organico ? 'Orgânica' : 'Convencional'], ['Área cultivada', d.area_cultivada], ['Data da avaliação', formatarData(h.avaliado_em)]]} />
          {blocosAplicaveis(organico).map((b) => (
            <div key={b.titulo} className="mb-3 break-inside-avoid">
              <p className="mb-1 font-semibold uppercase">{b.titulo}</p>
              <Tabela cab={['Nº', 'Ponto de verificação', 'Resultado']}
                linhas={b.itens.map((i) => {
                  const resp = h.questionario?.[String(i.n)];
                  const cit = h.citacoes?.[String(i.n)];
                  return [i.n, cit ? `${i.texto} — ${cit}` : i.texto, resp ? R[resp] : '—'];
                })} />
            </div>
          ))}
          <p><span className="font-semibold">Agrotóxicos declarados:</span> {h.agrotoxicos?.join(', ') ?? '—'}</p>
          <p><span className="font-semibold">Observações:</span> {h.observacao ?? '—'}</p>
          <p className="mt-2"><span className="font-semibold">Resultado:</span> {resumo.pontuacao ?? '—'}% conforme · {STATUS_HOMOLOGACAO_LABEL[h.status]}{h.validade ? ` · válida até ${formatarData(h.validade)}` : ''}</p>
          <Assinatura rotulo="Assinatura do comprador" />
          <Assinatura rotulo="Assinatura do produtor" />
        </Folha>
      );
    }
    default:
      return null;
  }
}
