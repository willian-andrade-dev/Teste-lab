# Arquivamento H1 — operação, recuperação e homologação

Implementação v0.31; arquivamento H1 introduzido na v0.28 e rotina diária adicionada sobre o commit 56cf979. Código e ensaios locais; **nenhuma planilha corporativa foi consultada, configurada ou esvaziada nesta entrega**.

Para volume diário maior, siga a atualização [v0.31 em grupos](ARQUIVAMENTO-GRUPOS.md) e o [roteiro TXT](../ATUALIZAR-ARQUIVAMENTO-GRUPOS.txt). Ela preserva H1 e acrescenta os módulos ArquivoLote.gs/ArquivoLoteDados.gs, sem novas abas/escopos. O caminho individual da v0.30 permanece para configurações sem grupo.

## Diagnóstico do código anterior

| Estrutura | Papel | Dependências e risco da remoção isolada |
|---|---|---|
| Chegadas_v2 | Fonte da viagem, identidade e dados específicos do país | Consultada integralmente por painéis, validações, estoque e histórico. Excluir apenas esta linha deixa eventos sem identidade/placas. |
| Eventos_v3 | Fonte de estados, decisões, vistorias, assinaturas e movimentos | Estoque e status eram reconstruídos em ordem de gravação. Retirar uma saída pode fazer reaparecer uma carreta retirada. |
| Fotos_v3 / Fotos_Saida_v1 / Fotos_Conjunto_CO_v1 | Metadados de imagens por etapa | São referências privadas ao Drive, ou imagens legadas. Excluir metadados sem preservar a relação quebra a conferência. |
| Controle_BR / Control_CO | Projeções reconstruíveis | Mover apenas estas linhas não reduz as fontes lidas pela aplicação. |
| Motoristas_v3 / Veiculos_CO_v1 | Cadastros atuais | Permanecem ativos; uma empresa atualizada no cadastro não altera fatos de viagens antigas. |
| Cadastros_CO_v1 | Comandos de pré-cadastro com idempotência | Permanece ativo, assim como cancelamentos, catálogos e configuração de acesso. |
| Solicitações `transf-…` / `receb-…` | Relação de uma saída BR com a viagem de destino | A origem fornece documentos, horário e foto. Uma origem concluída não basta para arquivar enquanto o destino estiver pendente. |

`rowsChegadas_`, `eventosV3_`, cálculo de pátio e busca de motorista liam seus conjuntos ativos. Nesta entrega as fontes encerradas são realmente retiradas desses conjuntos. A movimentação também deixa de ler duas vezes as chegadas na mesma requisição. Cadastros continuam separados; não se vincula permanentemente pessoa a veículo.

## Organização

Cada país tem uma base operacional já existente e um ou mais arquivos de histórico configurados **por ano do encerramento no fuso operacional**. Não há um arquivo por unidade. Uma cadeia de transferência pode atravessar anos; os índices guardam a partição de cada viagem.

Arquivos de código:

- `Arquivo.gs`: configuração, elegibilidade e compatibilidade individual.
- `ArquivoLote.gs`: seleção, fases, prazo e retomada de grupos.
- `ArquivoLoteDados.gs`: persistência compartilhada de faixas, pacotes e projeções.
- `ArquivoDados.gs`: persistência, pacotes, chaves, referências, observações e base do estoque.
- `ArquivoConsulta.gs`: consultas, projeções, diário analítico, retificações e restauração.
- `Historico.html`: consulta de gestão, filtros, paginação e download analítico. Não contém botões de remoção ou de configuração administrativa.

### Base operacional

`Arquivo_Indice_v1` encontra chaves por TextFinder exato, com diferenciação de maiúsculas: `V|viagem`, `R|tipo|solicitação`, `T|chave da transferência`. Guarda país, unidade, autor/hash, versão e localização do pacote. Somente V repete o resumo completo. R/T conservam metadados de controle. Busca por chave evita baixar todo esse índice para o JavaScript; TextFinder não é um índice SQL e não oferece promessa de custo constante.

