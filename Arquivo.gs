/** H1 — manutenção por país. A cópia extensa acontece fora do lock das movimentações. */
function arqConfig_(c) {
  let cfg;
  try {
    cfg = JSON.parse(
      propriedades_().getProperty("ARQUIVAMENTO_" + c.pais.Pais) || "{}",
    );
  } catch {
    falhar_("ARQUIVO_CONFIGURACAO");
  }
  cfg = {
    retencaoDias: 30,
    lote: 3,
    grupo: 1,
    limiteMs: 20000,
    ativo: false,
    intervaloMinutos: 15,
    modo: "INTERVALO",
    horaInicio: 0,
    horaFim: 4,
    ...cfg,
  };
  if (
    ![5, 10, 15, 30, 60].includes(cfg.intervaloMinutos) ||
    !["INTERVALO", "DIARIO"].includes(cfg.modo) ||
    !Number.isInteger(cfg.horaInicio) ||
    !Number.isInteger(cfg.horaFim) ||
    cfg.horaInicio < 0 ||
    cfg.horaInicio > 23 ||
    cfg.horaFim <= cfg.horaInicio ||
    cfg.horaFim > 24 ||
    !cfg.historicos ||
    !Object.keys(cfg.historicos).length ||
    !Number.isInteger(cfg.retencaoDias) ||
    cfg.retencaoDias < 0 ||
    !Number.isInteger(cfg.lote) ||
    cfg.lote < 1 ||
    cfg.lote > 100 ||
    !Number.isInteger(cfg.grupo) ||
    cfg.grupo < 1 ||
    cfg.grupo > 5 ||
    !Number.isInteger(cfg.limiteMs) ||
    cfg.limiteMs < 1000 ||
    cfg.limiteMs > 180000
  )
    falhar_("ARQUIVO_CONFIGURACAO");
  const used = [];
  for (const [y, id] of Object.entries(cfg.historicos)) {
    if (
      !/^20\d{2}$/.test(y) ||
      typeof id !== "string" ||
      !id.trim() ||
      id !== id.trim() ||
      [
        c.pais.PlanilhaID,
        propriedades_().getProperty("PLANILHA_CONTROLE_ID"),
      ].includes(id) ||
      used.includes(id)
    )
      falhar_("ARQUIVO_CONFIGURACAO");
    used.push(id);
  }
  for (const other of ["BR", "CO"].filter((p) => p !== c.pais.Pais)) {
    let x = {};
    try {
      x = JSON.parse(
        propriedades_().getProperty("ARQUIVAMENTO_" + other) || "{}",
      );
    } catch {}
    if (Object.values(x.historicos || {}).some((id) => used.includes(id)))
      falhar_("ARQUIVO_PARTICAO_INVALIDA");
  }
  cfg.revisao = arqHash_({
    schema: "H1",
    pais: c.pais.Pais,
    retencaoDias: cfg.retencaoDias,
    // Configurações anteriores conservam a revisão já homologada. Optar pela
    // janela diária ou por retenção zero exige nova simulação e revisão.
    ...(cfg.modo === "DIARIO"
      ? { modo: cfg.modo, horaInicio: cfg.horaInicio, horaFim: cfg.horaFim }
      : {}),
    ...(cfg.grupo > 1 ? { grupo: cfg.grupo } : {}),
    intervaloMinutos: cfg.intervaloMinutos,
    lote: cfg.lote,
    limiteMs: cfg.limiteMs,
    historicos: Object.entries(cfg.historicos).sort(),
  });
  return cfg;
}
/** Retenção zero significa fechar o dia local anterior, nunca apagar o dia atual. */
function arqJanelaRecente_(end, c, cfg) {
  if (cfg.retencaoDias > 0)
    return Date.now() - Date.parse(end) < cfg.retencaoDias * 86400000;
  const tz = fusoOperacional_(c);
  return (
    Utilities.formatDate(new Date(end), tz, "yyyy-MM-dd") >=
    Utilities.formatDate(new Date(), tz, "yyyy-MM-dd")
  );
}
function arqDentroJanela_(c, cfg) {
  if (cfg.modo !== "DIARIO") return true;
  const hora = Number(
    Utilities.formatDate(new Date(), fusoOperacional_(c), "HH:mm:ss").slice(
      0,
      2,
    ),
  );
  return hora >= cfg.horaInicio && hora < cfg.horaFim;
}
function arqAdmin_(c) {
  if (
    c.usuario.Perfil !== "ADMINISTRADOR" ||
    c.origens.some((u) => !c.unidades.some((x) => x.Codigo === u.Codigo))
  )
    falhar_("ACESSO_NEGADO");
  return c;
}
function arqContexto_() {
  return arqAdmin_(iniciarSessao_());
}
function arqLock_(fn, fase = "MANUTENCAO") {
  const lock = LockService.getScriptLock(),
    requested = Date.now();
  lock.waitLock(3000);
  const acquired = Date.now();
  try {
    return fn();
  } finally {
    console.log(
      JSON.stringify({
        evento: "ARQUIVO_LOCK",
        fase,
        esperaMs: acquired - requested,
        exclusivoMs: Date.now() - acquired,
      }),
    );
    lock.releaseLock();
  }
}
function arqLease_(c) {
  const key = "ARQUIVO_LEASE_" + c.pais.Pais,
    token = Utilities.getUuid();
  arqLock_(() => {
    let old;
    try {
      old = JSON.parse(propriedades_().getProperty(key) || "null");
    } catch {}
    if (old?.ate > Date.now()) falhar_("ARQUIVO_EM_EXECUCAO");
    propriedades_().setProperty(
      key,
      JSON.stringify({ token, ate: Date.now() + 8 * 60000 }),
    );
  });
  return { key, token };
}
function arqLeaseConfere_(lease) {
  const x = JSON.parse(propriedades_().getProperty(lease.key) || "null");
  if (x?.token !== lease.token || x.ate < Date.now())
    falhar_("ARQUIVO_LEASE_EXPIRADO");
}
function arqLeaseSoltar_(lease) {
  arqLock_(() => {
    const x = JSON.parse(propriedades_().getProperty(lease.key) || "null");
    if (x?.token === lease.token) propriedades_().deleteProperty(lease.key);
  });
}
function arqPreparado_(ss) {
  for (const [n, h] of Object.entries(ARQ_OPS_))
    conferirCabecalho_(ss.getSheetByName(n), h);
}
function prepararArquivamento() {
  const c = arqContexto_(),
    cfg = arqConfig_(c),
    ss = planilhaPais_(c),
    lease = arqLease_(c);
  try {
    const forbidden = tabela_("Paises").map((x) => x.PlanilhaID);
    if (Object.values(cfg.historicos).some((id) => forbidden.includes(id)))
      falhar_("ARQUIVO_PARTICAO_INVALIDA");
    arqLock_(() => {
      validarEstruturaV3_(ss, c.pais.Pais);
      for (const [n, h] of Object.entries(ARQ_OPS_)) arqTabela_(ss, n, h);
      arqSequenciar_(ss, c);
      for (const name of Object.keys(ARQ_OPS_))
        ss.getSheetByName(name).hideSheet();
      SpreadsheetApp.flush();
    });
    for (const [year, id] of Object.entries(cfg.historicos)) {
      arqLeaseConfere_(lease);
      const hist = SpreadsheetApp.openById(id);
      for (const [n, h] of Object.entries(ARQ_HIST_)) arqTabela_(hist, n, h);
      const meta = hist.getSheetByName("Arquivo_Meta_H1");
      if (!arqRows_(meta).length)
        arqEscrever_(meta, 2, [c.pais.Pais, year, "H1"]);
      arqHistorico_(c, cfg, year);
      arqPrepararRelatorio_(hist, c.pais.Pais);
      for (const name of [
        "Arquivo_Meta_H1",
        "Pacotes_H1",
        "Manifestos_H1",
        "Consulta_H1",
        "Correcoes_H1",
      ])
        hist.getSheetByName(name).hideSheet();
    }
    const salt = "ARQUIVO_SAL_" + c.pais.Pais;
    if (!propriedades_().getProperty(salt))
      propriedades_().setProperty(
        salt,
        Utilities.getUuid() + Utilities.getUuid(),
      );
    SpreadsheetApp.flush();
    return {
      pais: c.pais.Pais,
      particoes: Object.keys(cfg.historicos),
      periodico: cfg.ativo === true,
      revisao: cfg.revisao,
    };
  } finally {
    arqLeaseSoltar_(lease);
  }
}
function arqFim_(r, events) {
  const state = estadoViagem_(r, events);
  return {
    state,
    end:
      state.saidaUTC ||
      (state.status === "RECUSADO" ? state.autorizacao?.utc : ""),
  };
}
function arqElegibilidade_(r, rows, events, c, cfg, ss, seen = new Set()) {
  if (r[3] !== c.pais.Pais || !c.unidades.some((u) => u.Codigo === r[4]))
    return "ESCOPO";
  if (rows.arqJobs?.get(r[0])?.[7] === "CONFLITO") return "LOTE_EM_CONFLITO";
  if (seen.has(r[0])) return "CICLO_TRANSFERENCIA";
  seen = new Set(seen);
  seen.add(r[0]);
  const index = arqIndexarFontes_(rows, events),
    linked = index.e.viagem.get(r[0]) || [];
  if ((index.r.id.get(r[0]) || []).length !== 1) return "ID_DUPLICADO";
  if (linked.some((e) => e[4] !== r[4] || e[5] !== r[3]))
    return "EVENTO_FORA_ESCOPO";
  const own = linked;
  const utcValido = (x) =>
    typeof x === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x) &&
    Number.isFinite(Date.parse(x)) &&
    new Date(x).toISOString().replace(".000Z", "Z") === x.replace(".000Z", "Z");
  if (!utcValido(r[6])) return "HORARIO_INVALIDO";
  let anterior = Date.parse(r[6]);
  for (const e of own) {
    if (!utcValido(e[7]) || Date.parse(e[7]) < anterior)
      return "HORARIO_INVALIDO";
    anterior = Date.parse(e[7]);
  }
  let state, end;
  try {
    ({ state, end } = arqFim_(r, own));
  } catch {
    return "EVENTOS_INVALIDOS";
  }
  if (!["CONCLUIDO", "RECUSADO"].includes(state.status)) return "VIAGEM_ABERTA";
  if (
    !end ||
    !Number.isFinite(Date.parse(end)) ||
    Date.parse(end) < Date.parse(r[6])
  )
    return "SEM_EVENTO_TERMINAL";
  if (arqJanelaRecente_(end, c, cfg)) return "JANELA_RECENTE";
  if (state.status === "RECUSADO" && own.some((e) => e[6] === "ENTRADA"))
    return "REJEICAO_COM_ENTRADA";
  if (
    (index.r.key.get(r[1]) || []).some((x) => x[0] !== r[0]) ||
    own.some((e) => (index.e.key.get(e[1]) || []).some((x) => x[3] !== r[0]))
  )
    return "SOLICITACAO_DUPLICADA";
  if (own.some((e) => (index.e.id.get(e[0]) || []).length !== 1))
    return "EVENTO_ID_DUPLICADO";
  if (new Set(own.map((e) => e[1])).size !== own.length)
    return "SOLICITACAO_DUPLICADA";
  if (own.some((e) => e[6] === "SAIDA") && !own.some((e) => e[6] === "ENTRADA"))
    return "SAIDA_SEM_ENTRADA";
  for (const ev of own.filter((e) => e[6] === "SAIDA")) {
    const d = JSON.parse(ev[10]);
    if (r[3] === "BR" && destinoInterno_(d)) {
      const key = chaveTransferencia_(ev),
        children = (index.r.key.get(key) || []).filter(
          (x) => x[4] === d.destinoCodigo && x[3] === r[3],
        );
      if (children.length > 1) return "TRANSFERENCIA_INCONSISTENTE";
      if (!children.length) {
        const ref = arqIndice_(ss, "R|CHEGADA|" + key);
        if (
          !ref ||
          ref[3] !== r[3] ||
          ref[4] !== d.destinoCodigo ||
          ref[9] !== "ARQUIVADO"
        )
          return "TRANSFERENCIA_SEM_RECEBIMENTO";
      } else {
        const reason = arqElegibilidade_(
          children[0],
          rows,
          events,
          c,
          cfg,
          ss,
          seen,
        );
        if (reason) return "TRANSFERENCIA_DEPENDENTE:" + reason;
      }
    }
  }
  return "";
}
function arqPlano_(ss, c, cfg) {
  arqPreparado_(ss);
  const rows = rowsChegadas_(ss).rows,
    events = eventosV3_(ss),
    reasons = {},
    eligible = [],
    jobs = new Map(
      arqRows_(ss.getSheetByName("Arquivo_Lotes_v1")).map((j) => [j[0], j]),
    );
  rows.arqJobs = jobs;
  for (const row of rows) {
    let reason = arqElegibilidade_(row, rows, events, c, cfg, ss),
      end = "";
    try {
      end = arqFim_(row, events.arqIndices?.viagem.get(row[0]) || []).end;
    } catch {}
    const year = end
      ? Utilities.formatDate(new Date(end), fusoOperacional_(c), "yyyy")
      : "";
    if (!reason && jobs.get(row[0])?.[7] === "CONFLITO")
      reason = "LOTE_EM_CONFLITO";
    if (!reason && !cfg.historicos[year])
      reason = "PARTICAO_NAO_CONFIGURADA:" + year;
    if (reason) reasons[reason] = (reasons[reason] || 0) + 1;
    else eligible.push({ row, year });
  }
  return { rows, events, eligible, reasons, jobs };
}
/** Leitura pura; o código da revisão é cadastrado pelo administrador após conferir a simulação. */
function simularArquivamento() {
  const c = arqContexto_(),
    cfg = arqConfig_(c),
    ss = planilhaPais_(c),
    p = arqPlano_(ss, c, cfg);
  const amostra = p.eligible.slice(0, cfg.lote),
    amostraPacotes =
      cfg.grupo > 1 && typeof arqFontesVarios_ === "function"
        ? [
            ...arqFontesVarios_(
              ss,
              amostra.map((x) => x.row),
              p.events,
            ).values(),
          ]
        : amostra.map((x) => arqFonte_(ss, x.row, p.events));
  return {
    volumeProximoLote: {
      viagens: amostraPacotes.length,
      eventos: amostraPacotes.reduce((n, x) => n + x.eventos.length, 0),
      fotos: amostraPacotes.reduce(
        (n, x) => n + Object.values(x.fotos).reduce((m, y) => m + y.length, 0),
        0,
      ),
      caracteresJSON: amostraPacotes.reduce(
        (n, x) => n + JSON.stringify(x).length,
        0,
      ),
    },
    pais: c.pais.Pais,
    total: p.rows.length,
    elegiveis: p.eligible.length,
    processamentosPendentes: [...p.jobs.values()].filter(
      (j) =>
        !["CONCLUIDO", "RESTAURADO", "REAVALIADO", "CONFLITO"].includes(j[7]),
    ).length,
    impedidos: p.reasons,
    amostra: p.eligible.slice(0, 20).map((x) => ({
      viagem: x.row[0],
      unidade: x.row[4],
      ano: x.year,
      destino: cfg.historicos[x.year],
    })),
    revisaoParaAprovar: cfg.revisao,
    linhasFontes: { chegadas: p.rows.length, eventos: p.events.length },
    limiteLote: cfg.lote,
    limiteGrupo: cfg.grupo,
    politica: {
      modo: cfg.modo,
      retencaoDias: cfg.retencaoDias,
      criterioRetencao:
        cfg.retencaoDias === 0 ? "DIA_LOCAL_ANTERIOR" : "DIAS_CORRIDOS",
      fuso: fusoOperacional_(c),
      janela:
        cfg.modo === "DIARIO"
          ? { inicio: cfg.horaInicio, fim: cfg.horaFim }
          : null,
    },
  };
}
function arqRefJob_(j) {
  return [
    "V|" + j[0],
    "VIAGEM",
    j[0],
    j[1],
    j[2],
    j[3],
    j[4],
    j[5],
    j[9],
    j[7],
    "",
    j[5],
  ];
}
function arqFotosConferir_(p) {
  for (const list of Object.values(p.fotos))
    for (const row of list) {
      const value = row[4],
        id = idFotoDrive_(value);
      if (!id && !String(value).startsWith("data:image/jpeg;base64,/9j/"))
        falhar_("ARQUIVO_FOTO_INVALIDA");
      if (id) {
        const file = DriveApp.getFileById(id),
          parents = file.getParents(),
          folder = propriedades_().getProperty("FOTOS_DRIVE_" + p.viagem[3]);
        let allowed = false;
        while (parents.hasNext())
          if (parents.next().getId() === folder) allowed = true;
        if (!allowed) falhar_("ACESSO_NEGADO");
      }
    }
  for (const e of p.eventos) {
    const d = JSON.parse(e[10]),
      sheet = e[6] === "ENTRADA" ? "Fotos_v3" : "Fotos_Saida_v1";
    if (d.fotoLacreHash && !p.fotos[sheet]?.length)
      falhar_("ARQUIVO_FOTO_AUSENTE");
    if (d.fotoConjuntoHash && !p.fotos.Fotos_Conjunto_CO_v1?.length)
      falhar_("ARQUIVO_FOTO_AUSENTE");
  }
}
function arqRemoverPacote_(ss, p) {
  const specs = [
    ...Object.entries(p.fotos).map(([n, rows]) => [n, rows, 1]),
    ["Eventos_v3", p.eventos, 4],
    [p.relatorio.nome, p.relatorio.linha ? [p.relatorio.linha] : [], 1],
    ["Chegadas_v2", [p.viagem], 1],
  ];
  for (const [nome, expected, col] of specs) {
    const sh = ss.getSheetByName(nome),
      found =
        arqLocalizarVarios_(sh, [p.viagem[0]], col).get(p.viagem[0]) || [],
      hashes = new Set(expected.map((r) => arqHash_(r)));
    if (found.some((x) => !hashes.has(arqHash_(x.row))))
      falhar_("ARQUIVO_FONTE_ALTERADA");
    arqRemover_(
      sh,
      found.map((x) => x.n),
    );
  }
  const order = ss.getSheetByName("Arquivo_Ordem_v1");
  const found = arqLocalizarVarios_(
    order,
    p.eventos.map((e) => e[0]),
  );
  arqRemover_(
    order,
    [...found.values()].flat().map((x) => x.n),
  );
}
function arqJob_(ss, c, cfg) {
  const sh = ss.getSheetByName("Arquivo_Lotes_v1"),
    pending = arqRows_(sh).find(
      (j) =>
        !["CONCLUIDO", "RESTAURADO", "REAVALIADO", "CONFLITO"].includes(j[7]),
    );
  if (pending) return pending;
  const plan = arqPlano_(ss, c, cfg),
    candidate = plan.eligible.find(
      (x) => arqPorChave_(sh, x.row[0])?.[7] !== "CONFLITO",
    );
  if (!candidate) return null;
  const ordem = arqSequenciar_(ss, c, plan.events);
  const p = arqFonte_(ss, candidate.row, plan.events, ordem),
    job = [
      candidate.row[0],
      c.pais.Pais,
      candidate.row[4],
      candidate.year,
      cfg.historicos[candidate.year],
      arqHash_(p),
      Utilities.getUuid(),
      "PREPARADO",
      arqAgora_(),
      c.email,
      "",
    ];
  arqSalvarJob_(ss, c, job);
  SpreadsheetApp.flush();
  return job;
}
function arqExecutarUm_(ss, c, cfg, job, lease) {
  const started = Date.now(),
    etapas = {};
  arqLeaseConfere_(lease);
  const hist = arqHistorico_(c, cfg, job[3]);
  if (cfg.historicos[job[3]] !== job[4]) falhar_("ARQUIVO_PARTICAO_INVALIDA");
  let p;
  if (job[7] === "PREPARADO") {
    p = arqLock_(() => {
      const rows = rowsChegadas_(ss).rows,
        row = rows.find((x) => x[0] === job[0]),
        events = eventosV3_(ss);
      if (!row || arqElegibilidade_(row, rows, events, c, cfg, ss))
        falhar_("ARQUIVO_FONTE_ALTERADA");
      const source = arqFonte_(ss, row, events);
      if (arqHash_(source) !== job[5]) falhar_("ARQUIVO_FONTE_ALTERADA");
      return source;
    }, "CAPTURA");
    arqFotosConferir_(p);
    arqCopiar_(hist, p);
    arqLeaseConfere_(lease);
    arqLock_(() => {
      job[7] = "COPIADO";
      job[8] = arqAgora_();
      arqSalvarJob_(ss, c, job);
      SpreadsheetApp.flush();
    }, "MARCAR_COPIA");
  }
  p = arqPacoteLer_(hist, arqRefJob_(job));
  etapas.copiaConferenciaMs = Date.now() - started;
  let stageStart = Date.now();
  arqLock_(() => {
    arqLeaseConfere_(lease);
    if (arqConfig_(c).revisao !== cfg.revisao)
      falhar_("ARQUIVO_CONFIG_ALTERADA");
    const raw = arqRows_(ss.getSheetByName("Chegadas_v2")),
      events = eventosV3_(ss),
      row = raw.find((x) => x[0] === job[0]);
    if (job[7] === "COPIADO") {
      if (
        !row ||
        arqElegibilidade_(row, raw, events, c, cfg, ss) ||
        arqHash_(arqFonte_(ss, row, events)) !== job[5]
      )
        falhar_("ARQUIVO_FONTE_ALTERADA");
      // Um checkpoint ja verificado cobre eventos anteriores ao marcador.
      // Movimentos novos depois dele continuam sendo aplicados pelo patio.
      const marker = events.map((e) => e[6]).lastIndexOf("PATIO_CHECKPOINT"),
        posterior = new Set(events.slice(marker + 1).map((e) => e[0]));
      if (marker < 0 || p.eventos.some((e) => posterior.has(e[0])))
        arqCheckpoint_(ss, c, raw, events);
      job[7] = "REMOVENDO";
      job[8] = arqAgora_();
      arqSalvarJob_(ss, c, job);
      SpreadsheetApp.flush();
    }
    if (job[7] !== "REMOVENDO") falhar_("ARQUIVO_ESTADO_INVALIDO");
    // Reexecutar estes passos é seguro se a interrupção ocorreu entre publicações dos índices.
    arqIndices_(ss, p, job, "REMOVENDO");
    arqProcesso_(ss, job[0], "REMOVENDO");
    SpreadsheetApp.flush();
    arqRemoverPacote_(ss, p);
    SpreadsheetApp.flush();
  }, "LIMPEZA");
  etapas.limpezaProtegidaMs = Date.now() - stageStart;
  stageStart = Date.now();
  arqLeaseConfere_(lease);
  // Fontes ja estao retiradas e a viagem permanece REMOVENDO. O lease duravel
  // impede outro arquivador/restaurador; a portaria pode gravar outras viagens.
  arqObservacoesSalvar_(ss, p);
  arqPublicarConsulta_(hist, p);
  arqPublicarRelatorio_(hist, c, p, job);
  arqPublicarAnalitico_(hist, c, p, job, "UPSERT");
  arqConfirmarAnalitico_(hist, job, "UPSERT");
  SpreadsheetApp.flush();
  etapas.projecoesForaLockMs = Date.now() - stageStart;
  stageStart = Date.now();
  arqLock_(() => {
    arqLeaseConfere_(lease);
    if (arqConfig_(c).revisao !== cfg.revisao)
      falhar_("ARQUIVO_CONFIG_ALTERADA");
    arqIndices_(ss, p, job, "ARQUIVADO");
    arqProcesso_(ss, job[0], "");
    job[7] = "CONCLUIDO";
    job[8] = arqAgora_();
    job[10] = "";
    arqSalvarJob_(ss, c, job);
    SpreadsheetApp.flush();
  }, "CONFIRMACAO");
  etapas.confirmacaoProtegidaMs = Date.now() - stageStart;
  const metric = {
    evento: "ARQUIVAMENTO_H1",
    pais: c.pais.Pais,
    eventos: p.eventos.length,
    fontesRemovidas:
      1 +
      p.eventos.length +
      Object.values(p.fotos).reduce((n, x) => n + x.length, 0),
    duracaoMs: Date.now() - started,
    etapas,
  };
  console.log(JSON.stringify(metric));
  return metric;
}

