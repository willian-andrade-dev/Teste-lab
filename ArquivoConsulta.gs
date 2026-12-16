/** Consultas sob demanda e diário analítico incremental. A interface operacional não carrega estas partições. */
function arqConsultaLinha_(p) {
  const r = p.viagem,
    v = arqResumo_(p),
    version = arqHash_(p),
    key = r[0] + "|" + version,
    end = arqFim_(r, p.eventos).end;
  return [
    key,
    r[0],
    r[3],
    r[4],
    version,
    end,
    r[13],
    r[14],
    r[16],
    r[12],
    JSON.stringify([
      ...new Set([
        ...r.slice(17, 20).filter(Boolean),
        ...(v.saida?.placasCarretasSaida || []),
        ...(v.saida?.placaCavaloSaida ? [v.saida.placaCavaloSaida] : []),
      ]),
    ]),
    JSON.stringify(v),
  ];
}
function arqPublicarConsulta_(hist, p) {
  const row = arqConsultaLinha_(p);
  arqAppend_(hist.getSheetByName("Consulta_H1"), row[0], row);
}
function arqMinutos_(a, b) {
  return a && b ? minutos_(a, b) : null;
}
function arqAnalitico_(c, p) {
  const r = p.viagem,
    s = estadoViagem_(r, p.eventos),
    salt = propriedades_().getProperty("ARQUIVO_SAL_" + r[3]);
  if (!salt) falhar_("ARQUIVO_CONFIGURACAO");
  let inicio = "",
    retencao = null;
  for (const ev of p.eventos) {
    if (ev[6] === "RETER" && !inicio) inicio = ev[7];
    if (["APROVAR", "REJEITAR"].includes(ev[6]) && inicio) {
      retencao = (retencao === null ? 0 : retencao) + minutos_(inicio, ev[7]);
      inicio = "";
    }
  }
  const permanencia = arqMinutos_(s.entradaUTC, s.saidaUTC),
    chegadaComprovada =
      !transferenciaAutomatica_(r) || !!s.confirmacaoChegadaUTC;
  return {
    schema: "H1",
    viagem: r[0],
    pais: r[3],
    unidade: r[4],
    empresa: r[16],
    finalidade: r[12],
    situacao: s.status,
    motoristaId: arqHash_([salt, r[3], r[13]]),
    chegadaUTC: chegadaComprovada ? s.chegadaUTC || null : null,
    qualidadeChegada: chegadaComprovada
      ? "REGISTRADA"
      : "LEGADO_SEM_CONFIRMACAO_PORTARIA",
    entradaUTC: s.entradaUTC || null,
    saidaUTC: s.saidaUTC || null,
    saidaOrigemUTC: transferenciaAutomatica_(r) ? r[6] : null,
    tempoViagemMin: transferenciaAutomatica_(r)
      ? arqMinutos_(r[6], s.confirmacaoChegadaUTC)
      : null,
    esperaEntradaMin: chegadaComprovada
      ? arqMinutos_(s.chegadaUTC, s.entradaUTC)
      : null,
    permanenciaMin: permanencia,
    tempoCargaDescargaEstimadoMin: permanencia,
    metodoCargaDescarga: "ENTRADA_SAIDA_VIGILANTE_V1",
    retencaoDivergenciaMin: retencao,
    fuso: r[3] === "CO" ? "America/Bogota" : "America/Sao_Paulo",
    origem: r[26] || null,
    destino: s.saida?.destino || r[31] || null,
    produtos: JSON.parse(r[30] || "[]"),
  };
}
function arqPublicarAnalitico_(hist, c, p, job, op) {
  const sh = hist.getSheetByName("Analitico_H1"),
    key = job[6] + "|" + op,
    old = arqPorChave_(sh, key),
    data =
      op === "DELETE"
        ? { viagem: p.viagem[0], schema: "H1" }
        : arqAnalitico_(c, p),
    row = [
      key,
      p.viagem[0],
      p.viagem[3],
      p.viagem[4],
      job[5],
      op,
      job[8],
      JSON.stringify(data),
      "PENDENTE",
    ];
  if (old) {
    if (arqHash_(old.slice(0, 8)) !== arqHash_(row.slice(0, 8)))
      falhar_("ARQUIVO_CONTEUDO_CONFLITANTE");
    return;
  }
  // O lease do pais serializa os escritores historicos; a chave ja foi conferida.
  arqEscrever_(sh, sh.getLastRow() + 1, row);
}
function arqConfirmarAnalitico_(hist, job, op) {
  const sh = hist.getSheetByName("Analitico_H1"),
    n = arqNumero_(sh, job[6] + "|" + op),
    row = arqLinha_(sh, n);
  if (!row) falhar_("ARQUIVO_INTEGRIDADE");
  sh.getRange(n, 9, 1, 1).setValues([["CONFIRMADO"]]);
}
function arqPagina_(f) {
  const limit = f.limite === undefined ? 50 : Number(f.limite),
    cursor = Number(f.cursor || 0);
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !Number.isInteger(cursor) ||
    cursor < 0
  )
    falhar_("FILTRO_INVALIDO");
  return { limit, cursor };
}
function arqTextoBusca_(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
function arqFiltro_(f) {
  for (const key of ["inicioData", "fimData"])
    if (
      f[key] &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(f[key]) ||
        !Number.isFinite(Date.parse(f[key] + "T00:00:00Z")) ||
        new Date(f[key] + "T00:00:00Z").toISOString().slice(0, 10) !== f[key])
    )
      falhar_("FILTRO_INVALIDO");
  if (f.inicioData && f.fimData && f.inicioData > f.fimData)
    falhar_("FILTRO_INVALIDO");

  for (const k of ["inicioUTC", "fimUTC"])
    if (
      f[k] &&
      (!/^\d{4}-\d{2}-\d{2}T/.test(f[k]) || !Number.isFinite(Date.parse(f[k])))
    )
      falhar_("FILTRO_INVALIDO");
  if (f.inicioUTC && f.fimUTC && Date.parse(f.inicioUTC) > Date.parse(f.fimUTC))
    falhar_("FILTRO_INVALIDO");
}
function consultarHistoricoBackend(unidade, f = {}) {
  const r = contextoUnidade_(unidade),
    c = r.contexto,
    ss = planilhaPais_(c),
    cfg = arqConfig_(c),
    hist = arqHistorico_(c, cfg, String(f.ano)),
    sh = hist.getSheetByName("Consulta_H1"),
    { limit, cursor } = arqPagina_(f),
    out = [];
  arqFiltro_(f);
  let pos = cursor,
    scanned = 0;
  const end = sh.getLastRow() - 1;
  while (pos < end && out.length < limit && scanned < 2000) {
    const batch = sh
      .getRange(pos + 2, 1, Math.min(100, end - pos), 12)
      .getDisplayValues();
    for (const row of batch) {
      if (out.length >= limit || scanned >= 2000) break;
      pos++;
      scanned++;
      if (row[2] !== c.pais.Pais || row[3] !== r.unidade.Codigo) continue;
      if (
        (f.inicioUTC && row[5] < new Date(f.inicioUTC).toISOString()) ||
        (f.fimUTC && row[5] > new Date(f.fimUTC).toISOString())
      )
        continue;
      if (f.inicioData || f.fimData) {
        const date = Utilities.formatDate(
          new Date(row[5]),
          fusoOperacional_(c),
          "yyyy-MM-dd",
        );
        if (
          (f.inicioData && date < f.inicioData) ||
          (f.fimData && date > f.fimData)
        )
          continue;
      }
      if (f.documento && row[6] !== documentoChegada_(f.documento, c.pais.Pais))
        continue;
      if (
        f.motorista &&
        !arqTextoBusca_(row[7]).includes(arqTextoBusca_(f.motorista))
      )
        continue;
      if (
        f.empresa &&
        !arqTextoBusca_(row[8]).includes(arqTextoBusca_(f.empresa))
      )
        continue;
      if (f.finalidade && row[9] !== f.finalidade) continue;
      if (
        f.placa &&
        !JSON.parse(row[10]).includes(
          placaChegada_(f.placa, c.pais.Pais, true, true),
        )
      )
        continue;
      const v = JSON.parse(row[11]);
      if (f.status && v.status !== f.status) continue;
      const ref = arqIndice_(ss, "V|" + row[1]);
      if (ref?.[9] !== "ARQUIVADO" || ref[11] !== row[4]) continue;
      out.push({ ...v, arquivada: true });
    }
  }
  return {
    registros: out,
    proximoCursor: pos < end ? pos : null,
    ano: String(f.ano),
    examinados: scanned,
  };
}
function obterRegistroHistoricoBackend(unidade, id) {
  const r = contextoUnidade_(unidade),
    ss = planilhaPais_(r.contexto),
    ref = arqIndice_(ss, "V|" + textoChegada_(id, "id", 100, true));
  arqEscopo_(ref, r.contexto, r.unidade.Codigo);
  if (ref[9] !== "ARQUIVADO") falhar_("ARQUIVO_EM_PROCESSAMENTO");
  return arqCarregar_(r.contexto, ref);
}
function exportarAnaliticoHistoricoBackend(unidade, f = {}) {
  const r = contextoUnidade_(unidade),
    c = r.contexto;
  if (!["GERENTE", "ADMINISTRADOR"].includes(c.usuario.Perfil))
    falhar_("ACESSO_NEGADO");
  const cfg = arqConfig_(c),
    hist = arqHistorico_(c, cfg, String(f.ano)),
    sh = hist.getSheetByName("Analitico_H1"),
    { limit, cursor } = arqPagina_(f),
    out = [];
  let pos = cursor,
    scanned = 0;
  const end = sh.getLastRow() - 1;
  let esperando = false;
  while (pos < end && out.length < limit && scanned < 2000) {
    const rows = sh
      .getRange(pos + 2, 1, Math.min(100, end - pos), 9)
      .getDisplayValues();
    for (const row of rows) {
      if (out.length >= limit || scanned >= 2000) break;
      if (
        row[2] === c.pais.Pais &&
        row[3] === r.unidade.Codigo &&
        row[8] !== "CONFIRMADO"
      ) {
        esperando = true;
        break;
      }
      pos++;
      scanned++;
      if (row[2] !== c.pais.Pais || row[3] !== r.unidade.Codigo) continue;
      out.push({
        sequencia: pos,
        operacao: row[5],
        versao: row[4],
        atualizadoUTC: row[6],
        dados: JSON.parse(row[7]),
      });
    }
    if (esperando) break;
  }
  return {
    registros: out,
    cursor: pos,
    proximoCursor: pos < end ? pos : null,
    aguardandoConfirmacao: esperando,
    ano: String(f.ano),
    schema: "H1",
    pais: c.pais.Pais,
    unidade: r.unidade.Codigo,
    inicioCursor: cursor,
  };
}
/** Retificação analítica auditada; fontes operacionais e horários observados nunca são reescritos. */
function corrigirAnaliticoHistoricoBackend(unidade, id, d) {
  const c = arqContexto_();
  if (!c.unidades.some((u) => u.Codigo === unidade)) falhar_("ACESSO_NEGADO");
  if (!d || !/^[-a-zA-Z0-9]{16,80}$/.test(d.solicitacao || ""))
    falhar_("REQUISICAO_INVALIDA");
  const motivo = textoChegada_(d.motivo, "motivo", 2000, true),
    changes = d.alteracoes;
  if (
    !changes ||
    Object.keys(changes).some(
      (k) => !["empresa", "finalidade", "tipoCarga"].includes(k),
    ) ||
    !Object.keys(changes).length
  )
    falhar_("CAMPO_INVALIDO");
  const clean = {};
  for (const [k, v] of Object.entries(changes).sort())
    clean[k] = textoChegada_(v, k, k === "tipoCarga" ? 100 : 160, true);
  if (clean.finalidade && !FINALIDADES_[c.pais.Pais][clean.finalidade])
    falhar_("CAMPO_INVALIDO");
  const ss = planilhaPais_(c),
    ref = arqIndice_(ss, "V|" + id);
  arqEscopo_(ref, c, unidade);
  if (ref[9] !== "ARQUIVADO") falhar_("VIAGEM_ARQUIVADA");
  const cfg = arqConfig_(c),
    hist = arqHistorico_(c, cfg, ref[5]),
    lease = arqLease_(c);
  try {
    return arqLock_(() => {
      const audit = hist.getSheetByName("Correcoes_H1"),
        key = d.solicitacao,
        hash = arqHash_([id, c.email, motivo, clean]),
        old = arqPorChave_(audit, key),
        journal = hist.getSheetByName("Analitico_H1");
      if (old) {
        if (old[2] !== hash) falhar_("SOLICITACAO_CONFLITANTE");
        const j = arqPorChave_(journal, key);
        if (!j) {
          const stored = JSON.parse(old[7]);
          arqAppend_(journal, key, stored);
        }
        SpreadsheetApp.flush();
        return { confirmado: true, repetida: true };
      }
      const versions = arqMatches_(journal, 2, id)
          .map((n) => arqLinha_(journal, n))
          .filter((x) => x[8] === "CONFIRMADO" && x[5] !== "DELETE"),
        last = versions[versions.length - 1];
      if (!last) falhar_("ARQUIVO_INTEGRIDADE");
      const data = { ...JSON.parse(last[7]), ...clean },
        utc = arqAgora_();
      arqAppend_(audit, key, [
        key,
        id,
        hash,
        c.email,
        utc,
        motivo,
        JSON.stringify(clean),
        JSON.stringify([
          key,
          id,
          c.pais.Pais,
          unidade,
          arqHash_(data),
          "CORRECAO",
          utc,
          JSON.stringify(data),
          "CONFIRMADO",
        ]),
      ]);
      arqAppend_(journal, key, [
        key,
        id,
        c.pais.Pais,
        unidade,
        arqHash_(data),
        "CORRECAO",
        utc,
        JSON.stringify(data),
        "CONFIRMADO",
      ]);
      SpreadsheetApp.flush();
      return { confirmado: true };
    });
  } finally {
    arqLeaseSoltar_(lease);
  }
}
function restaurarViagemArquivada(unidade, id) {
  const c = arqContexto_();
  if (!c.unidades.some((u) => u.Codigo === unidade)) falhar_("ACESSO_NEGADO");
  const ss = planilhaPais_(c),
    ref = arqIndice_(ss, "V|" + textoChegada_(id, "id", 100, true));
  arqEscopo_(ref, c, unidade);
  if (ref[9] === "RESTAURADO") return { restaurada: true, repetida: true };
  const cfg = arqConfig_(c),
    hist = arqHistorico_(c, cfg, ref[5]),
    p = arqCarregar_(c, ref),
    lease = arqLease_(c);
  try {
    return arqLock_(() => {
      arqLeaseConfere_(lease);
      const jobs = ss.getSheetByName("Arquivo_Lotes_v1"),
        job = arqPorChave_(jobs, id);
      if (!job || !["CONCLUIDO", "RESTAURANDO"].includes(job[7]))
        falhar_("ARQUIVO_ESTADO_INVALIDO");
      const stock = carretasPatio_(
        rowsChegadas_(ss).rows,
        eventosV3_(ss),
        c.pais.Pais,
      );
      if (job[7] !== "RESTAURANDO") {
        job[7] = "RESTAURANDO";
        job[6] = Utilities.getUuid();
        job[8] = arqAgora_();
        arqSalvarJob_(ss, c, job);
      }
      arqRemover_(
        hist.getSheetByName("Relatorio_H1"),
        arqMatches_(hist.getSheetByName("Relatorio_H1"), 1, id),
      );
      arqProcesso_(ss, id, "RESTAURANDO");
      arqIndices_(ss, p, job, "RESTAURANDO");
      SpreadsheetApp.flush();
      arqAppend_(ss.getSheetByName("Chegadas_v2"), id, p.viagem);
      for (const ev of p.eventos)
        arqAppend_(ss.getSheetByName("Eventos_v3"), ev[0], ev);
      for (const [name, rows] of Object.entries(p.fotos))
        for (const row of rows) arqAppend_(ss.getSheetByName(name), id, row);
      for (const order of p.ordemEventos || [])
        arqAppend_(ss.getSheetByName("Arquivo_Ordem_v1"), order[0], order);
      atualizarViagemVisoes_(ss, c, p.viagem, eventosV3_(ss));
      arqCheckpoint_(
        ss,
        c,
        arqRows_(ss.getSheetByName("Chegadas_v2")),
        eventosV3_(ss),
        stock,
      );
      arqPublicarAnalitico_(hist, c, p, job, "DELETE");
      arqIndices_(ss, p, job, "RESTAURADO");
      arqProcesso_(ss, id, "");
      arqConfirmarAnalitico_(hist, job, "DELETE");
      job[7] = "RESTAURADO";
      arqSalvarJob_(ss, c, job);
      SpreadsheetApp.flush();
      return { restaurada: true };
    });
  } finally {
    arqLeaseSoltar_(lease);
  }
}
function reconciliarArquivamento(f = {}) {
  const c = arqContexto_(),
    ss = planilhaPais_(c),
    { limit, cursor } = arqPagina_(f);
  arqPreparado_(ss);
  const events = eventosV3_(ss),
    rows = rowsChegadas_(ss).rows,
    refs = arqRows_(ss.getSheetByName("Arquivo_Indice_v1")).filter(
      (x) => x[1] === "VIAGEM" && x[9] === "ARQUIVADO",
    ),
    page = refs.slice(cursor, cursor + limit),
    packets = new Map(),
    out = [];
  for (const ref of page)
    if (ref[3] !== c.pais.Pais || !c.unidades.some((u) => u.Codigo === ref[4]))
      falhar_("ACESSO_NEGADO");
  if (
    typeof arqPacotesLerVarios_ === "function" &&
    typeof arqParticoesGrupo_ === "function" &&
    page.length
  ) {
    const cfg = arqConfig_(c),
      jobs = page.map((r) => [r[2], r[3], r[4], r[5], r[6], r[11]]);
    for (const [year, list] of arqParticoesGrupo_(jobs)) {
      for (const j of list)
        if (cfg.historicos[year] !== j[4]) falhar_("ARQUIVO_PARTICAO_INVALIDA");
      for (const [id, p] of arqPacotesLerVarios_(
        arqHistorico_(c, cfg, year),
        list,
      ))
        packets.set(id, p);
    }
  }
  for (const ref of page) {
    const p = packets.get(ref[2]) || arqCarregar_(c, ref);
    out.push({
      viagem: ref[2],
      integro: arqHash_(p) === ref[11],
      foraDaBaseAtiva:
        !rows.some((r) => r[0] === ref[2]) &&
        !events.some((e) => e[3] === ref[2]),
    });
  }
  return {
    verificados: out,
    parcial: cursor > 0 || refs.length > limit,
    totalArquivadas: refs.length,
    cursor,
    proximoCursor:
      cursor + page.length < refs.length ? cursor + page.length : null,
    estoqueAtual: carretasPatio_(rows, events, c.pais.Pais),
    baseEstoqueVerificada: !!events.patioBase,
  };
}

