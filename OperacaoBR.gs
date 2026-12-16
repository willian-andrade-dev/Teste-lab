/** BR-3: fontes aditivas. Cadastros/restrições permanecem ativos; o snapshot
 * imutável da visita acompanha o pacote H1. País e autor vêm da sessão. */
const BR_REG_HEADERS_ = [
  "ID",
  "Chave",
  "Unidade",
  "InstanteUTC",
  "Autor",
  "NomeAutor",
  "Acao",
  "Dados",
  "Hash",
];
const BR_SCHEMAS_ = {
  Visitas_BR_v1: ["Viagem", "Unidade", "Solicitacao", "InstanteUTC", "Dados"],
  Pessoas_BR_v1: BR_REG_HEADERS_,
  Pessoas_Historico_BR_v1: BR_REG_HEADERS_,
  Restricoes_BR_v1: BR_REG_HEADERS_,
  Placas_BR_v1: BR_REG_HEADERS_,
  Integracoes_BR_v1: BR_REG_HEADERS_,
  Checklists_BR_v1: BR_REG_HEADERS_,
  Tempos_BR_v1: BR_REG_HEADERS_,
  Sincronizacoes_BR_v1: BR_REG_HEADERS_,
  Transportadoras_BR_v1: [
    "ID",
    "Nome",
    "Status",
    "OrigemUTC",
    "SincronizadoUTC",
  ],
};
function brLinhas_(ss, n) {
  const sh = ss.getSheetByName(n);
  if (!sh) return [];
  conferirCabecalho_(sh, BR_SCHEMAS_[n]);
  return sh.getLastRow() > 1
    ? sh
        .getRange(2, 1, sh.getLastRow() - 1, BR_SCHEMAS_[n].length)
        .getDisplayValues()
    : [];
}
function brBuscar_(ss, n, key, col = 2) {
  const sh = ss.getSheetByName(n);
  if (!sh || sh.getLastRow() < 2) return [];
  conferirCabecalho_(sh, BR_SCHEMAS_[n]);
  const range = sh.getRange(2, col, sh.getLastRow() - 1, 1);
  if (typeof range.createTextFinder === "function")
    return range
      .createTextFinder(key)
      .matchEntireCell(true)
      .matchCase(true)
      .findAll()
      .map(
        (x) =>
          sh
            .getRange(x.getRow(), 1, 1, BR_SCHEMAS_[n].length)
            .getDisplayValues()[0],
      );
  return brLinhas_(ss, n).filter((r) => r[col - 1] === key);
}
function brAppend_(ss, n, row) {
  const sh = ss.getSheetByName(n);
  if (!sh) falhar_("BR_PREPARACAO_NECESSARIA");
  conferirCabecalho_(sh, BR_SCHEMAS_[n]);
  sh.getRange(sh.getLastRow() + 1, 1, 1, row.length)
    .setNumberFormat("@")
    .setValues([row.map(celulaTexto_)]);
}
function brContexto_(codigo, admin = false) {
  const r = codigo
    ? contextoUnidade_(codigo)
    : {
        contexto:
          typeof BR_SYNC_CONTEXTO_ !== "undefined" && BR_SYNC_CONTEXTO_
            ? BR_SYNC_CONTEXTO_
            : contexto_(),
      };
  if (
    r.contexto.pais.Pais !== "BR" ||
    (admin && r.contexto.usuario.Perfil !== "ADMINISTRADOR")
  )
    falhar_("ACESSO_NEGADO");
  return r;
}
function brConfig_() {
  let x = {};
  try {
    x = JSON.parse(propriedades_().getProperty("OPERACAO_BR") || "{}");
  } catch {
    falhar_("BR_CONFIGURACAO");
  }
  if (!x || Array.isArray(x) || typeof x !== "object")
    falhar_("BR_CONFIGURACAO");
  const servicos = x.servicos || [];
  if (
    !Array.isArray(servicos) ||
    servicos.some(
      (v) =>
        !v ||
        typeof v.codigo !== "string" ||
        !v.codigo ||
        v.codigo === "OUTRO" ||
        typeof v.nome !== "string",
    ) ||
    new Set(servicos.map((v) => v.codigo)).size !== servicos.length
  )
    falhar_("BR_CONFIGURACAO");
  return { ...x, servicos };
}
function prepararMelhoriasBrasil() {
  const c = brContexto_(null, true).contexto,
    ss = planilhaPais_(c),
    lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    for (const [n, h] of Object.entries(BR_SCHEMAS_)) {
      const sh = ss.getSheetByName(n);
      if (sh?.getLastRow()) conferirCabecalho_(sh, h);
    }
    for (const [n, h] of Object.entries(BR_SCHEMAS_)) {
      const sh = ss.getSheetByName(n) || ss.insertSheet(n);
      if (!sh.getLastRow()) {
        sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight("bold");
        sh.setFrozenRows(1);
      }
    }
    brReconstruirChecklists_(ss, c);
    const controle = ss.getSheetByName("Controle_BR");
    if (controle) {
      controle.hideColumns(25);
      controle.hideColumns(33);
    }
    SpreadsheetApp.flush();
    const r = {
      pais: "BR",
      preparado: true,
      integracao: brConfigFonte_("INTEGRACAO_BR").estado,
      transportadoras: brConfigFonte_("TRANSPORTADORAS_BR").estado,
      automacao: false,
    };
    console.log(JSON.stringify(r));
    return r;
  } finally {
    lock.releaseLock();
  }
}
function brConfiguracaoPublica_(ss, c, u) {
  if (c.pais.Pais !== "BR") return null;
  const cfg = brConfig_();
  return {
    versao: "BR-3",
    fluxosAuditados: typeof brPodeCorrigir_ === "function",
    podeCorrigir: typeof brPodeCorrigir_ === "function" && brPodeCorrigir_(c),
    preparado: brEstruturaPronta_(ss),
    servicos: cfg.servicos,
    capacidade:
      cfg.capacidades?.[u.Codigo] ||
      (/IMIGRANTES/i.test(u.Codigo + " " + u.Nome)
        ? { unidade: "CARRETAS", limite: 207 }
        : null),
    integracao: brConfigFonte_("INTEGRACAO_BR").estado,
    podeBloquear: ["GERENTE", "ADMINISTRADOR"].includes(c.usuario.Perfil),
    podeResolver: ["GERENTE", "ADMINISTRADOR"].includes(c.usuario.Perfil),
    podeAlertar: ["SEGURANCA", "GERENTE", "ADMINISTRADOR"].includes(
      c.usuario.Perfil,
    ),
  };
}
/** Reenvios antigos conservam seu contrato; a UI atual resolve a categoria no cadastro.
 * O snapshot da visita prevalece sobre alterações posteriores do cadastro. */