`Arquivo_Lotes_v1` contém o progresso atual por viagem. `Arquivo_Auditoria_v1` conserva transições por ciclo. `Arquivo_Processando_v1` contém somente viagens em remoção/restauração e as oculta de leituras operacionais parciais. `Arquivo_Observacoes_v1` e uma projecao mantida pelo lease exclusivo do arquivamento, sem escritores da portaria; mantém até 20 resumos recentes por documento/placa/unidade; o histórico integral permanece nos arquivos anuais. Observações encerradas são informativas e conservam data/unidade.

`Arquivo_Ordem_v1` numera eventos ativos antes do arquivamento. O contador permanece nas propriedades; as sequências arquivadas vão no pacote. Isso conserva a ordem global original, inclusive quando dois eventos têm UTC igual. Entradas manuais de pátio permanecem ativas e auditáveis.

As tabelas técnicas criadas na operação ficam ocultas. Ocultar abas é organização visual, não um mecanismo de autorização.

### Histórico

| Aba | Autoridade |
|---|---|
| Pacotes_H1 | Fonte histórica oficial: JSON de viagem, eventos completos, ordem dos eventos, fotos e linha anterior de relatório. Dividido em partes de até 28.000 caracteres, sem cortar pares Unicode. |
| Manifestos_H1 | Identidade, versão, quantidade de partes, hash integral e esquema H1. |
| Consulta_H1 | Projeção de consulta paginada. A referência V operacional determina qual versão está publicada. |
| Relatorio_H1 | Projeção legível, uma linha por viagem atualmente arquivada; campos de Controle_BR ou Control_CO, versão e horário de arquivamento. Links privados clicáveis. IDs/versões ficam ocultos visualmente. |
| Analitico_H1 | Diário append-only de UPSERT, CORRECAO e DELETE, com confirmação e cursor. Sem documento, telefone, nome, fotos ou assinaturas por padrão. |
| Correcoes_H1 | Autor, justificativa, alterações e resultado de retificações analíticas. |
| Arquivo_Meta_H1 | País, ano e esquema proprietário da partição; impede reutilizar o arquivo em outro país/ano. |

Pacotes não são reescritos para atualizar uma projeção. Uma nova versão de fatos após restauração gera outro pacote. Fotos/assinaturas do Drive não são movidas, apagadas, recriadas ou publicadas.

## Configuração e primeiro uso

### 1. Atualizar o aplicativo

A partir da v0.27, substituir `Code.gs`, `Chegada.gs`, `Operacao.gs`, `Patio.gs`, `Colombia.gs`, `Cancelamentos.gs` e `Index.html`. Criar `Arquivo.gs`, `ArquivoDados.gs`, `ArquivoConsulta.gs`, `ArquivoLote.gs`, `ArquivoLoteDados.gs` e o HTML `Historico.html`. `Estilos.html` já deve existir no projeto. Se já instalou a v0.28/v0.29/v0.30, substituir Arquivo.gs, ArquivoDados.gs, ArquivoConsulta.gs e Index.html; criar os arquivos Script ArquivoLote.gs e ArquivoLoteDados.gs. Preserve IDs, propriedades e históricos. Não precisa repetir a preparação H1. Para habilitar grupos, alterar os parâmetros e simular/revisar novamente, conforme o roteiro TXT.

Salvar e publicar **Deploy → Manage deployments → Edit → Version → New version → Deploy**. Conferir **teste 0.31** na operação. Implantação antiga continua executando código antigo mesmo depois de salvar os arquivos.

O manifesto padrão mantém os três escopos anteriores e permite preparar, simular e executar manualmente. Para os gatilhos opcionais, substituir appsscript.json pelo conteúdo de [appsscript-periodico.json](appsscript-periodico.json), que acrescenta somente `https://www.googleapis.com/auth/script.scriptapp`. Autorizar no editor antes de configurar a rotina; a implantação pode solicitar novo consentimento dos usuários. Não há ampliação dos escopos de planilhas/Drive ou alteração de compartilhamentos. Políticas da organização podem exigir intervenção do administrador Google.

### 2. Criar/configurar os arquivos de histórico

Criar arquivos vazios distintos, por exemplo `Logistica_Historico_BR_2026` e `Logistica_Historico_CO_2026`, conforme a política de acesso já usada para cada país. A conta de execução precisa ler/gravar os arquivos. Se o web app executar como cada usuário, o acesso ao histórico deve seguir essa mesma política para consultas e reenvios. Não tornar público.

