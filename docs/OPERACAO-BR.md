## Revisão v0.39 — EHS e correções

O fluxo acordado nesta revisão mantém a decisão com GERENTE/ADMINISTRADOR: retenção pela portaria envia solicitação ao EHS; após a resposta, o gestor usa os links do e-mail para abrir a decisão autenticada. Nome, referência da resposta e justificativa são obrigatórios, sem anexo. O conteúdo da resposta é conferido manualmente, sem leitura de Gmail. Abrir link não decide; requisição antiga, perfil e unidade são revalidados. Aprovação não supera integração/bloqueios nem confirma presença física.

Portaria/gerente/admin corrigem ajudantes de serviço entre chegada e entrada, com motivo, antes/depois e autoria em CORR_AJUDANTES. Snapshot original permanece. Grupo alterado invalida autorização anterior e gera novo pedido EHS se estava retido. Na saída, troca do cavalo exige motivo e nova conferência; conflitos de placa/estoque são recusados. Histórico e transferência preservam chegada e saída efetiva, inclusive H1.

Destinatários são EmailEHS e EmailGestores, à direita da aba Unidades do controle; preparação aditiva e envio MailApp separados. Instruções atuais: [ATUALIZAR-FLUXOS-AUDITADOS.txt](../ATUALIZAR-FLUXOS-AUDITADOS.txt). Testes de código não comprovam entregabilidade nem o tablet real.

---

## Revisão de saída v0.35

Instalar BrasilUI.html, Index.html e Estilos.html juntos e publicar New version. Não altera esquemas, propriedades, permissões, eventos ou conteúdo de comandos pendentes. Não limpar armazenamento do navegador.

CPF inválido de ajudante é validado localmente pelo dígito verificador e recebe aviso específico associado ao campo. Não se confunde com origem indisponível; resposta atrasada anterior é ignorada após nova digitação.

Conferência das placas aparece primeiro na saída BR. Cada carreta tem Trocar/Concluir na mesma linha; o seletor técnico antigo de troca permanece oculto como adaptador do contrato de gravação/reenvio. O seletor local oferece somente placas do pátio e Sem carreta (para deixar a carreta na unidade). A inclusão de segunda carreta usa + no mesmo grupo. Confirmar a placa alterada é obrigatório; placas não alteradas mantêm suas confirmações. Carreta ausente mantém o reconhecimento obrigatório da divergência. O servidor e a consulta final do pátio continuam validando disponibilidade e duplicidade.

A política atual não permite trocar o cavalo livremente: não há botão que sugira essa permissão. Prestadores continuam sem troca pelo estoque. O fluxo colombiano usa os controles anteriores.

Layout BR com duas colunas a partir de 560 px, uma coluna abaixo disso. Notas e lacres compartilham a linha; foto permanece junto aos lacres, antes do checklist. Observação tem altura inicial menor e continua permitindo texto completo.

Homologação: CPF errado de ajudante não deve consultar servidor; corrigir deve permitir consulta. Abrir saída com duas carretas, conferir ambas e trocar uma; só a confirmação alterada deve ser pedida novamente. Verificar placa ausente, seleção duplicada, saída sem carreta, + segunda carreta, serviço, vazio, foto obrigatória e alternância para CO. Conferir retrato/paisagem e temas no tablet.

Reversão: restaurar os três arquivos da versão anterior juntos e publicar New version. Nenhuma linha de planilha foi modificada nesta revisão. Roteiro visual atualizado, mas não executado por ausência de Chromium funcional.

---

## Revisão de interface v0.34

Substituir BrasilUI.html, Estilos.html, Index.html, OperacaoBR.gs e Chegada.gs juntos; publicar New version. Sem alteração de esquema, nova preparação ou propriedades. Não limpar fila pendente.

- Ocupação no HUD de carretas, apenas número/capacidade; inclusão física continua no botão + existente.
- Ícone vermelho de pessoa com corte ao lado do documento, com nome acessível e alvo de toque de 44 px; permissões mantidas. Documento inválido deve ser corrigido antes de abrir bloqueio.
- Ajudantes em seção própria: botão + na cabeceira, documento/nome corretos, remover na cabeceira de cada cartão e bloquear ao lado do documento.
- Janela de bloqueio com motivo, prazo identificado e ações separadas. Avisos sem conteúdo não ocupam espaço; mensagens de erro/bloqueio continuam disponíveis.
- Categoria sem escolha manual. Para novos envios sem categoria, servidor usa Pessoas_BR_v1; sem cadastro categorizado, MOTORISTA. O snapshot da visita prevalece em reenvios. Contrato antigo explícito continua aceito para preservar solicitações já persistidas; categoria não concede permissão.
- Transportadoras mantêm sua fonte existente. Não há origem nova de fornecedores configurada nem classificação presumida pelo texto da empresa. Serviço mantém empresa livre até conexão de origem homologada.