function obterConfiguracaoHistoricoBackend() {
  const c = iniciarSessao_();
  if (!["GERENTE", "ADMINISTRADOR"].includes(c.usuario.Perfil))
    falhar_("ACESSO_NEGADO");
  const acessos = c.acessos || [{ pais: c.pais, unidades: c.unidades }];
  return {
    email: c.email,
    idioma: c.usuario.Idioma || c.pais.Idioma,
    pais: c.pais.Pais,
    unidades: acessos.flatMap((a) => {
      let cfg = {};
      try {
        cfg = JSON.parse(
          propriedades_().getProperty("ARQUIVAMENTO_" + a.pais.Pais) || "{}",
        );
      } catch {}
      return a.unidades.map((u) => ({
        codigo: u.Codigo,
        nome: u.Nome,
        pais: a.pais.Pais,
        anos: Object.keys(cfg.historicos || {})
          .filter((y) => /^20\d{2}$/.test(y))
          .sort()
          .reverse(),
        finalidades: Object.keys(FINALIDADES_[a.pais.Pais] || {}),
      }));
    }),
  };
}

/** Apresentação para planilha: uma linha por viagem atualmente arquivada; pacotes são a fonte oficial. */
function arqRelatorioHeaders_(pais) {
  return [
    "ID Viagem",
    "Versao Arquivo",
    "ArquivadoUTC",
    ...(pais === "BR" ? SAIDA_BR_ : CONTROLE_CO_HEADERS_).slice(1),
  ];
}
function arqPrepararRelatorio_(hist, pais) {
  const headers = arqRelatorioHeaders_(pais),
    sh = arqTabela_(hist, "Relatorio_H1", headers);
  sh.showSheet();
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  sh.setColumnWidths(1, headers.length, 170);
  sh.setRowHeight(1, 60);
  sh.getRange(1, 1, 1, headers.length)
    .setFontWeight("bold")
    .setBackground("#175a9c")
    .setFontColor("#ffffff")
    .setWrap(true);
  sh.hideColumns(1, 2);
  hist.setActiveSheet(sh);
  return sh;
}
function arqRelatorioLinha_(c, p, job) {
  const r = p.viagem,
    get = (n) => (p.fotos[n] || [])[0]?.[4] || "",
    entrada = get("Fotos_v3"),
    saida = get("Fotos_Saida_v1");
  let data;
  if (r[3] === "BR")
    data = linhasVisoesViagem_(
      r,
      p.eventos,
      c,
      !!entrada,
      idFotoDrive_(entrada) ? entrada : "",
      idFotoDrive_(saida) ? saida : "",
    )[2];
  else {
    const fotos = { ENTRADA: new Map(), SAIDA: new Map(), CONJUNTO: new Map() };
    for (const [tipo, nome] of [
      ["ENTRADA", "Fotos_v3"],
      ["SAIDA", "Fotos_Saida_v1"],
      ["CONJUNTO", "Fotos_Conjunto_CO_v1"],
    ]) {
      const v = get(nome);
      if (v)
        fotos[tipo].set(
          r[0],
          idFotoDrive_(v) ? v : "Foto legada preservada no pacote",
        );
    }
    data = linhaControleColombia_(r, p.eventos, fotos);
  }
  return [r[0], job[5], job[8], ...data.slice(1)];
}
function arqPublicarRelatorio_(hist, c, p, job) {
  const r = p.viagem,
    sh = hist.getSheetByName("Relatorio_H1"),
    row = arqRelatorioLinha_(c, p, job),
    n = arqNumero_(sh, r[0]) || sh.getLastRow() + 1;
  arqEscrever_(sh, n, row);
  sh.getRange(n, 1, 1, row.length).setWrap(true).setVerticalAlignment("middle");
  for (let i = 0; i < row.length; i++)
    if (idFotoDrive_(row[i]))
      sh.getRange(n, i + 1).setRichTextValue(
        SpreadsheetApp.newRichTextValue()
          .setText(row[i])
          .setLinkUrl(row[i])
          .build(),
      );
}

