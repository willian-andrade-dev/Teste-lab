/** H1 — fontes preservadas como pacotes versionados; não altera compartilhamentos. */
const ARQ_OPS_ = {
  Arquivo_Indice_v1: [
    "Chave",
    "Tipo",
    "Viagem",
    "Pais",
    "Unidade",
    "Ano",
    "Particao",
    "Hash",
    "Autor",
    "Estado",
    "ResumoJSON",
    "Versao",
  ],
  Arquivo_Lotes_v1: [
    "Viagem",
    "Pais",
    "Unidade",
    "Ano",
    "Particao",
    "Versao",
    "Ciclo",
    "Estado",
    "UTC",
    "Autor",
    "Erro",
  ],
  Arquivo_Auditoria_v1: [
    "Chave",
    "Ciclo",
    "Viagem",
    "Pais",
    "Unidade",
    "Estado",
    "UTC",
    "Autor",
    "DetalhesJSON",
  ],
  Arquivo_Ordem_v1: ["Evento", "Sequencia"],
  Arquivo_Processando_v1: ["Viagem", "Estado"],
  Arquivo_Observacoes_v1: [
    "Chave",
    "Viagem",
    "Pais",
    "Unidade",
    "UTC",
    "ResumoJSON",
  ],
  Patio_Base_A_v1: ["Placa", "Unidade", "ViagemOrigem", "EntradaUTC"],
  Patio_Base_B_v1: ["Placa", "Unidade", "ViagemOrigem", "EntradaUTC"],
};
const ARQ_HIST_ = {
  Correcoes_H1: [
    "Solicitacao",
    "Viagem",
    "Hash",
    "Autor",
    "UTC",
    "Motivo",
    "AlteracoesJSON",
    "ResultadoJSON",
  ],
  Arquivo_Meta_H1: ["Pais", "Ano", "Schema"],
  Pacotes_H1: [
    "Chave",
    "Viagem",
    "Pais",
    "Unidade",
    "Versao",
    "Parte",
    "ConteudoJSON",
    "HashParte",
  ],
  Manifestos_H1: [
    "Chave",
    "Viagem",
    "Pais",
    "Unidade",
    "Versao",
    "Partes",
    "HashPacote",
    "Schema",
  ],
  Consulta_H1: [
    "Chave",
    "Viagem",
    "Pais",
    "Unidade",
    "Versao",
    "EncerramentoUTC",
    "Documento",
    "Motorista",
    "Empresa",
    "Finalidade",
    "PlacasJSON",
    "ResumoJSON",
  ],
  Analitico_H1: [
    "Chave",
    "Viagem",
    "Pais",
    "Unidade",
    "Versao",
    "Operacao",
    "AtualizadoUTC",
    "DadosJSON",
    "Confirmacao",
  ],
};
function arqAgora_() {
  return new Date().toISOString();
}
function arqHash_(x) {
  return hashV3_(x);
}
function arqRows_(sh) {
  const last = sh ? sh.getLastRow() : 0;
  return last > 1
    ? sh.getRange(2, 1, last - 1, sh.getLastColumn()).getDisplayValues()
    : [];
}
function arqTabela_(ss, n, h) {
  const sh = ss.getSheetByName(n) || ss.insertSheet(n);
  if (!sh.getLastRow()) {
    garantirTamanhoControle_(sh, 2, h.length);
    sh.getRange(1, 1, 1, h.length).setNumberFormat("@").setValues([h]);
    sh.setFrozenRows(1);
  } else conferirCabecalho_(sh, h);
  return sh;
}
function arqEscrever_(sh, n, row) {
  garantirTamanhoControle_(sh, n, row.length);
  sh.getRange(n, 1, 1, row.length)
    .setNumberFormat("@")
    .setValues([row.map(celulaTexto_)]);
}
function arqMatches_(sh, col, value) {
  const last = sh ? sh.getLastRow() : 0;
  return last < 2
    ? []
    : sh
        .getRange(2, col, last - 1, 1)
        .createTextFinder(String(value))
        .matchEntireCell(true)
        .matchCase(true)
        .useRegularExpression(false)
        .findAll()
        .map((r) => r.getRow());
}
/** Consulta somente as chaves pedidas; nao baixa todo o indice historico. */
function arqLocalizarVarios_(sh, keys, col = 1) {
  if (!sh) return new Map();
  const last = sh.getLastRow(),
    width = sh.getLastColumn(),
    matches = new Map();
  if (last < 2) return matches;
  const range = sh.getRange(2, col, last - 1, 1),
    wanted = new Set();
  for (const key of new Set(keys)) {
    const ns = range
      .createTextFinder(String(key))
      .matchEntireCell(true)
      .matchCase(true)
      .useRegularExpression(false)
      .findAll()
      .map((r) => r.getRow());
    matches.set(key, ns);
    ns.forEach((n) => wanted.add(n));
  }
  const rows = new Map(),
    sorted = [...wanted].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; ) {
    const start = sorted[i];
    let count = 1;
    i++;
    while (i < sorted.length && sorted[i] === start + count) {
      count++;
      i++;
    }
    sh.getRange(start, 1, count, width)
      .getDisplayValues()
      .forEach((r, j) => rows.set(start + j, r));
  }
  return new Map(
    [...matches].map(([key, ns]) => [
      key,
      ns.map((n) => ({ n, row: rows.get(n) })),
    ]),
  );
}
/** Agrupa linhas contiguas. O chamador conserva o lock/lease apropriado. */
function arqEscreverVarios_(sh, writes) {
  if (!writes.length) return;
  const sorted = [...writes].sort((a, b) => a.n - b.n),
    width = sorted[0].row.length;
  garantirTamanhoControle_(sh, sorted[sorted.length - 1].n, width);
  for (let i = 0; i < sorted.length; ) {
    const start = sorted[i].n,
      values = [sorted[i++].row];
    while (i < sorted.length && sorted[i].n === start + values.length)
      values.push(sorted[i++].row);
    sh.getRange(start, 1, values.length, width)
      .setNumberFormat("@")
      .setValues(values.map((r) => r.map(celulaTexto_)));
  }
}
function arqAppendVarios_(sh, rows) {
  const found = arqLocalizarVarios_(
      sh,
      rows.map((r) => r[0]),
    ),
    writes = [];
  let next = sh.getLastRow() + 1;
  for (const row of rows) {
    const old = found.get(row[0]) || [];
    if (old.length > 1) falhar_("ARQUIVO_INDICE_DUPLICADO");
    if (old.length) {
      if (arqHash_(old[0].row) !== arqHash_(row))
        falhar_("ARQUIVO_CONTEUDO_CONFLITANTE");
    } else writes.push({ n: next++, row });
  }
  arqEscreverVarios_(sh, writes);
}
function arqLinha_(sh, n) {
  return n
    ? sh.getRange(n, 1, 1, sh.getLastColumn()).getDisplayValues()[0]
    : null;
}
function arqNumero_(sh, key) {
  const found = arqMatches_(sh, 1, key);
  if (found.length > 1) falhar_("ARQUIVO_INDICE_DUPLICADO");
  return found[0] || 0;
}
function arqPorChave_(sh, key) {
  return arqLinha_(sh, arqNumero_(sh, key));
}
function arqUpsert_(sh, key, row) {
  arqEscrever_(sh, arqNumero_(sh, key) || sh.getLastRow() + 1, row);
}
function arqAppend_(sh, key, row) {
  const old = arqPorChave_(sh, key);
  if (old) {
    if (arqHash_(old) !== arqHash_(row))
      falhar_("ARQUIVO_CONTEUDO_CONFLITANTE");
    return;
  }
  arqEscrever_(sh, sh.getLastRow() + 1, row);
}
function arqRemover_(sh, ns) {
  const sorted = [...new Set(ns)].sort((a, b) => b - a);
  for (let i = 0; i < sorted.length; ) {
    let start = sorted[i],
      count = 1;
    i++;
    while (i < sorted.length && sorted[i] === start - 1) {
      start--;
      count++;
      i++;
    }
    sh.deleteRows(start, count);
  }
}
function arqIndice_(ss, key) {
  return arqPorChave_(ss.getSheetByName("Arquivo_Indice_v1"), key);
}
function arqEscopo_(ref, c, unit) {
  if (!ref || ref[3] !== c.pais.Pais || ref[4] !== unit)
    falhar_("ACESSO_NEGADO");
}
function arqHistorico_(c, cfg, ano) {
  const id = cfg.historicos[String(ano)];
  if (!id) falhar_("ARQUIVO_PARTICAO_AUSENTE");
  const ss = SpreadsheetApp.openById(id),
    sh = ss.getSheetByName("Arquivo_Meta_H1");
  conferirCabecalho_(sh, ARQ_HIST_.Arquivo_Meta_H1);
  const rows = arqRows_(sh);
  if (
    rows.length !== 1 ||
    rows[0].join("|") !== [c.pais.Pais, String(ano), "H1"].join("|")
  )
    falhar_("ARQUIVO_PARTICAO_INVALIDA");
  return ss;
}
function arqPacoteLer_(hist, ref) {
  const version = ref[11],
    key = ref[2] + "|" + version,
    m = arqPorChave_(hist.getSheetByName("Manifestos_H1"), key);
  const sh = hist.getSheetByName("Pacotes_H1"),
    parts = (arqLocalizarVarios_(sh, [ref[2]], 2).get(ref[2]) || [])
      .map((x) => x.row)
      .filter((r) => r[4] === version)
      .sort((a, b) => Number(a[5]) - Number(b[5]));
  return arqValidarPacote_(m, parts, ref);
}
/** Conferencia pura compartilhada pelos caminhos unitario e agrupado. */
function arqValidarPacote_(m, parts, ref) {
  const version = ref[11];
  if (
    !m ||
    m[2] !== ref[3] ||
    m[3] !== ref[4] ||
    m[4] !== version ||
    m[7] !== "H1"
  )
    falhar_("ARQUIVO_INTEGRIDADE");
  if (
    parts.length !== Number(m[5]) ||
    parts.some(
      (r, i) =>
        Number(r[5]) !== i ||
        r[2] !== ref[3] ||
        r[3] !== ref[4] ||
        arqHash_(r[6]) !== r[7],
    )
  )
    falhar_("ARQUIVO_INTEGRIDADE");
  const json = parts.map((r) => r[6]).join("");
  if (arqHash_(json) !== m[6]) falhar_("ARQUIVO_INTEGRIDADE");
  const p = JSON.parse(json);
  if (
    arqHash_(p) !== version ||
    p.viagem[0] !== ref[2] ||
    p.viagem[3] !== ref[3] ||
    p.viagem[4] !== ref[4]
  )
    falhar_("ARQUIVO_INTEGRIDADE");
  return p;
}

