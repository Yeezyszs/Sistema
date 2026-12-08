// Linha do tempo de um registro, lida da trilha de alterações do banco
// (core.auditoria). Só Gestão, Qualidade e Administrador leem a trilha.
import { listAuditoria } from '../lib/db';
import { useAsync } from '../lib/useAsync';
import { formatarDataHora } from '../lib/format';
import { Spinner } from './ui';

const ACAO = { inclusao: 'criou', alteracao: 'alterou', exclusao: 'excluiu' } as const;
const IGNORAR = new Set(['org_id', 'created_by', 'created_at', 'updated_at', 'id']);

function valor(v: unknown): string {
  if (v == null || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v.split('-').reverse().join('/');
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
}

export function HistoricoAlteracoes({ esquema, tabela, registroId, rotulos = {} }: {
  esquema: string; tabela: string; registroId: string; rotulos?: Record<string, string>;
}) {
  const { data, loading, error } = useAsync(() => listAuditoria(esquema, tabela, registroId), [esquema, tabela, registroId]);
  if (loading) return <div className="py-3"><Spinner className="h-5 w-5 text-brand-600" /></div>;
  if (error) return <p className="text-xs text-red-600">{error}</p>;
  if (!data || data.length === 0) {
    return <p className="text-xs text-slate-500">Nenhuma alteração registrada. A trilha passou a gravar a partir de 08/12/2026.</p>;
  }
  return (
    <ol className="space-y-2">
      {data.map((r) => {
        const campos = (r.campos ?? []).filter((c) => !IGNORAR.has(c));
        return (
          <li key={r.id} className="rounded-lg border border-slate-200 px-3 py-2 text-[12.5px]">
            <p className="text-slate-700">
              <span className="font-semibold">{r.usuario_nome ?? 'Usuário desconhecido'}</span> {ACAO[r.acao]}
              <span className="text-slate-400"> · {formatarDataHora(r.em)}</span>
            </p>
            {r.acao === 'alteracao' && campos.length > 0 && (
              <ul className="mt-1 space-y-0.5">
                {campos.map((c) => (
                  <li key={c} className="text-slate-600">
                    <span className="text-slate-400">{rotulos[c] ?? c}:</span>{' '}
                    <span className="line-through decoration-slate-300">{valor(r.antes?.[c])}</span> → <b>{valor(r.depois?.[c])}</b>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