function brCategoriaVisita_(d, ss) {
  if (d.categoriaPessoa) return textoChegada_(d.categoriaPessoa, "categoriaPessoa", 20, true);
  if (ss) {
    const visit = brBuscar_(ss, "Visitas_BR_v1", String(d.solicitacao || ""), 3)
      .find(r => r[1] === d.unidade);
    if (visit) return JSON.parse(visit[4]).categoria;
    const person = brBuscar_(ss, "Pessoas_BR_v1", documentoChegada_(d.documento, "BR")).at(-1);
    const category = person ? JSON.parse(person[7]).categoria : "";
    if (["MOTORISTA", "FORNECEDOR", "TERCEIRO", "VISITANTE"].includes(category)) return category;
  }
  return "MOTORISTA";
}
function brValidarVisita_(d, c, reenvio = false, ss = null) {
  if (c.pais.Pais !== "BR" || d.versaoOperacaoBR !== "BR-3") return null;
  const servico = d.finalidade === "SERVICO",
    categoria = brCategoriaVisita_(d, ss);
  if (!["MOTORISTA", "FORNECEDOR", "TERCEIRO", "VISITANTE"].includes(categoria))
    falhar_("BR_CATEGORIA_INVALIDA");
  const cfg = brConfig_(),
    subtipo = servico
      ? textoChegada_(d.subtipoServico, "subtipoServico", 80, true)
      : "",
    descricao =
      servico && subtipo === "OUTRO"
        ? textoChegada_(d.descricaoServico, "descricaoServico", 300, true)
        : "";
  if (
    servico &&
    !reenvio &&
    subtipo !== "OUTRO" &&
    !cfg.servicos.some((x) => x.codigo === subtipo)
  )
    falhar_("BR_SERVICO_INVALIDO");
  const list = servico ? d.ajudantes || [] : [];
  if (!Array.isArray(list) || list.length > 20)
    falhar_("BR_AJUDANTES_INVALIDOS");
  const ajudantes = list.map((x) => ({
    documento: documentoChegada_(x.documento, "BR"),
    nome: textoChegada_(x.nome, "nome", 160, true),
    categoria: "AJUDANTE",
  }));
  const docs = [
    documentoChegada_(d.documento, "BR"),
    ...ajudantes.map((x) => x.documento),
  ];
  if (new Set(docs).size !== docs.length) falhar_("BR_PESSOA_DUPLICADA");
  const pallets =
    d.finalidade === "MOV_PALLET"
      ? textoChegada_(d.direcaoPallets, "direcaoPallets", 20, true)
      : "";
  if (pallets && !["TRAZENDO", "LEVANDO"].includes(pallets))
    falhar_("BR_PALLETS_INVALIDO");
  return {
    versao: "BR-3",
    tipo: servico ? "SERVICO" : "TRANSPORTE",
    categoria,
    subtipo,
    descricao,
    ajudantes,
    direcaoPallets: pallets,
  };
}
function brAnexarVisitas_(ss, rows) {
  const sh = ss.getSheetByName("Visitas_BR_v1");
  if (!sh) return rows;
  const wanted = new Set(rows.filter((r) => r[3] === "BR").map((r) => r[0]));
  if (!wanted.size) return rows;
  const map = new Map(
    [...wanted]
      .flatMap((id) => brBuscar_(ss, "Visitas_BR_v1", id, 1))
      .map((r) => [r[0], JSON.parse(r[4])]),
  );
  for (const row of rows) if (map.has(row[0])) row.operacaoBR = map.get(row[0]);
  return rows;
}
function brEstruturaPronta_(ss) {
  return Object.keys(BR_SCHEMAS_).every((n) => !!ss.getSheetByName(n));
}
function brGuardarVisita_(ss, row, meta) {
  const found = brBuscar_(ss, "Visitas_BR_v1", row[0], 1);
  if (
    found.length > 1 ||
    found.some(
      (x) =>
        x[1] !== row[4] || x[2] !== row[1] || x[4] !== JSON.stringify(meta),
    )
  )
    falhar_("SOLICITACAO_CONFLITANTE");
  if (!found.length)
    brAppend_(ss, "Visitas_BR_v1", [
      row[0],
      row[4],
      row[1],
      row[6],
      JSON.stringify(meta),
    ]);
  row.operacaoBR = meta;
}
function brSalvarVisita_(ss, row, meta) {
  if (!meta) return;
  brGuardarVisita_(ss, row, meta);
  row.operacaoBR = meta;
  brPessoaAtual_(
    ss,
    row[13],
    row[14],
    row[16],
    row[15],
    meta.categoria,
    row[6],
    row[0],
    row[4],
    row[10],
    row[11],
  );
  for (const a of meta.ajudantes)
    brPessoaAtual_(
      ss,
      a.documento,
      a.nome,
      row[16],
      "",
      "AJUDANTE",
      row[6],
      row[0],
      row[4],
      row[10],
      row[11],
    );
  for (const [i, p] of row.slice(17, 20).entries())
    if (p)
      brRegistro_(
        ss,
        "Placas_BR_v1",
        "chegada-" + row[0] + "-" + i,
        "PLACA|" + p,
        row[4],
        row[6],
        row[10],
        row[11],
        "CADASTRO",
        {
          placa: p,
          tipo: i ? "CARRETA" : "VEICULO",
          motivo: "Cadastro na chegada",
          viagem: row[0],
        },
      );
}
function brRegistro_(ss, n, id, key, unit, utc, email, nome, acao, dados) {
  const hash = hashV3_({ key, unit, email, acao, dados }),
    prev = brBuscar_(ss, n, id, 1);
  if (prev.length) {
    if (prev.length !== 1 || prev[0][8] !== hash)
      falhar_("SOLICITACAO_CONFLITANTE");
    return false;
  }
  brAppend_(ss, n, [
    id,
    key,
    unit,
    utc,
    email,
    nome,
    acao,
    JSON.stringify(dados),
    hash,
  ]);
  return true;
}
function brPessoaAtual_(
  ss,
  doc,
  nome,
  empresa,
  telefone,
  categoria,
  utc,
  ref,
  unit,
  email,
  autor,
) {
  const all = brBuscar_(ss, "Pessoas_BR_v1", doc),
    last = all.at(-1);
  const d = { documento: doc, nome, empresa, telefone, categoria };
  brRegistro_(
    ss,
    "Pessoas_Historico_BR_v1",
    "pessoa-" + ref + "-" + doc,
    doc,
    unit,
    utc,
    email,
    autor,
    "ATUALIZAR",
    d,
  );
  if (last && last[3] >= utc) return;
  const anterior=last?JSON.parse(last[7]):{};
  const atual={...d,telefone:d.telefone||anterior.telefone||''};
  const sh = ss.getSheetByName("Pessoas_BR_v1"),
    id = "pessoa-" + doc,
    row = [
      id,
      doc,
      unit,
      utc,
      email,
      autor,
      "ATUALIZAR",
      JSON.stringify(atual),
      hashV3_(atual),
    ];
  const range =
    sh.getLastRow() > 1 ? sh.getRange(2, 2, sh.getLastRow() - 1, 1) : null;
  const hits =
    range && typeof range.createTextFinder === "function"
      ? range
          .createTextFinder(doc)
          .matchEntireCell(true)
          .matchCase(true)
          .findAll()
      : null;
  const pos = hits
    ? hits[0]?.getRow()
    : brLinhas_(ss, "Pessoas_BR_v1").findIndex((r) => r[1] === doc) + 2;
  if (hits?.length > 1) falhar_("BR_PESSOA_DUPLICADA");
  sh.getRange(pos && pos >= 2 ? pos : sh.getLastRow() + 1, 1, 1, 9)
    .setNumberFormat("@")
    .setValues([row.map(celulaTexto_)]);
}