function arqCarregar_(c, ref) {
  const cfg = arqConfig_(c);
  if (cfg.historicos[ref[5]] !== ref[6]) falhar_("ARQUIVO_PARTICAO_INVALIDA");
  return arqPacoteLer_(arqHistorico_(c, cfg, ref[5]), ref);
}
function arqReenvio_(ss, c, unit, id, key, viagemAtiva = false) {
  const ref = arqIndice_(ss, "R|" + (id ? "MOVIMENTO" : "CHEGADA") + "|" + key);
  if (ref && ref[9] !== "RESTAURADO") {
    arqEscopo_(ref, c, unit);
    if ((id && ref[2] !== id) || ref[8] !== c.email)
      falhar_("SOLICITACAO_CONFLITANTE");
    return { ref, pacote: arqCarregar_(c, ref) };
  }
  const trip = id && !viagemAtiva ? arqIndice_(ss, "V|" + id) : null;
  if (trip && trip[9] !== "RESTAURADO") {
    arqEscopo_(trip, c, unit);
    falhar_("VIAGEM_ARQUIVADA");
  }
  return null;
}
function arqConfirmarReenvio_(a, hash, c, unit) {
  arqEscopo_(a.ref, c, unit);
  if (a.ref[7] !== hash || a.ref[8] !== c.email)
    falhar_("SOLICITACAO_CONFLITANTE");
  return Object.assign(arqResumo_(a.pacote), {
    repetida: true,
    arquivada: true,
  });
}
function arqFotos_(ss, row) {
  const out = {};
  for (const n of [
    "Fotos_v3",
    "Fotos_Saida_v1",
    ...(row[3] === "CO" ? ["Fotos_Conjunto_CO_v1"] : []),
  ]) {
    const sh = ss.getSheetByName(n);
    out[n] = arqMatches_(sh, 1, row[0]).map((i) => arqLinha_(sh, i));
    if (out[n].length > 1) falhar_("ARQUIVO_FOTO_DUPLICADA");
    if (out[n].some((r) => r[2] !== row[4] || r[3] !== row[3]))
      falhar_("ARQUIVO_INTEGRIDADE");
  }
  return out;
}
function arqFonte_(ss, row, eventos, ordem) {
  if(typeof brAnexarVisitas_==='function')brAnexarVisitas_(ss,[row]);
  const nome = row[3] === "BR" ? "Controle_BR" : "Control_CO",
    sh = ss.getSheetByName(nome);
  ordem = ordem || new Map(arqRows_(ss.getSheetByName("Arquivo_Ordem_v1")));
  return {
    schema: "H1",
    viagem: row,
    ...(row.operacaoBR?{operacaoBR:row.operacaoBR}:{}),
    ordemEventos: eventos
      .filter((e) => e[3] === row[0])
      .map((e) => [e[0], ordem.get(e[0]) || ""]),
    eventos: eventos.filter(
      (e) => e[3] === row[0] && e[4] === row[4] && e[5] === row[3],
    ),
    fotos: arqFotos_(ss, row),
    relatorio: { nome, linha: arqLinha_(sh, arqNumero_(sh, row[0])) },
  };
}
function arqPartesPacote_(p) {
  const v = arqHash_(p),
    id = p.viagem[0],
    key = id + "|" + v,
    json = JSON.stringify(p),
    parts = [];
  for (let start = 0; start < json.length; ) {
    let end = Math.min(start + 28000, json.length);
    if (end < json.length && /[\uD800-\uDBFF]/.test(json[end - 1])) end--;
    parts.push(json.slice(start, end));
    start = end;
  }
  return {
    partes: parts.map((part, i) => [
      key + "|" + i,
      id,
      p.viagem[3],
      p.viagem[4],
      v,
      String(i),
      part,
      arqHash_(part),
    ]),
    manifesto: [
      key,
      id,
      p.viagem[3],
      p.viagem[4],
      v,
      String(parts.length),
      arqHash_(json),
      "H1",
    ],
  };
}
function arqCopiar_(hist, p) {
  const data = arqPartesPacote_(p);
  arqAppendVarios_(hist.getSheetByName("Pacotes_H1"), data.partes);
  arqAppend_(
    hist.getSheetByName("Manifestos_H1"),
    data.manifesto[0],
    data.manifesto,
  );
  SpreadsheetApp.flush();
  arqPacoteLer_(hist, [
    "",
    "",
    p.viagem[0],
    p.viagem[3],
    p.viagem[4],
    "",
    "",
    "",
    "",
    "",
    "",
    arqHash_(p),
  ]);
}

