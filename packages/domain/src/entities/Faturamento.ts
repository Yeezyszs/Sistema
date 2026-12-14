// Faturamento importado do Único (relatório "VENDAS POR PERÍODO", .txt de
// colunas fixas) e regras do CRM comercial (resumo, 80/20).

export interface NotaFaturamento {
  controle: string;
  numero: number | null;
  data: string; // AAAA-MM-DD
  cliente_codigo: number;
  cliente_nome: string;
  produto_codigo: number | null;
  produto_nome: string;
  quantidade: number;
  unidade: string;
  preco_unitario: number;
  valor_total: number;
  kg: number;
}

const LINHA = /^\d{10} \d{6} \d\d\/\d\d\/\d{4} /;
const num = (s: string): number => {
  const t = s.trim();
  return t ? Number(t.replace(/\./g, '').replace(',', '.')) || 0 : 0;
};

/** Lê o relatório do Único. Ignora cabeçalhos, rodapés e linhas fora do padrão. */
export function parseRelatorioUnico(texto: string): NotaFaturamento[] {
  const notas: NotaFaturamento[] = [];
  // Uma nota com vários produtos repete o CONTROLE em cada linha: a chave
  // de cada item é CONTROLE-posição (1, 2, …) na ordem do relatório.
  const itens = new Map<string, number>();
  for (const l of texto.split(/\r?\n/)) {
    if (!LINHA.test(l)) continue;
    const [d, m, a] = l.slice(18, 28).split('/');
    const un1 = l.slice(83, 86).trim();
    const un2 = l.slice(115, 118).trim();
    const q1 = num(l.slice(87, 99));
    const q2 = num(l.slice(119, 131));
    const prod = l.slice(56, 61).trim();
    const ctrl = l.slice(0, 10);
    const item = (itens.get(ctrl) ?? 0) + 1;
    itens.set(ctrl, item);
    notas.push({
      controle: `${ctrl}-${item}`,
      numero: Number(l.slice(11, 17)) || null,
      data: `${a}-${m}-${d}`,
      cliente_codigo: Number(l.slice(29, 34)),
      cliente_nome: l.slice(35, 55).trim(),
      produto_codigo: prod ? Number(prod) : null,
      produto_nome: l.slice(62, 82).trim(),
      quantidade: q1,
      unidade: un1,
      preco_unitario: num(l.slice(100, 114)),
      valor_total: num(l.slice(147, 162)),
      kg: un1 === 'KG' ? q1 : un2 === 'KG' ? q2 : 0,
    });
  }
  return notas;
}

/**
 * Clientes "80/20": os maiores, em ordem de faturamento, até somar `pct` do
 * total (o cliente que cruza a linha entra). Calculado sobre o período filtrado.
 */
export function clientes8020<K>(totais: ReadonlyMap<K, number>, pct = 0.8): Set<K> {
  const ord = [...totais].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = ord.reduce((s, [, v]) => s + v, 0);
  const sel = new Set<K>();
  let acum = 0;
  for (const [k, v] of ord) {
    if (acum >= total * pct) break;
    sel.add(k);
    acum += v;
  }
  return sel;
}
