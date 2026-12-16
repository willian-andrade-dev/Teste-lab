/** Chegadas v0.2. As abas legadas não são modificadas. */
const CHEGADA_HEADERS_ = ['ID','Solicitacao','Resumo','Pais','Unidade','Status','InstanteUTC','DataLocal','HoraLocal','Fuso','RegistradoPor','NomeOficial','Finalidade','Documento','Motorista','Telefone','Empresa','Placa1','Placa2','Placa3','SeguridadeSocial','Infracao','OrdemCarga','Faturas','Lacres','Remitos','BodegaOrigem','Container','ContainerConfirmado','Comodato','Produtos','Destino','AreaDestino','StatusAduaneiro','Observacao'];
const FINALIDADES_ = {
  CO: {
    CARGA_NACIONAL:['ordemCarga'], RECICLAGEM:['faturas','empresaOutra'],
    EXPORTACAO:['ordemCarga','container','lacreEntrada','comodato','produtos','destino'],
    ENTRE_BODEGAS:['remitos','origem'], DEVOLUCOES:['origem','faturas','lacres'],
    MATERIA_PRIMA:['faturas','lacres','areaDestino','produtos'],
    IMPORTACAO:['faturas','lacres','statusAduaneiro','produtos'], OUTRA:['empresaOutra']
  },
  BR: {COLETA:[],DEVOLUCAO:['faturas','lacres'],TRANSFERENCIA:['faturas','lacres','origem'],MOV_PALLET:['faturas'],BR14:['faturas'],SERVICO:['empresaOutra']}
};
const CATALOGOS_ = {
  Produtos_v2:['Codigo','Nome','Status'],
  Transportadoras_v2:['Nome','Status']
};
function planilhaPais_(c) {
  const id = String(c.pais.PlanilhaID).trim();
  // A configuração do país já foi conferida no início da sessão.
  if (!FINALIDADES_[c.pais.Pais]) falhar_('PAIS_NAO_CONFIGURADO');
  return SpreadsheetApp.openById(id);
}
function conferirCabecalho_(sh, headers) {
  if (!sh || !sh.getLastRow()) falhar_('OPERACAO_NAO_PREPARADA');
  const row = sh.getRange(1,1,1,headers.length).getDisplayValues()[0];
  if (sh.getLastColumn() !== headers.length || !headers.every((h,i)=>row[i]===h)) falhar_('CABECALHOS_INVALIDOS');
}
/** Executar no editor como ADMINISTRADOR. Prepara apenas o país cadastrado do executor. */
function prepararOperacaoBase_() {
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try {
    const c=iniciarSessao_();
    if(c.usuario.Perfil!=='ADMINISTRADOR') falhar_('ACESSO_NEGADO');
    const ss=planilhaPais_(c);
    const schemas=Object.assign({Chegadas_v2:CHEGADA_HEADERS_,Motoristas_v3:MOTORISTA_HEADERS_},CATALOGOS_);
    Object.keys(schemas).forEach(nome=>{const sh=ss.getSheetByName(nome);if(sh&&sh.getLastRow())conferirCabecalho_(sh,schemas[nome]);});
    Object.keys(schemas).forEach(nome=>{
      const sh=ss.getSheetByName(nome)||ss.insertSheet(nome);
      if(!sh.getLastRow()) {sh.getRange(1,1,1,schemas[nome].length).setValues([schemas[nome]]).setFontWeight('bold');sh.setFrozenRows(1);}
    });
    SpreadsheetApp.flush();
    const mensagem='Operação preparada para '+c.pais.Pais+'. Cadastre produtos e transportadoras antes de registrar chegadas.';
    console.log(mensagem);
    return mensagem;
  } finally {lock.releaseLock();}
}
function catalogo_(ss,nome) {
  const sh=ss.getSheetByName(nome);conferirCabecalho_(sh,CATALOGOS_[nome]);
  if(sh.getLastRow()<2)return [];
  return sh.getRange(2,1,sh.getLastRow()-1,CATALOGOS_[nome].length).getDisplayValues()
    .filter(r=>r[r.length-1]==='ATIVO').map(r=>nome==='Produtos_v2'?{codigo:r[0].trim(),nome:r[1].trim()}:{nome:r[0].trim()})
    .filter(r=>r.nome&&(nome!=='Produtos_v2'||r.codigo));
}
function produtosChegada_(ss, c) {
  if (c.pais.Pais !== 'CO') return catalogo_(ss, 'Produtos_v2');
  const raw = propriedades_().getProperty('CATALOGO_CO');
  if (!raw) return catalogo_(ss, 'Produtos_v2');
  if (typeof catalogoExternoColombia_ !== 'function') falhar_('CATALOGO_ATUALIZACAO_INCOMPLETA');
  return catalogoExternoColombia_(raw);
}
function obterConfiguracaoChegadaBackend(codigo) {
  const r=contextoUnidade_(codigo),ss=planilhaPais_(r.contexto);
  conferirCabecalho_(ss.getSheetByName('Chegadas_v2'),CHEGADA_HEADERS_);
  return {regrasChecklist:regrasChecklistEntrada_(r.contexto.pais.Pais),regrasCO:r.contexto.pais.Pais==='CO'?CO_REGRAS_:null,destinos:r.contexto.pais.Pais==='BR'?destinosBR_(r.contexto,r.unidade):[],pais:r.contexto.pais.Pais,finalidades:FINALIDADES_[r.contexto.pais.Pais],
    oficial:r.contexto.usuario.Nome||r.contexto.email,
    operacaoBR:typeof brConfiguracaoPublica_==='function'?brConfiguracaoPublica_(ss,r.contexto,r.unidade):null,
    tag:r.contexto.pais.Pais==='BR'&&/IMIGRANTES/i.test(r.unidade.Codigo+' '+r.unidade.Nome),
    origens:r.contexto.origens.filter(u=>u.Codigo!==r.unidade.Codigo).map(u=>({codigo:u.Codigo,nome:u.Nome})),
    produtos:produtosChegada_(ss,r.contexto),transportadoras:typeof brTransportadoras_==='function'?brTransportadoras_(ss,r.contexto):catalogo_(ss,'Transportadoras_v2')};
}
function textoChegada_(v,field,max,required) {
  if(v!==undefined&&v!==null&&typeof v!=='string')falhar_('CAMPO_INVALIDO:'+field);
  const s=String(v||'').trim();
  if(required&&!s)falhar_('CAMPO_OBRIGATORIO:'+field);
  if(s.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s))falhar_('CAMPO_INVALIDO:'+field);
  return s;
}
function listaChegada_(v,field,required) {
  if(!Array.isArray(v)||v.length>100)falhar_('CAMPO_INVALIDO:'+field);
  const a=v.map(x=>textoChegada_(x,field,100,true));
  if(required&&!a.length)falhar_('CAMPO_OBRIGATORIO:'+field);
  if(new Set(a).size!==a.length)falhar_('ITENS_DUPLICADOS:'+field);
  return a;
}
function documentoChegada_(v,pais) {
  const s=textoChegada_(v,'documento',32,true).replace(/[.\s-]/g,'').toUpperCase();
  if(pais==='BR') {
    if(!/^\d{11}$/.test(s)||/^(\d)\1{10}$/.test(s))falhar_('DOCUMENTO_INVALIDO');
    for(let len=9;len<=10;len++){
      let sum=0;for(let i=0;i<len;i++)sum+=Number(s[i])*(len+1-i);
      const d=(sum*10)%11%10;if(d!==Number(s[len]))falhar_('DOCUMENTO_INVALIDO');
    }
  }else if(!/^[A-Z0-9]{4,24}$/.test(s))falhar_('DOCUMENTO_INVALIDO');
  return s;
}
function placaChegada_(v,pais,required,legada=false) {
  const s=textoChegada_(v,'placa',12,required).replace(/[\s-]/g,'').toUpperCase();
  if(!s)return '';
  const pattern=pais==='BR'?/^[A-Z]{3}(?:\d{4}|\d[A-Z]\d{2})$/:(legada?/^[A-Z0-9]{5,10}$/:/^(?:[A-Z]{3}\d{3}|[A-Z]{3}\d{2}[A-Z]?|[RS]\d{5})$/);
  if(!pattern.test(s))falhar_('PLACA_INVALIDA');return s;
}
function containerChegada_(v) {
  const s=String(v||'').replace(/\s/g,'').toUpperCase();
  if(!/^[A-Z]{3}[UJZ]\d{7}$/.test(s))falhar_('CONTAINER_INVALIDO');
  const letras={A:10,B:12,C:13,D:14,E:15,F:16,G:17,H:18,I:19,J:20,K:21,L:23,M:24,N:25,O:26,P:27,Q:28,R:29,S:30,T:31,U:32,V:34,W:35,X:36,Y:37,Z:38};
  let total=0;for(let i=0;i<10;i++)total+=(i<4?letras[s[i]]:Number(s[i]))*Math.pow(2,i);
  if((total%11)%10!==Number(s[10]))falhar_('CONTAINER_INVALIDO');return s;
}
function validarChegada_(d,c,ss,placasLegadas=false) {
  if(!d||typeof d!=='object'||Array.isArray(d))falhar_('REQUISICAO_INVALIDA');
  const pais=c.pais.Pais,fin=textoChegada_(d.finalidade,'finalidade',32,true);
  const campos=FINALIDADES_[pais]&&FINALIDADES_[pais][fin];if(!campos)falhar_('FINALIDADE_INVALIDA');
  const req=k=>campos.includes(k),out={finalidade:fin};
  out.documento=documentoChegada_(d.documento,pais);
  out.motorista=textoChegada_(d.motorista,'motorista',160,true);
  out.telefone=textoChegada_(d.telefone,'telefone',30,pais==='CO');
  if(out.telefone&&!/^\+?[\d\s().-]{7,30}$/.test(out.telefone))falhar_('CAMPO_INVALIDO:telefone');
  out.placa1=placaChegada_(d.placa1,pais,true,placasLegadas);out.placa2=placaChegada_(d.placa2,pais,false,placasLegadas);out.placa3=pais==='BR'?placaChegada_(d.placa3,pais,false):'';
  const placas=[out.placa1,out.placa2,out.placa3].filter(Boolean);if(new Set(placas).size!==placas.length)falhar_('PLACAS_DUPLICADAS');
  out.empresa=textoChegada_(d.empresa,'empresa',160,true);
  if(!req('empresaOutra')&&!placasLegadas&&!(typeof brTransportadoras_==='function'?brTransportadoras_(ss,c):catalogo_(ss,'Transportadoras_v2')).some(t=>t.nome===out.empresa))falhar_('TRANSPORTADORA_INVALIDA');
  out.seguridadeSocial=textoChegada_(d.seguridadeSocial,'seguridadeSocial',3,pais==='CO');
  out.infracao=textoChegada_(d.infracao,'infracao',3,pais==='CO');
  for(const k of ['seguridadeSocial','infracao'])if(out[k]&&!['SIM','NAO'].includes(out[k]))falhar_('CAMPO_INVALIDO:'+k);
  for(const k of ['ordemCarga','origem','comodato','destino','areaDestino','statusAduaneiro'])out[k]=req(k)?textoChegada_(d[k],k,160,true):'';
  if(out.origem===String(d.unidade||'').trim())falhar_('ORIGEM_INVALIDA');
  if(out.origem&&!c.origens.some(u=>u.Codigo===out.origem))falhar_('ORIGEM_INVALIDA');
  if(out.statusAduaneiro&&!['NACIONALIZADO','DEPOSITO_ADUANEIRO'].includes(out.statusAduaneiro))falhar_('CAMPO_INVALIDO:statusAduaneiro');
  for(const k of ['faturas','lacres','remitos','produtos'])out[k]=req(k)?listaChegada_(d[k]||[],k,pais!=='BR'||(fin==='TRANSFERENCIA'&&['faturas','lacres'].includes(k))):[];
  if(fin==='IMPORTACAO'&&out.faturas.length!==1)falhar_('CAMPO_INVALIDO:faturas');
  if(!out.faturas.length&&!req('lacreEntrada'))out.lacres=[];
  if(req('lacreEntrada'))out.lacres=[textoChegada_(d.lacreEntrada,'lacreEntrada',100,true)];
  if(out.produtos.length&&!(placasLegadas&&pais==='CO'&&propriedades_().getProperty('CATALOGO_CO'))){const codigos=produtosChegada_(ss,c).map(p=>p.codigo);if(out.produtos.some(p=>!codigos.includes(p)))falhar_('PRODUTO_INVALIDO');}
  out.container=req('container')?containerChegada_(d.container):'';
  out.containerConfirmado=req('container')&&d.containerConfirmado===true;
  if(req('container')&&!out.containerConfirmado)falhar_('CONTAINER_NAO_CONFIRMADO');
  out.observacao=textoChegada_(d.observacao,'observacao',2000,false);
  if(pais==='BR'&&d.finalidade==='SERVICO'&&d.versaoOperacaoBR!=='BR-3')falhar_('BR_ATUALIZACAO_NECESSARIA');
  if(typeof brValidarVisita_==='function'){const meta=brValidarVisita_(d,c,placasLegadas,ss);if(meta)out.operacaoBR=meta;}
  out.status=out.infracao==='SIM'||out.seguridadeSocial==='NAO'?'PENDENTE_AVALIACAO':'AGUARDANDO_ENTRADA';
  return out;
}
function celulaTexto_(v) {
  const s=String(v===undefined||v===null?'':v);
  // Defesa adicional contra fórmulas originadas em campos de texto.
  return /^[\s]*[=+@-]/.test(s)?"'"+s:s;
}
function rowsChegadas_(ss) {
  const sh=ss.getSheetByName('Chegadas_v2');conferirCabecalho_(sh,CHEGADA_HEADERS_);
  const rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,CHEGADA_HEADERS_.length).getDisplayValues():[];const ativos=typeof arqFiltrarAtivos_==='function'?arqFiltrarAtivos_(ss,rows):rows;return {sheet:sh,rows:typeof brAnexarVisitas_==='function'?brAnexarVisitas_(ss,ativos):ativos};
}
function resumoChegada_(row) {
  const timestamp=new Date(row[6]),localBR=['BR','CO'].includes(row[3])&&!isNaN(timestamp.getTime()),fusoResumo=row[3]==='CO'?'America/Bogota':'America/Sao_Paulo';
  return {id:row[0],solicitacao:row[1],unidade:row[4],status:row[5],chegadaUTC:row[6],data:localBR?Utilities.formatDate(timestamp,fusoResumo,'yyyy-MM-dd'):row[7],hora:localBR?Utilities.formatDate(timestamp,fusoResumo,'HH:mm:ss'):row[8],oficial:row[11],finalidade:row[12],documento:row[13],motorista:row[14],empresa:row[16],placa1:row[17],placa2:row[18],observacao:row[34]};
}
function registrarChegadaBackend(dados){return medirOperacao_('CHEGADA',dados,registrarChegadaCore_);}
function registrarChegadaCore_(dados,med) {
  const lock=LockService.getScriptLock();lock.waitLock(30000);med.marcar('trava');
  try {
    const r=contextoUnidade_(dados&&dados.unidade),c=r.contexto,ss=planilhaPais_(c);
    validarEstruturaV3_(ss,c.pais.Pais);med.marcar('acesso_estrutura');
    const key=textoChegada_(dados.solicitacao,'solicitacao',80,true);
    if(!/^[a-zA-Z0-9-]{16,80}$/.test(key))falhar_('REQUISICAO_INVALIDA');
    conferirNaoCancelada_(ss,key,c,r.unidade.Codigo,'CHEGADA');
    const arquivada=typeof arqReenvio_==='function'?arqReenvio_(ss,c,r.unidade.Codigo,'',key):null;
    const table=rowsChegadas_(ss),repetida=table.rows.find(row=>row[1]===key);
    // Reenvio já confirmado usa a regra original; autor, escopo e hash ainda precisam coincidir.
    const novo=validarChegada_(dados,c,ss,!!repetida||!!arquivada);
    if(novo.operacaoBR&&!brEstruturaPronta_(ss))falhar_('BR_PREPARACAO_NECESSARIA');
    if(dados.fotoLacre)falhar_('FOTO_NAO_APLICAVEL_CHEGADA');
    validarCadastroMotoristas_(ss);
    const hash=Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(Object.assign({},novo,{fotoLacre:validarFotoLacre_(dados.fotoLacre)})),Utilities.Charset.UTF_8));
    if(arquivada){if(arquivada.ref[1]!=='CHEGADA')falhar_('SOLICITACAO_CONFLITANTE');return arqConfirmarReenvio_(arquivada,hash,c,r.unidade.Codigo);}
    if(repetida){
      if(repetida[3]!==c.pais.Pais||repetida[4]!==r.unidade.Codigo||repetida[10]!==c.email||repetida[2]!==hash)falhar_('SOLICITACAO_CONFLITANTE');
      med.marcar('validacao_leitura');med.gravacaoIniciada=true;
      if(novo.operacaoBR)brSalvarVisita_(ss,repetida,novo.operacaoBR);
      atualizarMotorista_(ss,repetida);registrarVeiculosChegadaColombia_(ss,repetida);
      med.marcar('gravacao');
      atualizarViagemVisoes_(ss,c,repetida,eventosV3_(ss),!!dados.fotoLacre);med.marcar('relatorios');SpreadsheetApp.flush();med.marcar('confirmacao');
      return Object.assign(viagemPublica_(repetida,eventosV3_(ss)),{repetida:true});
    }
    const placas=[novo.placa1,novo.placa2,novo.placa3].filter(Boolean);
    const eventos=eventosV3_(ss),porViagem=indiceEventos_(eventos);
    const dentro=carretasPatio_(table.rows,eventos,c.pais.Pais);
    if(placas.some(p=>dentro.some(x=>x.placa===p))||table.rows.some(row=>{const estado=estadoViagem_(row,porViagem[row[0]]||[]).status;return row[3]===c.pais.Pais&&!['CONCLUIDO','RECUSADO'].includes(estado)&&(row[13]===novo.documento||placas.includes(row[17])||(estado!=='DENTRO_UNIDADE'&&row.slice(18,20).some(p=>p&&placas.includes(p))));}))falhar_('CHEGADA_ATIVA_EXISTENTE');
    const agora=new Date(),fuso=fusoOperacional_(c);
    const row=[novo.operacaoBR?'br-'+hashV3_({key,unidade:r.unidade.Codigo,autor:c.email}).replace(/[^A-Za-z0-9]/g,'').slice(0,40):Utilities.getUuid(),key,hash,c.pais.Pais,r.unidade.Codigo,novo.status,agora.toISOString(),
      Utilities.formatDate(agora,fuso,'yyyy-MM-dd'),Utilities.formatDate(agora,fuso,'HH:mm:ss'),fuso,c.email,c.usuario.Nome||c.email,
      novo.finalidade,novo.documento,novo.motorista,novo.telefone,novo.empresa,novo.placa1,novo.placa2,novo.placa3,novo.seguridadeSocial,novo.infracao,
      novo.ordemCarga,JSON.stringify(novo.faturas),JSON.stringify(novo.lacres),JSON.stringify(novo.remitos),novo.origem,novo.container,
      novo.containerConfirmado?'SIM':'',novo.comodato,JSON.stringify(novo.produtos),novo.destino,novo.areaDestino,novo.statusAduaneiro,novo.observacao];
    med.marcar('validacao_leitura');med.gravacaoIniciada=true;
    if(novo.operacaoBR){const snapshot=brBuscar_(ss,'Visitas_BR_v1',row[0],1)[0];if(snapshot){row[6]=snapshot[3];row[7]=Utilities.formatDate(new Date(row[6]),fuso,'yyyy-MM-dd');row[8]=Utilities.formatDate(new Date(row[6]),fuso,'HH:mm:ss');}brGuardarVisita_(ss,row,novo.operacaoBR);}
    table.sheet.getRange(table.sheet.getLastRow()+1,1,1,row.length).setNumberFormat('@').setValues([row.map(celulaTexto_)]);
    if(novo.operacaoBR)brSalvarVisita_(ss,row,novo.operacaoBR);
    atualizarMotorista_(ss,row);registrarVeiculosChegadaColombia_(ss,row);
    med.marcar('gravacao');
    atualizarViagemVisoes_(ss,c,row,eventos,!!dados.fotoLacre);med.marcar('relatorios');SpreadsheetApp.flush();med.marcar('confirmacao');return Object.assign(viagemPublica_(row,eventos),{repetida:false});
  } finally {lock.releaseLock();}
}
function listarChegadasBackend(codigo) {
  const r=contextoUnidade_(codigo),table=rowsChegadas_(planilhaPais_(r.contexto));
  const eventos=eventosV3_(planilhaPais_(r.contexto));
  return table.rows.filter(row=>row[3]===r.contexto.pais.Pais&&row[4]===r.unidade.Codigo).slice(-50).reverse().map(row=>viagemPublica_(row,eventos));
}
function buscarHistoricoChegadaBackend(codigo,filtro) {
  const r=contextoUnidade_(codigo),pais=r.contexto.pais.Pais;
  const documento=filtro&&filtro.documento?documentoChegada_(filtro.documento,pais):'';
  const placa=filtro&&filtro.placa?placaChegada_(filtro.placa,pais,true,true):'';
  if(!documento&&!placa)falhar_('FILTRO_OBRIGATORIO');
  const ss=planilhaPais_(r.contexto),eventos=eventosV3_(ss);
  const atuais=rowsChegadas_(ss).rows.filter(row=>row[3]===pais&&row[4]===r.unidade.Codigo&&
    ((documento&&row[13]===documento)||(placa&&(row.slice(17,20).includes(placa)||estadoViagem_(row,eventos).saida?.placaCavaloSaida===placa)))).slice(-20).reverse().map(row=>viagemPublica_(row,eventos));
  const antigos=typeof arqObservacoes_==='function'?arqObservacoes_(ss,r.contexto,[r.unidade.Codigo],{documento,placa}):[];return [...atuais,...antigos].sort((a,b)=>(b.chegadaUTC||'').localeCompare(a.chegadaUTC||'')).slice(0,20);
}

