/** Solicitação EHS após retenção confirmada. GET/links nunca tomam decisões. */
const EHS_HEADERS_=['SolicitacaoRetencao','Viagem','Unidade','Destinatarios','Copia','Estado','InstanteUTC','Detalhe'];
function brEmailsEhs_(value) {
  const emails=[...new Set(String(value||'').split(/[;,]/).map(x=>x.trim().toLowerCase()).filter(Boolean))];
  if(emails.length>20||emails.some(x=>! /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(x)))falhar_('BR_EHS_EMAIL_INVALIDO');
  return emails;
}
function brEhsDestinatarios_(unidade) {
  const sh=central_().getSheetByName('Unidades');if(!sh)falhar_('CONFIGURACAO_PENDENTE');
  const rows=sh.getDataRange().getDisplayValues(),h=rows[0]||[];
  const idx=h.indexOf('EmailEHS'),cc=h.indexOf('EmailGestores');
  if(idx<0)return {to:[],cc:[]};
  if(h.filter(x=>x==='EmailEHS').length!==1||(cc>=0&&h.filter(x=>x==='EmailGestores').length!==1))falhar_('BR_EHS_EMAIL_CONFIGURACAO');
  const found=rows.slice(1).filter(x=>x[0]===unidade&&x[1]==='BR'&&x[4]==='ATIVO');
  if(found.length!==1)falhar_('ACESSO_NEGADO');
  return {to:brEmailsEhs_(found[0][idx]),cc:brEmailsEhs_(cc>=0?found[0][cc]:'')};
}
function brEhsLedger_(ss) {
  const sh=ss.getSheetByName('Notificacoes_EHS_v1')||ss.insertSheet('Notificacoes_EHS_v1');
  if(!sh.getLastRow())sh.getRange(1,1,1,EHS_HEADERS_.length).setValues([EHS_HEADERS_]).setFontWeight('bold');
  conferirCabecalho_(sh,EHS_HEADERS_);return sh;
}
function brEhsHtml_(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function brEhsMensagem_(c,v,event,config,url) {
  const query='?pais=BR&unidade='+encodeURIComponent(v.unidade)+'&viagem='+encodeURIComponent(v.id)+'&retencao='+encodeURIComponent(event[0])+'&revisao='+v.revisao;
  const aprovar=url+query+'&acao=APROVAR',recusar=url+query+'&acao=REJEITAR';
  const body=['Solicitação EHS — veículo retido fora da planta',
    'Unidade: '+v.unidade,'Motorista: '+v.motorista,'Documento: '+v.documento,
    'Placas: '+[v.placa1,v.placa2,v.placa3].filter(Boolean).join(' / '),
    'Ajudantes: '+(v.operacaoBR?.ajudantes||[]).map(x=>x.nome+' ('+x.documento+')').join('; '),
    'Motivo: '+(v.divergencia||JSON.parse(event[10]).divergencia||''),
    'Registrado por: '+event[9]+' <'+event[8]+'>',
    'O veículo deve permanecer fora da planta até a decisão e posterior confirmação de entrada.',
    'EHS: responda este e-mail indicando liberar ou manter fora da planta; mantenha os gestores em cópia.',
    'Gestor/administrador: depois de conferir a resposta, use um dos links e confirme nome, referência do e-mail e justificativa.',
    'Aprovar: '+aprovar,'Recusar: '+recusar,
    'Os links exigem acesso autenticado e perfil autorizado. Abrir o link não registra decisão.'].join('\n');
  return {to:config.to.join(','),...(config.cc.length?{cc:config.cc.join(',')}:{}),replyTo:config.cc[0]||c.email,
    subject:'[EHS] Solicitação de liberação · '+v.unidade+' · '+v.placa1,
    body,htmlBody:'<p>'+brEhsHtml_(body).replace(/\n/g,'<br>')+'</p><p><a href="'+brEhsHtml_(aprovar)+'">APROVAR APÓS CONFERIR RESPOSTA</a> · <a href="'+brEhsHtml_(recusar)+'">MANTER FORA / RECUSAR</a></p>'};
}
/** Só a recusa explícita da chamada MailApp é prova de que não houve envio. */
function brEhsSemPermissao_(erro) {
  const text=String(erro?.message || erro || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  return /^(?:Exception:\s*)?(?:You do not have permission to call|Specified permissions are not sufficient to call|Voce nao tem permissao para chamar|Nao tem permissao para chamar)\s+MailApp\.sendEmail\b/i.test(text);
}
/** Executar no editor para autorizar/verificar MailApp sem enviar mensagem. */
function verificarPermissaoEnvioEhs() {
  emailAtual_();
  const quota=MailApp.getRemainingDailyQuota();
  const r={autorizado:true,cotaDestinatariosDisponivel:quota,emailEnviado:false};
  console.log(JSON.stringify(r));return r;
}
function brNotificarEhsRetencao_(d,resultado) {
  let ss,sh,linha,event,c,config,msg,envioRetornou=false;
  try{
    const r=contextoUnidade_(d.unidade);c=r.contexto;if(c.pais.Pais!=='BR')return {estado:'NAO_APLICAVEL'};
    ss=planilhaPais_(c);const eventos=eventosV3_(ss);event=eventos.find(e=>e[1]===d.solicitacao&&e[3]===d.id&&e[4]===r.unidade.Codigo&&e[5]==='BR'&&e[6]==='RETER');
    if(!event)falhar_('ACESSO_NEGADO');
    const row=viagemAutorizada_(ss,c,r.unidade.Codigo,d.id),s=estadoViagem_(row,eventos);
    if(s.retencaoEvento!==event[0]||s.status!=='AGUARDANDO_AUTORIZACAO')return {estado:'SOLICITACAO_SUPERADA'};
    config=brEhsDestinatarios_(r.unidade.Codigo);if(!config.to.length)return {estado:'SEM_DESTINATARIO'};
    const url=typeof ScriptApp!=='undefined'?ScriptApp.getService().getUrl():'';
    if(!url)return {estado:'SEM_URL_PUBLICADA'};
    const claim=event[0]+'-r'+resultado.viagem.revisao;
    const lock=LockService.getScriptLock();lock.waitLock(30000);
    try{
      sh=brEhsLedger_(ss);const rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,EHS_HEADERS_.length).getDisplayValues():[];
      const old=rows.findIndex(x=>x[0]===claim);
      const podeRepetir=old>=0&&(rows[old][5]==='SEM_PERMISSAO'||(rows[old][5]==='INCERTO'&&brEhsSemPermissao_(rows[old][7])));
      if(old>=0&&!podeRepetir)return {estado:rows[old][5]==='ENVIADO'?'ENVIADO':'ENVIO_INCERTO',repetida:true};
      linha=old>=0?old+2:sh.getLastRow()+1;
      sh.getRange(linha,1,1,EHS_HEADERS_.length).setNumberFormat('@').setValues([[claim,d.id,r.unidade.Codigo,config.to.join(','),config.cc.join(','),'ENVIANDO',new Date().toISOString(),'Solicitado por '+c.email].map(celulaTexto_)]);
      SpreadsheetApp.flush();
    }finally{lock.releaseLock();}
    msg=brEhsMensagem_(c,resultado.viagem,event,config,url);
    if(typeof MailApp==='undefined')falhar_('BR_EHS_ENVIO_INDISPONIVEL');
    MailApp.sendEmail(msg);envioRetornou=true;
    const finish=LockService.getScriptLock();finish.waitLock(30000);
    try{sh.getRange(linha,6,1,3).setValues([['ENVIADO',new Date().toISOString(),'']]);SpreadsheetApp.flush();}finally{finish.releaseLock();}
    return {estado:'ENVIADO'};
  }catch(e){
    // Falha de permissão comprovadamente anterior ao envio pode ser repetida após autorizar.
    const semPermissao=!envioRetornou&&brEhsSemPermissao_(e);
    const detalhe=(envioRetornou?'APOS_ENVIO: ':'')+String(e.message||'ENVIO_INCERTO');
    if(sh&&linha){const lock=LockService.getScriptLock();let acquired=false;try{lock.waitLock(30000);acquired=true;sh.getRange(linha,6,1,3).setValues([[semPermissao?'SEM_PERMISSAO':'INCERTO',new Date().toISOString(),celulaTexto_(detalhe.slice(0,180))]]);SpreadsheetApp.flush();}catch{}finally{if(acquired)lock.releaseLock();}}
    return {estado:semPermissao?'SEM_PERMISSAO':'ENVIO_INCERTO',codigo:String(e.message||'ENVIO_INCERTO').slice(0,100)};
  }
}
function consultarNotificacaoEhsBackend(codigo,id) {
  const r=contextoUnidade_(codigo);if(r.contexto.pais.Pais!=='BR')falhar_('ACESSO_NEGADO');
  const ss=planilhaPais_(r.contexto),v=viagemAutorizada_(ss,r.contexto,codigo,id),s=estadoViagem_(v,eventosV3_(ss));
  const sh=ss.getSheetByName('Notificacoes_EHS_v1'),rows=sh&&sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,EHS_HEADERS_.length).getDisplayValues():[];
  const row=rows.find(x=>x[0]===s.retencaoEvento+'-r'+s.revisao&&x[1]===id&&x[2]===codigo);
  return {estado:row?.[5]||'NAO_ENVIADO',utc:row?.[6]||''};
}
function solicitarNotificacaoEhsBackend(codigo,id) {
  const r=contextoUnidade_(codigo);if(!brPodeCorrigir_(r.contexto))falhar_('ACESSO_NEGADO');
  const ss=planilhaPais_(r.contexto),row=viagemAutorizada_(ss,r.contexto,codigo,id),events=eventosV3_(ss),s=estadoViagem_(row,events);
  const event=events.find(e=>e[0]===s.retencaoEvento&&e[3]===id&&e[4]===codigo&&e[5]==='BR'&&e[6]==='RETER');
  if(!event||s.status!=='AGUARDANDO_AUTORIZACAO')falhar_('BR_EMAIL_SOLICITACAO_ATUALIZADA');
  brAnexarVisitas_(ss,[row]);
  return brNotificarEhsRetencao_({unidade:codigo,id,solicitacao:event[1]},{viagem:viagemPublica_(row,events)});
}
/** Preparação explícita e aditiva; nunca envia e-mail nem preenche destinatários. */
function prepararFluxosAuditadosBrasil() {
  const c=brContexto_(null,true).contexto,lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const sh=central_().getSheetByName('Unidades');if(!sh)falhar_('CONFIGURACAO_PENDENTE');
    const header=sh.getDataRange().getDisplayValues()[0]||[];
    if(!CABECALHOS_.Unidades.every((x,i)=>header[i]===x))falhar_('CABECALHOS_INVALIDOS');
    for(const name of ['EmailEHS','EmailGestores'])if(header.filter(x=>x===name).length>1)falhar_('BR_EHS_EMAIL_CONFIGURACAO');
    for(const name of ['EmailEHS','EmailGestores'])if(!header.includes(name)){
      const column=header.length+1;
      if(typeof sh.getMaxColumns==='function'&&column>sh.getMaxColumns())sh.insertColumnsAfter(sh.getMaxColumns(),column-sh.getMaxColumns());
      sh.getRange(1,column,1,1).setValues([[name]]).setFontWeight('bold');header.push(name);
    }
    brEhsLedger_(planilhaPais_(c));SpreadsheetApp.flush();
    const result={preparado:true,pais:'BR',colunas:['EmailEHS','EmailGestores'],destinatariosPreenchidos:false,emailEnviado:false};console.log(JSON.stringify(result));return result;
  }finally{lock.releaseLock();}
}

