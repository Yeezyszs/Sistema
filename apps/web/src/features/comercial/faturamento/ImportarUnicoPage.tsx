import { useState } from 'react';
import { parseRelatorioUnico, type NotaFaturamento } from '@sistema/domain';
import { useAsync } from '../../../lib/useAsync';
import { importarFatNotas, ultimaNotaImportada } from '../../../lib/db';
import { PageHeader, Card, Button } from '../../../components/ui';
import { DESDE, reais, numero, dataBR } from './comum';

export function ImportarUnicoPage() {
  const ultima = useAsync(ultimaNotaImportada, []);
  const [notas, setNotas] = useState<NotaFaturamento[] | null>(null);
  const [arquivo, setArquivo] = useState('');
  const [feitas, setFeitas] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const ler = async (f: File) => {
    setErro(null); setOk(false); setFeitas(null); setArquivo(f.name);
    // O Único grava o relatório em ANSI (latin1).
    const texto = new TextDecoder('windows-1252').decode(await f.arrayBuffer());
    const todas = parseRelatorioUnico(texto);
    if (!todas.length) { setNotas(null); setErro('Não achei notas nesse arquivo. Confira se é o relatório "Vendas por período" do Único, salvo em .txt.'); return; }
    setNotas(todas.filter((n) => n.data >= DESDE));
  };
  const importar = async () => {
    if (!notas) return;
    setErro(null); setFeitas(0);
    try { await importarFatNotas(notas, setFeitas); setOk(true); }
    catch (e) { setErro(e instanceof Error ? e.message : String(e)); setFeitas(null); }
  };

  const datas = notas?.map((n) => n.data).sort() ?? [];
  return (
    <>
      <PageHeader grupo="Comercial" title="Importar do Único" subtitle="Atualiza o faturamento do CRM com o relatório de vendas do Único" />
      <Card className="max-w-3xl p-6">
        <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>No Único, gere o relatório <b>Vendas por período</b> e salve como <b>.txt</b>.</li>
          <li>Escolha o arquivo abaixo, confira o resumo e clique em <b>Importar</b>.</li>
        </ol>
        <p className="mt-3 text-sm text-slate-500">
          Pode mandar o relatório inteiro, sempre: nota já importada é só atualizada, não duplica. Entram as notas de {dataBR(DESDE)} em diante.
          {ultima.data && <> Última nota no sistema: <b>{dataBR(ultima.data)}</b>.</>}
        </p>
        <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          Escolher arquivo .txt
          <input type="file" accept=".txt,text/plain" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void ler(f); e.target.value = ''; }} />
        </label>
        {arquivo && <span className="ml-3 text-sm text-slate-500">{arquivo}</span>}

        {notas && (
          <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm">
            <p><b>{numero(notas.length)}</b> notas de {datas.length ? `${dataBR(datas[0]!)} a ${dataBR(datas[datas.length - 1]!)}` : '—'}</p>
            <p><b>{new Set(notas.map((n) => n.cliente_codigo)).size}</b> clientes · <b>{reais(notas.reduce((s, n) => s + n.valor_total, 0))}</b> · {numero(notas.reduce((s, n) => s + n.kg, 0) / 1000, 1)} t</p>
            <div className="mt-3 flex items-center gap-3">
              <Button onClick={() => void importar()} loading={feitas != null && !ok} disabled={ok || !notas.length}>Importar</Button>
              {feitas != null && !ok && <span className="text-slate-500">{numero(feitas)} de {numero(notas.length)}…</span>}
              {ok && <span className="font-semibold text-emerald-700">Importado. O Resumo e a Relação de faturamento já mostram os dados novos.</span>}
            </div>
          </div>
        )}
        {erro && <p className="mt-4 text-sm text-red-600">{erro}</p>}
      </Card>
    </>
  );
}
