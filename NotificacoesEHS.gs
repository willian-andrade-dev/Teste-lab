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
  const placas=[v.placa1,v.placa2,v.placa3].filter(Boolean).join(' / ');
  const ajudantes=(v.operacaoBR?.ajudantes||[]).map(x=>x.nome+' ('+x.documento+')').join('; ');
  const motivo=v.divergencia||JSON.parse(event[10]).divergencia||'';
  const registrado=event[9]+' <'+event[8]+'>';
  const aviso='O veículo deve permanecer fora da planta até a decisão e posterior confirmação de entrada.';
  const resposta='Responda este e-mail indicando se o veículo pode ser liberado ou deve permanecer fora da planta. Mantenha os gestores em cópia.';
  const fields=[['Unidade',v.unidade],['Motorista',v.motorista],['Documento',v.documento],['Placas',placas]];
  if(ajudantes)fields.push(['Ajudantes',ajudantes]);
  const body=['Solicitação EHS — avaliação de veículo','VEÍCULO RETIDO FORA DA PLANTA','',
    ...fields.map(x=>x[0]+': '+x[1]),'','Motivo da retenção: '+motivo,'',
    'Registrado por: '+registrado,'',aviso,'',resposta].join('\n');
  const htmlText=value=>brEhsHtml_(value).replace(/\r?\n/g,'<br>');
  const rows=fields.map(x=>'<tr><td style="padding:10px 0;color:#64748b;font-size:13px;vertical-align:top;width:110px">'+brEhsHtml_(x[0])+'</td><td style="padding:10px 0;color:#0f172a;font-size:14px;font-weight:600;word-break:break-word">'+htmlText(x[1])+'</td></tr>').join('');
  const htmlBody='<div style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">'+
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px"><tr><td style="padding:24px;background:#0f2742;border-radius:12px 12px 0 0">'+
    '<p style="margin:0 0 8px;color:#a5d8ff;font-size:12px;font-weight:700;letter-spacing:1px">CONTROLE LOGÍSTICO · EHS</p>'+
    '<h1 style="margin:0;color:#ffffff;font-size:22px;line-height:1.3">Solicitação de avaliação</h1></td></tr>'+
    '<tr><td style="padding:24px"><p style="margin:0 0 16px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;padding:12px;border-radius:8px;font-size:13px;font-weight:700">Veículo retido fora da planta</p>'+
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">'+rows+'</table>'+
    '<div style="margin:20px 0;padding:16px;background:#fff7ed;border-left:4px solid #f59e0b;border-radius:4px">'+
    '<h2 style="margin:0 0 8px;color:#9a3412;font-size:14px">Motivo da retenção</h2>'+
    '<p style="margin:0;font-size:15px;line-height:1.6;word-break:break-word">'+htmlText(motivo)+'</p></div>'+
    '<p style="margin:0 0 20px;color:#64748b;font-size:12px;line-height:1.6">Registrado por: '+htmlText(registrado)+'</p>'+
    '<p style="margin:0 0 16px;font-size:13px;line-height:1.6">'+brEhsHtml_(aviso)+'</p>'+
    '<div style="padding:16px;background:#eff6ff;border-radius:8px"><h2 style="margin:0 0 8px;color:#1e40af;font-size:14px">Resposta do EHS</h2>'+
    '<p style="margin:0;font-size:14px;line-height:1.6">'+brEhsHtml_(resposta)+'</p></div>'+
    '</td></tr></table></div>';
  return {to:config.to.join(','),...(config.cc.length?{cc:config.cc.join(',')}:{}),replyTo:config.cc[0]||c.email,
    subject:'[EHS] Solicitação de liberação · '+v.unidade+' · '+v.placa1,body,htmlBody};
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

