import { describe, it, expect } from 'vitest';
import { parseRelatorioUnico, clientes8020 } from '../Faturamento';

const TXT = [
  'SINDUSTRIA E COMERCIO DE ALIMENTOS SUMARE LTDA (0001.001)        PAG. 00001',
  '  CONTROLE NUMERO DT EMISSAO CLIENTE                    PRODUTO',
  '0000001185 001140 09/11/2015 00072 GILLES E CIA LTDA    00001 FARINHA DE MANDIOCA  SCS      200,000          48,00 KG    10.000,000           0,96       9.600,00 ',
  '0000050014 011971 30/11/2026 00574 GLUTEN FREE ALIMENTO 08593 (P 20 - BAG) FARINHA KG    33.680,000           2,70 BAG       24,057       3.780,00      90.936,00 ',
].join('\r\n');

describe('parseRelatorioUnico', () => {
  const n = parseRelatorioUnico(TXT);
  it('lê só as linhas de nota', () => expect(n).toHaveLength(2));
  it('usa a quantidade em KG da 2ª unidade quando a 1ª não é KG', () => {
    expect(n[0]).toMatchObject({ controle: '0000001185-1', numero: 1140, data: '2015-11-09', cliente_codigo: 72, unidade: 'SCS', quantidade: 200, preco_unitario: 48, kg: 10000, valor_total: 9600 });
  });
  it('usa a 1ª quantidade quando ela já é KG', () => {
    expect(n[1]).toMatchObject({ cliente_codigo: 574, produto_codigo: 8593, kg: 33680, valor_total: 90936, preco_unitario: 2.7 });
  });
});

describe('nota com vários produtos', () => {
  it('numera os itens que repetem o controle', () => {
    const l = TXT.split('\r\n')[2]!;
    expect(parseRelatorioUnico([l, l].join('\n')).map((n) => n.controle)).toEqual(['0000001185-1', '0000001185-2']);
  });
});

describe('clientes8020', () => {
  it('pega os maiores até passar de 80%', () => {
    const m = new Map([['a', 50], ['b', 25], ['c', 15], ['d', 10]]);
    expect([...clientes8020(m)]).toEqual(['a', 'b', 'c']);
  });
  it('um cliente sozinho acima de 80% basta', () => {
    expect([...clientes8020(new Map([['a', 90], ['b', 10]]))]).toEqual(['a']);
  });
});