function arqExecutar_(c, apenasGrupo = false) {
  const cfg = arqConfig_(c);
  if (
    propriedades_().getProperty("ARQUIVO_REVISAO_" + c.pais.Pais) !==
    cfg.revisao
  )
    falhar_("ARQUIVO_SIMULACAO_NAO_REVISADA");
  const ss = planilhaPais_(c);
  arqPreparado_(ss);
  // Homologacao reduz apenas o teto desta execucao, sem alterar a revisao aprovada.
  if (apenasGrupo) cfg.lote = Math.min(cfg.lote, cfg.grupo);
  if (cfg.grupo > 1) {
    if (
      [
        typeof arqExecutarAgrupado_,
        typeof arqFontesVarios_,
        typeof arqSalvarJobs_,
        typeof arqValidarPacote_,
        typeof arqPartesPacote_,
        typeof arqIndiceLinhas_,
        typeof arqConsultaLinha_,
        typeof arqRelatorioLinha_,
      ].some((x) => x !== "function")
    )
      falhar_("ARQUIVO_ATUALIZACAO_INCOMPLETA");
    return arqExecutarAgrupado_(c, cfg, ss);
  }
  const lease = arqLease_(c),
    start = Date.now(),
    out = [];
  try {
    while (out.length < cfg.lote && Date.now() - start < cfg.limiteMs) {
      const job = arqLock_(() => arqJob_(ss, c, cfg), "SELECAO");
      if (!job) break;
      if (job[7] === "RESTAURANDO") falhar_("ARQUIVO_RESTAURACAO_PENDENTE");
      try {
        out.push(arqExecutarUm_(ss, c, cfg, job, lease));
      } catch (e) {
        arqLock_(() => {
          job[10] = String(e.message).slice(0, 200);
          if (job[10] === "ARQUIVO_FONTE_ALTERADA" && job[7] !== "REMOVENDO")
            job[7] = "CONFLITO";
          arqSalvarJob_(ss, c, job);
        });
        throw e;
      }
    }
    const duracaoMs = Date.now() - start,
      motivoParada =
        out.length >= cfg.lote
          ? "LIMITE_LOTE"
          : duracaoMs >= cfg.limiteMs
            ? "ORCAMENTO_TEMPO"
            : "SEM_CANDIDATO";
    const resultado = {
      pais: c.pais.Pais,
      processados: out.length,
      duracaoMs,
      motivoParada,
      resultados: out,
    };
    console.log(JSON.stringify({ evento: "ARQUIVAMENTO_LOTE", ...resultado }));
    return resultado;
  } finally {
    arqLeaseSoltar_(lease);
  }
}
function executarLoteArquivamento() {
  return arqExecutar_(arqContexto_());
}
function executarGrupoArquivamento() {
  return arqExecutar_(arqContexto_(), true);
}
function consultarLotesArquivamento() {
  const c = arqContexto_(),
    ss = planilhaPais_(c);
  arqPreparado_(ss);
  return arqRows_(ss.getSheetByName("Arquivo_Lotes_v1"))
    .slice(-50)
    .map((r) => ({
      viagem: r[0],
      unidade: r[2],
      ano: r[3],
      estado: r[7],
      utc: r[8],
      erro: r[10],
    }));
}
function arqAgendado_(pais) {
  const email = String(Session.getEffectiveUser().getEmail() || "")
    .trim()
    .toLowerCase();
  if (
    !email ||
    propriedades_().getProperty("ARQUIVO_DONO_ROTINA_" + pais) !== email
  )
    falhar_("ACESSO_NEGADO");
  // Propriedades/relogio nao autorizam acesso; a conta e revalidada antes das bases.
  const relogio = { pais: { Pais: pais } },
    preliminar = arqConfig_(relogio);
  if (preliminar.ativo !== true) return { desativado: true };
  if (!arqDentroJanela_(relogio, preliminar))
    return { pais, foraJanela: true, fuso: fusoOperacional_(relogio) };
  const login = validarLoginEmail_(email),
    access = (
      login.acessos || [
        { pais: login.pais, unidades: login.unidades, origens: login.origens },
      ]
    ).find((x) => x.pais.Pais === pais);
  if (!access) falhar_("ACESSO_NEGADO");
  const c = arqAdmin_(Object.assign({}, login, access));
  const cfg = arqConfig_(c);
  if (cfg.ativo !== true) return { desativado: true };
  // O relógio do Google pode atrasar. A janela é conferida no servidor,
  // independentemente do fuso do projeto, dispositivo ou hora de criação.
  if (!arqDentroJanela_(c, cfg))
    return { pais, foraJanela: true, fuso: fusoOperacional_(c) };
  c.arquivoAgendado = true;
  return arqExecutar_(c);
}
function arquivarBrasilAgendado_() {
  return arqAgendado_("BR");
}
function arquivarColombiaAgendado_() {
  return arqAgendado_("CO");
}
function configurarRotinaArquivamento() {
  const c = arqContexto_(),
    cfg = arqConfig_(c),
    ownerKey = "ARQUIVO_DONO_ROTINA_" + c.pais.Pais,
    owner = propriedades_().getProperty(ownerKey);
  if (
    String(Session.getEffectiveUser().getEmail() || "")
      .trim()
      .toLowerCase() !== c.email
  )
    falhar_("ARQUIVO_DONO_ROTINA_INVALIDO");
  if (owner && owner !== c.email) falhar_("ARQUIVO_ROTINA_OUTRO_ADMIN");
  const handler =
    c.pais.Pais === "BR"
      ? "arquivarBrasilAgendado_"
      : "arquivarColombiaAgendado_";
  if (
    cfg.ativo === true &&
    propriedades_().getProperty("ARQUIVO_REVISAO_" + c.pais.Pais) !==
      cfg.revisao
  )
    falhar_("ARQUIVO_SIMULACAO_NAO_REVISADA");
  for (const t of ScriptApp.getProjectTriggers().filter(
    (t) => t.getHandlerFunction() === handler,
  ))
    ScriptApp.deleteTrigger(t);
  if (cfg.ativo === true) {
    propriedades_().setProperty(ownerKey, c.email);
    const timer = ScriptApp.newTrigger(handler).timeBased();
    if (cfg.intervaloMinutos === 60) timer.everyHours(1);
    else timer.everyMinutes(cfg.intervaloMinutos);
    timer.create();
  } else propriedades_().deleteProperty(ownerKey);
  return {
    pais: c.pais.Pais,
    ativo: cfg.ativo === true,
    modo: cfg.modo,
    fuso: fusoOperacional_(c),
    janela:
      cfg.modo === "DIARIO"
        ? { inicio: cfg.horaInicio, fim: cfg.horaFim }
        : null,
  };
}

function arqSalvarJob_(ss, c, job) {
  arqUpsert_(ss.getSheetByName("Arquivo_Lotes_v1"), job[0], job);
  const sh = ss.getSheetByName("Arquivo_Auditoria_v1"),
    key = job[6] + "|" + job[7];
  if (!arqPorChave_(sh, key))
    arqAppend_(sh, key, [
      key,
      job[6],
      job[0],
      job[1],
      job[2],
      job[7],
      arqAgora_(),
      c.email,
      JSON.stringify({ versao: job[5], erro: job[10] }),
    ]);
}
function reavaliarConflitoArquivamento(unidade, id) {
  const c = arqContexto_();
  if (!c.unidades.some((u) => u.Codigo === unidade)) falhar_("ACESSO_NEGADO");
  return arqLock_(() => {
    const ss = planilhaPais_(c),
      j = arqPorChave_(ss.getSheetByName("Arquivo_Lotes_v1"), id);
    if (!j || j[2] !== unidade || j[7] !== "CONFLITO")
      falhar_("ARQUIVO_ESTADO_INVALIDO");
    j[7] = "REAVALIADO";
    j[8] = arqAgora_();
    arqSalvarJob_(ss, c, j);
    return { reavaliado: true };
  });
}
