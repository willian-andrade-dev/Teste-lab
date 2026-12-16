/** H1 em grupos pequenos. Escritas exigem lease do pais; fontes, indices de
 * controle e estoque exigem tambem o ScriptLock compartilhado. */
function arqComJob_(job, fn) {
  try {
    return fn();
  } catch (e) {
    e.arqViagem = e.arqViagem || job[0];
    throw e;
  }
}
function arqUpsertLinhas_(sh, rows, validar) {
  if (!rows.length) return [];
  if (new Set(rows.map((r) => r[0])).size !== rows.length)
    falhar_("ARQUIVO_INDICE_DUPLICADO");
  const found = arqLocalizarVarios_(
      sh,
      rows.map((r) => r[0]),
    ),
    writes = [];
  let next = sh.getLastRow() + 1;
  for (const row of rows) {
    const hits = found.get(row[0]) || [];
    if (hits.length > 1) falhar_("ARQUIVO_INDICE_DUPLICADO");
    if (hits[0] && validar) validar(hits[0].row, row);
    writes.push({ n: hits[0]?.n || next++, row });
  }
  arqEscreverVarios_(sh, writes);
  return writes;
}
function arqSalvarJobs_(ss, c, jobs) {
  if (!jobs.length) return;
  for (const j of jobs)
    if (j[1] !== c.pais.Pais || !c.unidades.some((u) => u.Codigo === j[2]))
      falhar_("ACESSO_NEGADO");
  arqUpsertLinhas_(ss.getSheetByName("Arquivo_Lotes_v1"), jobs);
  const audit = ss.getSheetByName("Arquivo_Auditoria_v1"),
    known = arqLocalizarVarios_(
      audit,
      jobs.map((j) => j[6] + "|" + j[7]),
    ),
    rows = [];
  for (const j of jobs) {
    const key = j[6] + "|" + j[7];
    if (!(known.get(key) || []).length)
      rows.push([
        key,
        j[6],
        j[0],
        j[1],
        j[2],
        j[7],
        arqAgora_(),
        c.email,
        JSON.stringify({ versao: j[5], erro: j[10] }),
      ]);
  }
  if (rows.length) {
    const next = audit.getLastRow() + 1;
    arqEscreverVarios_(
      audit,
      rows.map((row, i) => ({ n: next + i, row })),
    );
  }
}
/** Le somente as fotos/relatorios selecionados, compartilhando faixas. */
function arqFontesVarios_(ss, rows, eventos, ordem) {
  if(typeof brAnexarVisitas_==='function')brAnexarVisitas_(ss,rows);
  if (!rows.length) return new Map();
  ordem = ordem || new Map(arqRows_(ss.getSheetByName("Arquivo_Ordem_v1")));
  const ids = rows.map((r) => r[0]),
    pais = rows[0][3],
    nome = pais === "BR" ? "Controle_BR" : "Control_CO",
    reports = arqLocalizarVarios_(ss.getSheetByName(nome), ids),
    fotos = new Map(),
    indice = arqIndexarFontes_(rows, eventos).e.viagem;
  for (const n of [
    "Fotos_v3",
    "Fotos_Saida_v1",
    ...(pais === "CO" ? ["Fotos_Conjunto_CO_v1"] : []),
  ])
    fotos.set(n, arqLocalizarVarios_(ss.getSheetByName(n), ids));
  return new Map(
    rows.map((r) => {
      const report = reports.get(r[0]) || [],
        images = {};
      if (report.length > 1) falhar_("ARQUIVO_INDICE_DUPLICADO");
      for (const [n, map] of fotos) {
        images[n] = (map.get(r[0]) || []).map((x) => x.row);
        if (images[n].length > 1) falhar_("ARQUIVO_FOTO_DUPLICADA");
        if (images[n].some((x) => x[2] !== r[4] || x[3] !== r[3]))
          falhar_("ARQUIVO_INTEGRIDADE");
      }
      const own = indice.get(r[0]) || [];
      return [
        r[0],
        {
          schema: "H1",
          viagem: r,
          ...(r.operacaoBR?{operacaoBR:r.operacaoBR}:{}),
          ordemEventos: own.map((e) => [e[0], ordem.get(e[0]) || ""]),
          eventos: own.filter((e) => e[4] === r[4] && e[5] === r[3]),
          fotos: images,
          relatorio: { nome, linha: report[0]?.row || null },
        },
      ];
    }),
  );
}
function arqPacotesLerVarios_(hist, jobs) {
  const manifests = arqLocalizarVarios_(
      hist.getSheetByName("Manifestos_H1"),
      jobs.map((j) => j[0] + "|" + j[5]),
    ),
    parts = arqLocalizarVarios_(
      hist.getSheetByName("Pacotes_H1"),
      jobs.map((j) => j[0]),
      2,
    );
  return new Map(
    jobs.map((j) => [
      j[0],
      arqComJob_(j, () => {
        const ms = manifests.get(j[0] + "|" + j[5]) || [];
        if (ms.length !== 1) falhar_("ARQUIVO_INTEGRIDADE");
        const ps = (parts.get(j[0]) || [])
          .map((x) => x.row)
          .filter((r) => r[4] === j[5])
          .sort((a, b) => Number(a[5]) - Number(b[5]));
        return arqValidarPacote_(ms[0].row, ps, arqRefJob_(j));
      }),
    ]),
  );
}
function arqCopiarVarios_(hist, items) {
  const data = items.map((x) => arqPartesPacote_(x.p));
  arqAppendVarios_(
    hist.getSheetByName("Pacotes_H1"),
    data.flatMap((x) => x.partes),
  );
  arqAppendVarios_(
    hist.getSheetByName("Manifestos_H1"),
    data.map((x) => x.manifesto),
  );
  SpreadsheetApp.flush();
  return arqPacotesLerVarios_(
    hist,
    items.map((x) => x.job),
  );
}
function arqIndicesVarios_(ss, items, estado) {
  arqUpsertLinhas_(
    ss.getSheetByName("Arquivo_Indice_v1"),
    items.flatMap((x) => arqIndiceLinhas_(x.p, x.job, estado)),
    (old, row) => {
      if (old[2] !== row[2] || old[3] !== row[3] || old[4] !== row[4])
        falhar_("SOLICITACAO_CONFLITANTE");
    },
  );
}
function arqProcessosVarios_(ss, jobs, estado) {
  const sh = ss.getSheetByName("Arquivo_Processando_v1");
  if (estado)
    arqUpsertLinhas_(
      sh,
      jobs.map((j) => [j[0], estado]),
    );
  else {
    const found = arqLocalizarVarios_(
      sh,
      jobs.map((j) => j[0]),
    );
    arqRemover_(
      sh,
      [...found.values()].flat().map((x) => x.n),
    );
  }
}
/** Confere todas as faixas antes da primeira remocao. Posicoes vivem so sob lock. */
function arqRemoverPacotes_(ss, items) {
  const specs = new Map(),
    add = (nome, col, id, rows) => {
      if (!specs.has(nome)) specs.set(nome, { col, byId: new Map() });
      specs.get(nome).byId.set(id, new Set(rows.map((r) => arqHash_(r))));
    };
  for (const { p } of items) {
    for (const [nome, rows] of Object.entries(p.fotos))
      add(nome, 1, p.viagem[0], rows);
    add("Eventos_v3", 4, p.viagem[0], p.eventos);
    add(
      p.relatorio.nome,
      1,
      p.viagem[0],
      p.relatorio.linha ? [p.relatorio.linha] : [],
    );
    add("Chegadas_v2", 1, p.viagem[0], [p.viagem]);
  }
  const removals = [];
  for (const [nome, spec] of specs) {
    const sh = ss.getSheetByName(nome),
      found = arqLocalizarVarios_(sh, [...spec.byId.keys()], spec.col),
      ns = [];
    for (const [id, expected] of spec.byId) {
      const hits = found.get(id) || [];
      if (
        hits.length > expected.size ||
        hits.some((x) => !expected.has(arqHash_(x.row)))
      ) {
        const e = new Error("ARQUIVO_FONTE_ALTERADA");
        e.arqViagem = id;
        throw e;
      }
      ns.push(...hits.map((x) => x.n));
    }
    removals.push({ sh, ns });
  }
  const order = ss.getSheetByName("Arquivo_Ordem_v1"),
    found = arqLocalizarVarios_(
      order,
      items.flatMap((x) => x.p.eventos.map((e) => e[0])),
    ),
    expectedOrder = new Map(
      items.flatMap((x) =>
        (x.p.ordemEventos || []).map((r) => [r[0], { row: r, id: x.job[0] }]),
      ),
    );
  for (const [key, hits] of found) {
    const original = expectedOrder.get(key);
    if (
      hits.length > 1 ||
      hits.some((x) => !original || arqHash_(x.row) !== arqHash_(original.row))
    ) {
      const e = new Error("ARQUIVO_FONTE_ALTERADA");
      e.arqViagem = original?.id;
      throw e;
    }
  }
  removals.push({ sh: order, ns: [...found.values()].flat().map((x) => x.n) });
  for (const { sh, ns } of removals) arqRemover_(sh, ns);
}
/** Projecao com escritor exclusivo pelo lease; consultas exigem indice V publicado. */
function arqObservacoesVarios_(ss, items) {
  const updates = [];
  for (const { p } of items) {
    const r = p.viagem,
      v = arqResumo_(p),
      resumo = {
        ...v,
        tipo: "INFORMACAO",
        utc: v.saidaUTC || p.eventos[p.eventos.length - 1]?.[7] || r[6],
      },
      keys = [
        "D|" + r[13],
        ...[
          ...new Set([
            ...r.slice(17, 20).filter(Boolean),
            ...(v.saida?.placasCarretasSaida || []),
        ...(v.saida?.placaCavaloSaida ? [v.saida.placaCavaloSaida] : []),
          ]),
        ].map((x) => "P|" + x),
      ];
    for (const key of keys)
      updates.push([key, r[0], r[3], r[4], resumo.utc, JSON.stringify(resumo)]);
  }
  const sh = ss.getSheetByName("Arquivo_Observacoes_v1"),
    found = arqLocalizarVarios_(
      sh,
      updates.map((r) => r[0]),
    ),
    grouped = new Map(),
    writes = [],
    remove = [];
  let next = sh.getLastRow() + 1;
  for (const row of updates) {
    const key = JSON.stringify([row[0], row[3]]);
    if (!grouped.has(key))
      grouped.set(
        key,
        (found.get(row[0]) || []).filter((x) => x.row[3] === row[3]),
      );
    const all = grouped.get(key),
      i = all.findIndex((x) => x.row[1] === row[1]),
      old = i >= 0 ? all.splice(i, 1)[0] : null,
      value = { n: old?.n || next++, row };
    all.push(value);
    writes.push(value);
  }
  for (const all of grouped.values())
    remove.push(
      ...all
        .sort((a, b) => b.row[4].localeCompare(a.row[4]))
        .slice(20)
        .map((x) => x.n),
    );
  arqEscreverVarios_(sh, writes);
  arqRemover_(sh, remove);
}
function arqPublicarVarios_(hist, c, items) {
  arqAppendVarios_(
    hist.getSheetByName("Consulta_H1"),
    items.map((x) => arqConsultaLinha_(x.p)),
  );
  const reports = hist.getSheetByName("Relatorio_H1"),
    writes = arqUpsertLinhas_(
      reports,
      items.map((x) => arqRelatorioLinha_(c, x.p, x.job)),
    ),
    ns = writes.map((x) => x.n).sort((a, b) => a - b);
  for (let i = 0; i < ns.length; ) {
    const first = ns[i++];
    let count = 1;
    while (i < ns.length && ns[i] === first + count) {
      count++;
      i++;
    }
    reports
      .getRange(first, 1, count, writes[0].row.length)
      .setWrap(true)
      .setVerticalAlignment("middle");
  }
  for (const { n, row } of writes)
    for (let i = 0; i < row.length; i++)
      if (idFotoDrive_(row[i]))
        reports
          .getRange(n, i + 1)
          .setRichTextValue(
            SpreadsheetApp.newRichTextValue()
              .setText(row[i])
              .setLinkUrl(row[i])
              .build(),
          );
  const journal = hist.getSheetByName("Analitico_H1"),
    keys = items.map((x) => x.job[6] + "|UPSERT"),
    known = arqLocalizarVarios_(journal, keys),
    positions = [],
    added = [];
  let next = journal.getLastRow() + 1;
  items.forEach(({ p, job }, i) => {
    const row = [
        keys[i],
        p.viagem[0],
        p.viagem[3],
        p.viagem[4],
        job[5],
        "UPSERT",
        job[8],
        JSON.stringify(arqAnalitico_(c, p)),
        "PENDENTE",
      ],
      old = known.get(keys[i]) || [];
    if (old.length > 1) falhar_("ARQUIVO_INDICE_DUPLICADO");
    if (old.length) {
      if (arqHash_(old[0].row.slice(0, 8)) !== arqHash_(row.slice(0, 8)))
        falhar_("ARQUIVO_CONTEUDO_CONFLITANTE");
      positions.push(old[0].n);
    } else {
      positions.push(next);
      added.push({ n: next++, row });
    }
  });
  arqEscreverVarios_(journal, added);
  positions.sort((a, b) => a - b);
  for (let i = 0; i < positions.length; ) {
    const start = positions[i++];
    let count = 1;
    while (i < positions.length && positions[i] === start + count) {
      count++;
      i++;
    }
    journal
      .getRange(start, 9, count, 1)
      .setValues(Array.from({ length: count }, () => ["CONFIRMADO"]));
  }
}

