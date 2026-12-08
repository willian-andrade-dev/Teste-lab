#!/usr/bin/env python3
"""Importa páginas H1 confirmadas em SQLite e exporta a visão atual para CSV.

Uso: python ferramentas/importar_analitico.py --banco analitico.sqlite --csv viagens.csv pagina*.json
O cursor é por país/unidade/ano; DELETE representa restauração à base operacional.
"""
import argparse
import csv
import hashlib
import json
import sqlite3
from pathlib import Path


def iniciar(con):
    con.executescript('''
    CREATE TABLE IF NOT EXISTS eventos (
      pais TEXT, unidade TEXT, ano TEXT, sequencia INTEGER, hash TEXT NOT NULL,
      PRIMARY KEY(pais, unidade, ano, sequencia));
    CREATE TABLE IF NOT EXISTS cursores (
      pais TEXT, unidade TEXT, ano TEXT, cursor INTEGER NOT NULL,
      PRIMARY KEY(pais, unidade, ano));
    CREATE TABLE IF NOT EXISTS versoes (
      pais TEXT, unidade TEXT, ano TEXT, viagem TEXT, sequencia INTEGER NOT NULL,
      PRIMARY KEY(pais, unidade, ano, viagem));
    CREATE TABLE IF NOT EXISTS viagens (
      pais TEXT, unidade TEXT, viagem TEXT, empresa TEXT, finalidade TEXT,
      chegada_utc TEXT, entrada_utc TEXT, saida_utc TEXT, carga_descarga_estimada_min INTEGER,
      dados_json TEXT NOT NULL, PRIMARY KEY(pais, unidade, viagem));
    CREATE INDEX IF NOT EXISTS viagens_empresa_data ON viagens(pais, unidade, empresa, saida_utc);
    ''')


def importar(con, pagina):
    pais, unidade, ano = pagina['pais'], pagina['unidade'], str(pagina['ano'])
    start, end = pagina['inicioCursor'], pagina['cursor']
    if pais not in ('BR', 'CO') or not isinstance(start, int) or not isinstance(end, int) or not 0 <= start <= end:
        raise ValueError('Metadados/cursor inválidos')
    cursor = con.execute('SELECT cursor FROM cursores WHERE pais=? AND unidade=? AND ano=?', (pais, unidade, ano)).fetchone()
    if start > (cursor[0] if cursor else 0):
        raise ValueError('Falta uma página anterior desta unidade/ano')
    for event in sorted(pagina['registros'], key=lambda x: x['sequencia']):
        seq, op, data = event['sequencia'], event['operacao'], event['dados']
        if not isinstance(seq, int) or not start < seq <= end or op not in ('UPSERT', 'CORRECAO', 'DELETE') or data.get('schema') != 'H1':
            raise ValueError('Evento ou versão inválida')
        if op != 'DELETE' and (data.get('pais') != pais or data.get('unidade') != unidade):
            raise ValueError('Escopo divergente')
        trip = data['viagem']
        raw = json.dumps(event, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
        digest = hashlib.sha256(raw.encode()).hexdigest()
        key = pais, unidade, ano, seq
        old = con.execute('SELECT hash FROM eventos WHERE pais=? AND unidade=? AND ano=? AND sequencia=?', key).fetchone()
        if old:
            if old[0] != digest:
                raise ValueError('Uma sequência já importada veio com outro conteúdo')
            continue
        con.execute('INSERT INTO eventos VALUES (?,?,?,?,?)', (*key, digest))
        prev = con.execute('SELECT sequencia FROM versoes WHERE pais=? AND unidade=? AND ano=? AND viagem=?', (pais, unidade, ano, trip)).fetchone()
        if prev and prev[0] >= seq:
            continue
        con.execute('INSERT OR REPLACE INTO versoes VALUES (?,?,?,?,?)', (pais, unidade, ano, trip, seq))
        if op == 'DELETE':
            con.execute('DELETE FROM viagens WHERE pais=? AND unidade=? AND viagem=?', (pais, unidade, trip))
        else:
            con.execute('INSERT OR REPLACE INTO viagens VALUES (?,?,?,?,?,?,?,?,?,?)', (
                pais, unidade, trip, data.get('empresa'), data.get('finalidade'), data.get('chegadaUTC'),
                data.get('entradaUTC'), data.get('saidaUTC'), data.get('tempoCargaDescargaEstimadoMin'),
                json.dumps(data, ensure_ascii=False, sort_keys=True)))
    con.execute('INSERT OR REPLACE INTO cursores VALUES (?,?,?,?)', (pais, unidade, ano, max(end, cursor[0] if cursor else 0)))


def exportar_csv(con, destino):
    consulta = con.execute('SELECT pais,unidade,viagem,empresa,finalidade,chegada_utc,entrada_utc,saida_utc,carga_descarga_estimada_min FROM viagens ORDER BY pais,unidade,saida_utc,viagem')
    with Path(destino).open('w', encoding='utf-8-sig', newline='') as arquivo:
        writer = csv.writer(arquivo)
        writer.writerow([x[0] for x in consulta.description])
        # O SQLite mantém os valores exatos. O CSV escapa textos interpretáveis como fórmulas por planilhas.
        for row in consulta:
            writer.writerow(["'" + x if isinstance(x, str) and x.lstrip().startswith(('=', '+', '-', '@')) else x for x in row])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--banco', required=True)
    parser.add_argument('--csv')
    parser.add_argument('paginas', nargs='+')
    args = parser.parse_args()
    pages = [json.loads(Path(p).read_text(encoding='utf-8')) for p in args.paginas]
    pages.sort(key=lambda p: (p['pais'], p['unidade'], str(p['ano']), p['inicioCursor']))
    with sqlite3.connect(args.banco) as con:
        iniciar(con)
        for page in pages:
            importar(con, page)
        if args.csv:
            exportar_csv(con, args.csv)


if __name__ == '__main__':
    main()