Homologar em tablet: abrir chegada/coleta e conferir contador no HUD; selecionar serviço, adicionar/remover dois ajudantes; conferir rótulos e ícones; abrir bloqueio com documento válido e cancelar; enviar serviço e transporte e verificar estoque; alternar tema/país e conferir que Colômbia permanece com seu fluxo. Não criar bloqueios em pessoas reais apenas para testar.

Testes simulados não comprovam aparência no tablet. Roteiro de navegador atualizado em testes/visual/br-operacional.cjs; não executado nesta revisão por falta de Chromium funcional.

---

# Operação brasileira BR-3 — instalação e decisões

Implementação sobre a v0.32, sem alteração nos cabeçalhos de Chegadas_v2, Eventos_v3 ou no esquema H1 existente. O pacote histórico passa a admitir o campo opcional `operacaoBR`. Nenhuma planilha corporativa, Drive ou Forms real foi acessado nesta entrega.

## Diagnóstico das fontes e dependências

| Fonte | Responsabilidade | Tratamento nesta versão |
|---|---|---|
| Usuarios/Paises/Unidades, na planilha de controle | Acesso, país, perfil, unidades e arquivos autorizados | Preservada sessão de quatro horas; consultas operacionais não reabrem o controle. |
| Chegadas_v2 | Snapshot imutável de pessoa, empresa, placas e finalidade | Mantém 35 colunas e hash; novos comandos BR-3 incluem metadados no hash. |
| Eventos_v3 | Estado, entrada/saída física, retenção, decisões, vistorias e assinaturas | Preservado; novas confirmações são armazenadas no evento e auditadas com identidade real. |
| Visitas_BR_v1 | Snapshot imutável BR: categoria, serviço, ajudantes e direção de pallets | Vínculo por viagem. Novas chegadas BR-3 usam ID estável derivado da solicitação/autor/unidade: o snapshot é persistido antes da linha operacional, permitindo retomar falha parcial sem viagem ativa incompleta. Cadastros/projeções são atualizados depois da chegada. Snapshot órfão de tentativa que não confirmou permanece auditável, sem presença física. Mantido na base e incluído no pacote H1, nos caminhos individual e agrupado. |
| Patio/Arquivo_Patio e eventos | Estoque físico e checkpoint | Prestação de serviço ignorada tanto na aplicação de entradas quanto de saídas. Nenhum cadastro de placa cria presença física. |
| Motoristas_v3 | Consulta rápida atual de motorista | Atualização pelo documento normalizado; sincronização também atualiza sem duplicar por pontuação. Viagens anteriores mantêm a empresa original. |
| Pessoas_BR_v1 / Pessoas_Historico_BR_v1 | Cadastro atual por documento / fatos de atualizações | Uma linha atual por pessoa; histórico separado. Ajudante é vínculo da visita, nunca propriedade permanente de um caminhão. |
| Restricoes_BR_v1 | Bloqueios por documento, ocorrências por placa e resolução | Eventos append-only, chaves DOC/PLACA e busca por TextFinder. Permanecem após arquivamento. |
| Placas_BR_v1 | Rastreabilidade de cadastro na chegada, cadastro manual e inclusão física manual | Tipo, motivo, unidade, autor e instante. Diferencia cadastro de estoque. |
| Checklists_BR_v1 | Projeção específica das vistorias | Dados completos em JSON, versão, placas, autor e referências de assinaturas/eventos. As fontes oficiais continuam sendo os eventos e pacotes H1. |
| Tempos_BR_v1 | Projeção por viagem de durações comprovadas | Zero preservado; ausência é null. Não representa atraso ou medição direta de doca. |
| Integracoes_BR_v1 / Sincronizacoes_BR_v1 | Evidência de respostas / resultado e progresso das sincronizações | ID por conteúdo, timestamps da origem, cursor sobre snapshot e registro de falhas. Não apagam restrições. |
| Transportadoras_BR_v1 | Cópia local da origem externa opcional | ID estável, nome/status e sincronização; falha não apaga lista válida. |
| Controle_BR | Visão operacional reconstruível | Mantém contrato anterior; colunas 25/33 ocultas na preparação. Novas atualizações remetem à aba de checklist. |