function arqAnexarPatio_(ss, eventos) {
  const marker = [...eventos]
    .reverse()
    .find((e) => e[6] === "PATIO_CHECKPOINT");
  if (!marker) return eventos;
  const d = JSON.parse(marker[10]);
  if (!["A", "B"].includes(d.slot)) falhar_("ARQUIVO_ESTOQUE_INVALIDO");
  const sh = ss.getSheetByName("Patio_Base_" + d.slot + "_v1");
  conferirCabecalho_(sh, ARQ_OPS_.Patio_Base_A_v1);
  const rows = arqRows_(sh);
  if (rows.length !== d.quantidade || arqHash_(rows) !== d.hash)
    falhar_("ARQUIVO_ESTOQUE_INVALIDO");
  eventos.patioBase = { marker: marker[0], pais: marker[5], rows };
  return eventos;
}
/** Slots alternados: a base válida não é sobrescrita antes da publicação do novo marcador. */
function arqCheckpoint_(ss, c, rows, eventos, override) {
  const stock = override || carretasPatio_(rows, eventos, c.pais.Pais),
    last = [...eventos].reverse().find((e) => e[6] === "PATIO_CHECKPOINT"),
    slot = last && JSON.parse(last[10]).slot === "A" ? "B" : "A",
    sh = ss.getSheetByName("Patio_Base_" + slot + "_v1"),
    values = stock.map((x) => [
      x.placa,
      x.unidade,
      x.viagemOrigem,
      x.entradaUTC,
    ]);
  if (sh.getLastRow() > 1)
    sh.getRange(2, 1, sh.getLastRow() - 1, 4).clearContent();
  if (values.length) {
    garantirTamanhoControle_(sh, values.length + 1, 4);
    sh.getRange(2, 1, values.length, 4)
      .setNumberFormat("@")
      .setValues(values.map((r) => r.map(celulaTexto_)));
  }
  SpreadsheetApp.flush();
  if (arqHash_(arqRows_(sh)) !== arqHash_(values))
    falhar_("ARQUIVO_ESTOQUE_INVALIDO");
  const ev = [
      Utilities.getUuid(),
      "checkpoint-" + Utilities.getUuid(),
      "",
      "PATIO-CHECKPOINT",
      "",
      c.pais.Pais,
      "PATIO_CHECKPOINT",
      arqAgora_(),
      c.email,
      c.usuario.Nome || c.email,
      JSON.stringify({
        slot,
        quantidade: values.length,
        hash: arqHash_(values),
      }),
    ],
    events = ss.getSheetByName("Eventos_v3");
  arqEscrever_(events, events.getLastRow() + 1, ev);
  SpreadsheetApp.flush();
  arqRemover_(
    events,
    arqMatches_(events, 7, "PATIO_CHECKPOINT").filter(
      (n) => arqLinha_(events, n)[0] !== ev[0],
    ),
  );
  return stock;
}
function arqProcesso_(ss, id, estado) {
  const sh = ss.getSheetByName("Arquivo_Processando_v1");
  if (estado) arqUpsert_(sh, id, [id, estado]);
  else arqRemover_(sh, arqMatches_(sh, 1, id));
}
function arqFiltrarAtivos_(ss, rows) {
  const hidden = new Set(
    arqRows_(ss.getSheetByName("Arquivo_Processando_v1")).map((r) => r[0]),
  );
  return rows.filter((r) => !hidden.has(r[0]));
}
function arqIndiceLinhas_(p, job, estado) {
  const r = p.viagem,
    v = arqResumo_(p),
    build = (key, tipo, hash, autor) => [
      key,
      tipo,
      r[0],
      r[3],
      r[4],
      job[3],
      job[4],
      hash,
      autor,
      estado,
      tipo === "VIAGEM" ? JSON.stringify(v) : "",
      job[5],
    ];
  const values = p.eventos.map((e) =>
    build("R|MOVIMENTO|" + e[1], "MOVIMENTO", e[2], e[8]),
  );
  for (const e of p.eventos)
    if (e[6] === "SAIDA" && r[3] === "BR" && destinoInterno_(JSON.parse(e[10])))
      values.push(
        build("T|" + chaveTransferencia_(e), "TRANSFERENCIA", e[2], e[8]),
      );
  values.push(build("R|CHEGADA|" + r[1], "CHEGADA", r[2], r[10]));
  values.push(build("V|" + r[0], "VIAGEM", job[5], r[10]));
  return values;
}
function arqIndices_(ss, p, job, estado) {
  const r = p.viagem,
    sh = ss.getSheetByName("Arquivo_Indice_v1"),
    values = arqIndiceLinhas_(p, job, estado);
  const found = arqLocalizarVarios_(
      sh,
      values.map((x) => x[0]),
    ),
    writes = [];
  let next = sh.getLastRow() + 1;
  for (const value of values) {
    const hits = found.get(value[0]) || [];
    if (hits.length > 1) falhar_("ARQUIVO_INDICE_DUPLICADO");
    const old = hits[0];
    if (
      old &&
      (old.row[2] !== r[0] || old.row[3] !== r[3] || old.row[4] !== r[4])
    )
      falhar_("SOLICITACAO_CONFLITANTE");
    writes.push({ n: old?.n || next++, row: value });
  }
  arqEscreverVarios_(sh, writes);
}
function arqObservacoesSalvar_(ss, p) {
  const r = p.viagem,
    v = arqResumo_(p),
    sh = ss.getSheetByName("Arquivo_Observacoes_v1"),
    keys = [
      "D|" + r[13],
      ...[
        ...new Set([
          ...r.slice(17, 20).filter(Boolean),
          ...(v.saida?.placasCarretasSaida || []),
        ...(v.saida?.placaCavaloSaida ? [v.saida.placaCavaloSaida] : []),
        ]),
      ].map((x) => "P|" + x),
    ],
    resumo = {
      ...v,
      tipo: "INFORMACAO",
      utc: v.saidaUTC || p.eventos[p.eventos.length - 1]?.[7] || r[6],
    };
  const found = arqLocalizarVarios_(sh, keys),
    writes = [],
    remove = [];
  let next = sh.getLastRow() + 1;
  for (const key of new Set(keys)) {
    const all = (found.get(key) || []).filter((x) => x.row[3] === r[4]),
      old = all.find((x) => x.row[1] === r[0]),
      update = {
        n: old?.n || next++,
        row: [key, r[0], r[3], r[4], resumo.utc, JSON.stringify(resumo)],
      };
    writes.push(update);
    const current = [...all.filter((x) => x !== old), update].sort((a, b) =>
      b.row[4].localeCompare(a.row[4]),
    );
    remove.push(...current.slice(20).map((x) => x.n));
  }
  arqEscreverVarios_(sh, writes);
  arqRemover_(sh, remove);
}
function arqObservacoes_(ss, c, units, f) {
  const sh = ss.getSheetByName("Arquivo_Observacoes_v1"),
    found = new Map();
  for (const key of [
    ...(f.documento ? ["D|" + f.documento] : []),
    ...(f.placa ? ["P|" + f.placa] : []),
  ])
    for (const n of arqMatches_(sh, 1, key)) {
      const row = arqLinha_(sh, n);
      if (row[2] !== c.pais.Pais || !units.includes(row[3])) continue;
      const ref = arqIndice_(ss, "V|" + row[1]);
      if (ref?.[9] === "ARQUIVADO") found.set(row[1], JSON.parse(row[5]));
    }
  return [...found.values()]
    .sort((a, b) => b.utc.localeCompare(a.utc))
    .slice(0, 20);
}
function arqOrigemTransferencia_(ss, c, row) {
  const ref = arqIndice_(ss, "T|" + row[1]);
  if (!ref || ref[3] !== row[3] || ref[4] !== row[26]) falhar_("ACESSO_NEGADO");
  const p = arqCarregar_(c, ref),
    event = p.eventos.find(
      (e) =>
        e[6] === "SAIDA" &&
        chaveTransferencia_(e) === row[1] &&
        JSON.parse(e[10]).destinoCodigo === row[4],
    );
  if (!event) falhar_("ACESSO_NEGADO");
  return { row: p.viagem, event, pacote: p };
}
/** Ordem global estável para auditoria/reconstrução, independente de UTCs iguais e exclusões de linhas. */
function arqSequenciar_(ss, c, eventos) {
  const sh = ss.getSheetByName("Arquivo_Ordem_v1"),
    known = new Map(arqRows_(sh)),
    key = "ARQUIVO_SEQUENCIA_" + c.pais.Pais;
  let max = Array.from(known.values()).reduce(
    (n, x) => Math.max(n, Number(x)),
    Number(propriedades_().getProperty(key) || 0),
  );
  const novos = [];
  for (const ev of eventos || arqRows_(ss.getSheetByName("Eventos_v3"))) {
    if (ev[6] !== "PATIO_CHECKPOINT" && !known.has(ev[0])) {
      known.set(ev[0], String(++max));
      novos.push([ev[0], String(max)]);
    }
  }
  if (novos.length) {
    garantirTamanhoControle_(sh, sh.getLastRow() + novos.length, 2);
    sh.getRange(sh.getLastRow() + 1, 1, novos.length, 2)
      .setNumberFormat("@")
      .setValues(novos);
  }
  propriedades_().setProperty(key, String(max));
  return known;
}

/** Índices em memória somente da execução; evitam varrer todas as fontes para cada candidato. */
function arqIndexarFontes_(rows, events) {
  const group = (list, col) => {
    const map = new Map();
    for (const row of list) {
      if (!map.has(row[col])) map.set(row[col], []);
      map.get(row[col]).push(row);
    }
    return map;
  };
  if (!rows.arqIndices)
    rows.arqIndices = { id: group(rows, 0), key: group(rows, 1) };
  if (!events.arqIndices)
    events.arqIndices = {
      viagem: group(events, 3),
      id: group(events, 0),
      key: group(events, 1),
    };
  return { r: rows.arqIndices, e: events.arqIndices };
}

/** Resumo histórico inclui a saída efetiva; o DTO operacional mantém seu contrato anterior. */
function arqResumo_(p) {
  const row = Object.assign(p.viagem.slice(), {operacaoBR:p.operacaoBR || p.viagem.operacaoBR || null});
  return {
    ...viagemPublica_(row, p.eventos),
    saida: entradaPublica_(estadoViagem_(p.viagem, p.eventos).saida),
  };
}