/** Cadastro compartilhado apenas entre unidades do mesmo país. */
const MOTORISTA_HEADERS_=['Pais','Documento','Motorista','Empresa','Telefone','AtualizadoUTC','UltimaViagem'];
function validarCadastroMotoristas_(ss){const sh=ss.getSheetByName('Motoristas_v3');if(sh&&sh.getLastRow())conferirCabecalho_(sh,MOTORISTA_HEADERS_);}
function atualizarMotorista_(ss,row){validarCadastroMotoristas_(ss);const sh=ss.getSheetByName('Motoristas_v3')||ss.insertSheet('Motoristas_v3');if(!sh.getLastRow()){sh.getRange(1,1,1,MOTORISTA_HEADERS_.length).setValues([MOTORISTA_HEADERS_]).setFontWeight('bold');sh.setFrozenRows(1);}const rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,MOTORISTA_HEADERS_.length).getDisplayValues():[];const index=rows.findIndex(x=>x[0]===row[3]&&String(x[1]).replace(/[.\s-]/g,'').toUpperCase()===row[13]);if(index>=0&&rows[index][5]>=row[6])return;const values=[row[3],row[13],row[14],row[16],row[15],row[6],row[0]];sh.getRange(index>=0?index+2:sh.getLastRow()+1,1,1,values.length).setNumberFormat('@').setValues([values.map(celulaTexto_)]);}
function buscarMotoristaBackend(codigo,documento){const r=contextoUnidade_(codigo),c=r.contexto,ss=planilhaPais_(c);const doc=documentoChegada_(documento,c.pais.Pais);validarCadastroMotoristas_(ss);const sh=ss.getSheetByName('Motoristas_v3');if(!sh||sh.getLastRow()<2)return null;const range=sh.getRange(2,2,sh.getLastRow()-1,1),matches=typeof range.createTextFinder==='function'?range.createTextFinder(doc).matchEntireCell(true).matchCase(true).findAll().map(x=>sh.getRange(x.getRow(),1,1,MOTORISTA_HEADERS_.length).getDisplayValues()[0]):sh.getRange(2,1,sh.getLastRow()-1,MOTORISTA_HEADERS_.length).getDisplayValues();const row=matches.find(x=>x[0]===c.pais.Pais&&x[1]===doc);return row?{documento:row[1],motorista:row[2],empresa:row[3],telefone:row[4]}:null;}