Não há nova fonte de autenticação nem uma planilha por unidade. As ocorrências brasileiras são consultáveis nas três unidades porque acompanham a placa, dentro do mesmo país. A consulta não abre arquivos colombianos. A navegação continua usando painel em memória e pesquisa local.

## Instalação

O arquivo [OPERACAO_BR.txt](../OPERACAO_BR.txt) contém todos os JSONs copiáveis e instruções. Preservar os IDs atuais. Substituir Chegada.gs, Operacao.gs, Patio.gs, ArquivoDados.gs, ArquivoLoteDados.gs, Index.html e Estilos.html. Criar OperacaoBR.gs, IntegracoesBR.gs e BrasilUI.html.

1. Fazer cópia de teste do projeto e das planilhas. Instalar todos os arquivos juntos.
2. Entrar no aplicativo como ADMINISTRADOR, selecionar Brasil e executar `simularMelhoriasBrasil()` no editor pela mesma conta. A função é somente leitura e não expõe documentos no resumo de duplicidades.
3. Executar `prepararMelhoriasBrasil()` e repetir a simulação. Cria e valida as novas estruturas; copia checklists dos eventos ativos para a projeção e oculta detalhes no controle. Não apaga fonte/assinatura/registro. Não resolve automaticamente duplicidades preexistentes.
4. Publicar nova versão e conferir teste 0.33. Não é necessário prepararOperacao novamente ou alterar revisão/IDs do arquivamento por causa da atualização de código.
5. Origens externas continuam desativadas até configuração e homologação explícitas. Não instalar gatilhos por padrão.

Sem preparação, a interface nova não é ativada. A finalidade SERVICO não pode ser gravada por código antigo que desconhece BR-3; um envio BR-3 com preparação incompleta falha antes de inserir a chegada.

## Pessoas, integração e bloqueios

Motorista, fornecedor, terceiro e visitante são categorias da pessoa principal; ajudantes têm categoria própria no vínculo. A visita tem, separadamente, empresa, finalidade e tipo. Serviço não é inferido pela ausência da empresa no catálogo. Serviço usa empresa livre, subtipo único configurável e Outro/descrever enquanto a lista definitiva não existe.

Um grupo pode ter até 20 ajudantes, identificados somente por documento e nome. A regra inicial é **entrada conjunta somente se todos os participantes estiverem aptos**. Pessoa impedida é identificada no formulário; os demais não ganham bloqueios próprios por associação. Desde a v0.39, Correção de ajudantes registra o grupo anterior/novo antes da entrada física sem reescrever o snapshot; depois da entrada esse editor não é permitido. Não há entrada de pedestre sem veículo neste fluxo.

Integração ausente/desativada nunca impede entrada. Configurada, pode funcionar em observação (`exigir:false`) até homologação. Para exigir aprovação, deve ter `exigir:true` e `homologada:true`. A falta de evidência, resposta pendente/reprovada ou origem indisponível impede entrada quando a exigência está ativa. Aguardando avaliação de checklist não supera um bloqueio de pessoa ou placa.

O administrador mapeia todas as perguntas obrigatórias e os respectivos textos corretos. Comparação exata após trim; não há pontuação presumida nem aprovação pelo simples envio. Dados de data devem ser células Date do Sheets ou ISO UTC. Respostas são processadas em ordem de instante da origem; a mais recente determina a situação. Integração guarda evidência e critério/versionamento por hash, sem copiar todo o questionário pessoal para a viagem. Mudança de gabarito gera nova avaliação na sincronização seguinte.

Importação limitada a 100 respostas por chamada, configurável até 200. Cursor é vinculado ao hash do conjunto lido: se a origem mudar, a seleção é refeita com idempotência e sem fazer dados antigos sobrescreverem dados atuais. Limite de origem de 5.000 respostas/100.000 células é explícito; não há truncamento silencioso. Acima dele, particionar a origem ou implementar extração incremental específica antes de ativar. Ausência de linha não apaga cadastros.

