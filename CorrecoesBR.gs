/** BR-4: correções por evento. O snapshot original da chegada não é reescrito. */
function brPodeCorrigir_(c) {
  return c.pais.Pais === 'BR' && ['SEGURANCA','GERENTE','ADMINISTRADOR'].includes(c.usuario.Perfil);
}
function brMetaEfetiva_(row, eventos) {
  const base = row.operacaoBR;
  if (!base) return null;
  let meta = JSON.parse(JSON.stringify(base));
  for (const e of eventos || []) {
    if (e[3] === row[0] && e[4] === row[4] && e[5] === 'BR' && e[6] === 'CORR_AJUDANTES')
      meta.ajudantes = JSON.parse(e[10]).ajudantesDepois;
  }
  return meta;
}
function brHistoricoCorrecoes_(row, eventos) {
  return (eventos || []).filter(e => e[3] === row[0] && e[4] === row[4] && e[5] === 'BR' &&
    (e[6] === 'CORR_AJUDANTES' || (e[6] === 'SAIDA' && JSON.parse(e[10]).trocaCavalo)))
    .map(e => ({acao:e[6],utc:e[7],autor:e[8],nome:e[9],dados:JSON.parse(e[10])}));
}
function brDadosCorrecaoAjudantes_(ss,c,row,eventos,s,d,anterior) {
  if (!brPodeCorrigir_(c) || row[12] !== 'SERVICO' || !row.operacaoBR) falhar_('ACESSO_NEGADO');
  const list = d.ajudantes;
  if (!Array.isArray(list) || list.length > 20) falhar_('BR_AJUDANTES_INVALIDOS');
  const depois = list.map(x => ({documento:documentoChegada_(x.documento,'BR'),nome:textoChegada_(x.nome,'nome',160,true),categoria:'AJUDANTE'}));
  if (new Set([row[13],...depois.map(x=>x.documento)]).size !== depois.length+1) falhar_('BR_PESSOA_DUPLICADA');
  const motivo = textoChegada_(d.motivo,'motivo',1000,true);
  const antes = anterior ? JSON.parse(anterior[10]).ajudantesAntes : brMetaEfetiva_(row,eventos).ajudantes || [];
  if (!anterior && !['AGUARDANDO_ENTRADA','PENDENTE_AVALIACAO','AGUARDANDO_AUTORIZACAO','LIBERADO'].includes(s.status)) falhar_('BR_CORRECAO_APOS_ENTRADA');
  if (!anterior && (!Number.isInteger(d.revisao) || d.revisao !== s.revisao)) falhar_('REGISTRO_ATUALIZADO');
  if (!anterior && JSON.stringify(antes) === JSON.stringify(depois)) falhar_('BR_CORRECAO_SEM_ALTERACAO');
  return {versaoOperacaoBR:'BR-3',motivo,ajudantesAntes:antes,ajudantesDepois:depois};
}
function brValidarTrocaCavalo_(ss,c,row,eventos,d,dados,reenvio) {
  if (!d.placaCavaloSaida && !d.motivoTrocaCavalo) return;
  if (!brPodeCorrigir_(c)) falhar_('ACESSO_NEGADO');
  const placa = placaChegada_(d.placaCavaloSaida,'BR',true);
  if (placa === row[17]) {
    if (d.motivoTrocaCavalo) falhar_('BR_CORRECAO_SEM_ALTERACAO');
    return;
  }
  const motivo = textoChegada_(d.motivoTrocaCavalo,'motivoTrocaCavalo',1000,true);
  if ((dados.placasCarretasSaida || []).includes(placa)) falhar_('PLACAS_DUPLICADAS');
  if (!reenvio) {
    const rows=rowsChegadas_(ss).rows;
    if (rows.some(r => r[0] !== row[0] && r[3] === 'BR' &&
      !['CONCLUIDO','RECUSADO'].includes(estadoViagem_(r,eventos).status) && r.slice(17,20).includes(placa))) falhar_('BR_CAVALO_REGISTRO_ATIVO');
    if (carretasPatio_(rows,eventos,'BR').some(x=>x.placa===placa)) falhar_('BR_CAVALO_EM_ESTOQUE');
  }
  dados.placaCavaloSaida=placa;
  dados.trocaCavalo={anterior:row[17],nova:placa,motivo};
}
function brValidarDecisaoEmail_(c,s,d,dados) {
  if (d.canalAutorizacao !== 'EMAIL_EHS') return;
  if (!['GERENTE','ADMINISTRADOR'].includes(c.usuario.Perfil) || c.pais.Pais !== 'BR') falhar_('ACESSO_NEGADO');
  if (d.eventoRetencao !== s.retencaoEvento || d.revisaoEmail !== d.revisao) falhar_('BR_EMAIL_SOLICITACAO_ATUALIZADA');
  dados.canalAutorizacao='EMAIL_EHS';
  dados.eventoRetencao=textoChegada_(d.eventoRetencao,'eventoRetencao',100,true);
  dados.revisaoEmail=d.revisaoEmail;
  dados.autorizadorExterno=textoChegada_(d.autorizadorExterno,'autorizadorExterno',160,true);
  dados.referenciaEmail=textoChegada_(d.referenciaEmail,'referenciaEmail',500,true);
}
