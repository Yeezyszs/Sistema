// Acesso a dados via supabase-js direto (protegido por RLS).
// Schemas de domínio expostos no PostgREST; lookups cruzados são resolvidos
// em JS para evitar dependência de embedding cross-schema.
import { supabase } from './supabaseClient';
import { nomeArquivoSeguro } from './format';
import type {
  DocumentoEmpresa,
  NovoDocumentoEmpresa,
  Lote,
  NovoLote,
  Produto,
  Fornecedor,
  DocumentoFornecedor,
  NovoDocumentoFornecedor,
  SegmentoFornecedor,
  NovoSegmentoFornecedor,
  FornecedorSegmento,
  DocumentoExigido,
  NovoDocumentoExigido,
  SegmentoDocumento,
  Exigencia,
  ItemChecklistFornecedor,
  StatusDocumentalFornecedor,
  DocumentoVencendo,
  ItemChecklistGeral,
  NovoFornecedor,
  AtualizacaoFornecedor,
  ParametrosSemana,
  NovosParametrosSemana,
  PrevisaoSemana,
  PrevisaoDia,
  FormaPagamento,
  EtapaLote,
  Etapa,
  Recebimento,
  RegistroEtapa,
  MovimentoEstoque,
  NovoRecebimento,
  StatusLote,
  PontoControle,
  Monitoramento,
  NovoMonitoramento,
  Cliente,
  NovoCliente,
  AtualizacaoCliente,
  AlmoxItem,
  NovoAlmoxItem,
  AtualizacaoAlmoxItem,
  AlmoxMovimento,
  NovoAlmoxMovimento,
  EmbalagemEvento,
  NovoEmbalagemEvento,
  OrdemProducao,
  NovaOrdemProducao,
  StatusOP,
  AtualizacaoLote,
  Especificacao,
  EspecificacaoParametro,
  NovaEspecificacao,
  NovoParametro,
  LaudoInterno,
  LaudoResultado,
  LaudoAnexo,
  LoteBag,
  NovoLoteBag,
  TesteRastreabilidade,
  NovoTesteRastreabilidade,
  NovoLaudo,
  NovoResultadoLaudo,
  NaoConformidade,
  NovaNaoConformidade,
  NcCorrecao,
  AvaliacaoFornecedor,
  StatusNC,
  DetectorMetais,
  VerificacaoDM,
  NovaVerificacaoDM,
  Ima,
  VerificacaoIma,
  NovaVerificacaoIma,
  FornoRegistro,
  NovoFornoRegistro,
  FornoLeitura,
  NovaFornoLeitura,
  QuebraVidro,
  NovaQuebraVidro,
  Checklist,
  ChecklistItem,
  ChecklistExecucao,
  ChecklistResposta,
  NovaExecucaoChecklist,
  NovaRespostaChecklist,
  Ppho,
  NovaPpho,
  OrdemServico,
  NovaOrdemServico,
  StatusOS,
  PlanoPreventivo,
  ExecucaoPreventiva,
  Instrumento,
  NovoInstrumento,
  Calibracao,
  NovaCalibracao,
  AnaliseRisco,
  NovaAnaliseRisco,
  TipoAnaliseRisco,
  Auditoria,
  AuditoriaItem,
  NovaAuditoria,
  NovoItemAuditoria,
  StatusAuditoria,
  VerificacaoPpr,
  PontoAmostragem,
  NovoPontoAmostragem,
  MonitoramentoAmbiental,
  NovoMonitoramentoAmbiental,
  TipoInspecao,
  InspecaoRecebimento,
  Homologacao,
  NovaHomologacao,
  Linha,
  Programacao,
  NovaProgramacao,
  Apontamento,
  NovoApontamento,
  LocalEstoque,
  PosicaoEstoque,
  NovaPosicao,
  Pedido,
  NovoPedido,
  StatusPedido,
  SituacaoPedido,
  Carregamento,
  Devolucao,
  NovaDevolucao,
  NovoCarregamento,
  Pallet,
  MovimentoPallet,
  NovoMovimentoPallet,
  Reprocesso,
  NovoReprocesso,
  Desvio,
  NovoDesvio,
  AnaliseProcesso,
  AnaliseProcessoValor,
  NovaAnaliseProcesso,
  NovoAnaliseValor,
  MonitoramentoAgua,
  NovoMonitoramentoAgua,
  CalibracaoPhmetro,
  NovaCalibracaoPhmetro,
  InsumoLaboratorio,
  NovoInsumoLaboratorio,
  Contraprova,
  NovaContraprova,
  ContraprovaRetencao,
  NovaRetencao,
  ColaboradorPcm,
  EquipamentoPcm,
  ComponenteEquipamento,
  PlanoPcm,
  LubrificacaoPcm,
  OsAnexo,
  EtapaAnexoOs,
  FerramentaPcm,
  EstadoChecklistFerramenta,
  EstadoChecklist,
  OrdemPcm,
  NovaOrdemPcm,
  OsExecucao,
  NovaOsExecucao,
  PreventivaPcm,
  NovaPreventivaPcm,
  LuExecucao,
  NovaLuExecucao,
  Parada,
  NovaParada,
  ProducaoHoras,
  NovaProducaoHoras,
  CustoManut,
  NovoCustoManut,
} from '@sistema/domain';

/**
 * Lê o arquivo para a memória antes de subir. Se ele foi aberto, movido ou
 * ainda está sincronizando (OneDrive, anexo de e-mail) desde que foi escolhido,
 * o navegador aborta o envio com um "Failed to fetch" mudo; lendo antes, o
 * problema aparece com uma mensagem que o usuário entende.
 */
async function conteudoDoArquivo(arquivo: File): Promise<Blob> {
  try {
    return new Blob([await arquivo.arrayBuffer()], { type: arquivo.type });
  } catch {
    throw new Error(`Não foi possível ler "${arquivo.name}". Feche o arquivo se estiver aberto, salve uma cópia no computador e escolha de novo.`);
  }
}


const producao = () => supabase.schema('producao');
const core = () => supabase.schema('core');
const qualidade = () => supabase.schema('qualidade');
const manutencao = () => supabase.schema('manutencao');


// Envio de anexo com "impressão digital": o SHA-256 do arquivo fica gravado
// (core.arquivos_registro, só inclusão) para provar depois que o arquivo
// guardado é o mesmo que foi enviado — nada trocado nem adulterado.
export async function sha256Hex(dados: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', dados);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function uploadRegistrado(bucket: string, path: string, arquivo: File): Promise<{ error: { message: string } | null }> {
  const blob = await conteudoDoArquivo(arquivo);
  const up = await supabase.storage.from(bucket).upload(path, blob, { upsert: false, contentType: arquivo.type || undefined });
  if (up.error) return up;
  const reg = await core().from('arquivos_registro').insert({
    bucket, path, nome_original: arquivo.name, tamanho: blob.size, sha256: await sha256Hex(await blob.arrayBuffer()),
  });
  if (reg.error) { await supabase.storage.from(bucket).remove([path]); return { error: reg.error }; }
  return { error: null };
}

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as T;
}

// ── Catálogos / dados-mestre ───────────────────────────────────
export async function listEtapas(): Promise<Etapa[]> {
  // Só etapas ativas — descarga/extração/secagem foram desativadas (retorno PCP).
  return unwrap<Etapa[]>(await producao().from('etapas').select('*').eq('ativo', true).order('ordem'));
}

export async function listProdutos(): Promise<Produto[]> {
  // Só o catálogo oficial (ativos) — os antigos ficam apenas no histórico.
  return unwrap<Produto[]>(await core().from('produtos').select('*').eq('ativo', true).order('nome'));
}