Bloqueios são do documento normalizado, com motivo, autor real e início/fim. Seis meses e um ano são meses de calendário, calculados no fuso America/Sao_Paulo, preservando horário e limitando o dia ao último do mês de destino. Os instantes são UTC; apresentação em America/Sao_Paulo. A expiração é derivada do fim registrado, sem apagar ou alterar o fato original. Permanente não possui fim. O histórico de desbloqueio é um evento com referência ao bloqueio e justificativa. Sincronização não remove restrições.

## Perfis e autorização por e-mail

| Perfil | Permissões novas |
|---|---|
| SEGURANCA | Operações existentes, conferência e ocorrência informativa de carreta. |
| GERENTE | Também bloqueia documentos, cria restrição de carreta e registra resolução/desbloqueio; mantém decisão de aprovação/rejeição. |
| ADMINISTRADOR | Mesmas ações e preparação/configuração/sincronização. |

Não foi ampliada a aprovação para segurança. `Autorizado por` destaca o nome informado do autorizador externo; o evento mantém separadamente o autor/nome reais do operador autenticado, justificativa, `EMAIL_INFORMADO` e referência opcional. O sistema não comprova o conteúdo da resposta nem lê a caixa de entrada. Desde a v0.39 envia a solicitação EHS a destinatários configurados, com decisão autenticada por links. Um nome digitado nunca concede permissão.

A vistoria aprovada fica preservada no servidor. Ao confirmar entrada, reutiliza checklist, causas e assinaturas da retenção, mantendo identidade/data da nova entrada. O formulário mostra justificativa e autorização, sem pedir nova assinatura nem exibir novamente as perguntas. Há opção de reabrir vistoria para nova avaliação. Novos bloqueios e ocorrências são consultados ao abrir e revalidados sob lock ao gravar; respostas atrasadas não alteram outra viagem.

## Carretas, ocupação e saída

O estoque continua resultando de entrada/saída efetivas e checkpoints, e não do cadastro de placa. Transporte inclui coleta, transferência, devolução e pallets. SERVICO é excluído no servidor da reconstrução do pátio e da retirada de carretas do estoque. Um prestador não pode usar esse fluxo para retirar uma carreta de transporte. Sua saída também não gera uma transferência logística automática para outra unidade.

**A capacidade de Imigrantes foi confirmada pelo usuário como 207 carretas individuais.** Um conjunto com duas ocupa duas vagas. Carreta deixada na planta continua ocupando vaga. Usar o estoque físico também inclui carretas manuais já verificadas na planta; reenvios não somam duas vezes. Outras unidades mostram quantidade sem capacidade inventada. Nenhuma lotação bloqueia entrada automaticamente.

Cada placa de saída exige confirmação explícita, invalidada quando a seleção muda. Carretas só são selecionadas do estoque disponível e são revalidadas antes do envio e no servidor. Desde a v0.39, a saída pode registrar cavalo substituto com motivo e nova conferência por portaria/gerente/admin. A placa de chegada permanece original; outra placa ativa/ocupada ou igual à carreta é recusada e transferência usa a placa efetiva da saída.

Saída vazia exige confirmação explícita. Notas/lacres opcionais continuam disponíveis nas exceções anteriores. Foto ao lado dos lacres em telas largas, abaixo em estreitas, com prévia/remover/refazer e obrigatoriedade preservadas. Foto conjunta colombiana permanece separada. Na entrada de transferência com lacre, confirmar conferência física; mostrar os números e consultar documentos/foto da origem. Divergência exige retenção e avaliação; abrir foto não confirma nada.

Ocorrência informa motivo, unidade, instante e autor. Alerta informativo exige conferência, sem se resolver automaticamente; restrição impede entrada até resolução. Uma resolução precisa de referência e resultado registrado. Quando vinculada a uma viagem autorizada, preserva a referência e link privado de foto de entrada já existente. Não cria compartilhamento público nem inventa evidência ausente.

## Checklist, qualidade e tempos

`Checklists_BR_v1` é projeção por evento, idempotente e permanente. Os dados originais estão nos eventos ativos ou no pacote H1, incluindo assinaturas. A projeção/qualidade usa referências aos eventos e indicadores de assinatura, não cópia de bytes de imagem. O registro traz unidade, placas, etapa, versão, perguntas, respostas, causas, observação, autor/nome/instante e referência da solicitação. Preparar novamente reconstrói apenas checklists dos eventos ainda ativos; históricos já arquivados antes desta versão continuam no H1 e não são reimportados automaticamente.

