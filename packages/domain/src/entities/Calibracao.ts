// Instrumentos e calibrações (schema qualidade) — afetam medições/PCC.
export const TIPO_CALIBRACAO = ['calibracao', 'verificacao', 'phmetro'] as const;
export type TipoCalibracao = (typeof TIPO_CALIBRACAO)[number];
export const TIPO_CALIBRACAO_LABEL: Record<TipoCalibracao, string> = {
  calibracao: 'Calibração (externa)',
  verificacao: 'Verificação interna',
  phmetro: 'Calibração de pHmetro',
};

export interface Instrumento {
  id: string;
  org_id: string;
  codigo: string;
  nome: string;
  equipamento_id: string | null;
  faixa: string | null;
  criterio_aceitacao: string | null;
  area: string | null;
  numero_serie: string | null;
  ativo: boolean;
  created_at: string;
  created_by: string | null;
}

export interface Calibracao {
  id: string;
  org_id: string;
  instrumento_id: string;
  tipo: TipoCalibracao;
  calibrado_em: string;
  valido_ate: string | null;
  empresa: string | null;
  certificado_numero: string | null;
  incerteza: string | null;
  conforme: boolean;
  observacao: string | null;
  // FOR-POP 05 1.4: "Vencimento" (data interna para recalibrar), faixa
  // calibrada, critério, análise crítica e quem verificou o certificado.
  recalibrar_ate: string | null;
  faixa_calibrada: string | null;
  criterio_aceitacao: string | null;
  analise_critica: string | null;
  verificado_em: string | null;
  verificado_por: string | null;
  anexo_url: string | null;
  // PDF do certificado (bucket privado 'calibracao').
  arquivo_path?: string | null;
  arquivo_nome?: string | null;
  registrado_em: string;
  created_at: string;
  created_by: string | null;
}

export interface NovoInstrumento {
  codigo: string;
  nome: string;
  equipamento_id?: string | null;
  faixa?: string | null;
  criterio_aceitacao?: string | null;
  area?: string | null;
  numero_serie?: string | null;
}

export interface NovaCalibracao {
  instrumento_id: string;
  tipo?: TipoCalibracao;
  calibrado_em: string;
  valido_ate?: string | null;
  empresa?: string | null;
  certificado_numero?: string | null;
  incerteza?: string | null;
  conforme: boolean;
  observacao?: string | null;
  recalibrar_ate?: string | null;
  faixa_calibrada?: string | null;
  criterio_aceitacao?: string | null;
  analise_critica?: string | null;
  verificado_em?: string | null;
  verificado_por?: string | null;
}

// Situação da validade da calibração mais recente.
export type SituacaoCalibracao = 'vigente' | 'a_vencer' | 'vencida' | 'sem_registro';

export function situacaoCalibracao(validoAte: string | null, hoje = new Date()): SituacaoCalibracao {
  if (!validoAte) return 'sem_registro';
  // Compara data com data. `new Date('2026-07-16')` é meia-noite UTC; medido
  // contra um horário local, o resultado dependia da hora em que a tela era
  // aberta e antecipava o alerta em um dia. Mesma armadilha de fuso que já
  // jogou apontamento de produção para o dia anterior.
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(validoAte);
  if (!m) return 'sem_registro';
  const vencimento = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const dias = Math.round((vencimento.getTime() - base.getTime()) / 86400000);
  if (dias < 0) return 'vencida';
  if (dias <= 30) return 'a_vencer';
  return 'vigente';
}

export const SITUACAO_CALIBRACAO_LABEL: Record<SituacaoCalibracao, string> = {
  vigente: 'Vigente',
  a_vencer: 'A vencer (≤30d)',
  vencida: 'Vencida',
  sem_registro: 'Sem calibração',
};

// ── Calibração diária do pHmetro (FOR-PQSA20) ──────────────────
export const PHMETRO_PH4_MIN = 3.8;
export const PHMETRO_PH4_MAX = 4.0;
export const PHMETRO_PH7_MIN = 6.8;
export const PHMETRO_PH7_MAX = 7.0;

export interface CalibracaoPhmetro {
  id: string;
  org_id: string;
  data: string;
  hora: string | null;
  tampao_ph4: number | null;
  tampao_ph7: number | null;
  conforme: boolean;
  responsavel: string | null;
  validado_por: string | null;
  observacao: string | null;
  created_at: string;
  created_by: string | null;
}

export interface NovaCalibracaoPhmetro {
  data: string;
  hora?: string | null;
  tampao_ph4?: number | null;
  tampao_ph7?: number | null;
  responsavel?: string | null;
  validado_por?: string | null;
  observacao?: string | null;
}

// Mesma regra do trigger, para pré-avaliação no formulário.
export function phmetroConforme(ph4: number | null, ph7: number | null): boolean {
  const ph4Ok = ph4 == null || (ph4 >= PHMETRO_PH4_MIN && ph4 <= PHMETRO_PH4_MAX);
  const ph7Ok = ph7 == null || (ph7 >= PHMETRO_PH7_MIN && ph7 <= PHMETRO_PH7_MAX);
  return ph4Ok && ph7Ok;
}

/**
 * Certificado vigente de cada instrumento: o de calibração mais recente.
 * O alerta olha só este — um certificado antigo, já substituído, não pode
 * continuar aparecendo como vencido.
 */
export function ultimaCalibracaoPorInstrumento<T extends Pick<Calibracao, 'instrumento_id' | 'calibrado_em'>>(
  calibracoes: T[],
): Map<string, T> {
  const ultima = new Map<string, T>();
  for (const c of calibracoes) {
    const atual = ultima.get(c.instrumento_id);
    if (!atual || c.calibrado_em > atual.calibrado_em) ultima.set(c.instrumento_id, c);
  }
  return ultima;
}

/** Instrumentos ativos cujo certificado vence em até 30 dias ou já venceu. */
export function calibracoesEmAlerta<T extends Pick<Calibracao, 'instrumento_id' | 'calibrado_em' | 'valido_ate'>>(
  instrumentos: Pick<Instrumento, 'id' | 'ativo'>[], calibracoes: T[], hoje = new Date(),
): T[] {
  const ativos = new Set(instrumentos.filter((i) => i.ativo).map((i) => i.id));
  return [...ultimaCalibracaoPorInstrumento(calibracoes).values()].filter((c) => {
    if (!ativos.has(c.instrumento_id)) return false;
    const sit = situacaoCalibracao(c.valido_ate, hoje);
    return sit === 'a_vencer' || sit === 'vencida';
  });
}