No editor, **Project Settings → Script properties**, cadastrar os valores JSON abaixo, substituindo os marcadores por IDs reais (trecho entre `/d/` e `/edit`):

`ARQUIVAMENTO_BR`

```json
{"historicos":{"2026":"ID_HISTORICO_BR_2026"},"modo":"DIARIO","retencaoDias":0,"horaInicio":0,"horaFim":4,"lote":50,"limiteMs":180000,"intervaloMinutos":5,"ativo":false,"grupo":5}
```

`ARQUIVAMENTO_CO`

```json
{"historicos":{"2026":"ID_HISTORICO_CO_2026"},"modo":"DIARIO","retencaoDias":0,"horaInicio":0,"horaFim":4,"lote":50,"limiteMs":180000,"intervaloMinutos":5,"ativo":false,"grupo":5}
```

- **Política diária recomendada:** `modo:"DIARIO"`, `retencaoDias:0` fecha o **dia local anterior**. À meia-noite, viagens encerradas até 23:59:59 do dia anterior tornam-se candidatas, sem exigir 24 horas desde a saída. Viagens encerradas no dia atual ficam para a próxima madrugada. Todos os impedimentos de dependência, integridade e transferência continuam valendo.
- **Janela noturna:** `horaInicio:0`, `horaFim:4` permite iniciar lotes de 00:00 inclusive até 04:00 exclusive. Horas inteiras; início menor que fim, sem atravessar a meia-noite. Brasil usa `America/Sao_Paulo`; Colômbia usa `America/Bogota`, independentemente do projeto/dispositivo. O próprio horário de encerramento determina a partição anual, inclusive na virada do ano.
- **Compatibilidade:** propriedades antigas sem `modo` continuam em `INTERVALO`, com a revisão anterior preservada. A ausência de `retencaoDias` ainda assume 30; valores positivos mantêm a janela corrida em múltiplos de 24h. Não há alteração automática nas propriedades reais. Para adotar o fechamento diário, substituir o JSON pelo modelo acima, simular/revisar novamente e reconfigurar a rotina.
- Zero **não significa apagar sem segurança**: significa transferir encerradas de dias anteriores para o histórico verificado. A base continuará contendo viagens abertas, dependências, cadastros e índices técnicos.
- `grupo`: 1–5 viagens; modelo 5. Ausente assume 1 e mantém revisão/caminho individual.
- `lote`: 1–100 confirmações por execução; modelo 50 em vários grupos pequenos. Omitido mantém 3.
- `limiteMs`: 1.000–180.000 ms; modelo 180.000, padrão omitido 20.000. Confere prazo/reserva entre grupos/fases e conserva progresso para retomada. Não interrompe chamada em andamento.
- `intervaloMinutos`: 5, 10, 15, 30 ou 60; modelo 5. Fora da janela, confere proprietário/propriedades/relógio sem abrir planilhas. Dentro dela, revalida identidade/escopo antes das bases. A rotina é opcional e começa desativada.
- Adicionar novos anos ao mapa `historicos` e executar a preparação. **Não substituir o ID de um ano já utilizado**: isso exige uma migração de partição, não é um ajuste de configuração comum.
- Não usar arquivos operacionais, de controle, compartilhados entre países ou já pertencentes a outro ano.
- Não copiar do exemplo IDs de testes como `histBR`/`histCO`; eles só existem na suíte simulada.

### 3. Preparar e revisar — ADMINISTRADOR do país inteiro

No aplicativo, selecionar primeiro Brasil ou Colômbia com a mesma conta que será usada no editor. O usuário precisa ser ADMINISTRADOR e estar autorizado a todas as unidades ativas do país: o checkpoint e as cadeias são compartilhados entre unidades. Não são concedidas novas unidades automaticamente.

Executar no editor, nesta ordem, **em cada país**:

1. `prepararArquivamento()` — cria/valida abas e sequências; conserva fontes. Não remove viagens nem habilita gatilhos.
2. `simularArquivamento()` — leitura sem alteração de fontes/histórico. Para visualizar o objeto no log, usar o auxiliar abaixo.
3. Conferir país, destinos anuais, elegíveis, impedidos, amostra, volume do próximo lote e código `revisaoParaAprovar`.
4. Cadastrar esse código na propriedade `ARQUIVO_REVISAO_BR` ou `ARQUIVO_REVISAO_CO`.
5. Executar `executarGrupoArquivamento()` para homologar até cinco viagens sem reescrever a configuração revisada.
6. Executar `consultarLotesArquivamento()` e `reconciliarArquivamento()`; conferir também o relatório e o estoque.