Exportação de qualidade é opcional e administrativa. Destino vem das propriedades, sem ID arbitrário do navegador. ID de evento evita duplicidade. Cabeçalhos incompatíveis interrompem a exportação; nenhuma aba é sobrescrita. Instalar a automação apenas após homologar a planilha e seus acessos existentes.

`Tempos_BR_v1` guarda espera (chegada→entrada), permanência (entrada→saída), viagem (saída da origem→chegada confirmada) e retenção (RETER→decisão, somando intervalos comprovados). Guarda null para ausente, zero para intervalo realmente zero. Estimativa de carga/descarga usa `ENTRADA_SAIDA_VIGILANTE_V1`, sem dizer que mede doca diretamente. Limites de excesso são configuráveis e ausentes por padrão; duração não é atraso sem agendamento. Nenhuma responsabilidade é atribuída automaticamente ao motorista.

## Transportadoras, automação e recuperação

Cópia externa opcional por ID estável, nome e status explícito. Sem ID, nome é a chave e renomeação constitui outro cadastro; por isso preferir ID. Inativação deve ser informada por status, não inferida do desaparecimento da linha. Falha e origem vazia preservam a última cópia válida; o administrador consulta última execução/resultado. Coleta aceita qualquer transportadora ativa dessa fonte/local. Reenvio confirmado continua aceitando a empresa histórica mesmo se o catálogo mudar, exigindo identidade/escopo/hash originais.

Gatilho opcional de 15 minutos, desativado por padrão. Mesmo proprietário configura sem duplicar. A identidade efetiva e o acesso administrativo ao Brasil são conferidos na execução agendada; o contexto temporário não troca o país da sessão web. Cada sincronização registra falha/sucesso. Não é atualização instantânea nem promessa de capacidade multiusuário. O manifesto opcional de gatilhos já existente pode ser necessário, sem mudar permissões de planilhas/Drive.

As leituras externas ocorrem fora do ScriptLock. Publicação local e comandos usam o lock compartilhado existente. As etapas extensas ainda dependem da latência do Sheets; não há transação distribuída. Reexecutar é seguro por chaves/hashes, e o snapshot de integração retoma lotes. Eventos/arquivos atuais não são descartados. Comandos críticos de bloqueio/resolução esperam confirmação real; não são tratados como autorização otimista em fila. Reenvio do mesmo comando conserva a chave e conteúdo, impedindo duplicidade.

Arquivamento guarda `operacaoBR` tanto no caminho individual quanto no agrupado; revalidação reconstrói o mesmo snapshot. Visitas, cadastro atual, histórico de pessoas, restrições, registros de placas e projeções novas permanecem na operação nesta versão. São consultados por chave sempre que possível; não se abre o histórico anual a cada documento. Esses registros também crescem e exigirão retenção/particionamento próprios no futuro. Não foram apagados para obter desempenho.

Para reversão, desligar sincronização e exigências opcionais primeiro. Não excluir tabelas nem fazer downgrade para código que trata SERVICO como transporte: poderia reconstruir estoque incorreto. Restaurar código/planilhas somente de backup coerente, com reconciliação de pátio e filas. Preservar propriedades e pacotes H1. A volta de uma viagem arquivada continua usando o snapshot por ID existente.

## Homologação operacional curta

1. Em cópias de teste, preparar BR; conferir que CO e filas antigas continuam funcionando.
2. Cadastrar serviço com dois ajudantes. Conferir entrada/saída e ausência no HUD/contador.
3. Registrar bloqueio por documento, alterar nome e verificar impedimento; desbloquear com gerente e conferir auditoria.
4. Registrar alerta de pneu em Jaguaré, consultá-lo nas outras duas unidades; confirmar leitura sem resolver e depois resolver explicitamente.
5. Registrar transporte com duas carretas em Imigrantes: duas vagas após entrada, zero após saída; repetir envio sem duplicar.
6. Reter por não conformidade, aprovar com nome externo/justificativa e confirmar entrada sem nova assinatura. Conferir autor real e nome externo separados.
7. Na saída, trocar carreta dentro do estoque, reconfirmar cada placa, confirmar vazio ou anexar foto ao lado do lacre.
8. Conferir lacre de transferência física, checklist separado e tempos na planilha.
9. Ativar cada origem externa primeiro sem exigência, testar falha/retomada e comparar contagens. Só depois homologar exigência e gatilho.
10. Arquivar uma viagem BR-3 e reconciliar estoque, ajudantes, bloqueios, checklists e reenvio. Verificar retrato/paisagem, toque e modos claro/escuro.