function brSomarMeses_(inicio, meses) {
  const origem = new Date(inicio),
    zone = "America/Sao_Paulo";
  const [ano, mes, dia] = Utilities.formatDate(origem, zone, "yyyy-MM-dd")
    .split("-")
    .map(Number);
  const hora = Utilities.formatDate(origem, zone, "HH:mm:ss");
  const alvo = new Date(Date.UTC(ano, mes - 1 + meses, 1));
  const ultimo = new Date(
    Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const data =
    alvo.getUTCFullYear() +
    "-" +
    String(alvo.getUTCMonth() + 1).padStart(2, "0") +
    "-" +
    String(Math.min(dia, ultimo)).padStart(2, "0");
  const instante = Utilities.parseDate(
    data + " " + hora,
    zone,
    "yyyy-MM-dd HH:mm:ss",
  );
  return new Date(
    instante.getTime() + origem.getUTCMilliseconds(),
  ).toISOString();
}

function brRestricoes_(ss, key, now = new Date().toISOString()) {
  const all = brBuscar_(ss, "Restricoes_BR_v1", key),
    latest = new Map();
  for (const row of all) {
    const d = JSON.parse(row[7]);
    if (row[6] === "RESOLVER" || row[6] === "DESBLOQUEAR")
      latest.delete(d.referencia);
    else if (row[6] === "BLOQUEAR" || row[6] === "ALERTAR")
      latest.set(row[0], {
        id: row[0],
        ...d,
        unidade: row[2],
        utc: row[3],
        autor: row[4],
        nomeAutor: row[5],
        expirado: !!d.fimUTC && now >= d.fimUTC,
      });
  }
  return [...latest.values()].filter((x) => !x.expirado);
}
function registrarControleBrasilBackend(d) {
  const r = brContexto_(d?.unidade),
    c = r.contexto,
    ss = planilhaPais_(c),
    lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const acao = textoChegada_(d.acao, "acao", 20, true),
      key = textoChegada_(d.solicitacao, "solicitacao", 80, true);
    if (!/^[a-zA-Z0-9-]{16,80}$/.test(key)) falhar_("REQUISICAO_INVALIDA");
    if (
      ![
        "BLOQUEAR",
        "DESBLOQUEAR",
        "ALERTAR",
        "RESOLVER",
        "CADASTRAR_PLACA",
      ].includes(acao)
    )
      falhar_("ACAO_INVALIDA");
    const gestor = ["GERENTE", "ADMINISTRADOR"].includes(c.usuario.Perfil);
    if (acao !== "ALERTAR" && !gestor) falhar_("ACESSO_NEGADO");
    const pessoa = ["BLOQUEAR", "DESBLOQUEAR"].includes(acao);
    const documento = pessoa ? documentoChegada_(d.documento, "BR") : "",
      placa = !pessoa ? placaChegada_(d.placa, "BR", true) : "";
    if (acao === "BLOQUEAR" || acao === "DESBLOQUEAR" ? !documento : !placa)
      falhar_("BR_CHAVE_OBRIGATORIA");
    const entity = documento ? "DOC|" + documento : "PLACA|" + placa,
      motivo = textoChegada_(d.motivo, "motivo", 1000, true),
      utc = new Date().toISOString();
    let dados = { documento, placa, motivo };
    const viagem = textoChegada_(d.viagem, "viagem", 100, false);
    if (viagem) {
      viagemAutorizada_(ss, c, r.unidade.Codigo, viagem);
      dados.referenciaViagem = viagem;
      dados.evidenciaFotoEntrada = urlFotoDireta_(ss, viagem) || "";
    }
    if (acao === "BLOQUEAR") {
      if (!["6_MESES", "1_ANO", "PERMANENTE"].includes(d.prazo))
        falhar_("BR_PRAZO_INVALIDO");
      dados = {
        ...dados,
        prazo: d.prazo,
        inicioUTC: utc,
        fimUTC:
          d.prazo === "PERMANENTE"
            ? ""
            : brSomarMeses_(utc, d.prazo === "6_MESES" ? 6 : 12),
        restritivo: true,
      };
    }
    if (acao === "ALERTAR") {
      if (d.restritivo && !gestor) falhar_("ACESSO_NEGADO");
      dados.restritivo = d.restritivo === true;
    }
    if (["DESBLOQUEAR", "RESOLVER"].includes(acao)) {
      dados.referencia = textoChegada_(d.referencia, "referencia", 100, true);
      const source = brBuscar_(ss, "Restricoes_BR_v1", dados.referencia, 1)[0];
      if (
        !source ||
        source[1] !== entity ||
        source[6] !== (acao === "DESBLOQUEAR" ? "BLOQUEAR" : "ALERTAR")
      )
        falhar_("BR_REFERENCIA_INVALIDA");
    }
    if (acao === "CADASTRAR_PLACA") {
      if (!["VEICULO", "CARRETA"].includes(d.tipo))
        falhar_("BR_TIPO_PLACA_INVALIDO");
      dados.tipo = d.tipo;
    }
    const table =
        acao === "CADASTRAR_PLACA" ? "Placas_BR_v1" : "Restricoes_BR_v1",
      old = brBuscar_(ss, table, key, 1)[0];
    if (old) {
      const stored = JSON.parse(old[7]);
      if (
        old[1] !== entity ||
        old[2] !== r.unidade.Codigo ||
        old[4] !== c.email ||
        old[6] !== acao ||
        stored.motivo !== motivo ||
        stored.prazo !== dados.prazo ||
        stored.referencia !== dados.referencia ||
        stored.restritivo !== dados.restritivo ||
        stored.tipo !== dados.tipo ||
        stored.referenciaViagem !== dados.referenciaViagem
      )
        falhar_("SOLICITACAO_CONFLITANTE");
      return { confirmado: true, repetida: true };
    }
    brRegistro_(
      ss,
      table,
      key,
      entity,
      r.unidade.Codigo,
      utc,
      c.email,
      c.usuario.Nome || c.email,
      acao,
      dados,
    );
    SpreadsheetApp.flush();
    return { confirmado: true, id: key, repetida: false };
  } finally {
    lock.releaseLock();
  }
}
function consultarControlesBrasilBackend(codigo, filtro) {
  const r = brContexto_(codigo),
    ss = planilhaPais_(r.contexto),
    doc = filtro?.documento ? documentoChegada_(filtro.documento, "BR") : "",
    placas = (filtro?.placas || []).map((p) => placaChegada_(p, "BR", true));
  if (!doc && !placas.length) falhar_("FILTRO_OBRIGATORIO");
  if (placas.length > 3) falhar_("FILTRO_INVALIDO");
  return {
    documento: doc,
    pessoa: doc
      ? JSON.parse(brBuscar_(ss, "Pessoas_BR_v1", doc).at(-1)?.[7] || "null")
      : null,
    integracao: doc ? brSituacaoIntegracao_(ss, doc) : null,
    bloqueios: doc ? brRestricoes_(ss, "DOC|" + doc) : [],
    ocorrencias: placas.flatMap((p) => brRestricoes_(ss, "PLACA|" + p)),
    servidorUTC: new Date().toISOString(),
  };
}
function brImpedimentos_(ss, row, eventos = null) {
  const meta = typeof brMetaEfetiva_ === "function" ? brMetaEfetiva_(row, eventos || eventosV3_(ss)) : row.operacaoBR,
    docs = [row[13], ...(meta?.ajudantes || []).map((a) => a.documento)],
    pessoas = docs.map((doc) => ({
      documento: doc,
      bloqueios: brRestricoes_(ss, "DOC|" + doc),
      integracao: brSituacaoIntegracao_(ss, doc),
    })),
    trailers = [...new Set(row.slice(18, 20).filter(Boolean))],
    plates = meta?.tipo === "SERVICO" || row[12] === "SERVICO" ? [] : trailers.length ? trailers : [row[17]].filter(Boolean),
    ocorrencias = plates.flatMap((p) => brRestricoes_(ss, "PLACA|" + p));
  return {
    pessoas,
    ocorrencias,
    impedido:
      pessoas.some(
        (p) =>
          p.bloqueios.length ||
          (p.integracao.exigir && p.integracao.estado !== "APROVADO"),
      ) || ocorrencias.some((o) => o.restritivo),
  };
}
function conferirEntradaBrasilBackend(codigo, id) {
  const r = brContexto_(codigo),
    ss = planilhaPais_(r.contexto),
    row = viagemAutorizada_(ss, r.contexto, codigo, id);
  brAnexarVisitas_(ss, [row]);
  return brImpedimentos_(ss, row);
}
function brValidarMovimento_(ss, c, row, s, d, dados, acao, reenvio, eventos = []) {
  if (c.pais.Pais !== "BR") return;
  if (typeof brValidarTrocaCavalo_ === "function" && acao === "SAIDA") brValidarTrocaCavalo_(ss,c,row,eventos,d,dados,reenvio);
  if (typeof brValidarDecisaoEmail_ === "function" && ["APROVAR","REJEITAR"].includes(acao)) {
    if (!reenvio) brValidarDecisaoEmail_(c,s,d,dados);
    else if (d.canalAutorizacao === "EMAIL_EHS") {
      const original = eventos.find(e=>e[1]===d.solicitacao);
      const previous = original ? JSON.parse(original[10]) : null;
      brValidarDecisaoEmail_(c,{retencaoEvento:previous?.eventoRetencao},d,dados);
    }
  }
  const novo = !!row.operacaoBR || d.versaoOperacaoBR === "BR-3";
  if (row.operacaoBR && d.versaoOperacaoBR !== "BR-3")
    falhar_("BR_ATUALIZACAO_NECESSARIA");
  if (novo) dados.versaoOperacaoBR = "BR-3";
  if (acao === "APROVAR" && novo) {
    dados.autorizadorExterno = textoChegada_(
      d.autorizadorExterno,
      "autorizadorExterno",
      160,
      true,
    );
    dados.canalAutorizacao = d.canalAutorizacao === "EMAIL_EHS" ? "EMAIL_EHS" : "EMAIL_INFORMADO";
    dados.referenciaEmail = textoChegada_(
      d.referenciaEmail,
      "referenciaEmail",
      500,
      false,
    );
  }
  if (acao === "ENTRADA") {
    if (!reenvio) {
      const check = brImpedimentos_(ss, row, eventos);
      if (check.impedido) falhar_("BR_ENTRADA_IMPEDIDA");
      if (
        check.ocorrencias.length &&
        (!Array.isArray(d.ocorrenciasConferidas) ||
          check.ocorrencias.some(
            (x) => !d.ocorrenciasConferidas.includes(x.id),
          ))
      )
        falhar_("BR_OCORRENCIA_CONFERIR");
    }
    if (novo) {
      dados.ocorrenciasConferidas = listaChegada_(
        d.ocorrenciasConferidas || [],
        "ocorrenciasConferidas",
        false,
      );
      if (
        row[12] === "TRANSFERENCIA" &&
        JSON.parse(row[24] || "[]").length &&
        d.lacresConferidos !== true
      )
        falhar_("BR_LACRE_CONFERIR");
      if (row[12] === "TRANSFERENCIA")
        dados.lacresConferidos = d.lacresConferidos === true;
    }
  }
  if (acao === "SAIDA" && novo) {
    if (dados.carregado !== "SIM" && d.vazioConfirmado !== true)
      falhar_("BR_VAZIO_CONFIRMAR");
    dados.vazioConfirmado = d.vazioConfirmado === true;
    const expected = [dados.placaCavaloSaida || row[17], ...(dados.placasCarretasSaida || [])];
    if (
      !Array.isArray(d.placasConferidas) ||
      expected.some((p) => !d.placasConferidas.includes(p)) ||
      new Set(d.placasConferidas).size !== expected.length
    )
      falhar_("BR_PLACA_CONFERIR");
    dados.placasConferidas = expected;
  }
}
function brChecklistProjecao_(ss, c, row, eventos) {
  if (c.pais.Pais !== "BR" || !ss.getSheetByName("Checklists_BR_v1")) return;
  for (const e of eventos.filter(
    (e) =>
      e[3] === row[0] &&
      e[4] === row[4] &&
      ["ENTRADA", "RETER", "SAIDA"].includes(e[6]),
  )) {
    const d = JSON.parse(e[10]);
    if (!d.checklist) continue;
    brRegistro_(
      ss,
      "Checklists_BR_v1",
      e[0],
      row[0],
      row[4],
      e[7],
      e[8],
      e[9],
      e[6],
      {
        viagem: row[0],
        placas: [
          d.placaCavaloSaida || row[17],
          ...(d.placasCarretasSaida || row.slice(18, 20)),
        ].filter(Boolean),
        versao: d.versaoChecklist || d.versaoChecklistSaida || "LEGADO",
        checklist: d.checklist,
        causas: d.causas || {},
        assinaturas: {
          evento: e[0],
          motorista: !!d.assinaturas?.motorista,
          guarda: !!d.assinaturas?.guarda,
        },
        evidencias: {
          fotoLacreHash: d.fotoLacreHash || "",
          fotoConjuntoHash: d.fotoConjuntoHash || "",
        },
        divergencia: d.divergencia || "",
        referenciaSolicitacao: e[1],
      },
    );
  }
}
function brReconstruirChecklists_(ss, c) {
  const events = eventosV3_(ss);
  for (const row of rowsChegadas_(ss).rows)
    brChecklistProjecao_(ss, c, row, events);
}
function brEnriquecerPainel_(ss, c, u, all, painel) {
  if (c.pais.Pais !== "BR") return painel;
  const cfg = brConfig_(),
    cap =
      cfg.capacidades?.[u.Codigo] ||
      (/IMIGRANTES/i.test(u.Codigo + " " + u.Nome)
        ? { unidade: "CARRETAS", limite: 207 }
        : null);
  const transportes = all.filter(
    (v) => v.status === "DENTRO_UNIDADE" && v.operacaoBR?.tipo !== "SERVICO",
  );
  painel.ocupacao = {
    viagensTransporte: transportes.length,
    carretas: painel.patio.length,
    capacidade: cap || null,
  };
  return painel;
}
function brAtualizarProjecoes_(ss, c, row, eventos) {
  if (c.pais.Pais !== "BR" || !ss.getSheetByName("Checklists_BR_v1")) return;
  brChecklistProjecao_(ss, c, row, eventos);
  const s = estadoViagem_(row, eventos),
    tempos = {
      viagem: row[0],
      unidade: row[4],
      esperaMin:
        s.chegadaUTC && s.entradaUTC
          ? minutos_(s.chegadaUTC, s.entradaUTC)
          : null,
      permanenciaMin:
        s.entradaUTC && s.saidaUTC ? minutos_(s.entradaUTC, s.saidaUTC) : null,
      estimativaCargaDescargaMetodo: "ENTRADA_SAIDA_VIGILANTE_V1",
      retencaoMin: null,
      viagemMin:
        transferenciaAutomatica_(row) && s.confirmacaoChegadaUTC
          ? minutos_(row[6], s.confirmacaoChegadaUTC)
          : null,
    };
  let inicio = "";
  let soma = 0,
    medido = false;
  for (const e of eventos.filter((e) => e[3] === row[0])) {
    if (e[6] === "RETER") inicio = e[7];
    if (["APROVAR", "REJEITAR"].includes(e[6]) && inicio) {
      soma += minutos_(inicio, e[7]);
      medido = true;
      inicio = "";
    }
  }
  if (medido) tempos.retencaoMin = soma;
  const cfg = brConfig_();
  tempos.excessos = Object.fromEntries(
    Object.entries(cfg.limitesMin || {})
      .filter(
        ([k, v]) =>
          ["esperaMin", "permanenciaMin", "retencaoMin", "viagemMin"].includes(
            k,
          ) &&
          Number.isFinite(v) &&
          v > 0,
      )
      .map(([k, v]) => [k, tempos[k] === null ? null : tempos[k] > v]),
  );
  const sh = ss.getSheetByName("Tempos_BR_v1");
  if (sh) {
    const rows = brLinhas_(ss, "Tempos_BR_v1"),
      pos = rows.findIndex((r) => r[0] === row[0]);
    const dados = [
      row[0],
      row[0],
      row[4],
      new Date().toISOString(),
      c.email,
      c.usuario.Nome || c.email,
      "PROJECAO",
      JSON.stringify(tempos),
      hashV3_(tempos),
    ];
    sh.getRange(pos < 0 ? sh.getLastRow() + 1 : pos + 2, 1, 1, 9)
      .setNumberFormat("@")
      .setValues([dados.map(celulaTexto_)]);
  }
}
/** Diagnóstico somente de leitura antes/depois da preparação. */
function simularMelhoriasBrasil() {
  const c = brContexto_(null, true).contexto,
    ss = planilhaPais_(c),
    mot = ss.getSheetByName("Motoristas_v3"),
    rows =
      mot && mot.getLastRow() > 1
        ? mot.getRange(2, 1, mot.getLastRow() - 1, 7).getDisplayValues()
        : [],
    seen = new Map();
  for (const r of rows.filter((r) => r[0] === "BR")) {
    const key = String(r[1])
      .replace(/[.\s-]/g, "")
      .toUpperCase();
    seen.set(key, (seen.get(key) || 0) + 1);
  }
  const r = {
    pais: "BR",
    somenteLeitura: true,
    estruturas: Object.keys(BR_SCHEMAS_).map((nome) => ({
      nome,
      existe: !!ss.getSheetByName(nome),
    })),
    documentosDuplicados: [...seen].filter(([, n]) => n > 1).length,
    integracao: brConfigFonte_("INTEGRACAO_BR").estado,
    transportadoras: brConfigFonte_("TRANSPORTADORAS_BR").estado,
    qualidade: brConfigFonte_("QUALIDADE_BR").estado,
    automacao: propriedades_().getProperty("SINCRONIZACAO_BR_ATIVA") === "true",
  };
  console.log(JSON.stringify(r));
  return r;
}