O editor não mostra automaticamente o valor retornado. Pode-se criar temporariamente este auxiliar, selecioná-lo no menu e executar:

```js
function conferirSimulacaoArquivo() {
  console.log(JSON.stringify(simularArquivamento(), null, 2));
}
```

O país escolhido respeita a sessão anterior (ou o país padrão sem sessão). Conferir sempre o país retornado. A sessão operacional continua com quatro horas; a manutenção exige autorização administrativa atualizada.

### 4. Ativar/desativar rotina

Somente após revisão, homologação e autorização do manifesto opcional, alterar `ativo` para `true` e executar `configurarRotinaArquivamento()` pelo editor do administrador responsável. Há um dono registrado por país e somente um gatilho daquele dono para o handler. Nova execução da configuração não duplica gatilhos.

O gatilho periódico é mantido para escoar vários lotes na mesma madrugada e retomar falhas, sem criar gatilhos de continuação independentes. Não é uma única execução limitada a três viagens por dia. A primeira verificação acontece depois da virada conforme o relógio do Google; **não há garantia de disparo exato às 00:00**. Um lote admitido antes de 04:00 pode terminar depois desse horário. Chamadas manuais de `executarLoteArquivamento()` permanecem disponíveis ao administrador fora da janela, com a mesma política de retenção e revisão.

Se o volume, tempo dos serviços, falhas, quota ou dependências impedirem concluir a limpeza na madrugada, os dados ficam preservados e serão retomados em outra verificação/noite. `simularArquivamento()` mostra o saldo elegível e os impedimentos; `consultarLotesArquivamento()` mostra falhas. Conferir na homologação o volume diário, o saldo pela manhã e os tempos reais antes de ajustar lote/janela. Isso reduz volume operacional, mas não garante planilha literalmente vazia nem ausência de lentidão.

