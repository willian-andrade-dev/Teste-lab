/** Origens opcionais. Leitura externa fora do ScriptLock; somente cópia validada
 * é publicada. Nenhum gatilho é instalado pela preparação. */
function brConfigFonte_(nome) {
  const raw = propriedades_().getProperty(nome);
  if (!raw) return { estado: "DESATIVADA", exigir: false };
  let c;
  try {
    c = JSON.parse(raw);
  } catch {
    falhar_("BR_CONFIGURACAO");
  }
  if (!c || c.ativo !== true) return { estado: "DESATIVADA", exigir: false };
  if (
    typeof c.planilhaId !== "string" ||
    !c.planilhaId ||
    typeof c.aba !== "string" ||
    !Number.isInteger(c.linhaCabecalho) ||
    c.linhaCabecalho < 1 ||
    !c.colunas
  )
    falhar_("BR_CONFIGURACAO");
  if (c.exigir === true && c.homologada !== true)
    falhar_("BR_INTEGRACAO_NAO_HOMOLOGADA");
  return {
    ...c,
    estado: "CONFIGURADA",
    exigir: c.exigir === true,
    maxIdadeHoras:
      Number.isFinite(c.maxIdadeHoras) && c.maxIdadeHoras > 0
        ? c.maxIdadeHoras
        : 24,
  };
}
function brLerFonte_(cfg) {
  const book = SpreadsheetApp.openById(cfg.planilhaId),
    sh = book.getSheetByName(cfg.aba);
  if (!sh) falhar_("BR_FONTE_ABA_AUSENTE");
  const n = sh.getLastRow() - cfg.linhaCabecalho + 1,
    m = sh.getLastColumn();
  if (n < 1 || n > 5001 || n * m > 100000) falhar_("BR_FONTE_LIMITE");
  const range = sh.getRange(cfg.linhaCabecalho, 1, n, m),
    rows = range.getDisplayValues(),
    raw =
      typeof range.getValues === "function"
        ? range.getValues()
        : rows.map((r) => r.slice()),
    header = rows.shift().map((x) => String(x).trim());
  raw.shift();
  const idx = {};
  for (const [k, col] of Object.entries(cfg.colunas)) {
    if (!col) continue;
    if (header.filter((h) => h === col).length !== 1)
      falhar_("BR_FONTE_CABECALHOS");
    idx[k] = header.indexOf(col);
  }
  return { rows, raw, header, idx };
}
function brDataFonte_(value) {
  const date =
    value instanceof Date
      ? value
      : typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)
        ? new Date(value)
        : null;
  if (!date || !Number.isFinite(date.getTime()))
    falhar_("BR_FONTE_DATA_INVALIDA");
  return date.toISOString();
}
/** O modo antigo continua aceitando gabarito; pontuação dispensa perguntas. */
function brAvaliacaoIntegracao_(cfg) {
  const modo = cfg.avaliacao?.modo || (cfg.colunas?.pontuacao ? "PONTUACAO" : "QUESTOES");
  if (modo === "QUESTOES") {
    if (!Array.isArray(cfg.questoes) || !cfg.questoes.length)
      falhar_("BR_CONFIGURACAO");
    return { modo, criterio: cfg.questoes };
  }
  if (modo !== "PONTUACAO" || typeof cfg.colunas?.pontuacao !== "string" || !cfg.colunas.pontuacao)
    falhar_("BR_CONFIGURACAO");
  const minimo = cfg.avaliacao?.minimoPercentual ?? 100,
    total = cfg.avaliacao?.total ?? null;
  if (!Number.isFinite(minimo) || minimo <= 0 || minimo > 100 ||
      (total !== null && (!Number.isFinite(total) || total <= 0)))
    falhar_("BR_CONFIGURACAO");
  return { modo, minimo, total, criterio: { modo, coluna: cfg.colunas.pontuacao, minimo, total } };
}
function brAvaliarPontuacao_(texto, raw, criterio) {
  const valor = String(texto ?? "").trim();
  if (!valor && (raw === "" || raw === null || raw === undefined))
    return { estado: "PENDENTE", pontuacao: null };
  const numero = "(\\d+(?:[.,]\\d+)?)",
    fracao = valor.match(new RegExp("^" + numero + "\\s*/\\s*" + numero + "$"));
  let obtidos, total;
  if (fracao) {
    obtidos = Number(fracao[1].replace(",", "."));
    total = Number(fracao[2].replace(",", "."));
    if (criterio.total !== null && total !== criterio.total)
      falhar_("BR_PONTUACAO_TOTAL_DIVERGENTE");
  } else {
    if (criterio.total === null) falhar_("BR_PONTUACAO_TOTAL_OBRIGATORIO");
    total = criterio.total;
    if (typeof raw === "number") obtidos = raw;
    else if (new RegExp("^" + numero + "$", "u").test(valor))
      obtidos = Number(valor.replace(",", "."));
    else falhar_("BR_PONTUACAO_INVALIDA");
  }
  if (!Number.isFinite(obtidos) || !Number.isFinite(total) || total <= 0 || obtidos < 0 || obtidos > total)
    falhar_("BR_PONTUACAO_INVALIDA");
  const percentual = obtidos / total * 100;
  return {
    estado: (criterio.minimo === 100 ? obtidos === total : percentual >= criterio.minimo)
      ? "APROVADO" : "REPROVADO",
    pontuacao: { obtidos, total, percentual },
  };
}
function brSituacaoIntegracao_(ss, doc) {
  const cfg = brConfigFonte_("INTEGRACAO_BR");
  if (cfg.estado === "DESATIVADA")
    return { estado: "DESATIVADA", exigir: false };
  const sync = brBuscar_(ss, "Sincronizacoes_BR_v1", "INTEGRACAO_BR").at(-1),
    rows = brBuscar_(ss, "Integracoes_BR_v1", doc);
  const latest = rows.sort((a, b) => a[3].localeCompare(b[3])).at(-1);
  const data = latest ? JSON.parse(latest[7]) : null;
  const criterioHash = hashV3_(brAvaliacaoIntegracao_(cfg).criterio);
  const indisponivel =
    !sync ||
    sync[6] !== "SUCESSO" ||
    Date.now() - Date.parse(sync[3]) > cfg.maxIdadeHoras * 3600000 ||
    (!!data && data.criterioHash !== criterioHash);
  return {
    estado: indisponivel
      ? "ORIGEM_INDISPONIVEL"
      : data?.estado || "NAO_ENCONTRADO",
    exigir: cfg.exigir,
    origemUTC: data?.origemUTC || "",
    sincronizadoUTC: sync?.[3] || "",
    ultimaSituacao: data?.estado || "",
    pontuacao: data?.pontuacao || null,
  };
}
function brPublicarSync_(ss, c, nome, acao, dados, key) {
  brRegistro_(
    ss,
    "Sincronizacoes_BR_v1",
    key,
    nome,
    "",
    new Date().toISOString(),
    c.email,
    c.usuario.Nome || c.email,
    acao,
    dados,
  );
}
function sincronizarIntegracaoBrasil() {
  const c = brContexto_(null, true).contexto,
    cfg = brConfigFonte_("INTEGRACAO_BR");
  if (cfg.estado === "DESATIVADA")
    return { estado: "DESATIVADA", alterados: 0 };
  const ss = planilhaPais_(c),
    run = Utilities.getUuid();
  let source, validos;
  try {
    source = brLerFonte_(cfg);
    if (
      !source.idx.hasOwnProperty("documento") ||
      !source.idx.hasOwnProperty("data")
    )
      falhar_("BR_CONFIGURACAO");
    const avaliacao = brAvaliacaoIntegracao_(cfg),
      criterioHash = hashV3_(avaliacao.criterio);
    const qs = avaliacao.modo === "PONTUACAO" ? [] : cfg.questoes.map((q) => {
      const i = source.header.indexOf(q.coluna);
      if (
        i < 0 ||
        source.header.filter((h) => h === q.coluna).length !== 1 ||
        typeof q.correta !== "string" ||
        !q.correta
      )
        falhar_("BR_CONFIGURACAO");
      return { ...q, i };
    });
    validos = source.rows
      .map((row, i) => ({ row, i }))
      .filter((x) => x.row.some(Boolean))
      .map(({ row, i }) => {
        const get = (k) =>
            source.idx[k] === undefined
              ? ""
              : String(row[source.idx[k]] || "").trim(),
          doc = documentoChegada_(get("documento"), "BR"),
          utc = brDataFonte_(source.raw[i][source.idx.data]);
        const respostas = qs.map((q) => String(row[q.i] || "").trim());
        const resultado = avaliacao.modo === "PONTUACAO"
          ? brAvaliarPontuacao_(get("pontuacao"), source.raw[i][source.idx.pontuacao], avaliacao)
          : { estado: respostas.some((x) => !x)
          ? "PENDENTE"
          : qs.every((q, j) => respostas[j] === q.correta)
            ? "APROVADO"
            : "REPROVADO" };
        return {
          documento: doc,
          nome: get("nome"),
          empresa: get("empresa"),
          telefone: get("telefone"),
          ...resultado,
          origemUTC: utc,
          id: get("identificador"),
          criterioHash,
        };
      });
  } catch (e) {
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      brPublicarSync_(
        ss,
        c,
        "INTEGRACAO_BR",
        "FALHA",
        { codigo: String(e.message) },
        run,
      );
    } finally {
      lock.releaseLock();
    }
    throw e;
  }
  const snapshot = hashV3_(validos);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (JSON.stringify(cfg) !== JSON.stringify(brConfigFonte_("INTEGRACAO_BR")))
      falhar_("BR_CONFIGURACAO_ALTERADA");
    const ordenados = validos
      .slice()
      .sort((a, b) => a.origemUTC.localeCompare(b.origemUTC));
    const ultimo = brBuscar_(ss, "Sincronizacoes_BR_v1", "INTEGRACAO_BR").at(
        -1,
      ),
      anterior = ultimo ? JSON.parse(ultimo[7]) : {};
    const inicio =
      anterior.snapshot === snapshot && Number.isInteger(anterior.proximoIndice)
        ? anterior.proximoIndice
        : 0;
    const limite = Number.isInteger(cfg.limitePorExecucao)
      ? Math.min(200, Math.max(1, cfg.limitePorExecucao))
      : 100;
    const fim = Math.min(ordenados.length, inicio + limite);
    let alterados = 0;
    const motoristas = [];
    for (const d of ordenados.slice(inicio, fim)) {
      const id = "int-" + hashV3_(d).replace(/[^A-Za-z0-9]/g, "");
      const novo = brRegistro_(
        ss,
        "Integracoes_BR_v1",
        id,
        d.documento,
        "",
        d.origemUTC,
        c.email,
        c.usuario.Nome || c.email,
        "RESPOSTA",
        d,
      );
      {
        if (novo) alterados++;
        const prev = brBuscar_(ss, "Pessoas_BR_v1", d.documento).at(-1),
          old = prev ? JSON.parse(prev[7]) : {};
        if (!prev || prev[3] < d.origemUTC)
          brPessoaAtual_(
            ss,
            d.documento,
            d.nome || old.nome || "",
            d.empresa || old.empresa || "",
            d.telefone || old.telefone || "",
            old.categoria || "MOTORISTA",
            d.origemUTC,
            id,
            "",
            c.email,
            c.usuario.Nome || c.email,
          );
        if (d.nome) {
          const row = Array(35).fill("");
          Object.assign(row, {
            0: id,
            3: "BR",
            6: d.origemUTC,
            13: d.documento,
            14: d.nome,
            15: d.telefone || old.telefone || "",
            16: d.empresa || old.empresa || "",
          });
          motoristas.push(row);
        }
      }
    }
    brMotoristasAtualizarLote_(ss, motoristas);
    brPublicarSync_(
      ss,
      c,
      "INTEGRACAO_BR",
      "SUCESSO",
      {
        lidas: validos.length,
        alterados,
        snapshot,
        proximoIndice: fim,
        concluida: fim === ordenados.length,
      },
      run,
    );
    SpreadsheetApp.flush();
    const r = {
      estado: "SUCESSO",
      lidas: validos.length,
      alterados,
      processadas: fim - inicio,
      proximoIndice: fim,
      concluida: fim === ordenados.length,
    };
    console.log(JSON.stringify(r));
    return r;
  } catch (e) {
    try {
      brPublicarSync_(
        ss,
        c,
        "INTEGRACAO_BR",
        "FALHA",
        { codigo: String(e.message) },
        run + "-falha",
      );
    } catch {}
    throw e;
  } finally {
    lock.releaseLock();
  }
}
function sincronizarTransportadorasBrasil() {
  const c = brContexto_(null, true).contexto,
    cfg = brConfigFonte_("TRANSPORTADORAS_BR");
  if (cfg.estado === "DESATIVADA") return { estado: "DESATIVADA" };
  const ss = planilhaPais_(c),
    run = Utilities.getUuid();
  let list;
  try {
    const s = brLerFonte_(cfg);
    if (
      s.idx.nome === undefined ||
      s.idx.status === undefined ||
      !Array.isArray(cfg.ativos) ||
      !cfg.ativos.length
    )
      falhar_("BR_CONFIGURACAO");
    const items = new Map();
    for (const row of s.rows.filter((r) => r.some(Boolean))) {
      const nome = textoChegada_(row[s.idx.nome], "empresa", 160, true),
        id = s.idx.id === undefined ? nome : String(row[s.idx.id] || "").trim();
      if (!id) falhar_("BR_FONTE_ID_INVALIDO");
      const active = cfg.ativos.includes(String(row[s.idx.status]).trim()),
        item = { id, nome, status: active ? "ATIVO" : "INATIVO" };
      if (
        items.has(id) &&
        JSON.stringify(items.get(id)) !== JSON.stringify(item)
      )
        falhar_("BR_FONTE_DUPLICADA");
      items.set(id, item);
    }
    list = [...items.values()];
    if (!list.length) falhar_("BR_FONTE_VAZIA");
    if (
      new Set(list.filter((x) => x.status === "ATIVO").map((x) => x.nome))
        .size !== list.filter((x) => x.status === "ATIVO").length
    )
      falhar_("BR_FONTE_DUPLICADA");
  } catch (e) {
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      brPublicarSync_(
        ss,
        c,
        "TRANSPORTADORAS_BR",
        "FALHA",
        { codigo: String(e.message) },
        run,
      );
    } finally {
      lock.releaseLock();
    }
    throw e;
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (
      JSON.stringify(cfg) !==
      JSON.stringify(brConfigFonte_("TRANSPORTADORAS_BR"))
    )
      falhar_("BR_CONFIGURACAO_ALTERADA");
    const now = new Date().toISOString(),
      old = brLinhas_(ss, "Transportadoras_BR_v1"),
      map = new Map(old.map((r) => [r[0], r]));
    for (const d of list) map.set(d.id, [d.id, d.nome, d.status, "", now]);
    const all = [...map.values()];
    const sh = ss.getSheetByName("Transportadoras_BR_v1");
    if (!sh) falhar_("BR_PREPARACAO_NECESSARIA");
    if (all.length)
      sh.getRange(2, 1, all.length, 5)
        .setNumberFormat("@")
        .setValues(all.map((r) => r.map(celulaTexto_)));
    brPublicarSync_(
      ss,
      c,
      "TRANSPORTADORAS_BR",
      "SUCESSO",
      { recebidas: list.length, mantidas: all.length },
      run,
    );
    SpreadsheetApp.flush();
    return { estado: "SUCESSO", recebidas: list.length };
  } finally {
    lock.releaseLock();
  }
}
function brTransportadoras_(ss, c) {
  if (
    c.pais.Pais !== "BR" ||
    brConfigFonte_("TRANSPORTADORAS_BR").estado === "DESATIVADA"
  )
    return catalogo_(ss, "Transportadoras_v2");
  const local = brLinhas_(ss, "Transportadoras_BR_v1");
  if (!local.length) return catalogo_(ss, "Transportadoras_v2");
  return local.filter((r) => r[2] === "ATIVO").map((r) => ({ nome: r[1] }));
}
function consultarIntegracoesBrasil() {
  const c = brContexto_(null, true).contexto,
    ss = planilhaPais_(c),
    r = {};
  for (const n of ["INTEGRACAO_BR", "TRANSPORTADORAS_BR", "QUALIDADE_BR"]) {
    const cfg = brConfigFonte_(n),
      last = brBuscar_(ss, "Sincronizacoes_BR_v1", n).at(-1);
    r[n] = {
      configuracao: cfg.estado,
      exigir: cfg.exigir,
      ultimaExecucaoUTC: last?.[3] || "",
      resultado: last?.[6] || "NAO_EXECUTADO",
      detalhes: last ? JSON.parse(last[7]) : null,
    };
  }
  console.log(JSON.stringify(r));
  return r;
}
function exportarChecklistsQualidadeBrasil() {
  const c = brContexto_(null, true).contexto,
    cfg = brConfigFonte_("QUALIDADE_BR");
  if (cfg.estado === "DESATIVADA") return { estado: "DESATIVADA" };
  const ss = planilhaPais_(c),
    rows = brLinhas_(ss, "Checklists_BR_v1"),
    dest = SpreadsheetApp.openById(cfg.planilhaId);
  if (
    cfg.planilhaId === c.pais.PlanilhaID ||
    cfg.planilhaId === propriedades_().getProperty("PLANILHA_CONTROLE_ID")
  )
    falhar_("BR_DESTINO_INVALIDO");
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = dest.getSheetByName(cfg.aba) || dest.insertSheet(cfg.aba);
    if (sh.getLastRow()) conferirCabecalho_(sh, BR_REG_HEADERS_);
    else sh.getRange(1, 1, 1, 9).setValues([BR_REG_HEADERS_]);
    const known = new Set(
        sh.getLastRow() > 1
          ? sh
              .getRange(2, 1, sh.getLastRow() - 1, 1)
              .getDisplayValues()
              .flat()
          : [],
      ),
      missing = rows.filter((r) => !known.has(r[0]));
    if (missing.length)
      sh.getRange(sh.getLastRow() + 1, 1, missing.length, 9)
        .setNumberFormat("@")
        .setValues(missing.map((r) => r.map(celulaTexto_)));
    SpreadsheetApp.flush();
    return { estado: "SUCESSO", exportados: missing.length };
  } finally {
    lock.releaseLock();
  }
}
/** Agendamento explícito, proprietário fixo e nenhuma mudança na sessão web. */
let BR_SYNC_CONTEXTO_ = null;
function configurarSincronizacoesBrasil() {
  const c = brContexto_(null, true).contexto,
    props = propriedades_(),
    ativo = props.getProperty("SINCRONIZACAO_BR_ATIVA") === "true",
    owner = props.getProperty("SINCRONIZACAO_BR_AUTOR");
  if (owner && owner !== c.email) falhar_("ACESSO_NEGADO");
  if (
    ativo &&
    !["INTEGRACAO_BR", "TRANSPORTADORAS_BR", "QUALIDADE_BR"].some(
      (n) => brConfigFonte_(n).estado === "CONFIGURADA",
    )
  )
    falhar_("BR_CONFIGURACAO");
  const handler = "sincronizarBrasilAgendado_";
  for (const t of ScriptApp.getProjectTriggers().filter(
    (x) => x.getHandlerFunction() === handler,
  ))
    ScriptApp.deleteTrigger(t);
  if (ativo) {
    props.setProperty("SINCRONIZACAO_BR_AUTOR", c.email);
    ScriptApp.newTrigger(handler).timeBased().everyMinutes(15).create();
  } else props.deleteProperty("SINCRONIZACAO_BR_AUTOR");
  return { ativo, intervaloMinutos: 15 };
}
function sincronizarBrasilAgendado_() {
  const props = propriedades_();
  if (props.getProperty("SINCRONIZACAO_BR_ATIVA") !== "true")
    return { ativo: false };
  const email = props.getProperty("SINCRONIZACAO_BR_AUTOR");
  if (!email) falhar_("ACESSO_NEGADO");
  const efetivo =
    typeof Session.getEffectiveUser === "function"
      ? Session.getEffectiveUser().getEmail()
      : "";
  if (!efetivo || efetivo.toLowerCase() !== email) falhar_("ACESSO_NEGADO");
  const c = validarLoginEmail_(email),
    access = (
      c.acessos || [{ pais: c.pais, unidades: c.unidades, origens: c.origens }]
    ).find((x) => x.pais.Pais === "BR");
  if (!access || c.usuario.Perfil !== "ADMINISTRADOR") falhar_("ACESSO_NEGADO");
  BR_SYNC_CONTEXTO_ = Object.assign({}, c, access);
  try {
    const resultados = {};
    for (const [nome, fn] of [
      ["INTEGRACAO_BR", sincronizarIntegracaoBrasil],
      ["TRANSPORTADORAS_BR", sincronizarTransportadorasBrasil],
      ["QUALIDADE_BR", exportarChecklistsQualidadeBrasil],
    ])
      try {
        resultados[nome] = fn();
      } catch (e) {
        resultados[nome] = { estado: "FALHA", codigo: String(e.message) };
      }
    console.log(JSON.stringify({ evento: "SINCRONIZACAO_BR", resultados }));
    return resultados;
  } finally {
    BR_SYNC_CONTEXTO_ = null;
  }
}

/** Cadastro atual lido uma vez por lote; não baixa a tabela a cada resposta. */
function brMotoristasAtualizarLote_(ss, incoming) {
  if (!incoming.length) return;
  validarCadastroMotoristas_(ss);
  const sh = ss.getSheetByName("Motoristas_v3");
  const rows =
    sh.getLastRow() > 1
      ? sh.getRange(2, 1, sh.getLastRow() - 1, 7).getDisplayValues()
      : [];
  const map = new Map(
      rows.map((r, i) => [
        r[0] +
          "|" +
          String(r[1])
            .replace(/[.\s-]/g, "")
            .toUpperCase(),
        { row: r, n: i + 2 },
      ]),
    ),
    writes = new Map();
  let next = sh.getLastRow() + 1;
  for (const r of incoming) {
    const key = "BR|" + r[13],
      old = map.get(key);
    if (old && old.row[5] >= r[6]) continue;
    const row = ["BR", r[13], r[14], r[16], r[15], r[6], r[0]],
      n = old?.n || next++;
    map.set(key, { row, n });
    writes.set(n, row);
  }
  for (const [n, row] of writes)
    sh.getRange(n, 1, 1, 7)
      .setNumberFormat("@")
      .setValues([row.map(celulaTexto_)]);
}