## Matriz de requisitos

| Item | Situação | Limite/dependência |
|---|---|---|
| 1. Preservação e arquitetura | Implementado e testado | Fontes existentes preservadas; homologação Google real pendente. |
| 2. Integração Forms | Implementado e testado | Origem, gabarito e cabeçalhos reais pendentes; desativada sem configuração. |
| 3. Bloqueio por documento | Implementado e testado | Criação/desbloqueio por gerente/admin; expiração derivada do prazo registrado. |
| 4. Pessoas e ajudantes | Implementado e testado | Até 20; grupo entra somente se todos aptos; correção auditada antes da entrada implementada na v0.39; grupo dentro da planta não é editado por esse fluxo. |
| 5–6. Transporte/serviço e subtipo | Implementado e testado | Lista definitiva e classificação dos exemplos ainda pendentes; Outro provisório. |
| 7. Transportadoras externas | Implementado e testado | Fonte/ID/status reais pendentes; cópia e periodicidade opcionais. |
| 8. Estoque físico | Implementado e testado | Mantém algoritmo/checkpoint; serviço não altera estoque. |
| 9. Ocorrências de carreta | Implementado e testado | Consulta brasileira compartilhada e resolução auditada; evidência por referência quando disponível. |
| 10. Registro de placas | Implementado e testado | Cadastro separado de inclusão física; ações manuais exigem motivo. |
| 11. Contador | Implementado conforme confirmação | 207 carretas em Imigrantes; outras capacidades e política de lotação pendentes. |
| 12. Interface/pesquisa | Implementado e testado | Rótulos, cores, pesquisa local; conferir tablet físico. |
| 13. Pallets | Implementado e testado | Direção explícita, sem resposta inicial. |
| 14. Tempos | Implementado e testado | Limites opcionais; agendamento/docas diretas não existentes. |
| 15. Checklist/qualidade | Implementado e testado | Projeção JSON por evento; origem real de qualidade e retroimportação de históricos antigos não executadas. |
| 16. Entrada aprovada | Implementado e testado | Reutiliza vistoria privada; novos impedimentos continuam sendo verificados. |
| 17. Autorizador externo | Implementado e testado | Solicitação EHS por e-mail e decisão autenticada implementadas na v0.39; nome/referência informados, resposta conferida manualmente. Segurança não aprova. |
| 18. Placas de saída | Implementado para política existente | Confirmação individual e troca de carretas; cavalo com motivo/autoria/conferência implementado na v0.39 para portaria/gerente/admin. |
| 19. Foto/vazio/transferência | Implementado e testado | Foto conjunta CO preservada; sem Drive/tablet real nesta sessão. |
| 20. Migração/confiabilidade | Implementado e testado | Preparação aditiva; crescimento das fontes permanentes e limites do Sheets continuam. |
| 21. Entrega | Código/testes/configuração documentados | Implantação, fontes e homologação real cabem ao administrador. |

## Verificação executada nesta entrega

Resultado reproduzível em [VALIDACAO-BR-RESUMO.json](../VALIDACAO-BR-RESUMO.json): 536 aprovações, sendo 531 Node com serviços/DOM simulados e cinco Python/SQLite locais. São 38 casos BR-3 de servidor, 12 de interface e 113 de arquivamento. Inclui falha após snapshot de chegada e após cópia de integração, retomada sem duplicar e reconciliação após arquivar. Não houve acesso às planilhas/Drive/Forms corporativos ou migração real.

Foi tentado Chromium/Playwright para retrato, paisagem, temas, ajudantes, foto ao lado do lacre e confirmações. O launcher local não possui o executável; download falhou com HTTP 403/400. Portanto não há validação visual real nesta sessão, apenas testes de lógica em DOM simulado. O roteiro está em testes/visual/br-operacional.cjs; para executar em ambiente preparado: `node testes/visual/br-operacional.cjs`, com Playwright e Chromium instalados, ou CHROMIUM_PATH apontando para navegador compatível. Não são medições de latência Google nem teste de carga para 50–100 usuários.

Em análises de carga/descarga, filtrar SERVICO: sua duração representa permanência para serviço, não operação de carga. Os instantes originais continuam sendo a evidência para qualquer recálculo.



