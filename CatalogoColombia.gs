/** Catálogo externo somente de leitura. IDs e mapeamentos são resolvidos no
 * servidor; viagens continuam guardando os códigos originais como texto. */
function catalogoConfigColombia_(raw) {
  let cfg;
  try { cfg = JSON.parse(raw); } catch (_) { falhar_('CATALOGO_CONFIGURACAO'); }
  if (!cfg || typeof cfg.planilhaId !== 'string' || !/^[\w-]+$/.test(cfg.planilhaId) ||
      !Array.isArray(cfg.fontes) || cfg.fontes.length !== 2) falhar_('CATALOGO_CONFIGURACAO');
  const tipos = new Set(), abas = new Set();
  for (const f of cfg.fontes) {
    if (!f || !['PRODUTO', 'MATERIA_PRIMA'].includes(f.tipo) || tipos.has(f.tipo) ||
        typeof f.aba !== 'string' || !f.aba.trim() || abas.has(f.aba) ||
        !Number.isInteger(f.linhaCabecalho) || f.linhaCabecalho < 1 ||
        !f.colunas || !['codigo', 'descricao'].every(k => typeof f.colunas[k] === 'string' && f.colunas[k].trim()) ||
        f.colunas.codigo === f.colunas.descricao ||
        (f.colunas.status && (typeof f.colunas.status !== 'string' ||
          !Array.isArray(f.ativos) || !f.ativos.length || !f.ativos.every(x => typeof x === 'string' && x.trim()))))
      falhar_('CATALOGO_CONFIGURACAO');
    tipos.add(f.tipo); abas.add(f.aba);
  }
  return cfg;
}
function catalogoExternoColombia_(raw) {
  const cfg = catalogoConfigColombia_(raw);
  const key = 'catalogo-co-v1-' + Utilities.base64Encode(Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8));
  const cache = typeof CacheService !== 'undefined' ? CacheService.getScriptCache() : null;
  // Cache é apenas otimização. Falhas de leitura nunca usam catálogo antigo ocultamente.
  if (cache) {
    let hit;
    try { hit = cache.get(key); } catch (_) {}
    if (hit) { try { const list = JSON.parse(hit); if (Array.isArray(list)) return list; } catch (_) {} }
  }
  let book;
  try { book = SpreadsheetApp.openById(cfg.planilhaId); } catch (_) { falhar_('CATALOGO_INDISPONIVEL'); }
  const items = new Map(), norm = v => String(v || '').trim().toLocaleUpperCase();
  for (const f of cfg.fontes) {
    let rows;
    try {
      const sheet = book.getSheetByName(f.aba);
      if (!sheet) falhar_('CATALOGO_ABA_AUSENTE');
      const last = sheet.getLastRow(), cols = sheet.getLastColumn();
      if (last < f.linhaCabecalho || !cols) falhar_('CATALOGO_CABECALHOS');
      // Limite explícito evita truncar silenciosamente ou exceder memória do Apps Script.
      if ((last - f.linhaCabecalho + 1) * cols > 250000) falhar_('CATALOGO_LIMITE');
      rows = sheet.getRange(f.linhaCabecalho, 1, last - f.linhaCabecalho + 1, cols).getDisplayValues();
    } catch (e) {
      if (/^CATALOGO_/.test(String(e.message))) throw e;
      falhar_('CATALOGO_INDISPONIVEL');
    }
    const header = rows.shift().map(x => String(x).trim());
    const index = {};
    for (const k of ['codigo', 'descricao', 'status']) if (f.colunas[k]) {
      const name = f.colunas[k].trim();
      if (header.filter(x => x === name).length !== 1) falhar_('CATALOGO_CABECALHOS');
      index[k] = header.indexOf(name);
    }
    for (const row of rows) {
      if (f.colunas.status && !f.ativos.some(x => norm(x) === norm(row[index.status]))) continue;
      const codigo = String(row[index.codigo] || '').trim(), nome = String(row[index.descricao] || '').trim();
      if (!codigo && !nome) continue;
      if (!codigo || !nome || codigo.length > 100 || nome.length > 300) falhar_('CATALOGO_LINHA_INVALIDA');
      const previous = items.get(codigo);
      // Mesmo código não pode representar dois materiais diferentes no payload legado.
      if (previous && previous.nome !== nome) falhar_('CATALOGO_CODIGO_CONFLITANTE');
      if (previous) { if (!previous.tipos.includes(f.tipo)) previous.tipos.push(f.tipo); }
      else items.set(codigo, {codigo, nome, tipos: [f.tipo]});
    }
  }
  const list = Array.from(items.values()).sort((a, b) => a.codigo.localeCompare(b.codigo)), json = JSON.stringify(list);
  // Margem para o limite em bytes da entrada de CacheService, inclusive caracteres Unicode.
  if (cache && Utilities.base64Encode(json).length < 110000) {
    try { cache.put(key, json, 120); } catch (_) {}
  }
  return list;
}
function verificarCatalogoColombia() {
  const c = contexto_();
  if (c.pais.Pais !== 'CO' || c.usuario.Perfil !== 'ADMINISTRADOR') falhar_('ACESSO_NEGADO');
  const raw = propriedades_().getProperty('CATALOGO_CO');
  if (!raw) falhar_('CATALOGO_CONFIGURACAO');
  // Diagnóstico lê a origem novamente, sem divulgar códigos ou IDs no log.
  const cache = typeof CacheService !== 'undefined' ? CacheService.getScriptCache() : null;
  if (cache) {
    const key = 'catalogo-co-v1-' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8));
    cache.remove(key);
  }
  const produtos = catalogoExternoColombia_(raw), r = {pais:'CO', total:produtos.length,
    produtos:produtos.filter(x => x.tipos.includes('PRODUTO')).length,
    materiasPrimas:produtos.filter(x => x.tipos.includes('MATERIA_PRIMA')).length};
  console.log(JSON.stringify(r));
  return r;
}
