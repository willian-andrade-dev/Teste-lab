"""Teste da importação incremental real em SQLite local; não conecta ao Google."""
import importlib.util
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('importador', root / 'ferramentas/importar_analitico.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


def pagina(seq, op='UPSERT', empresa='Empresa', start=None):
    data = {'schema': 'H1', 'viagem': 'trip-1'}
    if op != 'DELETE':
        data.update(pais='BR', unidade='BR-JAGUARE', empresa=empresa, tempoCargaDescargaEstimadoMin=130)
    return {'pais': 'BR', 'unidade': 'BR-JAGUARE', 'ano': '2026', 'inicioCursor': seq-1 if start is None else start, 'cursor': seq, 'registros': [{'sequencia': seq, 'operacao': op, 'dados': data}]}


class Importacao(unittest.TestCase):
    def setUp(self):
        self.con = sqlite3.connect(':memory:')
        m.iniciar(self.con)
    def tearDown(self):
        self.con.close()
    def test_reenvio_correcao_delete(self):
        m.importar(self.con, pagina(1))
        m.importar(self.con, pagina(1))
        m.importar(self.con, pagina(2, 'CORRECAO', 'Corrigida'))
        self.assertEqual(self.con.execute('SELECT empresa FROM viagens').fetchone()[0], 'Corrigida')
        m.importar(self.con, pagina(3, 'DELETE'))
        m.importar(self.con, pagina(1))
        self.assertEqual(self.con.execute('SELECT count(*) FROM viagens').fetchone()[0], 0)
    def test_pagina_faltando(self):
        with self.assertRaises(ValueError):
            m.importar(self.con, pagina(2))
    def test_conteudo_conflitante(self):
        m.importar(self.con, pagina(1))
        with self.assertRaises(ValueError):
            m.importar(self.con, pagina(1, empresa='Outra'))
    def test_escopo(self):
        p = pagina(1)
        p['registros'][0]['dados']['pais'] = 'CO'
        with self.assertRaises(ValueError):
            m.importar(self.con, p)
    def test_csv_e_nulos(self):
        m.importar(self.con, pagina(1, empresa='=FORMULA'))
        self.assertIsNone(self.con.execute('SELECT entrada_utc FROM viagens').fetchone()[0])
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'saida.csv'
            m.exportar_csv(self.con, path)
            self.assertIn("'=FORMULA", path.read_text(encoding='utf-8-sig'))


if __name__ == '__main__':
    unittest.main()