export async function atualizarProduto(
  id: string,
  patch: Partial<Pick<Produto, 'nome' | 'codigo' | 'nome_curto' | 'peso_unitario' | 'rendimento' | 'kg_por_lote' | 'tempo_por_lote_min'>>,
): Promise<void> {
  const res = await core().from('produtos').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listFornecedores(): Promise<Fornecedor[]> {
  return unwrap<Fornecedor[]>(await core().from('fornecedores').select('*').order('razao_social'));
}

export async function listClientes(): Promise<Cliente[]> {
  return unwrap<Cliente[]>(
    await core().from('clientes').select('*').eq('ativo', true).order('nome'),
  );
}

export async function getProduto(id: string): Promise<Produto | null> {
  const res = await core().from('produtos').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as Produto | null;
}

export async function getCliente(id: string): Promise<Cliente | null> {
  const res = await core().from('clientes').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as Cliente | null;
}

export async function criarCliente(payload: NovoCliente): Promise<Cliente> {
  const res = await core().from('clientes').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Cliente;
}

export async function atualizarCliente(id: string, patch: AtualizacaoCliente): Promise<void> {
  const res = await core().from('clientes').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirCliente(id: string): Promise<void> {
  const res = await core().from('clientes').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Ordens de produção ─────────────────────────────────────────
export async function listOrdensProducao(): Promise<OrdemProducao[]> {
  return unwrap<OrdemProducao[]>(
    await producao().from('ordens_producao').select('*').order('numero', { ascending: false }),
  );
}

export async function getOrdemProducao(id: string): Promise<OrdemProducao | null> {
  const res = await producao().from('ordens_producao').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as OrdemProducao | null;
}

export async function criarOrdemProducao(payload: NovaOrdemProducao): Promise<OrdemProducao> {
  const res = await producao().from('ordens_producao').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as OrdemProducao;
}

export async function atualizarStatusOP(id: string, status: StatusOP): Promise<void> {
  const res = await producao().from('ordens_producao').update({ status }).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// Exclui a ordem de produção. Se já houver lote vinculado, o banco bloqueia por FK.
export async function excluirOrdemProducao(id: string): Promise<void> {
  const res = await producao().from('ordens_producao').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function getLotesDaOrdem(ordemId: string): Promise<Lote[]> {
  return unwrap<Lote[]>(
    await producao()
      .from('lotes')
      .select('*')
      .eq('ordem_producao_id', ordemId)
      .order('created_at', { ascending: false }),
  );
}

// ── Lotes ──────────────────────────────────────────────────────
export async function listLotes(): Promise<Lote[]> {
  return unwrap<Lote[]>(
    await producao().from('lotes').select('*').order('created_at', { ascending: false }),
  );
}

export async function getLote(id: string): Promise<Lote | null> {
  const res = await producao().from('lotes').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as Lote | null;
}

export async function getLotePorCodigo(codigo: string): Promise<Lote | null> {
  const res = await producao().from('lotes').select('*').ilike('codigo', codigo.trim()).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as Lote | null;
}

// ── Bags do lote (rastreabilidade) ─────────────────────────────
export async function listBagsDoLote(loteId: string): Promise<LoteBag[]> {
  return unwrap<LoteBag[]>(
    await producao().from('lote_bags').select('*').eq('lote_id', loteId).order('numero'),
  );
}

export async function criarBags(bags: NovoLoteBag[]): Promise<void> {
  if (bags.length === 0) return;
  const res = await producao().from('lote_bags').insert(bags);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirBag(id: string): Promise<void> {
  const res = await producao().from('lote_bags').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirBagsDoLote(loteId: string): Promise<void> {
  const res = await producao().from('lote_bags').delete().eq('lote_id', loteId);
  if (res.error) throw new Error(res.error.message);
}

// ── Rastreio: tudo que toca um lote ────────────────────────────
export async function listFornoDoLote(loteId: string): Promise<{ registros: FornoRegistro[]; leituras: FornoLeitura[] }> {
  const registros = unwrap<FornoRegistro[]>(await qualidade().from('forno_registros').select('*').eq('lote_id', loteId));
  const leituras = await listLeiturasForno(registros.map((r) => r.id));
  return { registros, leituras };
}

export async function listVerificacoesDmDoLote(loteId: string): Promise<VerificacaoDM[]> {
  return unwrap<VerificacaoDM[]>(
    await qualidade().from('verificacoes_dm').select('*').eq('lote_id', loteId).order('registrado_em'),
  );
}

export async function listVerificacoesImaDoDia(dia: string): Promise<VerificacaoIma[]> {
  return unwrap<VerificacaoIma[]>(
    await qualidade().from('verificacoes_ima').select('*')
      .gte('registrado_em', `${dia}T00:00:00`).lte('registrado_em', `${dia}T23:59:59`),
  );
}

export async function listRetidosDoLote(loteId: string, codigo: string): Promise<Reprocesso[]> {
  return unwrap<Reprocesso[]>(
    await producao().from('reprocessos').select('*')
      .or(`lote_id.eq.${loteId},lote_final_id.eq.${loteId},lote_codigo.eq.${codigo.toUpperCase()},lote_final.eq.${codigo.toUpperCase()}`),
  );
}

export async function listCarregamentosDoLote(loteId: string): Promise<Carregamento[]> {
  return unwrap<Carregamento[]>(
    await producao().from('carregamentos').select('*').eq('lote_id', loteId).order('data'),
  );
}

export async function listTestesRastreabilidade(loteId: string): Promise<TesteRastreabilidade[]> {
  return unwrap<TesteRastreabilidade[]>(
    await qualidade().from('testes_rastreabilidade').select('*').eq('lote_id', loteId).order('created_at', { ascending: false }),
  );
}

export async function criarTesteRastreabilidade(payload: NovoTesteRastreabilidade & { lote_id: string }): Promise<void> {
  const res = await qualidade().from('testes_rastreabilidade').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function criarLote(payload: NovoLote): Promise<Lote> {
  const res = await producao().from('lotes').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Lote;
}

export async function atualizarStatusLote(loteId: string, status: StatusLote): Promise<void> {
  const res = await producao().from('lotes').update({ status }).eq('id', loteId);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarLote(loteId: string, patch: AtualizacaoLote): Promise<void> {
  const res = await producao().from('lotes').update(patch).eq('id', loteId);
  if (res.error) throw new Error(res.error.message);
}

// Cancelamento suave: mantém o lote e todo o histórico, só muda o status.
export async function cancelarLote(loteId: string): Promise<void> {
  const res = await producao().from('lotes').update({ status: 'cancelado' }).eq('id', loteId);
  if (res.error) throw new Error(res.error.message);
}

// Exclusão física: só deve ser usada em lote sem histórico (criado por engano).
// Se houver registros vinculados, o banco bloqueia por chave estrangeira.
export async function excluirLote(loteId: string): Promise<void> {
  const res = await producao().from('lotes').delete().eq('id', loteId);
  if (res.error) throw new Error(res.error.message);
}

// Gate de liberação: valida não-conformidades no DB antes de liberar
export async function liberarLoteGate(loteId: string): Promise<void> {
  const { error } = await supabase.rpc('liberar_lote', { p_lote_id: loteId });
  if (error) throw new Error(error.message);
}

// ── Etapas do lote ─────────────────────────────────────────────
export async function getEtapasDoLote(loteId: string): Promise<EtapaLote[]> {
  return unwrap<EtapaLote[]>(
    await producao().from('etapas_lote').select('*').eq('lote_id', loteId),
  );
}

export async function iniciarEtapa(loteId: string, etapaCodigo: string): Promise<void> {
  const { data: existing, error: selErr } = await producao()
    .from('etapas_lote')
    .select('id')
    .eq('lote_id', loteId)
    .eq('etapa_codigo', etapaCodigo)
    .maybeSingle();
  if (selErr) throw new Error(selErr.message);

  const agora = new Date().toISOString();
  if (existing) {
    const res = await producao()
      .from('etapas_lote')
      .update({ iniciado_em: agora })
      .eq('id', existing.id);
    if (res.error) throw new Error(res.error.message);
  } else {
    const res = await producao()
      .from('etapas_lote')
      .insert({ lote_id: loteId, etapa_codigo: etapaCodigo, iniciado_em: agora });
    if (res.error) throw new Error(res.error.message);
  }
}

export async function finalizarEtapa(loteId: string, etapaCodigo: string): Promise<void> {
  const { data: existing, error: selErr } = await producao()
    .from('etapas_lote')
    .select('id')
    .eq('lote_id', loteId)
    .eq('etapa_codigo', etapaCodigo)
    .maybeSingle();
  if (selErr) throw new Error(selErr.message);
  if (!existing) throw new Error('Etapa não foi iniciada.');

  const res = await producao()
    .from('etapas_lote')
    .update({ finalizado_em: new Date().toISOString() })
    .eq('id', existing.id);
  if (res.error) throw new Error(res.error.message);
}

// ── Registros e movimentos ─────────────────────────────────────
export async function getRegistrosDoLote(loteId: string): Promise<RegistroEtapa[]> {
  return unwrap<RegistroEtapa[]>(
    await producao()
      .from('registros_etapa')
      .select('*')
      .eq('lote_id', loteId)
      .order('registrado_em', { ascending: true }),
  );
}

export async function getMovimentosDoLote(loteId: string): Promise<MovimentoEstoque[]> {
  return unwrap<MovimentoEstoque[]>(
    await producao()
      .from('movimentos_estoque')
      .select('*')
      .eq('lote_id', loteId)
      .order('ocorrido_em', { ascending: true }),
  );
}

// Recebimentos consumidos por um lote (rastreabilidade pra trás)
export async function getRecebimentosDoLote(loteId: string): Promise<Recebimento[]> {
  const consumo = unwrap<{ recebimento_id: string }[]>(
    await producao().from('consumo_materia_prima').select('recebimento_id').eq('lote_id', loteId),
  );
  const ids = consumo.map((c) => c.recebimento_id);
  if (ids.length === 0) return [];
  return unwrap<Recebimento[]>(
    await producao().from('recebimentos').select('*').in('id', ids),
  );
}

// ── Recebimentos ───────────────────────────────────────────────
export async function listRecebimentos(): Promise<Recebimento[]> {
  return unwrap<Recebimento[]>(
    await producao()
      .from('recebimentos')
      .select('*')
      .order('recebido_em', { ascending: false }),
  );
}

// Cargas recebidas num intervalo de datas — fonte da raiz p/ rendimento diário.
export async function listRecebimentosPeriodo(de: string, ate: string): Promise<Recebimento[]> {
  return unwrap<Recebimento[]>(
    await producao()
      .from('recebimentos')
      .select('*')
      .gte('recebido_em', `${de}T00:00:00`)
      .lte('recebido_em', `${ate}T23:59:59`)
      .order('recebido_em'),
  );
}

export async function criarRecebimento(payload: NovoRecebimento): Promise<Recebimento> {
  const res = await producao().from('recebimentos').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Recebimento;
}

export async function atualizarRecebimento(id: string, patch: Partial<NovoRecebimento>): Promise<void> {
  const res = await producao().from('recebimentos').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirRecebimento(id: string): Promise<void> {
  const res = await producao().from('recebimentos').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listEquipamentos(): Promise<{ id: string; nome: string }[]> {
  return unwrap<{ id: string; nome: string }[]>(
    await core().from('equipamentos').select('id,nome').order('nome'),
  );
}

export async function listFuncionarios(): Promise<{ id: string; nome: string }[]> {
  return unwrap<{ id: string; nome: string }[]>(
    await core().from('funcionarios').select('id,nome').order('nome'),
  );
}

// ── Qualidade ──────────────────────────────────────────────────
export async function listPontosControle(): Promise<PontoControle[]> {
  return unwrap<PontoControle[]>(
    await qualidade().from('pontos_controle').select('*').eq('ativo', true).order('ordem'),
  );
}

// Limite de PCC: só a Qualidade altera, com motivo; o banco grava o histórico.
export async function alterarLimitePontoControle(
  codigo: string, min: number | null, max: number | null, acao: string | null, motivo: string,
): Promise<void> {
  const res = await qualidade().rpc('alterar_limite_pc', { p_codigo: codigo, p_min: min, p_max: max, p_acao: acao, p_motivo: motivo });
  if (res.error) throw new Error(res.error.message);
}

export interface HistoricoPontoControle {
  id: string; codigo: string;
  limite_min_ant: number | null; limite_max_ant: number | null;
  limite_min: number | null; limite_max: number | null;
  motivo: string; alterado_por: string | null; alterado_em: string;
}

export async function listHistoricoPontosControle(): Promise<HistoricoPontoControle[]> {
  return unwrap<HistoricoPontoControle[]>(
    await qualidade().from('pontos_controle_historico').select('*').order('alterado_em', { ascending: false }).limit(50),
  );
}

export async function getMonitoramentosDoLote(loteId: string): Promise<Monitoramento[]> {
  return unwrap<Monitoramento[]>(
    await qualidade()
      .from('monitoramentos')
      .select('*')
      .eq('lote_id', loteId)
      .order('registrado_em', { ascending: false }),
  );
}

export async function criarMonitoramento(payload: NovoMonitoramento): Promise<Monitoramento> {
  const res = await qualidade().from('monitoramentos').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Monitoramento;
}

export async function listLotesPendentesLiberacao(): Promise<Lote[]> {
  return unwrap<Lote[]>(
    await producao()
      .from('lotes')
      .select('*')
      .eq('status', 'aguardando_liberacao')
      .order('created_at', { ascending: false }),
  );
}

// ── Especificações (limites por produto × cliente) ─────────────
export async function listEspecificacoes(): Promise<Especificacao[]> {
  return unwrap<Especificacao[]>(
    await qualidade().from('especificacoes').select('*').eq('vigente', true).order('created_at', { ascending: false }),
  );
}

export async function getParametrosDaEspecificacao(espId: string): Promise<EspecificacaoParametro[]> {
  return unwrap<EspecificacaoParametro[]>(
    await qualidade().from('especificacao_parametros').select('*').eq('especificacao_id', espId).order('ordem'),
  );
}

export async function criarEspecificacao(payload: NovaEspecificacao): Promise<Especificacao> {
  const res = await qualidade().from('especificacoes').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Especificacao;
}

// Revisão de especificação: a versão antiga deixa de valer, mas fica gravada
// (os laudos já emitidos apontam para ela).
export async function encerrarEspecificacao(id: string): Promise<void> {
  const res = await qualidade().from('especificacoes').update({ vigente: false }).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function criarParametro(payload: NovoParametro): Promise<void> {
  const res = await qualidade().from('especificacao_parametros').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// Especificação aplicável a um produto (preferindo a do cliente, senão a interna)
export async function getEspecificacaoAplicavel(
  produtoId: string | null,
  clienteId: string | null,
  tipoFarinha: string | null = null,
): Promise<{ especificacao: Especificacao; parametros: EspecificacaoParametro[] } | null> {
  // 1º a do produto (cliente > interna); senão a do cliente × tipo de farinha
  // (FOR-CQ-001 General Mills, FOR-CQ-002 Pódium).
  const doProduto = produtoId
    ? unwrap<Especificacao[]>(
        await qualidade().from('especificacoes').select('*').eq('produto_id', produtoId).eq('vigente', true),
      )
    : [];
  let escolhida =
    (clienteId ? doProduto.find((e) => e.cliente_id === clienteId) : undefined) ??
    doProduto.find((e) => e.cliente_id == null) ??
    doProduto[0];
  if (!escolhida && clienteId && tipoFarinha) {
    const doTipo = unwrap<Especificacao[]>(
      await qualidade().from('especificacoes').select('*')
        .eq('cliente_id', clienteId).eq('tipo_farinha', tipoFarinha).eq('vigente', true),
    );
    escolhida = doTipo[0];
  }
  if (!escolhida) return null;
  const parametros = await getParametrosDaEspecificacao(escolhida.id);
  return { especificacao: escolhida, parametros };
}

// ── Acompanhamento de Processo (análise por bag) ───────────────
export async function listAnalisesProcesso(desde: string | null = null): Promise<AnaliseProcesso[]> {
  // O histórico das planilhas passa de 1.000 linhas (limite do PostgREST).
  const todas: AnaliseProcesso[] = [];
  for (let de = 0; ; de += 1000) {
    let q = qualidade().from('analises_processo').select('*');
    if (desde) q = q.gte('data', desde);
    const pagina = unwrap<AnaliseProcesso[]>(
      await q.order('data', { ascending: false }).order('numero', { ascending: false }).range(de, de + 999),
    );
    todas.push(...pagina);
    if (pagina.length < 1000) return todas;
  }
}

// Painel da Qualidade: análises do período com os valores de cada ensaio.
export async function listAnalisesPeriodo(
  de: string,
  ate: string,
): Promise<{ analises: AnaliseProcesso[]; valores: AnaliseProcessoValor[] }> {
  const analises: AnaliseProcesso[] = [];
  for (let i = 0; ; i += 1000) {
    const pagina = unwrap<AnaliseProcesso[]>(
      await qualidade().from('analises_processo').select('*').gte('data', de).lte('data', ate).order('data').range(i, i + 999),
    );
    analises.push(...pagina);
    if (pagina.length < 1000) break;
  }
  const valores: AnaliseProcessoValor[] = [];
  for (let i = 0; i < analises.length; i += 150) {
    valores.push(...unwrap<AnaliseProcessoValor[]>(
      await qualidade().from('analise_processo_valores').select('*').in('analise_id', analises.slice(i, i + 150).map((a) => a.id)),
    ));
  }
  return { analises, valores };
}

// Fechamento do lote: todas as análises de bag de um lote (pelo código, que
// cobre também o histórico importado) e os valores de cada ensaio.
export async function getFechamentoDoLote(
  codigo: string,
): Promise<{ analises: AnaliseProcesso[]; valores: AnaliseProcessoValor[] }> {
  const cod = codigo.trim().toUpperCase();
  const lote = unwrap<{ id: string }[]>(await producao().from('lotes').select('id').eq('codigo', cod));
  const filtro = lote[0] ? `lote_codigo.eq.${cod},lote_id.eq.${lote[0].id}` : `lote_codigo.eq.${cod}`;
  const analises = unwrap<AnaliseProcesso[]>(
    await qualidade().from('analises_processo').select('*').or(filtro)
      .order('data').order('horario', { nullsFirst: true }).order('numero'),
  );
  const valores: AnaliseProcessoValor[] = [];
  for (let i = 0; i < analises.length; i += 150) {
    const ids = analises.slice(i, i + 150).map((a) => a.id);
    valores.push(...unwrap<AnaliseProcessoValor[]>(
      await qualidade().from('analise_processo_valores').select('*').in('analise_id', ids).order('ordem'),
    ));
  }
  return { analises, valores };
}

export async function getValoresDaAnalise(analiseId: string): Promise<AnaliseProcessoValor[]> {
  return unwrap<AnaliseProcessoValor[]>(
    await qualidade().from('analise_processo_valores').select('*').eq('analise_id', analiseId).order('ordem'),
  );
}

// Cria a análise + valores por ensaio numa tacada.
export async function criarAnaliseProcesso(
  cabecalho: NovaAnaliseProcesso,
  valores: NovoAnaliseValor[],
): Promise<void> {
  const res = await qualidade().from('analises_processo').insert(cabecalho).select('id').single();
  if (res.error) throw new Error(res.error.message);
  const analiseId = (res.data as { id: string }).id;
  if (valores.length > 0) {
    const linhas = valores.map((v, i) => ({ ...v, analise_id: analiseId, ordem: v.ordem ?? i }));
    const resv = await qualidade().from('analise_processo_valores').insert(linhas);
    if (resv.error) throw new Error(resv.error.message);
  }
}

export async function excluirAnaliseProcesso(id: string): Promise<void> {
  const res = await qualidade().from('analises_processo').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Contraprovas ───────────────────────────────────────────────
export async function listContraprovas(): Promise<Contraprova[]> {
  return unwrap<Contraprova[]>(
    await qualidade().from('contraprovas').select('*').order('numero_caixa', { ascending: false }),
  );
}

export async function listRetencoes(): Promise<ContraprovaRetencao[]> {
  return unwrap<ContraprovaRetencao[]>(
    await qualidade().from('contraprova_retencao').select('*').eq('ativo', true).order('rotulo'),
  );
}

export async function criarContraprova(payload: NovaContraprova): Promise<void> {
  const res = await qualidade().from('contraprovas').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarContraprova(
  id: string,
  patch: Partial<NovaContraprova & { em_estoque: boolean; descartado_em: string | null }>,
): Promise<void> {
  const res = await qualidade().from('contraprovas').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirContraprova(id: string): Promise<void> {
  const res = await qualidade().from('contraprovas').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function criarRetencao(payload: NovaRetencao): Promise<void> {
  const res = await qualidade().from('contraprova_retencao').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarRetencao(id: string, patch: Partial<NovaRetencao & { ativo: boolean }>): Promise<void> {
  const res = await qualidade().from('contraprova_retencao').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirRetencao(id: string): Promise<void> {
  const res = await qualidade().from('contraprova_retencao').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Insumos do Laboratório ─────────────────────────────────────
export async function listInsumosLaboratorio(): Promise<InsumoLaboratorio[]> {
  return unwrap<InsumoLaboratorio[]>(
    await qualidade().from('insumos_laboratorio').select('*').eq('ativo', true).order('nome'),
  );
}

export async function criarInsumoLaboratorio(payload: NovoInsumoLaboratorio): Promise<void> {
  const res = await qualidade().from('insumos_laboratorio').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarInsumoLaboratorio(
  id: string,
  patch: Partial<NovoInsumoLaboratorio & { solicitado: boolean; ativo: boolean }>,
): Promise<void> {
  const res = await qualidade().from('insumos_laboratorio').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirInsumoLaboratorio(id: string): Promise<void> {
  const res = await qualidade().from('insumos_laboratorio').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Calibração diária do pHmetro ───────────────────────────────
export async function listCalibracoesPhmetro(): Promise<CalibracaoPhmetro[]> {
  return unwrap<CalibracaoPhmetro[]>(
    await qualidade().from('calibracoes_phmetro').select('*')
      .order('data', { ascending: false }).order('hora', { ascending: false }),
  );
}

export async function criarCalibracaoPhmetro(payload: NovaCalibracaoPhmetro): Promise<void> {
  const res = await qualidade().from('calibracoes_phmetro').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirCalibracaoPhmetro(id: string): Promise<void> {
  const res = await qualidade().from('calibracoes_phmetro').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Monitoramento de Cloro/pH da água ──────────────────────────
export async function listMonitoramentosAgua(): Promise<MonitoramentoAgua[]> {
  return unwrap<MonitoramentoAgua[]>(
    await qualidade().from('monitoramentos_agua').select('*')
      .order('data', { ascending: false }).order('hora', { ascending: false }),
  );
}

export async function criarMonitoramentoAgua(payload: NovoMonitoramentoAgua): Promise<void> {
  const res = await qualidade().from('monitoramentos_agua').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirMonitoramentoAgua(id: string): Promise<void> {
  const res = await qualidade().from('monitoramentos_agua').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Laudos internos ────────────────────────────────────────────
export async function getLaudosDoLote(loteId: string): Promise<LaudoInterno[]> {
  return unwrap<LaudoInterno[]>(
    await qualidade().from('laudos_internos').select('*').eq('lote_id', loteId).order('emitido_em', { ascending: false }),
  );
}

export async function getLaudo(id: string): Promise<LaudoInterno | null> {
  const res = await qualidade().from('laudos_internos').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as LaudoInterno | null;
}

export async function getResultadosDoLaudo(laudoId: string): Promise<LaudoResultado[]> {
  return unwrap<LaudoResultado[]>(
    await qualidade().from('laudo_resultados').select('*').eq('laudo_id', laudoId).order('ordem'),
  );
}

export async function criarLaudo(
  laudo: NovoLaudo,
  resultados: Omit<NovoResultadoLaudo, 'laudo_id'>[],
): Promise<LaudoInterno> {
  const res = await qualidade().from('laudos_internos').insert(laudo).select('*').single();
  if (res.error) throw new Error(res.error.message);
  const novo = res.data as LaudoInterno;
  if (resultados.length > 0) {
    const linhas = resultados.map((r, i) => ({ ...r, laudo_id: novo.id, ordem: r.ordem ?? i }));
    const resR = await qualidade().from('laudo_resultados').insert(linhas);
    if (resR.error) throw new Error(resR.error.message);
  }
  return novo;
}

// Laudo microbiológico externo (PDF) anexado ao laudo interno.
export async function listAnexosDosLaudos(laudoIds: string[]): Promise<LaudoAnexo[]> {
  if (laudoIds.length === 0) return [];
  return unwrap<LaudoAnexo[]>(
    await qualidade().from('laudo_anexos').select('*').in('laudo_id', laudoIds).order('created_at'),
  );
}

export async function anexarMicroNoLaudo(laudoId: string, arquivo: File): Promise<void> {
  const caminho = `laudos-micro/${laudoId}/${Date.now()}-${nomeArquivoSeguro(arquivo.name)}`;
  const up = await uploadRegistrado('fornecedores', caminho, arquivo);
  if (up.error) throw new Error(up.error.message);
  const res = await qualidade().from('laudo_anexos').insert({ laudo_id: laudoId, caminho, nome: arquivo.name });
  if (res.error) throw new Error(res.error.message);
}

// ── Não Conformidades ──────────────────────────────────────────
export async function listNaoConformidades(): Promise<NaoConformidade[]> {
  return unwrap<NaoConformidade[]>(
    await qualidade().from('nao_conformidades').select('*').order('numero', { ascending: false }),
  );
}

export async function getNaoConformidadesDoLote(loteId: string): Promise<NaoConformidade[]> {
  return unwrap<NaoConformidade[]>(
    await qualidade().from('nao_conformidades').select('*').eq('lote_id', loteId).order('numero', { ascending: false }),
  );
}

export async function criarNaoConformidade(payload: NovaNaoConformidade): Promise<NaoConformidade> {
  const res = await qualidade().from('nao_conformidades').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as NaoConformidade;
}

export async function atualizarStatusNC(
  id: string,
  status: StatusNC,
  extra?: { disposicao?: string | null; eficacia?: string | null; encerrada_em?: string | null },
): Promise<void> {
  const patch: Record<string, unknown> = { status, ...extra };
  if (status === 'concluida' && !extra?.encerrada_em) patch.encerrada_em = new Date().toISOString();
  const res = await qualidade().from('nao_conformidades').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function getCorrecoesDaNC(ncId: string): Promise<NcCorrecao[]> {
  return unwrap<NcCorrecao[]>(
    await qualidade().from('nc_correcoes').select('*').eq('nc_id', ncId).order('created_at'),
  );
}

export async function criarCorrecaoNC(payload: {
  nc_id: string;
  descricao: string;
  responsavel_id?: string | null;
  data_implementacao?: string | null;
}): Promise<void> {
  const res = await qualidade().from('nc_correcoes').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarNaoConformidade(
  id: string,
  patch: Partial<Pick<NaoConformidade,
    'descricao' | 'disposicao' | 'causa_raiz' | 'eficacia' | 'status' | 'reincidencia_de' | 'encerrada_em'
  >>,
): Promise<void> {
  const res = await qualidade().from('nao_conformidades').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Avaliação de desempenho de fornecedor (FOR-POP 07) ─────────
export async function listAvaliacoesFornecedor(): Promise<AvaliacaoFornecedor[]> {
  return unwrap<AvaliacaoFornecedor[]>(
    await qualidade().from('avaliacoes_fornecedor').select('*').order('periodo', { ascending: false }),
  );
}

// Uma avaliação por fornecedor e período: o índice único garante, o upsert usa.
export async function salvarAvaliacaoFornecedor(payload: {
  fornecedor_id: string;
  periodo: string;
  criterios: Record<string, number>;
  pontuacao: number;
  classificacao: string;
  responsavel: string | null;
  observacao: string | null;
}): Promise<void> {
  const res = await qualidade()
    .from('avaliacoes_fornecedor')
    .upsert({ ...payload, avaliado_em: new Date().toISOString().slice(0, 10) }, { onConflict: 'org_id,fornecedor_id,periodo' });
  if (res.error) throw new Error(res.error.message);
}

export async function excluirAvaliacaoFornecedor(id: string): Promise<void> {
  const res = await qualidade().from('avaliacoes_fornecedor').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── PCC Físico: detector de metais ─────────────────────────────
export async function listDetectoresMetais(): Promise<DetectorMetais[]> {
  return unwrap<DetectorMetais[]>(
    await qualidade().from('detectores_metais').select('*').eq('ativo', true).order('linha'),
  );
}

export async function listVerificacoesDMDesde(desdeISO: string): Promise<VerificacaoDM[]> {
  return unwrap<VerificacaoDM[]>(
    await qualidade().from('verificacoes_dm').select('*').gte('registrado_em', desdeISO).order('registrado_em', { ascending: false }),
  );
}

// Validação da Qualidade: o banco carimba quem e quando (trigger), e recusa
// quem não é do perfil qualidade.
export async function validarRegistrosQualidade(
  tabela: 'verificacoes_dm' | 'verificacoes_ima' | 'forno_registros',
  ids: string[],
): Promise<void> {
  if (ids.length === 0) return;
  const res = await qualidade().from(tabela).update({ validado_em: new Date().toISOString() }).in('id', ids);
  if (res.error) throw new Error(res.error.message);
}

export async function listVerificacoesDM(limite = 30): Promise<VerificacaoDM[]> {
  return unwrap<VerificacaoDM[]>(
    await qualidade().from('verificacoes_dm').select('*').order('registrado_em', { ascending: false }).limit(limite),
  );
}

export async function criarVerificacaoDM(payload: NovaVerificacaoDM): Promise<void> {
  const res = await qualidade().from('verificacoes_dm').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── PCC Físico: imãs ───────────────────────────────────────────
export async function listImas(): Promise<Ima[]> {
  return unwrap<Ima[]>(
    await qualidade().from('imas').select('*').eq('ativo', true).order('area').order('ordem').order('local'),
  );
}

export async function listVerificacoesIma(limite = 30): Promise<VerificacaoIma[]> {
  return unwrap<VerificacaoIma[]>(
    await qualidade().from('verificacoes_ima').select('*').order('registrado_em', { ascending: false }).limit(limite),
  );
}

export async function listVerificacoesImaDesde(desdeISO: string): Promise<VerificacaoIma[]> {
  return unwrap<VerificacaoIma[]>(
    await qualidade().from('verificacoes_ima').select('*').gte('registrado_em', desdeISO).order('registrado_em', { ascending: false }),
  );
}

export async function criarVerificacoesIma(payload: NovaVerificacaoIma[]): Promise<void> {
  if (payload.length === 0) return;
  const res = await qualidade().from('verificacoes_ima').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Forno (FOR PQSA 8) ─────────────────────────────────────────
export async function listFornoRegistros(limite = 40): Promise<FornoRegistro[]> {
  return unwrap<FornoRegistro[]>(
    await qualidade().from('forno_registros').select('*').order('data', { ascending: false }).order('created_at', { ascending: false }).limit(limite),
  );
}

export async function criarFornoRegistro(payload: NovoFornoRegistro): Promise<FornoRegistro> {
  const res = await qualidade().from('forno_registros').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as FornoRegistro;
}

export async function atualizarFornoRegistro(id: string, patch: NovoFornoRegistro): Promise<void> {
  const res = await qualidade().from('forno_registros').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listLeiturasFornoDesde(desdeISO: string): Promise<FornoLeitura[]> {
  return unwrap<FornoLeitura[]>(
    await qualidade().from('forno_leituras').select('*').gte('registrado_em', desdeISO).order('registrado_em').limit(5000),
  );
}

export async function listLeiturasForno(registroIds: string[]): Promise<FornoLeitura[]> {
  if (registroIds.length === 0) return [];
  return unwrap<FornoLeitura[]>(
    await qualidade().from('forno_leituras').select('*').in('registro_id', registroIds).order('registrado_em'),
  );
}

export async function criarLeituraForno(payload: NovaFornoLeitura): Promise<void> {
  const res = await qualidade().from('forno_leituras').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirLeituraForno(id: string): Promise<void> {
  const res = await qualidade().from('forno_leituras').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function criarVerificacaoIma(payload: NovaVerificacaoIma): Promise<void> {
  const res = await qualidade().from('verificacoes_ima').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── PCC Físico: quebra de vidros ───────────────────────────────
export async function listQuebrasVidro(limite = 30): Promise<QuebraVidro[]> {
  return unwrap<QuebraVidro[]>(
    await qualidade().from('quebras_vidro').select('*').order('registrado_em', { ascending: false }).limit(limite),
  );
}

export async function criarQuebraVidro(payload: NovaQuebraVidro): Promise<void> {
  const res = await qualidade().from('quebras_vidro').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Checklist genérico (coringa) ───────────────────────────────
export async function getItensDoChecklist(checklistId: string): Promise<ChecklistItem[]> {
  return unwrap<ChecklistItem[]>(
    await qualidade().from('checklist_itens').select('*').eq('checklist_id', checklistId).order('ordem'),
  );
}

export async function criarChecklistComItens(
  contexto: string,
  nome: string,
  itens: string[],
): Promise<Checklist> {
  const res = await qualidade().from('checklists').insert({ contexto, nome }).select('*').single();
  if (res.error) throw new Error(res.error.message);
  const checklist = res.data as Checklist;
  if (itens.length > 0) {
    const linhas = itens.map((item, i) => ({ checklist_id: checklist.id, item, ordem: i }));
    const resI = await qualidade().from('checklist_itens').insert(linhas);
    if (resI.error) throw new Error(resI.error.message);
  }
  return checklist;
}

export async function getExecucoesDoChecklist(checklistId: string, limite = 30): Promise<ChecklistExecucao[]> {
  return unwrap<ChecklistExecucao[]>(
    await qualidade()
      .from('checklist_execucoes')
      .select('*')
      .eq('checklist_id', checklistId)
      .order('registrado_em', { ascending: false })
      .limit(limite),
  );
}

export async function getRespostasDaExecucao(execucaoId: string): Promise<ChecklistResposta[]> {
  return unwrap<ChecklistResposta[]>(
    await qualidade().from('checklist_respostas').select('*').eq('execucao_id', execucaoId).order('ordem'),
  );
}

export async function registrarExecucaoChecklist(
  execucao: NovaExecucaoChecklist,
  respostas: Omit<NovaRespostaChecklist, 'execucao_id'>[],
): Promise<ChecklistExecucao> {
  const res = await qualidade().from('checklist_execucoes').insert(execucao).select('*').single();
  if (res.error) throw new Error(res.error.message);
  const exec = res.data as ChecklistExecucao;
  if (respostas.length > 0) {
    const linhas = respostas.map((r, i) => ({ ...r, execucao_id: exec.id, ordem: r.ordem ?? i }));
    const resR = await qualidade().from('checklist_respostas').insert(linhas);
    if (resR.error) throw new Error(resR.error.message);
  }
  return exec;
}

// ── PPHO ───────────────────────────────────────────────────────
export async function listPphos(): Promise<Ppho[]> {
  return unwrap<Ppho[]>(await qualidade().from('pphos').select('*').eq('ativo', true).order('codigo'));
}

export async function criarPpho(ficha: Omit<NovaPpho, 'checklist_id'>, itens: string[]): Promise<Ppho> {
  const checklist = await criarChecklistComItens('ppho', ficha.nome, itens);
  const res = await qualidade().from('pphos').insert({ ...ficha, checklist_id: checklist.id }).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Ppho;
}

// ── Manutenção: Ordens de Serviço ──────────────────────────────
export async function listOrdensServico(): Promise<OrdemServico[]> {
  return unwrap<OrdemServico[]>(
    await manutencao().from('ordens_servico').select('*').order('numero', { ascending: false }),
  );
}

export async function criarOrdemServico(payload: NovaOrdemServico): Promise<OrdemServico> {
  const res = await manutencao().from('ordens_servico').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as OrdemServico;
}

export async function atualizarStatusOS(
  id: string,
  status: StatusOS,
  descricao_realizada?: string | null,
): Promise<void> {
  const patch: Record<string, unknown> = { status };
  if (descricao_realizada !== undefined) patch.descricao_realizada = descricao_realizada;
  if (status === 'concluida') patch.concluida_em = new Date().toISOString();
  const res = await manutencao().from('ordens_servico').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Manutenção: plano preventivo + execuções ───────────────────
export async function listPlanoPreventivo(): Promise<PlanoPreventivo[]> {
  return unwrap<PlanoPreventivo[]>(
    await manutencao().from('plano_preventivo').select('*').eq('ativo', true).order('componente'),
  );
}

export async function criarItemPreventivo(payload: {
  equipamento_id?: string | null;
  componente: string;
  periodicidade?: string | null;
}): Promise<void> {
  const res = await manutencao().from('plano_preventivo').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function listExecucoesPreventiva(limite = 50): Promise<ExecucaoPreventiva[]> {
  return unwrap<ExecucaoPreventiva[]>(
    await manutencao().from('execucoes_preventiva').select('*').order('realizada_em', { ascending: false }).limit(limite),
  );
}

export async function registrarExecucaoPreventiva(payload: {
  plano_item_id: string;
  realizada_em?: string;
  executor_id?: string | null;
  observacao?: string | null;
}): Promise<void> {
  const res = await manutencao().from('execucoes_preventiva').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Calibração: instrumentos + calibrações ─────────────────────
export async function listInstrumentos(): Promise<Instrumento[]> {
  return unwrap<Instrumento[]>(
    await qualidade().from('instrumentos').select('*').eq('ativo', true).order('codigo'),
  );
}

export async function criarInstrumento(payload: NovoInstrumento): Promise<Instrumento> {
  const res = await qualidade().from('instrumentos').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Instrumento;
}

export async function listCalibracoes(limite = 1000): Promise<Calibracao[]> {
  return unwrap<Calibracao[]>(
    await qualidade().from('calibracoes').select('*').order('calibrado_em', { ascending: false }).limit(limite),
  );
}

export async function criarCalibracao(payload: NovaCalibracao): Promise<void> {
  const res = await qualidade().from('calibracoes').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Análises de risco (Food Defense / Food Fraud / APPCC) ──────
export async function listAnalisesRisco(tipo: TipoAnaliseRisco): Promise<AnaliseRisco[]> {
  return unwrap<AnaliseRisco[]>(
    await qualidade().from('analises_risco').select('*').eq('tipo', tipo).order('avaliado_em', { ascending: false }),
  );
}

export async function criarAnaliseRisco(payload: NovaAnaliseRisco): Promise<void> {
  const res = await qualidade().from('analises_risco').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Auditoria interna ──────────────────────────────────────────
export async function listAuditorias(): Promise<Auditoria[]> {
  return unwrap<Auditoria[]>(
    await qualidade().from('auditorias').select('*').order('numero', { ascending: false }),
  );
}

export async function criarAuditoria(payload: NovaAuditoria): Promise<Auditoria> {
  const res = await qualidade().from('auditorias').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Auditoria;
}

export async function atualizarStatusAuditoria(id: string, status: StatusAuditoria): Promise<void> {
  const res = await qualidade().from('auditorias').update({ status }).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function getItensDaAuditoria(auditoriaId: string): Promise<AuditoriaItem[]> {
  return unwrap<AuditoriaItem[]>(
    await qualidade().from('auditoria_itens').select('*').eq('auditoria_id', auditoriaId).order('ordem'),
  );
}

export async function criarItemAuditoria(payload: NovoItemAuditoria): Promise<void> {
  const res = await qualidade().from('auditoria_itens').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Verificação de PPR ─────────────────────────────────────────
export async function listVerificacoesPpr(limite = 50): Promise<VerificacaoPpr[]> {
  return unwrap<VerificacaoPpr[]>(
    await qualidade().from('verificacoes_ppr').select('*').order('verificado_em', { ascending: false }).limit(limite),
  );
}

export async function criarVerificacaoPpr(payload: {
  programa: string;
  registro_codigo?: string | null;
  frequencia?: string | null;
  conforme: boolean;
  acao?: string | null;
}): Promise<void> {
  const res = await qualidade().from('verificacoes_ppr').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Ambiental & pragas ─────────────────────────────────────────
export async function listPontosAmostragem(): Promise<PontoAmostragem[]> {
  return unwrap<PontoAmostragem[]>(
    await qualidade().from('pontos_amostragem').select('*').eq('ativo', true).order('area'),
  );
}

export async function criarPontoAmostragem(payload: NovoPontoAmostragem): Promise<void> {
  const res = await qualidade().from('pontos_amostragem').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function listMonitoramentoAmbiental(limite = 80): Promise<MonitoramentoAmbiental[]> {
  return unwrap<MonitoramentoAmbiental[]>(
    await qualidade().from('monitoramento_ambiental').select('*').order('enviado_em', { ascending: false }).limit(limite),
  );
}

export async function criarMonitoramentoAmbiental(payload: NovoMonitoramentoAmbiental): Promise<void> {
  const res = await qualidade().from('monitoramento_ambiental').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Inspeção de recebimento (reusa o motor de checklist) ───────
// Garante um checklist para o contexto (cria com itens padrão na 1ª vez).
export async function garantirChecklist(
  contexto: string,
  nome: string,
  itensPadrao: string[],
): Promise<{ checklist: Checklist; itens: ChecklistItem[] }> {
  const existentes = unwrap<Checklist[]>(
    await qualidade().from('checklists').select('*').eq('contexto', contexto).limit(1),
  );
  const existente = existentes[0];
  if (existente) {
    const itens = await getItensDoChecklist(existente.id);
    return { checklist: existente, itens };
  }
  const novo = await criarChecklistComItens(contexto, nome, itensPadrao);
  const itens = await getItensDoChecklist(novo.id);
  return { checklist: novo, itens };
}

export async function listInspecoesRecebimento(limite = 50): Promise<InspecaoRecebimento[]> {
  return unwrap<InspecaoRecebimento[]>(
    await qualidade().from('inspecoes_recebimento').select('*').order('inspecionado_em', { ascending: false }).limit(limite),
  );
}

export async function registrarInspecaoRecebimento(payload: {
  tipo: TipoInspecao;
  fornecedor_id?: string | null;
  recebimento_id?: string | null;
  execucao_id?: string | null;
  placa?: string | null;
  ticket?: string | null;
  variedade?: string | null;
  conforme: boolean;
  observacao?: string | null;
}): Promise<void> {
  const res = await qualidade().from('inspecoes_recebimento').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Fornecedores: homologação ──────────────────────────────────
export async function listHomologacoes(): Promise<Homologacao[]> {
  return unwrap<Homologacao[]>(
    await qualidade().from('homologacoes').select('*').order('avaliado_em', { ascending: false }),
  );
}

export async function criarHomologacao(payload: NovaHomologacao): Promise<void> {
  const res = await qualidade().from('homologacoes').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// Questionário assinado (foto ou PDF) — mesmo bucket privado dos laudos.
export async function enviarQuestionarioAssinado(fornecedorId: string, arquivo: File): Promise<string> {
  const path = `homologacao/${fornecedorId}/${Date.now()}-${nomeArquivoSeguro(arquivo.name)}`;
  const up = await uploadRegistrado('fornecedores', path, arquivo);
  if (up.error) throw new Error(up.error.message);
  return path;
}

// ── Fornecedores: laudos / documentos (PDF no Storage) ─────────
export async function listDocumentosFornecedor(): Promise<DocumentoFornecedor[]> {
  return unwrap<DocumentoFornecedor[]>(
    await qualidade().from('documentos_fornecedor').select('*'),
  );
}

export async function getDocumentosDoFornecedor(
  fornecedorId: string,
): Promise<DocumentoFornecedor[]> {
  return unwrap<DocumentoFornecedor[]>(
    await qualidade()
      .from('documentos_fornecedor')
      .select('*')
      .eq('fornecedor_id', fornecedorId)
      .order('ano', { ascending: false, nullsFirst: false })
      .order('numero_laudo', { ascending: false, nullsFirst: false }),
  );
}

// Sobe o arquivo ao bucket privado e registra o documento.
export async function enviarDocumentoFornecedor(
  meta: NovoDocumentoFornecedor,
  arquivo: File,
): Promise<DocumentoFornecedor> {
  const path = `${meta.fornecedor_id}/${Date.now()}-${nomeArquivoSeguro(arquivo.name)}`;
  const up = await uploadRegistrado('fornecedores', path, arquivo);
  if (up.error) throw new Error(up.error.message);

  const res = await qualidade()
    .from('documentos_fornecedor')
    .insert({
      tipo: 'laudo_laboratorial',
      resultado: 'pendente',
      ...meta,
      arquivo_bucket: 'fornecedores',
      arquivo_path: path,
      arquivo_nome: arquivo.name,
    })
    .select('*')
    .single();
  if (res.error) {
    await supabase.storage.from('fornecedores').remove([path]);
    throw new Error(res.error.message);
  }
  return res.data as DocumentoFornecedor;
}

export async function atualizarResultadoDocumento(
  documentoId: string,
  resultado: DocumentoFornecedor['resultado'],
): Promise<void> {
  const res = await qualidade()
    .from('documentos_fornecedor')
    .update({ resultado })
    .eq('id', documentoId);
  if (res.error) throw new Error(res.error.message);
}

// ── Homologação: catálogo do checklist documental ──────────────
export async function listSegmentosFornecedor(): Promise<SegmentoFornecedor[]> {
  return unwrap<SegmentoFornecedor[]>(
    await qualidade().from('segmentos_fornecedor').select('*').order('nome'),
  );
}

export async function criarSegmentoFornecedor(payload: NovoSegmentoFornecedor): Promise<void> {
  const res = await qualidade().from('segmentos_fornecedor').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarSegmentoFornecedor(
  id: string,
  patch: Partial<NovoSegmentoFornecedor>,
): Promise<void> {
  const res = await qualidade().from('segmentos_fornecedor').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listDocumentosExigidos(): Promise<DocumentoExigido[]> {
  return unwrap<DocumentoExigido[]>(
    await qualidade().from('documentos_exigidos').select('*').order('nome'),
  );
}

export async function criarDocumentoExigido(payload: NovoDocumentoExigido): Promise<void> {
  const res = await qualidade().from('documentos_exigidos').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarDocumentoExigido(
  id: string,
  patch: Partial<NovoDocumentoExigido>,
): Promise<void> {
  const res = await qualidade().from('documentos_exigidos').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// Checklist do segmento (quais documentos ele exige).
export async function listSegmentoDocumentos(): Promise<SegmentoDocumento[]> {
  return unwrap<SegmentoDocumento[]>(
    await qualidade().from('segmento_documentos').select('*'),
  );
}

export async function vincularDocumentoAoSegmento(
  segmento_id: string,
  documento_exigido_id: string,
  exigencia: Exigencia,
): Promise<void> {
  const res = await qualidade()
    .from('segmento_documentos')
    .upsert({ segmento_id, documento_exigido_id, exigencia }, { onConflict: 'segmento_id,documento_exigido_id' });
  if (res.error) throw new Error(res.error.message);
}

// Exceção de vencimento do documento naquele segmento (null volta ao padrão
// do tipo de documento).
export async function definirValidadeDoSegmento(
  id: string,
  tem_validade: boolean | null,
): Promise<void> {
  const res = await qualidade().from('segmento_documentos').update({ tem_validade }).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function desvincularDocumentoDoSegmento(id: string): Promise<void> {
  const res = await qualidade().from('segmento_documentos').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// Segmentos de um fornecedor (o que carrega o checklist dele).
export async function listFornecedorSegmentos(): Promise<FornecedorSegmento[]> {
  return unwrap<FornecedorSegmento[]>(
    await qualidade().from('fornecedor_segmentos').select('*'),
  );
}

export async function vincularSegmentoAoFornecedor(
  fornecedor_id: string,
  segmento_id: string,
): Promise<void> {
  const res = await qualidade()
    .from('fornecedor_segmentos')
    .upsert({ fornecedor_id, segmento_id }, { onConflict: 'fornecedor_id,segmento_id' });
  if (res.error) throw new Error(res.error.message);
}

export async function desvincularSegmentoDoFornecedor(id: string): Promise<void> {
  const res = await qualidade().from('fornecedor_segmentos').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Homologação: checklist calculado no banco ──────────────────
// O estado de cada item é regra de negócio e mora no Postgres. Aqui só se lê.
export async function getChecklistFornecedor(
  fornecedorId: string,
): Promise<ItemChecklistFornecedor[]> {
  const { data, error } = await qualidade().rpc('checklist_fornecedor', {
    p_fornecedor_id: fornecedorId,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as ItemChecklistFornecedor[];
}

export async function getStatusDocumentalGeral(): Promise<StatusDocumentalFornecedor[]> {
  const { data, error } = await qualidade().rpc('status_documental_geral');
  if (error) throw new Error(error.message);
  return (data ?? []) as StatusDocumentalFornecedor[];
}

// Checklist de todos os fornecedores, item a item (dashboard e relatórios).
export async function getChecklistGeral(): Promise<ItemChecklistGeral[]> {
  const { data, error } = await qualidade().rpc('checklist_geral');
  if (error) throw new Error(error.message);
  return (data ?? []) as ItemChecklistGeral[];
}

// Fornecedores sujeitos à homologação documental.
// Produtor rural fica de fora: quem entrega raiz é acompanhado pela inspeção
// de recebimento, em Fornecedores & Recebimento — não por alvará e licença.
export async function listFornecedoresDocumentais(): Promise<Fornecedor[]> {
  return unwrap<Fornecedor[]>(
    await core().from('fornecedores').select('*').neq('tipo', 'produtor_rural').order('razao_social'),
  );
}

// ── Cadastro de fornecedor ─────────────────────────────────────
export async function getFornecedor(id: string): Promise<Fornecedor | null> {
  const res = await core().from('fornecedores').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return (res.data as Fornecedor | null) ?? null;
}

export async function criarFornecedor(payload: NovoFornecedor): Promise<Fornecedor> {
  const res = await core().from('fornecedores').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Fornecedor;
}

export async function atualizarFornecedor(
  id: string,
  patch: AtualizacaoFornecedor,
): Promise<void> {
  const res = await core().from('fornecedores').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// Substitui os segmentos do fornecedor de uma vez (o formulário edita a lista
// inteira). O status documental é recalculado pelo trigger.
export async function definirSegmentosDoFornecedor(
  fornecedorId: string,
  segmentoIds: string[],
): Promise<void> {
  const atuais = unwrap<{ id: string; segmento_id: string }[]>(
    await qualidade().from('fornecedor_segmentos').select('id, segmento_id').eq('fornecedor_id', fornecedorId),
  );
  const manter = new Set(segmentoIds);
  const remover = atuais.filter((v) => !manter.has(v.segmento_id)).map((v) => v.id);
  const novos = segmentoIds.filter((id) => !atuais.some((v) => v.segmento_id === id));

  if (remover.length > 0) {
    const res = await qualidade().from('fornecedor_segmentos').delete().in('id', remover);
    if (res.error) throw new Error(res.error.message);
  }
  if (novos.length > 0) {
    const res = await qualidade().from('fornecedor_segmentos')
      .insert(novos.map((segmento_id) => ({ fornecedor_id: fornecedorId, segmento_id })));
    if (res.error) throw new Error(res.error.message);
  }
}

// Documentos vencidos / a vencer — mesma regra que a rotina de alerta usa.
export async function getDocumentosVencendo(dias = 30): Promise<DocumentoVencendo[]> {
  const { data, error } = await qualidade().rpc('documentos_vencendo', { p_dias: dias });
  if (error) throw new Error(error.message);
  return (data ?? []) as DocumentoVencendo[];
}

// Soft delete: o registro permanece no banco, o motivo é obrigatório.
export async function excluirDocumentoFornecedor(
  documentoId: string,
  motivo: string,
): Promise<void> {
  const { error } = await qualidade().rpc('excluir_documento_fornecedor', {
    p_documento_id: documentoId,
    p_motivo: motivo,
  });
  if (error) throw new Error(error.message);
}

// Histórico completo de um item (inclui versões arquivadas e excluídas).
export async function getHistoricoDocumento(
  fornecedorId: string,
  documentoExigidoId: string,
): Promise<DocumentoFornecedor[]> {
  return unwrap<DocumentoFornecedor[]>(
    await qualidade()
      .from('documentos_fornecedor')
      .select('*')
      .eq('fornecedor_id', fornecedorId)
      .eq('documento_exigido_id', documentoExigidoId)
      .order('created_at', { ascending: false }),
  );
}

// URL temporária (bucket privado) para visualizar/baixar o laudo.
export async function urlAssinadaDocumento(
  path: string,
  bucket = 'fornecedores',
): Promise<string> {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

// ── PCP: linhas de produção ────────────────────────────────────
export async function listLinhas(): Promise<Linha[]> {
  return unwrap<Linha[]>(
    await producao().from('linhas').select('*').eq('ativo', true).order('codigo'),
  );
}

// ── PCP: programação de produção ───────────────────────────────
export async function listProgramacao(de: string, ate: string): Promise<Programacao[]> {
  return unwrap<Programacao[]>(
    await producao()
      .from('programacao')
      .select('*')
      .gte('data', de)
      .lte('data', ate)
      .order('data')
      .order('turno'),
  );
}

export async function criarProgramacao(payload: NovaProgramacao): Promise<void> {
  const res = await producao().from('programacao').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarProgramacao(id: string, patch: Partial<NovaProgramacao>): Promise<void> {
  const res = await producao().from('programacao').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirProgramacao(id: string): Promise<void> {
  const res = await producao().from('programacao').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── PCP: apontamento & rendimento ──────────────────────────────
// Apontamentos de um lote — usado no apontamento direto pela página do lote.
export async function getApontamentosDoLote(loteId: string): Promise<Apontamento[]> {
  return unwrap<Apontamento[]>(
    await producao()
      .from('apontamentos')
      .select('*')
      .eq('lote_id', loteId)
      .order('data', { ascending: false })
      .order('apontado_em', { ascending: false }),
  );
}

export async function listApontamentos(de: string, ate: string): Promise<Apontamento[]> {
  return unwrap<Apontamento[]>(
    await producao()
      .from('apontamentos')
      .select('*')
      .gte('data', de)
      .lte('data', ate)
      .order('data', { ascending: false })
      .order('apontado_em', { ascending: false }),
  );
}

export async function criarApontamento(payload: NovoApontamento): Promise<void> {
  const res = await producao().from('apontamentos').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirApontamento(id: string): Promise<void> {
  const res = await producao().from('apontamentos').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── ERP: Estoque & Inventário ──────────────────────────────────
export async function listLocaisEstoque(): Promise<LocalEstoque[]> {
  return unwrap<LocalEstoque[]>(
    await producao().from('locais_estoque').select('*').eq('ativo', true).order('barracao').order('rua'),
  );
}

export async function listPosicoesEstoque(): Promise<PosicaoEstoque[]> {
  return unwrap<PosicaoEstoque[]>(
    await producao().from('posicoes_estoque').select('*').order('alocado_em', { ascending: false }),
  );
}

export async function alocarPosicao(payload: NovaPosicao): Promise<void> {
  const res = await producao().from('posicoes_estoque').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function liberarPosicao(id: string): Promise<void> {
  const res = await producao().from('posicoes_estoque').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── ERP: Pedidos (Clientes) ────────────────────────────────────
export async function listPedidos(): Promise<Pedido[]> {
  return unwrap<Pedido[]>(
    await producao().from('pedidos').select('*').order('numero', { ascending: false }),
  );
}

export async function criarPedido(payload: NovoPedido): Promise<void> {
  const res = await producao().from('pedidos').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarPedido(id: string, patch: Partial<NovoPedido>): Promise<void> {
  const res = await producao().from('pedidos').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function definirStatusPedido(
  id: string,
  campo: 'status' | 'situacao',
  valor: StatusPedido | SituacaoPedido,
): Promise<void> {
  const res = await producao().from('pedidos').update({ [campo]: valor }).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirPedido(id: string): Promise<void> {
  const res = await producao().from('pedidos').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── ERP: Expedição & Carregamentos ─────────────────────────────
// ── Devoluções de cliente ─────────────────────────────────────
export async function listDevolucoes(): Promise<Devolucao[]> {
  return unwrap<Devolucao[]>(
    await producao().from('devolucoes').select('*').order('data', { ascending: false }),
  );
}

export async function criarDevolucao(payload: NovaDevolucao): Promise<void> {
  const res = await producao().from('devolucoes').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarDevolucao(id: string, patch: Partial<NovaDevolucao>): Promise<void> {
  const res = await producao().from('devolucoes').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirDevolucao(id: string): Promise<void> {
  const res = await producao().from('devolucoes').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listCarregamentos(): Promise<Carregamento[]> {
  return unwrap<Carregamento[]>(
    await producao().from('carregamentos').select('*').order('numero', { ascending: false }),
  );
}

// Registra a carga → trigger dá baixa no estoque e marca o pedido carregado.
export async function criarCarregamento(payload: NovoCarregamento): Promise<void> {
  const res = await producao().from('carregamentos').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarCarregamento(
  id: string,
  patch: Partial<NovoCarregamento & Pick<Carregamento, 'inspecao_obs' | 'liberacao' | 'liberacao_justificativa'>>,
): Promise<void> {
  const res = await producao().from('carregamentos').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function cancelarCarregamento(id: string): Promise<void> {
  const res = await producao().from('carregamentos').update({ status: 'cancelado' }).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirCarregamento(id: string): Promise<void> {
  const res = await producao().from('carregamentos').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Embalagens (itens de almoxarifado, categoria 'embalagem', controle por estado) ──
export async function listEmbalagensAlmox(): Promise<AlmoxItem[]> {
  return unwrap<AlmoxItem[]>(
    await producao().from('almox_itens').select('*').eq('categoria', 'embalagem').order('nome'),
  );
}

export async function listEventosEmbalagem(itemId: string): Promise<EmbalagemEvento[]> {
  return unwrap<EmbalagemEvento[]>(
    await producao().from('embalagem_evento').select('*').eq('item_id', itemId)
      .order('data', { ascending: false }).order('created_at', { ascending: false }),
  );
}

// Registra um evento de embalagem (estados e custo de manutenção via gatilho).
export async function criarEventoEmbalagem(payload: NovoEmbalagemEvento): Promise<void> {
  const res = await producao().from('embalagem_evento').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── ERP: Pallets (CHEP + próprios) ─────────────────────────────
export async function listPallets(): Promise<Pallet[]> {
  return unwrap<Pallet[]>(await producao().from('pallets').select('*').order('tipo'));
}

export async function listMovimentosPallet(): Promise<MovimentoPallet[]> {
  return unwrap<MovimentoPallet[]>(
    await producao().from('movimentos_pallet').select('*')
      .order('data', { ascending: false }).order('created_at', { ascending: false }),
  );
}

export async function lancarMovimentoPallet(payload: NovoMovimentoPallet): Promise<void> {
  const res = await producao().from('movimentos_pallet').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── ERP/Qualidade: Reprocesso ──────────────────────────────────
// Em páginas de 1000: o histórico importado da planilha passa do limite de
// linhas que a API devolve numa resposta só.
export async function listReprocessos(): Promise<Reprocesso[]> {
  const todos: Reprocesso[] = [];
  for (let de = 0; ; de += 1000) {
    const pagina = unwrap<Reprocesso[]>(
      await producao().from('reprocessos').select('*').order('numero', { ascending: false }).range(de, de + 999),
    );
    todos.push(...pagina);
    if (pagina.length < 1000) return todos;
  }
}

export async function criarReprocesso(payload: NovoReprocesso): Promise<void> {
  const res = await producao().from('reprocessos').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarReprocesso(id: string, patch: Partial<Reprocesso>): Promise<void> {
  const res = await producao().from('reprocessos').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirReprocesso(id: string): Promise<void> {
  const res = await producao().from('reprocessos').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Catálogo de Desvios (Legenda) ──────────────────────────────
export async function listDesvios(): Promise<Desvio[]> {
  return unwrap<Desvio[]>(
    await producao().from('desvios').select('*').order('codigo'),
  );
}

export async function criarDesvio(payload: NovoDesvio): Promise<void> {
  const res = await producao().from('desvios').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarDesvio(id: string, patch: Partial<NovoDesvio & { ativo: boolean }>): Promise<void> {
  const res = await producao().from('desvios').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirDesvio(id: string): Promise<void> {
  const res = await producao().from('desvios').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── PCM: cadastros (F1) ────────────────────────────────────────
export async function listColaboradoresPcm(): Promise<ColaboradorPcm[]> {
  return unwrap<ColaboradorPcm[]>(
    await manutencao().from('colaboradores').select('*').eq('ativo', true).order('nome'),
  );
}

export async function listEquipamentosPcm(): Promise<EquipamentoPcm[]> {
  return unwrap<EquipamentoPcm[]>(
    await manutencao().from('equipamentos').select('*').eq('ativo', true).order('setor').order('nome'),
  );
}

export async function listComponentesPcm(): Promise<ComponenteEquipamento[]> {
  return unwrap<ComponenteEquipamento[]>(
    await manutencao().from('equipamento_componentes').select('*').order('nome'),
  );
}

export async function listPlanosPcm(): Promise<PlanoPcm[]> {
  return unwrap<PlanoPcm[]>(
    await manutencao().from('planos').select('*').order('setor').order('equip'),
  );
}

export async function listLubrificacaoPcm(): Promise<LubrificacaoPcm[]> {
  return unwrap<LubrificacaoPcm[]>(
    await manutencao().from('lubrificacao').select('*').order('setor').order('equip'),
  );
}

export async function listFerramentasPcm(): Promise<FerramentaPcm[]> {
  return unwrap<FerramentaPcm[]>(
    await manutencao().from('ferramentas').select('*').order('tipo').order('caixa').order('nome'),
  );
}

// ── PCM: Checklist diário de ferramentas (F5) ──────────────────
export async function listEstadosChecklist(
  colaboradorId: string, ano: number, mes: number,
): Promise<EstadoChecklistFerramenta[]> {
  // Um mês de um colaborador passa de 1.000 marcações (50 ferramentas × 31
  // dias) — o limite do PostgREST. Sem paginar, o que passava do limite
  // estava salvo mas não voltava para a tela.
  const todas: EstadoChecklistFerramenta[] = [];
  for (let de = 0; ; de += 1000) {
    const pagina = unwrap<EstadoChecklistFerramenta[]>(
      await manutencao()
        .from('checklist_ferramenta_estado')
        .select('*')
        .eq('colaborador_id', colaboradorId)
        .eq('ano', ano)
        .eq('mes', mes)
        .order('dia').order('ferramenta_id')
        .range(de, de + 999),
    );
    todas.push(...pagina);
    if (pagina.length < 1000) return todas;
  }
}

// Define (upsert) ou limpa (delete) o estado de uma célula ferramenta×dia.
export async function salvarEstadoChecklist(
  colaboradorId: string, ferramentaId: string, ano: number, mes: number, dia: number,
  estado: EstadoChecklist | null,
): Promise<void> {
  if (estado === null) {
    const res = await manutencao()
      .from('checklist_ferramenta_estado')
      .delete()
      .eq('colaborador_id', colaboradorId)
      .eq('ferramenta_id', ferramentaId)
      .eq('ano', ano).eq('mes', mes).eq('dia', dia);
    if (res.error) throw new Error(res.error.message);
    return;
  }
  const res = await manutencao()
    .from('checklist_ferramenta_estado')
    .upsert(
      { colaborador_id: colaboradorId, ferramenta_id: ferramentaId, ano, mes, dia, estado },
      { onConflict: 'org_id,colaborador_id,ferramenta_id,ano,mes,dia' },
    );
  if (res.error) throw new Error(res.error.message);
}

// ── PCM: Ordens de Serviço (F2) ────────────────────────────────
export async function listOrdensPcm(): Promise<OrdemPcm[]> {
  return unwrap<OrdemPcm[]>(
    await manutencao().from('ordens').select('*').order('numero', { ascending: false }),
  );
}

export async function getOrdemPcm(id: string): Promise<OrdemPcm | null> {
  const res = await manutencao().from('ordens').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return (res.data as OrdemPcm | null) ?? null;
}

// Devolve a O.S. criada: os anexos da abertura precisam do id para subir.
export async function criarOrdemPcm(payload: NovaOrdemPcm): Promise<OrdemPcm> {
  const res = await manutencao().from('ordens').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as OrdemPcm;
}

export async function atualizarOrdemPcm(id: string, patch: Partial<NovaOrdemPcm>): Promise<void> {
  const res = await manutencao().from('ordens').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirOrdemPcm(id: string): Promise<void> {
  const res = await manutencao().from('ordens').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Anexos da O.S. (fotos e vídeos) ───────────────────────────
const BUCKET_OS = 'os-anexos';

export async function listAnexosDaOs(osId: string): Promise<OsAnexo[]> {
  return unwrap<OsAnexo[]>(
    await manutencao().from('os_anexos').select('*').eq('os_id', osId).order('created_at'),
  );
}

/**
 * Sobe um arquivo e registra o anexo. Se o registro falhar, o arquivo é
 * removido: arquivo no Storage sem linha na tabela é lixo que ninguém acha.
 */
export async function anexarNaOs(osId: string, etapa: EtapaAnexoOs, arquivo: File): Promise<void> {
  const caminho = `${osId}/${etapa}/${Date.now()}-${nomeArquivoSeguro(arquivo.name)}`;
  const up = await uploadRegistrado(BUCKET_OS, caminho, arquivo);
  if (up.error) throw new Error(`Falha ao enviar "${arquivo.name}": ${up.error.message}`);
  const res = await manutencao().from('os_anexos').insert({
    os_id: osId, etapa, caminho, nome: arquivo.name, mime: arquivo.type, tamanho: arquivo.size,
  });
  if (res.error) {
    await supabase.storage.from(BUCKET_OS).remove([caminho]);
    throw new Error(res.error.message);
  }
}

export async function anexarVariosNaOs(osId: string, etapa: EtapaAnexoOs, arquivos: File[]): Promise<void> {
  // Um de cada vez: vídeo de celular é grande, e subir vários em paralelo
  // numa rede de fábrica é como nenhum termina.
  for (const a of arquivos) await anexarNaOs(osId, etapa, a);
}

export async function urlDoAnexo(caminho: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET_OS).createSignedUrl(caminho, 3600);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

export async function nomeDoUsuario(id: string): Promise<string | null> {
  const res = await core().from('usuarios').select('nome').eq('id', id).maybeSingle();
  if (res.error) return null;
  return (res.data as { nome: string } | null)?.nome ?? null;
}

export async function detalharAnexoDaOs(id: string, descricao: string): Promise<void> {
  const texto = descricao.trim();
  const res = await manutencao().from('os_anexos').update({ descricao: texto || null }).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirAnexoDaOs(anexo: OsAnexo): Promise<void> {
  const res = await manutencao().from('os_anexos').delete().eq('id', anexo.id);
  if (res.error) throw new Error(res.error.message);
  await supabase.storage.from(BUCKET_OS).remove([anexo.caminho]);
}

export async function getExecucoesDaOs(osId: string): Promise<OsExecucao[]> {
  return unwrap<OsExecucao[]>(
    await manutencao().from('os_execucoes').select('*').eq('os_id', osId).order('created_at'),
  );
}

// Persistência do checklist de execução: delete + re-insert (padrão do PCM).
export async function salvarExecucoesDaOs(osId: string, linhas: NovaOsExecucao[]): Promise<void> {
  const del = await manutencao().from('os_execucoes').delete().eq('os_id', osId);
  if (del.error) throw new Error(del.error.message);
  if (linhas.length > 0) {
    const ins = await manutencao().from('os_execucoes').insert(linhas.map((l) => ({ ...l, os_id: osId })));
    if (ins.error) throw new Error(ins.error.message);
  }
}

// CRUD genérico dos cadastros do PCM (tabelas do schema manutencao).
type TabelaPcm = 'equipamentos' | 'equipamento_componentes' | 'planos' | 'lubrificacao' | 'ferramentas' | 'colaboradores';

export async function criarRegistroPcm(tabela: TabelaPcm, payload: Record<string, unknown>): Promise<void> {
  const res = await manutencao().from(tabela).insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarRegistroPcm(tabela: TabelaPcm, id: string, patch: Record<string, unknown>): Promise<void> {
  const res = await manutencao().from(tabela).update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirRegistroPcm(tabela: TabelaPcm, id: string): Promise<void> {
  const res = await manutencao().from(tabela).delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── PCM: Preventiva + Lubrificação (F3) ────────────────────────
export async function listPreventivaPcm(): Promise<PreventivaPcm[]> {
  return unwrap<PreventivaPcm[]>(
    await manutencao().from('preventiva').select('*')
      .order('trimestre').order('equip').order('comp'),
  );
}

export async function criarPreventivaPcm(payload: NovaPreventivaPcm): Promise<void> {
  const res = await manutencao().from('preventiva').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarPreventivaPcm(id: string, patch: Partial<NovaPreventivaPcm>): Promise<void> {
  const res = await manutencao().from('preventiva').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirPreventivaPcm(id: string): Promise<void> {
  const res = await manutencao().from('preventiva').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listLuExecucoes(): Promise<LuExecucao[]> {
  return unwrap<LuExecucao[]>(
    await manutencao().from('lu_execucoes').select('*').order('data', { ascending: false }),
  );
}

export async function criarLuExecucao(payload: NovaLuExecucao): Promise<void> {
  const res = await manutencao().from('lu_execucoes').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Pontos da rota de lubrificação ─────────────────────────────
// A execução não referencia o ponto por id: ela guarda setor, equipamento e
// item em texto, herança das duas planilhas de origem. Isso obriga a tratar a
// identidade do ponto com cuidado nas três operações abaixo.

export type CamposPontoLubrificacao = {
  setor: string | null;
  equip: string | null;
  item: string | null;
  lubrificante: string | null;
  bombadas: string | null;
  frequencia: string | null;
};

export async function criarPontoLubrificacao(payload: CamposPontoLubrificacao): Promise<void> {
  const res = await manutencao().from('lubrificacao').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

/**
 * Atualiza o ponto e, quando setor/equipamento/item mudam, leva junto as
 * execuções já lançadas. Sem isso, renomear um ponto faria o histórico dele
 * desaparecer e o prazo voltar a "sem registro".
 */
export async function atualizarPontoLubrificacao(
  id: string,
  antes: Pick<CamposPontoLubrificacao, 'setor' | 'equip' | 'item'>,
  depois: CamposPontoLubrificacao,
): Promise<void> {
  const res = await manutencao().from('lubrificacao').update(depois).eq('id', id);
  if (res.error) throw new Error(res.error.message);

  const mudouIdentidade =
    antes.setor !== depois.setor || antes.equip !== depois.equip || antes.item !== depois.item;
  if (!mudouIdentidade) return;

  const resExec = await manutencao()
    .from('lu_execucoes')
    .update({ setor: depois.setor, equip: depois.equip, item: depois.item })
    .match(chaveDoPonto(antes));
  if (resExec.error) throw new Error(resExec.error.message);
}

/**
 * Exclui o ponto do plano. As execuções ficam: elas são registro do que foi
 * feito, e apagar histórico de manutenção para tirar uma linha do plano seria
 * perder evidência.
 */
export async function excluirPontoLubrificacao(id: string): Promise<void> {
  const res = await manutencao().from('lubrificacao').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// `null` não casa com `eq` no PostgREST — vira `is null`. O `.match` já faz
// isso, mas só quando o valor é de fato null, então normalizamos antes.
function chaveDoPonto(p: Pick<CamposPontoLubrificacao, 'setor' | 'equip' | 'item'>) {
  return { setor: p.setor ?? null, equip: p.equip ?? null, item: p.item ?? null };
}

// ── PCM: Indicadores (paradas, produção, custos) ───────────────
export async function listParadas(): Promise<Parada[]> {
  return unwrap<Parada[]>(
    await manutencao().from('paradas').select('*').order('data', { ascending: false }),
  );
}
export async function criarParada(payload: NovaParada): Promise<void> {
  const res = await manutencao().from('paradas').insert(payload);
  if (res.error) throw new Error(res.error.message);
}
export async function atualizarParada(id: string, patch: Partial<NovaParada>): Promise<void> {
  const res = await manutencao().from('paradas').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}
export async function excluirParada(id: string): Promise<void> {
  const res = await manutencao().from('paradas').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listProducaoHoras(): Promise<ProducaoHoras[]> {
  return unwrap<ProducaoHoras[]>(
    await manutencao().from('producao_horas').select('*').order('ano', { ascending: false }).order('mes', { ascending: false }),
  );
}
// Upsert por (mes, ano) — o par é único.
export async function salvarProducaoHoras(payload: NovaProducaoHoras): Promise<void> {
  const res = await manutencao().from('producao_horas').upsert(payload, { onConflict: 'org_id,mes,ano' });
  if (res.error) throw new Error(res.error.message);
}
export async function excluirProducaoHoras(id: string): Promise<void> {
  const res = await manutencao().from('producao_horas').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listCustosManut(): Promise<CustoManut[]> {
  return unwrap<CustoManut[]>(
    await manutencao().from('custos').select('*').order('data', { ascending: false }),
  );
}
export async function criarCustoManut(payload: NovoCustoManut): Promise<void> {
  const res = await manutencao().from('custos').insert(payload);
  if (res.error) throw new Error(res.error.message);
}
export async function atualizarCustoManut(id: string, patch: Partial<NovoCustoManut>): Promise<void> {
  const res = await manutencao().from('custos').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}
export async function excluirCustoManut(id: string): Promise<void> {
  const res = await manutencao().from('custos').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Updates da varredura de editabilidade ──────────────────────
export async function atualizarApontamento(id: string, patch: Partial<NovoApontamento>): Promise<void> {
  const res = await producao().from('apontamentos').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarPosicao(id: string, patch: Partial<NovaPosicao>): Promise<void> {
  const res = await producao().from('posicoes_estoque').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarOrdemProducao(id: string, patch: Record<string, unknown>): Promise<void> {
  const res = await producao().from('ordens_producao').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarMonitoramentoAgua(id: string, patch: Partial<NovoMonitoramentoAgua>): Promise<void> {
  const res = await qualidade().from('monitoramentos_agua').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarCalibracaoPhmetro(id: string, patch: Partial<NovaCalibracaoPhmetro>): Promise<void> {
  const res = await qualidade().from('calibracoes_phmetro').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// Atualiza a análise + substitui os valores por ensaio (delete + re-insert).
export async function atualizarAnaliseProcesso(
  id: string,
  cabecalho: Partial<NovaAnaliseProcesso>,
  valores: NovoAnaliseValor[],
): Promise<void> {
  const res = await qualidade().from('analises_processo').update(cabecalho).eq('id', id);
  if (res.error) throw new Error(res.error.message);
  const del = await qualidade().from('analise_processo_valores').delete().eq('analise_id', id);
  if (del.error) throw new Error(del.error.message);
  if (valores.length > 0) {
    const ins = await qualidade().from('analise_processo_valores')
      .insert(valores.map((v, i) => ({ ...v, analise_id: id, ordem: v.ordem ?? i })));
    if (ins.error) throw new Error(ins.error.message);
  }
}

// ── Helpers de lookup ──────────────────────────────────────────
export function mapBy<T, K extends keyof T>(rows: T[], key: K): Map<T[K], T> {
  return new Map(rows.map((r) => [r[key], r]));
}

// ── Almoxarifado ───────────────────────────────────────────────
export async function listAlmoxItens(): Promise<AlmoxItem[]> {
  return unwrap<AlmoxItem[]>(
    await producao().from('almox_itens').select('*').order('categoria').order('nome'),
  );
}

export async function criarAlmoxItem(payload: NovoAlmoxItem): Promise<AlmoxItem> {
  const res = await producao().from('almox_itens').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as AlmoxItem;
}

export async function atualizarAlmoxItem(id: string, patch: AtualizacaoAlmoxItem): Promise<void> {
  const res = await producao().from('almox_itens').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirAlmoxItem(id: string): Promise<void> {
  const res = await producao().from('almox_itens').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function listAlmoxMovimentos(itemId?: string): Promise<AlmoxMovimento[]> {
  let q = producao().from('almox_movimentos').select('*').order('data', { ascending: false }).order('created_at', { ascending: false });
  if (itemId) q = q.eq('item_id', itemId);
  return unwrap<AlmoxMovimento[]>(await q);
}

// Registra um movimento (o saldo e o custo médio do item são atualizados por gatilho).
export async function criarAlmoxMovimento(payload: NovoAlmoxMovimento): Promise<void> {
  const res = await producao().from('almox_movimentos').insert(payload);
  if (res.error) throw new Error(res.error.message);
}

// ── Administração de usuários e perfis ─────────────────────────
export interface PerfilRow { id: string; nome: string }
export interface UsuarioAdmin {
  id: string; nome: string; email: string; ativo: boolean;
  usuario_perfis: { perfil_id: string }[];
}

export async function listPerfisCatalogo(): Promise<PerfilRow[]> {
  return unwrap<PerfilRow[]>(await core().from('perfis').select('id, nome').order('nome'));
}

// Duas consultas simples em vez de embedding. `usuario_perfis` tem duas
// chaves estrangeiras para `usuarios` — `usuario_id` e `created_by` — e o
// PostgREST não tem como adivinhar qual delas usar: a tela quebrava com
// "more than one relationship was found". O vínculo é resolvido aqui, como já
// é feito no resto deste arquivo.
export async function listUsuarios(): Promise<UsuarioAdmin[]> {
  const [usuarios, vinculos] = await Promise.all([
    unwrap<{ id: string; nome: string; email: string; ativo: boolean }[]>(
      await core().from('usuarios').select('id, nome, email, ativo').order('nome'),
    ),
    unwrap<{ usuario_id: string; perfil_id: string }[]>(
      await core().from('usuario_perfis').select('usuario_id, perfil_id'),
    ),
  ]);

  const porUsuario = new Map<string, { perfil_id: string }[]>();
  for (const v of vinculos) {
    const lista = porUsuario.get(v.usuario_id);
    if (lista) lista.push({ perfil_id: v.perfil_id });
    else porUsuario.set(v.usuario_id, [{ perfil_id: v.perfil_id }]);
  }

  return usuarios.map((u) => ({ ...u, usuario_perfis: porUsuario.get(u.id) ?? [] }));
}

export async function atribuirPerfil(usuarioId: string, perfilId: string): Promise<void> {
  const res = await core().from('usuario_perfis').insert({ usuario_id: usuarioId, perfil_id: perfilId });
  if (res.error) throw new Error(res.error.message);
}

export async function removerPerfil(usuarioId: string, perfilId: string): Promise<void> {
  const res = await core().from('usuario_perfis').delete().eq('usuario_id', usuarioId).eq('perfil_id', perfilId);
  if (res.error) throw new Error(res.error.message);
}

export async function atualizarUsuarioAtivo(id: string, ativo: boolean): Promise<void> {
  const res = await core().from('usuarios').update({ ativo }).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Suprimentos: produtores de mandioca ────────────────────────
// O produtor é um core.fornecedores com tipo 'produtor_rural'. `ativo` é a
// decisão do comprador sobre quem entra na lista de trabalho — não é exclusão,
// porque o histórico de cargas continua apontando para ele.
export async function listProdutores(): Promise<Fornecedor[]> {
  return unwrap<Fornecedor[]>(
    await core().from('fornecedores').select('*').eq('tipo', 'produtor_rural').order('razao_social'),
  );
}

export async function criarProdutor(payload: NovoFornecedor): Promise<Fornecedor> {
  const res = await core()
    .from('fornecedores')
    .insert({ ...payload, tipo: 'produtor_rural' })
    .select('*')
    .single();
  if (res.error) throw new Error(res.error.message);
  return res.data as Fornecedor;
}

export async function atualizarProdutor(id: string, patch: AtualizacaoFornecedor): Promise<void> {
  const res = await core().from('fornecedores').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// Exclusão de verdade só é possível para quem nunca entregou nem foi previsto.
// Nos demais casos a chamada falha por chave estrangeira — e é melhor assim:
// apagar apagaria o histórico de cargas junto.
export async function excluirProdutor(id: string): Promise<void> {
  const res = await core().from('fornecedores').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// ── Suprimentos: parâmetros da semana ──────────────────────────
export async function listParametrosSemana(): Promise<ParametrosSemana[]> {
  return unwrap<ParametrosSemana[]>(
    await producao().from('suprimento_parametros').select('*').order('semana_inicio', { ascending: false }),
  );
}

export async function salvarParametrosSemana(payload: NovosParametrosSemana): Promise<void> {
  const res = await producao()
    .from('suprimento_parametros')
    .upsert(payload, { onConflict: 'org_id,semana_inicio' });
  if (res.error) throw new Error(res.error.message);
}

// ── Suprimentos: previsão da semana ────────────────────────────
export async function listPrevisaoDaSemana(semana: string): Promise<PrevisaoSemana[]> {
  return unwrap<PrevisaoSemana[]>(
    await producao().from('suprimento_previsao').select('*').eq('semana_inicio', semana),
  );
}

// Previsões de várias semanas de uma vez — o painel compara o combinado com o
// que chegou ao longo de um período, não só na semana corrente.
export async function listPrevisaoDeSemanas(semanas: string[]): Promise<PrevisaoSemana[]> {
  if (semanas.length === 0) return [];
  return unwrap<PrevisaoSemana[]>(
    await producao().from('suprimento_previsao').select('*').in('semana_inicio', semanas),
  );
}

export async function listDiasDaPrevisao(previsaoIds: string[]): Promise<PrevisaoDia[]> {
  if (previsaoIds.length === 0) return [];
  return unwrap<PrevisaoDia[]>(
    await producao().from('suprimento_previsao_dias').select('*').in('previsao_id', previsaoIds),
  );
}

export async function criarLinhaPrevisao(payload: {
  semana_inicio: string; fornecedor_id: string; variedade?: string | null;
  pagamento?: FormaPagamento | null; confirmado?: boolean;
}): Promise<PrevisaoSemana> {
  const res = await producao().from('suprimento_previsao').insert(payload).select('*').single();
  if (res.error) throw new Error(res.error.message);
  return res.data as PrevisaoSemana;
}

export async function atualizarLinhaPrevisao(
  id: string,
  patch: Partial<Pick<PrevisaoSemana, 'variedade' | 'pagamento' | 'confirmado' | 'observacao'>>,
): Promise<void> {
  const res = await producao().from('suprimento_previsao').update(patch).eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirLinhaPrevisao(id: string): Promise<void> {
  const res = await producao().from('suprimento_previsao').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// Zero apaga a célula em vez de gravar 0: "não mandou nada nesse dia" e
// "mandou zero" são a mesma coisa, e a linha vazia lê melhor na grade.
export async function definirCargasDoDia(
  previsao_id: string, data: string, cargas: number,
): Promise<void> {
  if (cargas <= 0) {
    const res = await producao()
      .from('suprimento_previsao_dias').delete().eq('previsao_id', previsao_id).eq('data', data);
    if (res.error) throw new Error(res.error.message);
    return;
  }
  const res = await producao()
    .from('suprimento_previsao_dias')
    .upsert({ previsao_id, data, cargas }, { onConflict: 'previsao_id,data' });
  if (res.error) throw new Error(res.error.message);
}

// ── Impressão dos formulários: um registro por id ──────────────
async function umPorId<T>(consulta: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T | null> {
  const res = await consulta;
  if (res.error) throw new Error(res.error.message);
  return (res.data as T | null) ?? null;
}
export const getRecebimento = (id: string) =>
  umPorId<Recebimento>(producao().from('recebimentos').select('*').eq('id', id).maybeSingle());
export const getCarregamento = (id: string) =>
  umPorId<Carregamento>(producao().from('carregamentos').select('*').eq('id', id).maybeSingle());
export const getHomologacao = (id: string) =>
  umPorId<Homologacao>(qualidade().from('homologacoes').select('*').eq('id', id).maybeSingle());
export const getFornoRegistro = (id: string) =>
  umPorId<FornoRegistro>(qualidade().from('forno_registros').select('*').eq('id', id).maybeSingle());

export async function listVerificacoesDmDoDia(dia: string): Promise<VerificacaoDM[]> {
  return unwrap<VerificacaoDM[]>(
    await qualidade().from('verificacoes_dm').select('*')
      .gte('registrado_em', `${dia}T00:00:00`).lte('registrado_em', `${dia}T23:59:59`).order('registrado_em'),
  );
}

// ── Documentos regulatórios da empresa ─────────────────────────
export async function listDocumentosEmpresa(): Promise<DocumentoEmpresa[]> {
  return unwrap<DocumentoEmpresa[]>(await core().from('documentos_empresa').select('*').order('nome'));
}

export async function salvarDocumentoEmpresa(id: string | null, dados: NovoDocumentoEmpresa): Promise<void> {
  const res = id
    ? await core().from('documentos_empresa').update(dados).eq('id', id)
    : await core().from('documentos_empresa').insert(dados);
  if (res.error) throw new Error(res.error.message);
}

export async function excluirDocumentoEmpresa(id: string): Promise<void> {
  const res = await core().from('documentos_empresa').delete().eq('id', id);
  if (res.error) throw new Error(res.error.message);
}

// PDF do documento: sobe ao bucket privado, aponta a linha para ele e só
// então apaga o arquivo anterior — se algo falhar no meio, a linha continua
// apontando para um arquivo que existe.
export async function anexarArquivoDocumentoEmpresa(doc: DocumentoEmpresa, arquivo: File): Promise<void> {
  const path = `${doc.id}/${Date.now()}-${nomeArquivoSeguro(arquivo.name)}`;
  const up = await uploadRegistrado('documentos-empresa', path, arquivo);
  if (up.error) throw new Error(up.error.message);
  const res = await core().from('documentos_empresa')
    .update({ arquivo_path: path, arquivo_nome: arquivo.name }).eq('id', doc.id);
  if (res.error) {
    await supabase.storage.from('documentos-empresa').remove([path]);
    throw new Error(res.error.message);
  }
  if (doc.arquivo_path) await supabase.storage.from('documentos-empresa').remove([doc.arquivo_path]);
}

// Tira o anexo: primeiro desliga a linha do arquivo, depois apaga o arquivo.
export async function removerArquivoDocumentoEmpresa(doc: DocumentoEmpresa): Promise<void> {
  if (!doc.arquivo_path) return;
  const res = await core().from('documentos_empresa')
    .update({ arquivo_path: null, arquivo_nome: null }).eq('id', doc.id);
  if (res.error) throw new Error(res.error.message);
  await supabase.storage.from('documentos-empresa').remove([doc.arquivo_path]);
}

// ── Trilha de alterações (core.auditoria) ──────────────────────
export interface RegistroAuditoria {
  id: number;
  em: string;
  acao: 'inclusao' | 'alteracao' | 'exclusao';
  usuario_nome: string | null;
  campos: string[] | null;
  antes: Record<string, unknown> | null;
  depois: Record<string, unknown> | null;
}

export async function listAuditoria(esquema: string, tabela: string, registroId: string): Promise<RegistroAuditoria[]> {
  return unwrap<RegistroAuditoria[]>(
    await core().from('auditoria')
      .select('id, em, acao, usuario_nome, campos, antes, depois')
      .eq('esquema', esquema).eq('tabela', tabela).eq('registro_id', registroId)
      .order('em', { ascending: false }),
  );
}

// ── Faturamento (Único) — CRM comercial ───────────────────────
export interface FatNota {
  controle: string; numero: number | null; data: string;
  cliente_codigo: number; cliente_nome: string | null;
  produto_codigo: number | null; produto_nome: string | null;
  quantidade: number | null; unidade: string | null; preco_unitario: number | null;
  valor_total: number; kg: number; com_nf: boolean;
}
export interface FatCliente { codigo: number; nome: string; cnpj: string | null; cidade: string | null; uf: string | null; segmento: string | null; paletizado: boolean | null }
export interface FatDevolucao { controle: string; data: string; cliente_codigo: number; valor: number }

export async function listFatNotas(desde: string): Promise<FatNota[]> {
  const todas: FatNota[] = [];
  for (let de = 0; ; de += 1000) {
    const pagina = unwrap<FatNota[]>(
      await producao().from('fat_notas')
        .select('controle,numero,data,cliente_codigo,cliente_nome,produto_codigo,produto_nome,quantidade,unidade,preco_unitario,valor_total,kg,com_nf')
        .gte('data', desde).order('data').order('controle').range(de, de + 999),
    );
    todas.push(...pagina.map((n) => ({ ...n, valor_total: Number(n.valor_total), kg: Number(n.kg), quantidade: n.quantidade == null ? null : Number(n.quantidade), preco_unitario: n.preco_unitario == null ? null : Number(n.preco_unitario) })));
    if (pagina.length < 1000) return todas;
  }
}
export async function listFatClientes(): Promise<FatCliente[]> {
  return unwrap<FatCliente[]>(await producao().from('fat_clientes').select('codigo,nome,cnpj,cidade,uf,segmento,paletizado').order('nome'));
}
export async function listFatProdutos(): Promise<{ codigo: number; nome: string }[]> {
  return unwrap(await producao().from('fat_produtos').select('codigo,nome'));
}
export async function listFatDevolucoes(desde: string): Promise<FatDevolucao[]> {
  const r = unwrap<FatDevolucao[]>(await producao().from('fat_devolucoes').select('controle,data,cliente_codigo,valor').gte('data', desde).order('data'));
  return r.map((d) => ({ ...d, valor: Number(d.valor) }));
}
export async function ultimaNotaImportada(): Promise<string | null> {
  const r = unwrap<{ data: string }[]>(await producao().from('fat_notas').select('data').order('data', { ascending: false }).limit(1));
  return r[0]?.data ?? null;
}
/** Grava as notas do relatório do Único. Nota já importada (mesmo nº de controle) é atualizada. */
export async function importarFatNotas(
  notas: Omit<FatNota, 'com_nf'>[], aoAvancar?: (feitas: number) => void,
): Promise<void> {
  const clientes = new Map<number, string>(); const produtos = new Map<number, string>();
  for (const n of notas) {
    if (!clientes.has(n.cliente_codigo)) clientes.set(n.cliente_codigo, n.cliente_nome ?? String(n.cliente_codigo));
    if (n.produto_codigo != null && !produtos.has(n.produto_codigo)) produtos.set(n.produto_codigo, n.produto_nome ?? String(n.produto_codigo));
  }
  // Cliente/produto novo entra com o nome curto do relatório; os já cadastrados não mudam.
  unwrap(await producao().from('fat_clientes').upsert([...clientes].map(([codigo, nome]) => ({ codigo, nome })), { onConflict: 'org_id,codigo', ignoreDuplicates: true }));
  unwrap(await producao().from('fat_produtos').upsert([...produtos].map(([codigo, nome]) => ({ codigo, nome })), { onConflict: 'org_id,codigo', ignoreDuplicates: true }));
  for (let i = 0; i < notas.length; i += 500) {
    unwrap(await producao().from('fat_notas').upsert(notas.slice(i, i + 500), { onConflict: 'org_id,controle' }));
    aoAvancar?.(Math.min(i + 500, notas.length));
  }
}

// ── PDF do certificado de calibração (bucket privado 'calibracao') ──
export async function anexarPdfCalibracao(c: { id: string; arquivo_path?: string | null }, arquivo: File): Promise<void> {
  const path = `${c.id}/${Date.now()}-${nomeArquivoSeguro(arquivo.name)}`;
  const up = await uploadRegistrado('calibracao', path, arquivo);
  if (up.error) throw new Error(up.error.message);
  const res = await qualidade().from('calibracoes').update({ arquivo_path: path, arquivo_nome: arquivo.name }).eq('id', c.id).select('id');
  if (res.error || !res.data?.length) {
    await supabase.storage.from('calibracao').remove([path]);
    throw new Error(res.error?.message ?? 'Sem permissão para anexar neste certificado.');
  }
  if (c.arquivo_path) await supabase.storage.from('calibracao').remove([c.arquivo_path]);
}
export async function removerPdfCalibracao(c: { id: string; arquivo_path?: string | null }): Promise<void> {
  if (!c.arquivo_path) return;
  const res = await qualidade().from('calibracoes').update({ arquivo_path: null, arquivo_nome: null }).eq('id', c.id).select('id');
  if (res.error || !res.data?.length) throw new Error(res.error?.message ?? 'Sem permissão para excluir o PDF.');
  await supabase.storage.from('calibracao').remove([c.arquivo_path]);
}

// ── Segurança: trilha geral, acessos e integridade dos anexos ──
export interface RegistroTrilha extends RegistroAuditoria { esquema: string; tabela: string; registro_id: string }
export async function listTrilha(f: { de?: string; ate?: string; tabela?: string; acao?: string; usuario?: string }, pagina: number, porPagina = 100): Promise<{ linhas: RegistroTrilha[]; total: number }> {
  let q = core().from('auditoria').select('id, em, esquema, tabela, registro_id, acao, usuario_nome, campos, antes, depois', { count: 'exact' });
  if (f.de) q = q.gte('em', f.de);
  if (f.ate) q = q.lte('em', `${f.ate}T23:59:59`);
  if (f.tabela) q = q.eq('tabela', f.tabela);
  if (f.acao) q = q.eq('acao', f.acao);
  if (f.usuario) q = q.ilike('usuario_nome', `%${f.usuario}%`);
  const res = await q.order('em', { ascending: false }).range(pagina * porPagina, pagina * porPagina + porPagina - 1);
  if (res.error) throw new Error(res.error.message);
  return { linhas: (res.data ?? []) as RegistroTrilha[], total: res.count ?? 0 };
}
export interface Acesso { em: string; email: string | null; evento: string; navegador: string | null }
export async function listAcessos(limite = 500): Promise<Acesso[]> {
  return unwrap<Acesso[]>(await core().from('acessos').select('em, email, evento, navegador').order('em', { ascending: false }).limit(limite));
}
export interface ArquivoRegistro { bucket: string; path: string; nome_original: string | null; tamanho: number | null; sha256: string; enviado_em: string; registrado_depois: boolean }
export async function listArquivosRegistro(): Promise<ArquivoRegistro[]> {
  const todas: ArquivoRegistro[] = [];
  for (let de = 0; ; de += 1000) {
    const p = unwrap<ArquivoRegistro[]>(await core().from('arquivos_registro').select('bucket, path, nome_original, tamanho, sha256, enviado_em, registrado_depois').order('enviado_em', { ascending: false }).range(de, de + 999));
    todas.push(...p); if (p.length < 1000) return todas;
  }
}
export async function listArquivosArmazenados(): Promise<{ bucket: string; path: string; criado_em: string; tamanho: number | null }[]> {
  return unwrap(await core().rpc('arquivos_armazenados'));
}
/** Baixa o arquivo guardado e calcula o SHA-256 dele agora. */
export async function hashDoArmazenado(bucket: string, path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(bucket).download(path);
  if (error || !data) throw new Error(error?.message ?? 'não baixou');
  return sha256Hex(await data.arrayBuffer());
}
export async function registrarArquivoAntigo(bucket: string, path: string, sha256: string, tamanho: number | null): Promise<void> {
  const nome = path.split('/').pop()!.replace(/^\d{10,}-/, '');
  unwrap(await core().from('arquivos_registro').insert({ bucket, path, sha256, tamanho, nome_original: nome, registrado_depois: true }));
}

/** Id em core.usuarios de quem está logado (o mesmo gravado em created_by). */
export async function meuUsuarioId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const res = await core().from('usuarios').select('id').eq('auth_user_id', data.user.id).maybeSingle();
  return (res.data as { id: string } | null)?.id ?? null;
}

// ── FOR-POP 5 1.9 — monitoramento do peso padrão das balanças ──
export interface VerificacaoPesoPadrao {
  id: string; instrumento_id: string; data: string; hora: string;
  peso_padrao: number; peso_verificado: number; responsavel: string; observacao: string | null; created_at: string;
}
export async function listVerificacoesPesoPadrao(): Promise<VerificacaoPesoPadrao[]> {
  const r = unwrap<VerificacaoPesoPadrao[]>(await qualidade().from('peso_padrao_verificacoes').select('*').order('data', { ascending: false }).order('hora', { ascending: false }).limit(1000));
  return r.map((v) => ({ ...v, peso_padrao: Number(v.peso_padrao), peso_verificado: Number(v.peso_verificado) }));
}
export async function criarVerificacaoPesoPadrao(v: Omit<VerificacaoPesoPadrao, 'id' | 'created_at'>): Promise<void> {
  unwrap(await qualidade().from('peso_padrao_verificacoes').insert(v));
}
