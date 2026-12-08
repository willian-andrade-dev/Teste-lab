/** Um escritor por pais; grupos compartilham faixas e conservam pontos de
 * retomada por viagem entre copia, remocao e publicacao. */
function arqPrazoGrupo_(inicio, cfg) {
  return Date.now() - inicio >= cfg.limiteMs;
}
function arqParticoesGrupo_(jobs) {
  const map = new Map();
  for (const j of jobs) {
    if (!map.has(j[3])) map.set(j[3], []);
    map.get(j[3]).push(j);
  }
  return map;
}
function arqSelecionarGrupo_(ss, c, cfg, limite) {
  const todos = arqRows_(ss.getSheetByName("Arquivo_Lotes_v1")),
    pending = todos.filter(
      (j) =>
        !["CONCLUIDO", "RESTAURADO", "REAVALIADO", "CONFLITO"].includes(j[7]),
    );
  if (pending.some((j) => j[7] === "RESTAURANDO"))
    falhar_("ARQUIVO_RESTAURACAO_PENDENTE");
  if (pending.length) {
    const jobs = pending.slice(0, limite);
    for (const j of jobs)
      if (j[1] !== c.pais.Pais || !c.unidades.some((u) => u.Codigo === j[2]))
        falhar_("ACESSO_NEGADO");
    return { jobs, fontes: new Map() };
  }
  const plan = arqPlano_(ss, c, cfg),
    chosen = plan.eligible.slice(0, limite);
  if (!chosen.length) return { jobs: [], fontes: new Map(), diagnostico: {totalAtivas: plan.rows.length, impedidos: plan.reasons} };
  const ordem = arqSequenciar_(ss, c, plan.events),
    fontes = arqFontesVarios_(
      ss,
      chosen.map((x) => x.row),
      plan.events,
      ordem,
    ),
    jobs = chosen.map(({ row, year }) => [
      row[0],
      c.pais.Pais,
      row[4],
      year,
      cfg.historicos[year],
      arqHash_(fontes.get(row[0])),
      Utilities.getUuid(),
      "PREPARADO",
      arqAgora_(),
      c.email,
      "",
    ]);
  arqSalvarJobs_(ss, c, jobs);
  SpreadsheetApp.flush();
  return { jobs, fontes };
}
function arqCapturarGrupo_(ss, c, cfg, jobs) {
  const raw = rowsChegadas_(ss).rows,
    events = eventosV3_(ss),
    rows = jobs.map((j) =>
      arqComJob_(j, () => {
        const row = raw.find((r) => r[0] === j[0]);
        if (!row || arqElegibilidade_(row, raw, events, c, cfg, ss))
          falhar_("ARQUIVO_FONTE_ALTERADA");
        return row;
      }),
    ),
    fontes = arqFontesVarios_(ss, rows, events);
  for (const j of jobs)
    arqComJob_(j, () => {
      if (arqHash_(fontes.get(j[0])) !== j[5])
        falhar_("ARQUIVO_FONTE_ALTERADA");
    });
  return fontes;
}
function arqLimparGrupo_(ss, c, cfg, items, lease) {
  arqLeaseConfere_(lease);
  if (arqConfig_(c).revisao !== cfg.revisao) falhar_("ARQUIVO_CONFIG_ALTERADA");
  const raw = arqRows_(ss.getSheetByName("Chegadas_v2")),
    events = eventosV3_(ss),
    copied = items.filter((x) => x.job[7] === "COPIADO");
  raw.arqJobs = new Map(
    arqRows_(ss.getSheetByName("Arquivo_Lotes_v1")).map((j) => [j[0], j]),
  );
  if (copied.length) {
    const rows = copied.map(({ job }) =>
        arqComJob_(job, () => {
          const row = raw.find((r) => r[0] === job[0]);
          if (!row || arqElegibilidade_(row, raw, events, c, cfg, ss))
            falhar_("ARQUIVO_FONTE_ALTERADA");
          return row;
        }),
      ),
      fontes = arqFontesVarios_(ss, rows, events);
    for (const { job } of copied)
      arqComJob_(job, () => {
        if (arqHash_(fontes.get(job[0])) !== job[5])
          falhar_("ARQUIVO_FONTE_ALTERADA");
      });
    const marker = events.map((e) => e[6]).lastIndexOf("PATIO_CHECKPOINT"),
      posterior = new Set(events.slice(marker + 1).map((e) => e[0]));
    if (
      marker < 0 ||
      copied.some((x) => x.p.eventos.some((e) => posterior.has(e[0])))
    )
      arqCheckpoint_(ss, c, raw, events);
    for (const { job } of copied) {
      job[7] = "REMOVENDO";
      job[8] = arqAgora_();
    }
    arqSalvarJobs_(
      ss,
      c,
      copied.map((x) => x.job),
    );
  }
  if (items.some((x) => x.job[7] !== "REMOVENDO"))
    falhar_("ARQUIVO_ESTADO_INVALIDO");
  arqIndicesVarios_(ss, items, "REMOVENDO");
  arqProcessosVarios_(
    ss,
    items.map((x) => x.job),
    "REMOVENDO",
  );
  SpreadsheetApp.flush();
  arqRemoverPacotes_(ss, items);
  SpreadsheetApp.flush();
}
function arqConfirmarGrupo_(ss, c, cfg, items, lease) {
  arqLeaseConfere_(lease);
  if (arqConfig_(c).revisao !== cfg.revisao) falhar_("ARQUIVO_CONFIG_ALTERADA");
  arqIndicesVarios_(ss, items, "ARQUIVADO");
  arqProcessosVarios_(
    ss,
    items.map((x) => x.job),
    "",
  );
  for (const { job } of items) {
    job[7] = "CONCLUIDO";
    job[8] = arqAgora_();
    job[10] = "";
  }
  arqSalvarJobs_(
    ss,
    c,
    items.map((x) => x.job),
  );
  SpreadsheetApp.flush();
}
function arqProcessarGrupo_(ss, c, cfg, selection, lease, inicio) {
  const start = Date.now(),
    etapas = {},
    jobs = selection.jobs,
    prepared = jobs.filter((j) => j[7] === "PREPARADO"),
    hist = new Map(),
    fontes = selection.fontes;
  for (const j of jobs)
    if (j[4] !== cfg.historicos[j[3]]) falhar_("ARQUIVO_PARTICAO_INVALIDA");
  const result = (etapa, concluidas = 0) => ({
    selecionadas: jobs.length,
    concluidas,
    pendentes: jobs.length - concluidas,
    etapa,
    viagens: jobs.map((j) => j[0]),
    duracaoMs: Date.now() - start,
    etapas,
  });
  if (prepared.length) {
    const missing = prepared.filter((j) => !fontes.has(j[0]));
    if (missing.length) {
      const captured = arqLock_(
        () => arqCapturarGrupo_(ss, c, cfg, missing),
        "CAPTURA_GRUPO",
      );
      for (const [k, p] of captured) fontes.set(k, p);
    }
    for (const j of prepared) {
      if (arqPrazoGrupo_(inicio, cfg)) return result("PREPARADO");
      arqComJob_(j, () => arqFotosConferir_(fontes.get(j[0])));
    }
    for (const [year, list] of arqParticoesGrupo_(prepared)) {
      if (arqPrazoGrupo_(inicio, cfg)) return result("PREPARADO");
      arqLeaseConfere_(lease);
      const book = arqHistorico_(c, cfg, year);
      hist.set(year, book);
      arqCopiarVarios_(
        book,
        list.map((job) => ({ job, p: fontes.get(job[0]) })),
      );
      arqLock_(() => {
        arqLeaseConfere_(lease);
        for (const j of list) {
          j[7] = "COPIADO";
          j[8] = arqAgora_();
        }
        arqSalvarJobs_(ss, c, list);
        SpreadsheetApp.flush();
      }, "MARCAR_COPIA_GRUPO");
    }
  }
  const items = [];
  for (const [year, list] of arqParticoesGrupo_(jobs)) {
    arqLeaseConfere_(lease);
    const book = hist.get(year) || arqHistorico_(c, cfg, year);
    hist.set(year, book);
    for (const j of list)
      if (j[4] !== cfg.historicos[year]) falhar_("ARQUIVO_PARTICAO_INVALIDA");
    const packages = arqPacotesLerVarios_(book, list);
    for (const job of list) {
      const p = packages.get(job[0]);
      if (job[7] === "COPIADO" && !prepared.includes(job))
        arqComJob_(job, () => arqFotosConferir_(p));
      items.push({ job, p });
    }
  }
  etapas.copiaConferenciaMs = Date.now() - start;
  if (arqPrazoGrupo_(inicio, cfg))
    return result(
      jobs.some((j) => j[7] === "REMOVENDO") ? "REMOVENDO" : "COPIADO",
    );
  let stage = Date.now();
  arqLock_(() => arqLimparGrupo_(ss, c, cfg, items, lease), "LIMPEZA_GRUPO");
  etapas.limpezaProtegidaMs = Date.now() - stage;
  if (arqPrazoGrupo_(inicio, cfg)) return result("REMOVENDO");
  stage = Date.now();
  arqLeaseConfere_(lease);
  arqObservacoesVarios_(ss, items);
  for (const [year] of arqParticoesGrupo_(jobs)) {
    arqLeaseConfere_(lease);
    arqPublicarVarios_(
      hist.get(year),
      c,
      items.filter((x) => x.job[3] === year),
    );
  }
  SpreadsheetApp.flush();
  etapas.projecoesForaLockMs = Date.now() - stage;
  stage = Date.now();
  arqLock_(
    () => arqConfirmarGrupo_(ss, c, cfg, items, lease),
    "CONFIRMACAO_GRUPO",
  );
  etapas.confirmacaoProtegidaMs = Date.now() - stage;
  return result("CONCLUIDO", jobs.length);
}
function arqExecutarAgrupado_(c, cfg, ss) {
  const lease = arqLease_(c),
    inicio = Date.now(),
    grupos = [];
  let processados = 0,
    motivo = "SEM_CANDIDATO",
    ultimoMs = 0,
    diagnostico = null;
  try {
    while (processados < cfg.lote) {
      const restante = cfg.limiteMs - (Date.now() - inicio);
      if (restante <= 0) {
        motivo = "ORCAMENTO_TEMPO";
        break;
      }
      if (ultimoMs && restante < Math.max(5000, ultimoMs / 2)) {
        motivo = "RESERVA_TEMPO";
        break;
      }
      if (c.arquivoAgendado && !arqDentroJanela_(c, cfg)) {
        motivo = "FIM_JANELA";
        break;
      }
      const selection = arqLock_(
        () =>
          arqSelecionarGrupo_(
            ss,
            c,
            cfg,
            Math.min(cfg.grupo, cfg.lote - processados),
          ),
        "SELECAO_GRUPO",
      );
      if (!selection.jobs.length) {
        motivo = "SEM_CANDIDATO";
        diagnostico = selection.diagnostico;
        break;
      }
      try {
        const grupo = arqProcessarGrupo_(ss, c, cfg, selection, lease, inicio);
        grupos.push(grupo);
        processados += grupo.concluidas;
        ultimoMs = grupo.duracaoMs;
        console.log(
          JSON.stringify({
            evento: "ARQUIVAMENTO_GRUPO",
            pais: c.pais.Pais,
            ...grupo,
          }),
        );
        if (grupo.pendentes) {
          motivo = "ORCAMENTO_TEMPO";
          break;
        }
      } catch (e) {
        arqLock_(() => {
          arqLeaseConfere_(lease);
          const affected = selection.jobs.filter(
            (j) => !e.arqViagem || j[0] === e.arqViagem,
          );
          for (const j of affected) {
            j[10] = String(e.message).slice(0, 200);
            if (j[10] === "ARQUIVO_FONTE_ALTERADA" && j[7] !== "REMOVENDO")
              j[7] = "CONFLITO";
          }
          arqSalvarJobs_(ss, c, affected);
          SpreadsheetApp.flush();
        }, "ERRO_GRUPO");
        throw e;
      }
    }
    if (processados >= cfg.lote) motivo = "LIMITE_LOTE";
    const duracaoMs = Date.now() - inicio,
      r = {
        pais: c.pais.Pais,
        processados,
        duracaoMs,
        motivoParada: motivo,
        pendentes: grupos.reduce((n, g) => n + g.pendentes, 0),
        grupo: cfg.grupo,
        minimoGrupo: 1,
        diagnostico,
        grupos,
        viagensPorMinuto:
          duracaoMs > 0
            ? Number(((processados * 60000) / duracaoMs).toFixed(2))
            : null,
      };
    console.log(JSON.stringify({ evento: "ARQUIVAMENTO_LOTE", ...r }));
    return r;
  } finally {
    arqLeaseSoltar_(lease);
  }
}