Referência do relógio: [Google — gatilhos instaláveis](https://developers.google.com/apps-script/guides/triggers/installable#time-driven_triggers).

Os handlers `arquivarBrasilAgendado_` e `arquivarColombiaAgendado_` são privados para `google.script.run`. Usam a identidade efetiva do criador do gatilho e revalidam domínio, cadastro, perfil e unidades. Não dependem de sessão web que expire em quatro horas. Se a conta perder acesso, o trabalho é recusado.

Para desativar: `ativo:false` e executar novamente `configurarRotinaArquivamento()`. Mudanças de política, janela, grupo, lote, tempo, intervalo ou partições exigem repetir a simulação e substituir o código de revisão. Alterar somente `ativo` não muda esse código.

Não apagar `ARQUIVO_SAL_*`, `ARQUIVO_SEQUENCIA_*`, índices, bases ou auditoria. `ARQUIVO_LEASE_*` é uma reserva temporária do trabalhador, não um cache descartável. A expiração de oito minutos ultrapassa o limite normal de seis minutos de uma execução do Apps Script e impede tomada concorrente enquanto uma execução ainda poderia estar viva. Os limites devem ser reavaliados se a plataforma mudar.

## Elegibilidade e fluxo de execução

Uma viagem precisa de estado terminal comprovado por eventos, idade mínima, identidade consistente, UTCs válidos/cronologia comprovada, chaves únicas e partição disponível. Rejeição com entrada física anterior é conservadoramente impedida. Cancelamentos sem viagem permanecem no registro de cancelamentos. Registros legados apenas marcados como concluídos, sem evento terminal, são sinalizados para conferência; não se inventa uma saída.

Para saída BR interna, a viagem recebida precisa existir e estar elegível, ou já estar arquivada. Isso vale recursivamente para cadeias. Ciclos, recebimento ausente, destino aberto ou encerramento recente impedem a origem. Dados de origem já arquivados são localizados pela referência T, validando a relação com o destino autorizado.

```mermaid
flowchart TD
  A[Preparado] --> B[Cópia verificada]
  B --> C[Remoção em andamento]
  C --> D[Concluído]
  B --> E[Conflito: fonte mudou]
  E --> F[Reavaliação administrativa]
  F --> A
```

A captura e a validação final usam o mesmo ScriptLock das movimentações. O pacote é copiado fora desse lock, com um trabalhador por país controlado por lease persistente. Antes de remover, o servidor relê a cópia, confere partes/hash e revalida fonte/versão/elegibilidade/configuração.

O sistema publica índices de reenvio e o estado de processamento antes de retirar linhas. A remoção verifica o conteúdo de cada linha encontrada por identidade, em ordem de exclusão descendente; não reutiliza números antigos de linha. Uma retomada aceita itens já removidos, mas recusa um item remanescente alterado. Os índices permitem confirmar reenvios originais sem executar outra transferência, upload ou movimentação.

Não há transação atômica entre arquivos. Durante falha parcial, uma consulta pode indicar processamento pendente/omitir temporariamente a projeção; a fonte completa já está no pacote conferido. O histórico só publica a versão referenciada como ARQUIVADO. O diário analítico para no primeiro evento ainda não confirmado, sem avançar o cursor e perder sua atualização.

## Estoque de carretas

A v0.30 reutiliza o checkpoint verificado quando todos os eventos da viagem a remover ja estao anteriores ao marcador. Eventos posteriores continuam sendo aplicados. Se a viagem possui eventos posteriores ao marcador, cria/confronta uma nova base antes de remover. A restauracao continua forçando um novo checkpoint. Isso evita regravar a mesma base para cada viagem de um lote, sem perder carretas deixadas ou retiradas por outros registros.


Antes de excluir eventos, o sistema calcula o estoque completo sob lock e grava o slot inativo A/B. Confere hash/quantidade e publica um evento PATIO_CHECKPOINT. Somente depois passa a remover fontes. O pátio parte desse checkpoint e aplica apenas movimentos posteriores.

Isso preserva tanto uma carreta deixada por uma viagem encerrada quanto uma carreta já retirada por outra viagem. Restaurar eventos antigos não os aplica novamente ao estoque: a restauração conserva o estoque anterior e publica outro checkpoint antes de liberar a viagem restaurada.

O marcador é a autoridade de qual slot está válido. Corrupção ou falta da base bloqueia a leitura, em vez de apresentar estoque presumido. Não limpar slots/marker manualmente. Leituras concorrentes com a troca de slot podem precisar repetir a atualização se detectarem uma versão inconsistente.

## Falhas, retomada e reversão

| Situação | Resultado e ação |
|---|---|
| Cópia falhou, antes/depois de gravar partes | Fonte permanece; repetir `executarLoteArquivamento()` usa as mesmas chaves/versão. |
| Hash, referência de foto ou acesso ao histórico inválido | Não iniciar remoção; corrigir acesso/integridade e repetir. Não editar hashes para forçar aprovação. |
| Fonte mudou durante a cópia | Lote CONFLITO; original preservado. Conferir e chamar `reavaliarConflitoArquivamento(unidade,id)`, depois executar lote para capturar nova versão. Cópia anterior permanece para rastreabilidade. |
| Remoção interrompida | Estado REMOVENDO e pacote preservado; repetir o lote. Não descartar o job ou os índices. |
| Mudança de configuração durante execução | Recusada antes da remoção. Restaurar a configuração correspondente ou planejar migração, sem remapear um ano utilizado. |
| Restauração interrompida | Repetir `restaurarViagemArquivada(unidade,id)`. O arquivador não passa por cima de um job RESTAURANDO. |
| Desfazer um arquivamento | Usar restauração, não apagar o pacote. Relatório histórico é retirado; fontes/relatório ativo voltam; diário publica DELETE. |
| Retificar análise | `corrigirAnaliticoHistoricoBackend` cria CORRECAO auditada; não reescreve viagem, horários, assinatura ou foto originais. |

Funções com parâmetros podem ser chamadas por um auxiliar temporário no editor:

```js
function restaurarTesteArquivo() {
  console.log(restaurarViagemArquivada('BR-JAGUARE', 'ID_REAL_DA_VIAGEM'));
}
```

Restauração exige ADMINISTRADOR do país inteiro e conserva o estado final original; não reabre automaticamente uma viagem concluída para entrada física. Reenvio repetido da restauração não duplica linhas. Novo arquivamento produz novo UPSERT. Retificações analíticas pertencem ao diário da versão; um novo UPSERT após restauração/rearquivamento volta a refletir os fatos capturados nessa nova publicação.

## Consulta e exportação

Para gestor/administrador, abrir o mesmo endereço publicado acrescentando `?page=historico` (ou `&page=historico` se já houver parâmetros). A seleção contém somente unidades autorizadas, inclusive acesso multipaís. Há temas claro/escuro e PT/ES/EN.

Filtros: ano, período de encerramento, empresa, motorista, documento, placa, finalidade e estado final. A consulta é paginada; examina no máximo 2.000 linhas da projeção por chamada e retorna até 100 resultados. Uma página sem resultados pode ter próximo cursor. O ano é explícito: consultar mais de um ano requer repetir nas partições correspondentes. Datas de formulário usam calendário do país; os campos `inicioUTC`/`fimUTC` da API aceitam instantes ISO.

A pesquisa rápida já existente por documento/placa e as observações colombianas incorporam até 20 resumos indexados sem abrir todo o histórico. Para dados mais antigos, usar a consulta histórica. Reenvios, detalhe integral e fotos carregam somente o pacote/partição necessários, depois da autorização de país/unidade.

APIs:

```js
consultarHistoricoBackend('CO30', {ano:'2026', empresa:'Empresa', inicioData:'2026-11-01', fimData:'2026-11-30', cursor:0, limite:50});
obterRegistroHistoricoBackend('CO30', 'ID_REAL');
exportarAnaliticoHistoricoBackend('CO30', {ano:'2026', cursor:0, limite:100});
```

A exportação analítica é restrita a GERENTE/ADMINISTRADOR e corresponde à unidade/ano selecionados, independentemente dos filtros de pesquisa visual. Baixar páginas até `proximoCursor:null`, guardando `cursor`. Não avançar manualmente sobre uma pendência. O envelope inclui país, unidade, ano, início/fim de cursor e eventos; o cursor pertence à partição/unidade e é uma posição, não uma contagem de viagens.

Retificação analítica administrativa, com justificativa e solicitação estável:

```js
corrigirAnaliticoHistoricoBackend('CO30','ID_REAL',{
  solicitacao:'CHAVE_UNICA_COM_PELO_MENOS_16_CARACTERES',
  motivo:'Classificação conferida com a logística',
  alteracoes:{empresa:'Nome conferido',tipoCarga:'Paletes'}
});
```

Campos permitidos: empresa, finalidade válida do país e tipoCarga. Mudança de horário/documento/foto não é uma retificação analítica aceita. A fonte histórica oficial continua intacta.

O utilitário local utiliza somente a biblioteca padrão Python:

```sh
python ferramentas/importar_analitico.py --banco analitico.sqlite --csv viagens.csv pagina-0.json pagina-100.json
```

Reconhece reimportações, retificações e DELETE; recusa sequência com conteúdo divergente e página inicial ausente. Aplica tudo em transação SQLite. O banco mantém os valores exatos; CSV protege textos interpretáveis como fórmulas. Consultas SQL passam a ser possíveis sem pressionar a planilha operacional:

```sql
SELECT empresa, COUNT(*) AS viagens,
       AVG(carga_descarga_estimada_min) AS media_carga_descarga_min
FROM viagens
WHERE pais = 'BR' AND unidade = 'BR-JAGUARE'
  AND saida_utc >= '2026-11-01T00:00:00.000Z'
  AND saida_utc <  '2026-12-01T00:00:00.000Z'
GROUP BY empresa;
```

## Métricas e futura análise

Por definição operacional acordada, `tempoCargaDescargaEstimadoMin` usa **entrada física registrada pelo vigilante até saída registrada pelo vigilante**. Também se preserva `permanenciaMin`. O método é `ENTRADA_SAIDA_VIGILANTE_V1`, para não misturar esse intervalo com medições diretas futuras do empilhador. Quando houver início/fim efetivos, criar outra versão de método e conservar o significado histórico dos registros anteriores.

Viagem usa saída da origem → confirmação na portaria do destino; espera usa chegada → entrada. Retenção por divergência só é calculada em intervalos RETER → APROVAR/REJEITAR identificados. Sem intervalo, retorna null; não preenche lacunas com zero. Transferências automáticas legadas sem evento CONF_CHEGADA recebem qualidadeChegada=LEGADO_SEM_CONFIRMACAO_PORTARIA e não geram chegada, espera ou tempo de viagem analíticos presumidos. Retenção e espera podem se sobrepor e não devem ser somadas como etapas independentes sem análise.

Ainda faltam horário agendado/tolerância para rotular atraso de compromisso e eventos de início/fim de carga/descarga para medição direta. Duração longa não identifica automaticamente o responsável: fila, doca, documentação e operação interna podem interferir. Nenhum modelo de ML ou decisão automática foi implementado.

## Caminho individual compatível (v0.30)

Esta seção descreve o caminho com grupo ausente/1; o caminho em grupos está documentado na v0.31 vinculada acima.

1. Sob ScriptLock, selecionar/capturar a versao. Copiar e conferir pacote fora do lock com lease duravel por pais.
2. Sob ScriptLock, revalidar, preparar/reutilizar checkpoint verificado, persistir REMOVENDO, indices e ocultacao; remover somente as fontes correspondentes. Confirmar a gravacao antes de liberar.
3. Fora do ScriptLock, ainda com o lease, atualizar a projecao de observacoes, consulta, relatorio e diario analitico; confirmar o diario. A viagem segue REMOVENDO. A portaria pode gravar outras viagens; reenvios dessa viagem consultam o pacote verificado. Nenhum desses passos publica novamente a viagem na operacao.
4. Sob ScriptLock, conferir lease/configuracao, publicar indice ARQUIVADO, limpar ocultacao e registrar CONCLUIDO. Uma interrupcao antes disso conserva o job REMOVENDO e repete a publicacao idempotentemente.

O diario analitico pode ficar confirmado antes da publicacao final do indice V: nessa etapa as fontes ja foram removidas e o job segue recuperavel. A consulta historica usa V para visibilidade; o diario representa fatos ja preservados, sem dupla contagem com fontes ativas. Uma falha depois do ACK e antes da confirmacao final e coberta por teste de retomada. Restauracao/correcao continuam usando o lease; nao podem disputar a particao com o arquivador. A restauracao administrativa ainda tem trabalho historico dentro do ScriptLock e deve ser usada em manutencao.

Escritas de linhas contiguas de indices, partes e observacoes usam matrizes; buscas por chave conservam TextFinder exato, case sensitive, e baixam apenas linhas encontradas. Nao se troca o lock comum por UserLock, nem se usa cache como controle de progresso. Estados H1, identificadores, revisoes de configuracao e particoes anteriores sao compativeis; nenhum dado precisa ser apagado ou recriado para atualizar.

## Desempenho e limites conhecidos

Ensaio de código real com Sheets simulado: após arquivar 61 viagens, o painel leu **4.188 → 722 células**, com **4 → 4 leituras**; não abriu partições históricas. Não mede latência Google nem o custo interno de TextFinder. Relatório reproduzível: `VALIDACAO-ARQUIVAMENTO-DESEMPENHO.json`.

Logs ARQUIVO_LOCK separam espera e duracao exclusiva e identificam fase (SELECAO, CAPTURA, MARCAR_COPIA, LIMPEZA, CONFIRMACAO). ARQUIVAMENTO_LOTE imprime quantidade, duracao de processamento e motivoParada (LIMITE_LOTE, ORCAMENTO_TEMPO ou SEM_CANDIDATO). ARQUIVAMENTO_H1 inclui copiaConferenciaMs, limpezaProtegidaMs, projecoesForaLockMs e confirmacaoProtegidaMs; as etapas protegidas incluem a espera para obter o lock. Esses valores permitem comparar execucoes Google sem inferir a causa somente pelo numero de viagens. ARQUIVAMENTO_H1 registra contagens de fontes removidas; retorno do lote registra duração. A cópia de pacotes e a conferência de arquivos ficam fora do lock operacional. A confirmacao/limpeza de uma viagem, indices de controle e checkpoint ainda usam o ScriptLock compartilhado com BR/CO. Relatorios, projecao de observacoes e diario analitico da rotina principal ficam fora dele, serializados pelo lease. Pacotes com muitos eventos ou bases de pátio grandes podem tornar essa etapa mais longa; homologar os tempos e diminuir lote/frequência antes de uso amplo.

Índices de idempotência/auditoria crescem com o uso. Não se deve apagá-los por idade para ganhar espaço. Histórico anual, resumos somente em V, observações recentes limitadas e buscas exatas reduzem o custo; para volumes maiores será necessário particionar/migrar o ledger e consultas para armazenamento com índices reais. Esta versão não promete escalabilidade ilimitada nem capacidade comprovada para 50–100 usuários.

A rotina padrão admite no máximo 3 viagens por execução a cada 15 minutos quando habilitada; o orçamento pode encerrar antes disso. Monitorar se o número elegível cresce mais que a taxa processada. Ajustar lote/intervalo dentro dos limites ou mudar a infraestrutura. Não resolver acúmulo removendo o lock ou os controles de reenvio.

Comparacao de chamadas na mesma fixture de uma viagem com dois eventos, assinaturas e foto: total **509 → 382**, dentro do lock **439 → 282**, gravacoes de historico dentro do lock **11 → 0**. Resultado em VALIDACAO-ARQUIVAMENTO-CHAMADAS.json; baseline congelado do commit 349fadf em testes/apoio/arquivamento-chamadas-v029.json. A instrumentacao inclui metadados, leituras, escritas, TextFinder e flush do mock: **nao sao RPCs reais, segundos, nem garantia de ganho percentual no Google**. O total de flush subiu de 9 para 10 para tornar explicita a barreira de publicacao fora do lock. O ganho real depende de latencia/volume e deve ser medido no lote seguinte; nao aumentar lote/orcamento automaticamente.

## Homologação e limites da entrega

1. Usar cópias de testes dos arquivos operacionais e partições; cadastrar ADMINISTRADOR com o país correto.
2. Criar uma viagem concluída ontem, outra aberta, outra concluída hoje e uma transferência pendente. Com `DIARIO`/retenção zero, conferir a elegibilidade antes/depois da meia-noite local, os impedimentos e a janela 00–04. Revisar a simulação antes de ativar e verificar mais de um lote e o saldo pela manhã.
3. Conferir relatório, foto, duas assinaturas, observação e cadastro antes/depois de um lote.
4. Deixar carreta A, retirar B; posteriormente retirar A com outro motorista. Arquivar em ambas as ordens e confirmar estoque.
5. Conferir que transferência aberta impede origem; finalizar destino e arquivar, inclusive em anos distintos. Consultar documentos/foto no destino.
6. Reenviar a solicitação original; deve confirmar sem outra viagem/foto. Outra identidade ou conteúdo deve ser recusado.
7. Simular falha em cópia/limpeza em ambiente de teste, repetir o lote e reconciliar. Não alterar fontes corporativas para forçar uma simulação.
8. Restaurar a viagem e conferir estoque, relatório ativo e DELETE analítico; rearquivar e conferir UPSERT.
9. Consultar com gestor de BR/CO e tentar unidade sem permissão. Conferir filtros/datas em tablet retrato/paisagem, idiomas e temas.
10. Importar páginas JSON, reaplicar a mesma página, retificar empresa/tipoCarga e conferir o SQLite/CSV.

Foram executados testes Node/DOM/Google simulados e testes SQLite locais. O roteiro Chromium existe em `testes/visual/historico.cjs`, mas o executável local estava incompleto e o download retornou HTTP 403; não há validação visual real concluída. Não houve acesso às planilhas reais, Drive corporativo, execução real de gatilhos ou tablet físico. Configuração dos IDs, consentimento, revisão da primeira simulação e homologação são dependências externas.

Referências primárias usadas para conferir contratos da plataforma:

- https://developers.google.com/apps-script/reference/spreadsheet/text-finder
- https://developers.google.com/apps-script/reference/lock/lock-service
- https://developers.google.com/apps-script/reference/base/session
- https://developers.google.com/apps-script/guides/html/communication#private_functions
- https://developers.google.com/apps-script/reference/script/clock-trigger-builder
- https://developers.google.com/apps-script/guides/services/quotas
