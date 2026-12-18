# v0.40 — painel de aprovação compacto

“Aguardando aprovação” usa o mesmo cartão de duas linhas da entrada/saída: nome e placa; empresa e tempo de espera. Motivo, checklist e botões saem da lista e aparecem somente ao abrir o registro. As ações de autorizar/recusar continuam levando ao formulário de confirmação; abrir o cartão não decide nada. Portaria mantém apenas suas ações permitidas, incluindo solicitar EHS. Pedidos com envio pendente ficam desabilitados e trocar unidade fecha os detalhes abertos.

**Atualizar:** substituir somente **Index.html e Estilos.html**, salvar e publicar **New version**. Conferir **teste 0.40**. Sem alteração de permissões, JSON, planilhas, destinatários ou envio de e-mail. [Passos copiáveis](ATUALIZAR-APROVACAO-COMPACTA.txt).

**153 testes locais de interface/navegação passaram** (33 BR + 120 navegação), com DOM/RPC simulados. Sem renderização real em navegador/tablet nesta revisão.

---

## Correção de permissão do e-mail EHS — v0.39

Para erro **“You do not have permission to call MailApp.sendEmail”**, substituir **NotificacoesEHS.gs**, conferir **appsscript.json**, executar **verificarPermissaoEnvioEhs** no editor e autorizar. A função só consulta a cota; não envia e-mail. Publicar **New version** e usar **Solicitar e-mail ao EHS** no pedido já registrado. [Passo a passo copiável](AUTORIZAR-EMAIL-EHS.txt).

A recusa explícita de permissão agora fica como **SEM_PERMISSAO** e pode ser repetida depois do consentimento. Registros antigos **INCERTO** com essa mesma recusa também podem recuperar o envio, sem excluir histórico. Envios confirmados, em andamento ou genericamente incertos continuam protegidos contra duplicação. **73 testes de servidor BR simulados passaram**; nenhum envio real foi feito pelo assistente.

---

# v0.39 — solicitações EHS e correções auditadas

- **EHS:** a retenção confirmada gera e-mail aos destinatários da unidade, com gestores em cópia. EHS responde normalmente; gestor/admin confere a resposta e usa o link de aprovar/recusar, com nome, referência e justificativa. Links abrem conferência autenticada e não decidem por GET. A portaria continua sem poder aprovar/rejeitar. Aprovação não confirma entrada física nem supera integração/bloqueios.
- **Ajudantes:** portaria, gerente e administrador podem corrigir o grupo de serviço depois da chegada e antes da entrada. Motivo obrigatório; antes/depois, autor e instante em evento, mantendo a chegada original. Alteração exige nova conferência e invalida autorização anterior; grupo retido gera solicitação EHS atualizada.
- **Cavalo na saída:** editor na própria linha, placa válida, motivo e nova confirmação. Colisão com registro ativo/carreta é recusada. Guarda original e substituição; transferência usa a placa efetiva. Busca ativa/arquivada e pacotes H1 conservam as correções.

**Instalação e teste:** [ATUALIZAR-FLUXOS-AUDITADOS.txt](ATUALIZAR-FLUXOS-AUDITADOS.txt). Criar Scripts **CorrecoesBR**, **NotificacoesEHS** e HTML **CorrecoesBRUI**, atualizar os arquivos relacionados e o manifesto juntos. Novo escopo de envio de e-mail. Como ADMINISTRADOR/BR, executar **prepararFluxosAuditadosBrasil**; ele adiciona **EmailEHS** e **EmailGestores** na aba **Unidades da planilha de controle**, sem preencher endereços, e prepara a tabela de notificações. Preencher apenas destinatários de teste antes de publicar **New version**; conferir **teste 0.39**. As demais integrações/base real não são ativadas por esta mudança.

O envio acontece depois da gravação da retenção e fora do lock. Uma falha não libera o veículo nem apaga o pedido. O registro de notificações impede disparo duplicado na mesma revisão; resultado incerto não é reenviado automaticamente. Não há acesso à caixa de entrada nem verificação automática do conteúdo da resposta EHS. Os testes usam MailApp simulado; envio/recebimento e tablet reais precisam de homologação na cópia de teste.

**589 verificações locais aprovadas:** 584 Node simuladas + 5 Python/SQLite, incluindo 69 de servidor BR, 33 de interface BR e 114 de arquivamento. Cobrem mensagens duplicadas/incertas, decisão por perfil, link antigo, correção concorrente, nova conferência de placa e reenvio após arquivar. [Resultados](VALIDACAO-BR-RESUMO.json).

---

# v0.38 — indicador de integração compacto

Situação da integração em um indicador pequeno ao lado do documento, na chegada, nos ajudantes e na conferência de entrada:

- **Integração aprovada**: verde.
- **Integração reprovada**: vermelho.
- **Não fez integração**: amarelo, quando não existe integração para o CPF.

Nota e textos extensos foram removidos dessa área. Pendência e origem indisponível têm rótulos curtos amarelos distintos para não indicar ausência de integração quando a consulta não pôde confirmá-la. Integração desativada não ocupa espaço. Bloqueios manuais e erros de CPF continuam visíveis; impedimento de entrada e aprovação de 100% permanecem no servidor.

**Atualizar de v0.37:** substituir **BrasilUI.html, Estilos.html e Index.html**, salvar e publicar **New version**, conferindo **teste 0.38**. Sem alteração do JSON, da sincronização ou das propriedades. [Passos](ATUALIZAR-INTEGRACAO-COMPACTA.txt).

**Validação desta revisão:** 28 testes de interface BR e 119 de navegação simulados passaram; sem renderização real no navegador/tablet. Servidor não alterado; resultados das demais suítes da v0.37 preservados.

---

# v0.37 — integração pelo Score do Forms

A integração pode ler apenas CPF, nome, data e **Score**, sem listar perguntas no JSON. O critério confirmado é **100% dos pontos**: `3 / 3` aprova, `2 / 3` reprova, vazio fica pendente. Frações aceitam decimais com ponto/vírgula; nota somente numérica exige total real declarado em `avaliacao.total`. Formato inválido, total zero, nota acima do total ou divergência de total configurado não aprovam. O modo anterior por questões continua disponível.

A importação cadastra o motorista mesmo reprovado, mas não registra chegada ou entrada física. Com **exigir:true e homologada:true**, a entrada de motorista/ajudante não aprovado é recusada no servidor, inclusive no processamento da fila. A interface mostra a nota, orienta a refazer o formulário e diferencia o modo de teste, que não impede entrada. A resposta mais recente determina o estado; aprovação não remove bloqueio manual. Mudança do critério exige nova sincronização antes de reutilizar aprovação.

**Atualizar de v0.36:** substituir **IntegracoesBR.gs, BrasilUI.html e Index.html** juntos; salvar e publicar **New version**, conferindo **teste 0.37**. Sem migração ou preparação. Gabaritos instalados continuam funcionando. Para usar pontuação, atualizar somente a propriedade **INTEGRACAO_BR** conforme o [modelo e passos](ATUALIZAR-INTEGRACAO-SCORE.txt) ou [guia completo](OPERACAO_BR.txt). O exemplo começa em modo de teste; ativar a exigência depois da conferência. Configurações reais permanecem privadas nas Script Properties.

**567 verificações locais aprovadas:** 562 Node com serviços/DOM simulados + 5 Python/SQLite; inclui 53 de servidor BR e 28 de interface BR. Cobertura de cadastro reprovado, impedimento no servidor/fila, ajudante, nova tentativa, idempotência, nota vazia/inválida, total explícito e mudança de critério. Não houve Google/Forms/planilha corporativa ou tablet real. [Resultados](VALIDACAO-BR-RESUMO.json).

---

# v0.36 — troca de carretas, ocorrências e envio em segundo plano

- Botões Trocar/Concluir alinhados com largura fixa; × remove a linha adicionada ou deixa a carreta na unidade. O editor abre antes da resposta do pátio. Estoque recente da própria unidade pode ser reutilizado por até 30 segundos; a data do estoque não se renova ao atualizar apenas uma viagem. Seleção e conferência continuam obrigatórias.
- Ocorrências identificadas pela placa, sem repetir a mesma placa. Veículo de transporte sem carreta também permite ocorrência, inclusive em Jaguaré; restrição dessa placa é conferida no servidor. Serviço não ganha ação de ocorrência de carreta. Checkbox de restrição alinhado no modal.
- Empresa de serviço oferece sugestões do catálogo atual e mantém digitação livre. Transporte mantém a lista selecionável.
- Entradas e saídas seguem para a fila persistente após validação local, sem segunda consulta de entrada/pátio antes de fechar a tela. A transação no servidor revalida bloqueios, ocorrências, revisão e estoque sob a proteção existente; nenhuma pendência é tratada como registro confirmado. Histórico, fotos e consulta de transferência deixam de bloquear a navegação; respostas antigas são descartadas.
- Busca de motorista usa TextFinder na coluna Documento e lê somente as linhas encontradas no Google Sheets. Não foi medida a latência nas planilhas reais.

**Atualizar de v0.35:** substituir **BrasilUI.html, Index.html, Estilos.html, Chegada.gs e OperacaoBR.gs**, salvar e publicar **New version**; conferir **teste 0.36**. Sem preparação, migração ou mudança de Script Properties. [Passos de atualização](ATUALIZAR-FLUXO-OPERACIONAL.txt).

**556 verificações aprovadas:** 551 Node simuladas e 5 Python/SQLite locais, incluindo 26 de interface BR e 44 de servidor BR. Restrição nova após abrir a vistoria é recusada no processamento da fila. Navegação, Colômbia, persistência e arquivamento passaram. **Validação visual real pendente:** o executável Chromium deste ambiente está incompleto; não houve Apps Script, planilha corporativa ou tablet físico. [Resultados](VALIDACAO-BR-RESUMO.json).

---

# v0.35 — troca de placas na própria linha e saída compacta

- CPF inválido de ajudante mostra **CPF do ajudante inválido. Confira os 11 dígitos.** junto ao campo; não dispara consulta ao servidor com CPF inválido. Falha de consulta permanece uma mensagem distinta.
- Conferência das placas no início do formulário de saída BR. **Trocar** abre o seletor dentro da mesma linha; **Concluir** recolhe o editor. Removido o seletor visual separado de troca de carretas. O campo técnico permanece oculto para compatibilidade com a fila existente.
- Seleção limitada às carretas do pátio. Placa alterada perde sua confirmação, preservando as confirmações das outras. Carreta ausente abre a seleção local; duplicidade não fecha o editor. Cavalo permanece sem troca livre, conforme política existente.
- Campos curtos em duas colunas a partir de 560 px; notas e lacres lado a lado, foto junto ao lacre e observação compacta. Telas menores usam uma coluna. Colômbia mantém seu fluxo.

**Atualizar a partir de v0.34:** substituir **BrasilUI.html, Index.html e Estilos.html**, salvar e publicar **New version**. Conferir **teste 0.35**. Sem migração, preparação ou novas propriedades. [Passos em TXT](ATUALIZAR-SAIDA-COMPACTA.txt).

**545 verificações aprovadas:** 540 Node simuladas e 5 Python/SQLite locais, incluindo 19 de interface BR, 40 de regras BR e regressões BR/CO/arquivamento. Sem validação visual real, Apps Script ou tablet físico: navegador Chromium local está incompleto. [Resultados](VALIDACAO-BR-RESUMO.json).

---

# v0.34 — controles de pessoas e HUD compactos

Contador `3/207` junto ao título **Carretas na planta**, sem o cadastro duplicado no cabeçalho. Bloqueio em ícone vermelho junto a cada documento; ajudantes com rótulos corretos, campos alinhados e botão compacto na seção Ajudantes. Janela de bloqueio com ações espaçadas. Avisos vazios permanecem ocultos; bloqueios e falhas continuam visíveis.

A chegada não exige selecionar categoria da pessoa. O servidor recupera a categoria do cadastro de pessoas existente; desconhecidos entram como MOTORISTA, sem inferir fornecedor pelo nome da empresa. Snapshots e solicitações antigas preservam sua categoria. Transportadoras continuam vindo do catálogo atual; nenhuma base externa de fornecedores foi conectada nesta mudança. Empresa de serviço continua aceitando preenchimento livre.

**Atualização sobre v0.33:** substituir **BrasilUI.html, Estilos.html, Index.html, OperacaoBR.gs e Chegada.gs** e publicar **New version**. Conferir **teste 0.34**. Não precisa executar preparação, migração ou alterar propriedades. Instruções copiáveis: [ATUALIZAR-UI-COMPACTA.txt](ATUALIZAR-UI-COMPACTA.txt).

**Validação:** 541 verificações aprovadas (536 Node com serviços/DOM simulados, 5 Python/SQLite locais), incluindo 15 de interface BR e 40 de regras BR. Regressões BR/CO e arquivamento passaram. Não houve renderização em navegador real, Google ou tablet físico; Chromium local está incompleto. [Resultados](VALIDACAO-BR-RESUMO.json).

---

# v0.33 — operação brasileira, pessoas e integrações opcionais

**Instalação e JSONs copiáveis:** [OPERACAO_BR.txt](OPERACAO_BR.txt). **Arquitetura, matriz dos 21 requisitos, recuperação e homologação:** [docs/OPERACAO-BR.md](docs/OPERACAO-BR.md). **Contrato dos dados:** [docs/DADOS-BR3.md](docs/DADOS-BR3.md).

- Transporte e prestação de serviço separados no servidor, cores/rótulos e pesquisa local. Serviço com categoria de pessoa, subtipo único e vários ajudantes. Não participa do estoque ou contador de carretas.
- Bloqueios por documento (seis meses/um ano/permanente), ocorrências por placa compartilhadas entre unidades BR, resolução e autoria auditadas. Integração do Forms e transportadoras externas opcionais, desativadas sem configuração; nenhuma fonte real foi conectada.
- Imigrantes: **207 vagas de carretas individuais**, conforme confirmação do usuário. Duas carretas ocupam duas; carreta deixada continua ocupando. Demais capacidades e regra de bloqueio por lotação não foram inventadas.
- Checklist separado, autor real do agente, exportação de qualidade opcional e tempos com null/zero distintos. Entrada aprovada reutiliza a vistoria/assinaturas privadas, com novas restrições revalidadas.
- Nome do autorizador por e-mail separado do operador autenticado. Segurança não ganhou permissão de aprovação. Saída com conferência individual de placas, confirmação de vazio e foto junto aos lacres; transferência exige conferência física do lacre.
- Fonte, eventos, H1, Drive, reenvios e país colombiano preservados. Novos snapshots entram nos pacotes H1; bloqueios/cadastros/checklists novos permanecem disponíveis após arquivar.

Atualizar **Chegada.gs, Operacao.gs, Patio.gs, ArquivoDados.gs, ArquivoLoteDados.gs, Index.html e Estilos.html**. Criar Script **OperacaoBR.gs**, Script **IntegracoesBR.gs** e HTML **BrasilUI.html**. Como **ADMINISTRADOR no Brasil**, executar **simularMelhoriasBrasil → prepararMelhoriasBrasil → simularMelhoriasBrasil**. Publicar New version e conferir **teste 0.33**. Não alterar IDs de controle/operação/histórico, propriedades de sal/sequência ou revisões do arquivamento por esta atualização.

Nenhum gatilho é criado na preparação. Origens externas podem ser homologadas individualmente; somente depois, agendamento opcional de 15 minutos. Sem planilha de integração vinculada, nenhuma pessoa é bloqueada por integração inexistente.

**Dependências explícitas:** fontes/gabarito/cabeçalhos reais, lista definitiva de serviços e classificação de sebo/soda cáustica/ácido, capacidades das outras unidades, limites de duração, delegação de aprovação por e-mail e política para troca do cavalo. O cavalo permanece imutável na política atual; o botão Trocar informa a necessidade de gestão. Correção do grupo de ajudantes após a chegada precisa de fluxo auditado futuro. Não foi executada migração Google real.

**Validação desta versão: 536 aprovações** (531 Node simuladas e 5 Python/SQLite locais), incluindo 38 cenários BR-3 de servidor, 12 de interface e 113 de arquivamento. [Resultado por suíte](VALIDACAO-BR-RESUMO.json). Regressões existentes BR/CO passaram. A renderização em Chromium não foi concluída: executável local incompleto e download HTTP 403/400; [limitação registrada](VALIDACAO-BR-VISUAL.json) e [roteiro responsivo](testes/visual/br-operacional.cjs). Não houve Apps Script, Drive, Forms, planilha real ou tablet físico. Não é teste de capacidade multiusuário.

---

# v0.32 — catálogo colombiano externo e grupos incompletos

## Foto do lacre junto aos lacres de saída

Na saída BR/CO, o campo de foto e sua prévia ficam imediatamente abaixo dos campos de lacre, antes do checklist. Preserva obrigatoriedade, remoção/refazer e envio existentes. O controle compartilhado retorna à posição de entrada antes de abrir outra vistoria, preservando os eventos de seleção de arquivo. Atualizar somente **Index.html** e publicar **Deploy → Manage deployments → Edit → New version → Deploy**. Sem migração ou alteração de Script properties. Verificação de interface por DOM simulado; sem tablet ou Apps Script real nesta entrega.

## Correção do diagnóstico de catálogo — v0.32

Se `verificarCatalogoColombia()` retornar **CATALOGO_CODIGO_CONFLITANTE**, substituir somente **CatalogoColombia.gs** pela versão atual e executar novamente, como **ADMINISTRADOR com CO selecionado**. Antes do erro final, cada linha `CATALOGO_CONFLITO` no Execution log informa código, abas, linhas e descrições divergentes. `CATALOGO_RESUMO` informa a quantidade de códigos conflitantes e se o relatório é parcial. Nenhuma migração, mudança de propriedade, exclusão ou novo escopo é necessário. O diagnóstico ignora o cache e não armazena catálogo ambíguo.

A correção não presume que descrições diferentes sejam o mesmo material. Conferir as referências com o responsável pelo catálogo. Se representam o mesmo material, corrigir a descrição na origem; se representam materiais diferentes, confirmar a regra de identificação antes de alterar códigos ou implementar distinção por tipo. Não apagar linhas apenas para passar na validação. Depois de corrigir, executar a função novamente e recarregar o aplicativo. Nenhum conflito corporativo específico foi identificado nesta sessão porque não houve acesso à planilha real.

As abas de **produtos e matéria-prima** de uma planilha externa podem alimentar o mesmo menu colombiano, pesquisável por código/descrição. Configure **CATALOGO_CO** nas Script properties conforme [CATALOGO_CO.txt](CATALOGO_CO.txt). Produto terminado tem cabeçalhos na linha 4 (`Código`, `Descripción`, `Estado`, ativo `Activo`), conforme foto. O usuário confirmou a mesma estrutura para matéria-prima. Modelo usa `1.PRODUCTO TERMINADO` e `2.MATERIA_PRIMA`; conferir grafia exata das abas. ID, acesso e leitura das planilhas corporativas ainda não foram verificados.

Atualizar de v0.31: **Chegada.gs, Colombia.gs, Index.html e ArquivoLote.gs**; criar **CatalogoColombia.gs** como arquivo Script. Publicar New version, rodapé **0.32**. Sem migração de dados, sem alteração de escopos ou compartilhamentos, sem novo gatilho. Não altere as propriedades de arquivamento/revisão por uma simples atualização de código.

- Sem CATALOGO_CO, preserva Produtos_v2 local; Brasil sempre mantém sua lista local. Uma configuração externa inválida bloqueia o carregamento, sem substituir silenciosamente a origem.
- Leitura externa somente no servidor, duas fontes declaradas, cabeçalhos mapeáveis, status opcional, códigos de texto, cache de até 120 segundos. A validação de novas chegadas usa o mesmo catálogo. Reenvios já confirmados preservam seus códigos históricos e ainda exigem autor/escopo/hash coincidentes.
- Códigos iguais e nomes iguais são mesclados. Descrições conflitantes para o mesmo código são recusadas para evitar ambiguidade no identificador histórico. Nenhum cadastro ou arquivo é removido.
- **grupo:5 já era máximo, sem mínimo de cinco**. Testes explícitos cobrem 1–4, reconciliação, fotos e repetição. O log de SEM_CANDIDATO agora informa `diagnostico.impedidos`, `totalAtivas` e `minimoGrupo:1`. Não há evidência de exigência de cinco no código atual. Registros concluídos hoje, dependências de transferência ou ausência de eventos podem impedir os quatro relatados; conferir simulação/log real.

Como ADMINISTRADOR com país CO selecionado, executar **verificarCatalogoColombia()** após configurar. Apenas lê e atualiza cache. Se houver código com descrições conflitantes, o log privado do administrador mostra código, aba, linha e descrição (até 50 códigos e dez referências por código); a validação continua falhando. Não registra o ID da planilha nem altera dados da origem. O seletor existente continua permitindo seleção de vários materiais das duas abas nas finalidades aplicáveis. Se os dados da origem mudarem, recarregue o aplicativo após o prazo do cache ou execute o diagnóstico.

Validação local: **483 aprovações (478 Node simuladas e 5 Python/SQLite locais)**, incluindo 48 testes CO e 110 de arquivamento. Nenhuma conexão à planilha externa, execução Apps Script ou validação em tablet real foi realizada.

---

# v0.31 — arquivamento em grupos para maior volume diário

Viagens encerradas e sem dependências podem sair de **Chegadas_v2/Eventos_v3/metadados de fotos e relatórios ativos**, após cópia e verificação em histórico separado por país/ano. Pátio, transferências, assinaturas, cadastros e reenvios são preservados. A rotina começa **desativada**; nenhuma planilha real foi alterada nesta entrega.

- [Instalação, configuração, funções, recuperação e homologação](docs/ARQUIVAMENTO.md).
- [Dicionário de dados H1](docs/DICIONARIO-DADOS.md).
- [Matriz de requisitos e dependências externas](PENDENCIAS-COLOMBIA.md).
- [Importador Python para SQLite/CSV](ferramentas/importar_analitico.py).

A política recomendada agora arquiva **encerradas de dias anteriores, diariamente entre 00:00 e 04:00 no horário de cada país**, em lotes sucessivos. Abertas, transferências pendentes e inconsistências permanecem na operação; históricos não expiram. Não é promessa de lentidão zero. Propriedades já instaladas conservam a política anterior até alteração explícita e nova revisão. Configurar `modo:"DIARIO"`, `retencaoDias:0`, `horaInicio:0`, `horaFim:4`; exemplos completos no guia.

## Atualizar quem já está na v0.30

Siga [ATUALIZAR-ARQUIVAMENTO-GRUPOS.txt](ATUALIZAR-ARQUIVAMENTO-GRUPOS.txt). Substituir **Arquivo.gs, ArquivoDados.gs, ArquivoConsulta.gs e Index.html**; criar **ArquivoLote.gs e ArquivoLoteDados.gs** como arquivos Script. Preserve os demais arquivos, planilhas, IDs e dados. Salvar e publicar nova versão; conferir **teste 0.31**. Não há nova aba, migração destrutiva ou novo escopo.

Modelo para volume maior: **grupo 5, lote 50, limiteMs 180000 e intervaloMinutos 5**, com fechamento do dia anterior entre 00–04 e `ativo:false` até homologar. Os [modelos BR](ARQUIVAMENTO_BR.txt) e [CO](ARQUIVAMENTO_CO.txt) são JSONs copiáveis; preserve os IDs reais. Mudar esses parâmetros exige simular e substituir a revisão de cada país, sem recriar históricos ou refazer a preparação.

Execute **executarGrupoArquivamento()** para homologar até cinco viagens sem alterar novamente a configuração. Confira histórico/estoque com o [auxiliar](DiagnosticoArquivamento.gs.txt). Depois, **executarLoteArquivamento()** processa vários grupos até o teto e orçamento. Só ADMINISTRADOR de todas as unidades do país pode executar; não aparece na portaria.

Um escritor por país compartilha faixas de dados de até cinco viagens. O estoque, fontes e versões continuam protegidos pelo ScriptLock; relatórios e diário analítico ficam fora dele, com lease. Cópia e estados H1 por viagem permitem retomada após falhas parciais. Fora da janela, a rotina confere propriedades/relógio sem abrir planilhas. Instalações sem `grupo` mantêm o caminho individual e sua revisão anterior.

Arquitetura, retomada e limites: [docs/ARQUIVAMENTO-GRUPOS.md](docs/ARQUIVAMENTO-GRUPOS.md). Primeira instalação: [docs/ARQUIVAMENTO.md](docs/ARQUIVAMENTO.md). O manifesto opcional de gatilhos mantém [docs/appsscript-periodico.json](docs/appsscript-periodico.json), sem mudança de permissões.

## Preparar em cada país

1. Criar arquivos vazios de histórico conforme a política de acesso do país e cadastrar `ARQUIVAMENTO_BR`/`ARQUIVAMENTO_CO` com IDs reais, anos, retenção e lote. JSONs exatos no guia.
2. Como **ADMINISTRADOR autorizado a todas as unidades ativas do país**, selecionar Brasil ou Colômbia no aplicativo e executar `prepararArquivamento()` no editor pela mesma conta.
3. Executar `simularArquivamento()`, conferir país/destinos/elegíveis/impedidos/volume e cadastrar o código retornado em `ARQUIVO_REVISAO_BR` ou `ARQUIVO_REVISAO_CO`.
4. Homologar até um grupo com `executarGrupoArquivamento()`, `consultarLotesArquivamento()` e `reconciliarArquivamento()` em cópias de teste.
5. Somente depois, se desejado, definir `ativo:true` e executar `configurarRotinaArquivamento()` no editor do administrador responsável.

Modelo diário: encerradas de dias anteriores (`retencaoDias:0`), janela local 00–04, grupos de até cinco, teto de 50 confirmações por execução, orçamento de três minutos e intervalo de cinco minutos. São tetos, não garantia de rendimento. Cotas do criador são compartilhadas entre países/projetos. Sem grupo, preserva o modo individual. Adicionar anos ao mapa sem remapear ano já usado.

Repetir os passos para BR e CO. Apenas abrir o aplicativo não arquiva registros. Não foram executadas preparação/migração em arquivos reais nesta sessão.

## Consultar e analisar

Gestor/administrador pode abrir **URL_DO_APLICATIVO?page=historico**. Há filtros por unidade/ano/período, empresa, motorista, documento, placa, finalidade e situação, paginação, PT/ES/EN e temas. A exportação JSON analítica é por unidade/ano e cursor, independentemente dos filtros de pesquisa visual. `Relatorio_H1` oferece visão legível na planilha; pacotes e índices técnicos ficam ocultos.

Conforme definição operacional acordada, **tempo de carga/descarga estimado = entrada física do vigilante → saída do vigilante**, com método `ENTRADA_SAIDA_VIGILANTE_V1`. A versão distingue futuras medições diretas do empilhador. Dados ausentes ficam nulos; transferência legada sem confirmação não gera chegada/espera presumida. Não há treinamento de ML nesta etapa.

## Validação

Na mesma fixture de **cinco viagens com fotos**, o caminho individual usou **1.583 chamadas instrumentadas** e o grupo **429** (−72,9%); sob lock, **1.171 → 309**; setValues **92 → 20**. [Relatório reproduzível](VALIDACAO-ARQUIVAMENTO-GRUPOS.json). A suíte também verifica **105 viagens**, projeções, estoque e reconciliação paginada, com relógio simulado. Não mede duração Google nem comprova SLA/capacidade real por dia.


Comparacao instrumentada da mesma viagem com foto: **509 → 382 chamadas de metodos simulados**, **439 → 282 dentro do bloqueio** e **11 → 0 gravacoes historicas dentro do bloqueio**. Inclui chamadas de metadados; nao representa RPCs ou reducao medida em segundos. Referencia congelada em testes/apoio/arquivamento-chamadas-v029.json; resultado reproduzivel em [VALIDACAO-ARQUIVAMENTO-CHAMADAS.json](VALIDACAO-ARQUIVAMENTO-CHAMADAS.json). Tempo real precisa ser medido novamente na implantacao Google.


**459 testes aprovados: 454 Node com Google/Drive/Sheets/DOM simulados e 5 Python/SQLite locais.** Há 104 testes de arquivamento e 7 de interface histórica. Os 58 testes anteriores de gravação também carregam os módulos novos.

Ensaio simulado: **4.188 → 722 células** materializadas pelo painel após arquivar 61 viagens, com **4 → 4 leituras** e sem abrir partições históricas. Não é latência Google nem teste de carga multiusuário.

A validação visual não foi concluída: Chromium local incompleto e download HTTP 403. O roteiro está em `testes/visual/historico.cjs`. Não houve Apps Script, Drive, arquivos, gatilhos corporativos ou tablet físico reais nesta sessão.

```sh
for f in testes/*.cjs; do node "$f" || exit 1; done
python testes/analitico.py
# Opcional, com Playwright e Chromium disponíveis:
CHROMIUM_PATH=/caminho/do/chromium node testes/visual/historico.cjs
```

---

# Atualização v0.27 — chegada de transferências na portaria

**Esta seção substitui o recebimento direto na entrada descrito nas versões anteriores.** A transferência automática entre unidades continua exclusiva do Brasil. A Colômbia mantém seu fluxo; a busca do pátio funciona nos dois países.

## Publicar no Apps Script

Para quem já está na v0.26, substitua **Index.html, Estilos.html e Operacao.gs**. Salve e publique **Deploy → Manage deployments → Edit → Version → New version → Deploy**. Confira **teste 0.27** no rodapé. Não basta apenas recarregar a implantação antiga.

Não há novo arquivo de código, cabeçalho, aba, escopo ou propriedade. Não é necessário executar preparação/migração para usar o fluxo. Nenhuma configuração de planilha real foi alterada nesta sessão.

## Fluxo e HUD

1. A unidade de origem confirma a saída carregada para outra unidade brasileira configurada. O servidor cria uma reserva **Em trânsito** no destino, sem registrar chegada nem entrada física.
2. O destino vê **Transferências a caminho** nas telas de Chegada, Entrada e Saída. Cartões de duas linhas mostram motorista/placa e origem/tempo de viagem. Quem saiu há mais tempo aparece primeiro; isso não é uma previsão de chegada.
3. Ao motorista se apresentar na portaria, o operador toca no cartão, confere documento, telefone, todas as placas, notas, lacres e observações. O botão de informações da transferência permite consultar a foto do lacre da origem, sem carregá-la em todas as listas.
4. **Confirmar chegada na portaria** registra horário do servidor e a conta real do operador, e leva à fila de Entrada somente após confirmação do servidor. A vistoria, assinaturas e foto aplicável continuam na entrada física.
5. Saída às **00:20**, chegada à portaria às **02:30**: viagem **2h 10m**. Entrada às **02:45**: espera na portaria **0h 15m**. Permanência na planta começa às 02:45. O detalhe conserva o tempo total de viagem após a chegada; o cartão em trânsito avança a cada 30 segundos, sem consultar o servidor para cada cronômetro.

As lupas abrem buscas locais: **nome do motorista**, com busca parcial e sem diferença de acento, nas transferências; **placa**, inclusive parcial/com hífen, em Carretas na planta. A busca é limpa ao trocar unidade/país. Os controles usam os temas e espaçamento responsivo existentes, com botões confortáveis para toque.

## Histórico e confiabilidade

CONF_CHEGADA usa Eventos_v3 e a fila persistente de MOVIMENTO existentes. Reserva e documentos de origem são preservados; as projeções usam a chegada confirmada. Reenvio da mesma solicitação é validado por hash/autor/escopo. Dois operadores confirmando a mesma transferência não criam duas chegadas nem substituem a primeira identidade/data. ENTRADA/RETER antes da chegada são recusadas no servidor; confirmar chegada não ocupa o estoque físico de carretas.

Transferências automáticas antigas **sem atendimento** aparecem no novo HUD sem modificar a linha-fonte. As que já tiveram retenção, aprovação, rejeição, entrada ou saída preservam sua história e não retornam ao trânsito. Transferência cadastrada manualmente na chegada não é convertida em reserva.

O relatório Controle_BR é atualizado por viagem na confirmação. Para reconstruir imediatamente também as projeções de reservas antigas sem atendimento, um **ADMINISTRADOR do Brasil** pode executar a preparação administrativa existente **prepararOperacao()** com a sessão do Brasil previamente selecionada no aplicativo pela mesma conta; ela reconstrói a apresentação a partir das fontes preservadas. Isso é opcional para esta versão, não apague abas/fontes. A preparação respeita o país da sessão anterior (ou o padrão do cadastro se não houver sessão); usuários multipaís devem selecionar Brasil antes e conferir BR nos logs.

Envios antigos de entrada que ainda estejam na fila continuam preservados: se recusados por chegada não confirmada, confira a situação real, cancele/corrija a pendência pelos controles existentes, confirme a chegada no HUD e reabra a vistoria com a revisão atual. Um envio local pendente nunca é autorização para movimentar o veículo.

## Validação e roteiro

**343 testes Node aprovados**: 25 acesso, 33 chegada, 47 operação, 14 sessão, 119 interface, 58 gravação incremental, 30 Colômbia, 13 fila e 4 medições. Google/Drive/Sheets, autorização e DOM são simulados. Foram verificados ordenação, cronômetros, filtros sem RPC, confirmação, conta real, idempotência, dois operadores, cancelamento, revisão antiga, reserva sem origem válida, recebimento antes de entrada e compatibilidade dos registros anteriores. Não houve teste real com Apps Script, Drive, planilha ou tablet, nem renderização visual real nesta sessão.

Roteiro curto de homologação:

1. No Brasil, confirme saída de Jaguaré para Anchieta com notas, lacres, foto e carreta disponíveis. No destino, confira que aparece apenas no HUD A caminho, sem ocupar Carretas na planta.
2. Faça outra transferência de teste e confira a ordenação; busque por parte do nome e depois limpe pela lupa. Busque parte de uma placa no pátio.
3. Toque no motorista, confira origem, horário local, tempo, dados e foto. Confirme a chegada e acompanhe a sincronização: até o servidor confirmar, cartão pendente desabilitado; depois, somente na fila de Entrada.
4. Confira Controle_BR no destino: chegada com horário/operador atuais, sem entrada física. Faça a vistoria e confirme entrada: somente agora a carreta ocupa o pátio e começa a permanência.
5. Confira retenção/aprovação e saída habituais. Teste Colômbia sem HUD brasileiro, com busca de placa e demais operações preservadas.

---

# Ajuste v0.26 — entrada compacta e placas por país

Atualização para Brasil e Colômbia, a partir de 7dcc818 (v0.25).

## Atualização no Apps Script

Substitua **Index.html, Estilos.html, ColombiaUI.html, Chegada.gs, Colombia.gs e Patio.gs**, salve e publique **Deploy → Manage deployments → Edit → Version → New version → Deploy** no projeto que atende ao aplicativo. Confira **teste 0.26** no rodapé. Nenhuma preparação ou migração de planilha precisa ser executada nesta atualização. Não há novo cabeçalho, aba, propriedade, escopo ou arquivo de imagem.

## Entrada no mesmo padrão compacto da saída

Entrada e saída agora reutilizam um único componente de cartão:

1. **Nome do motorista · placa do veículo**.
2. **Empresa · tempo** — espera desde a chegada na entrada; permanência desde a entrada física na saída.

O cartão inteiro abre a conferência. Todas as placas, documento, finalidade, dados de chegada e observações ficam no formulário. O acesso às informações/foto de transferência está dentro dessa conferência; uma resposta atrasada de outro registro não abre sobre o motorista atual.

O painel permanente de aprovações mantém motivos e responsáveis. A fila de entrada não duplica veículos que aguardam autorização. Uma avaliação já aprovada é sinalizada no cartão e ainda exige confirmação de entrada física. Registros não confirmados continuam desabilitados e identificados. Tempos avançam localmente, sem RPC por cronômetro.

## Validação de placa colombiana

A regra anterior aceitava **5 a 10 caracteres alfanuméricos**, inclusive sequências apenas numéricas. Era um filtro genérico, não uma descrição fiel do padrão colombiano. Para novos cadastros, o sistema agora valida os seguintes grupos comuns:

| Grupo | Exemplos normalizados aceitos |
|---|---|
| Automóveis/caminhões | ABC123 |
| Motocicletas | ABC12D e a série ABC12 |
| Remolques/semirremolques | R12345; também S12345 conforme o prefixo aceito no manual do INVIAS |

Espaços e hífens são removidos e letras normalizadas para maiúsculas. Sequências como 123456, A1B2C3 ou ABC1234567 não são aceitas em um novo cadastro. A regra brasileira permanece aceitando ABC-1234/ABC1234 e ABC1D23.

Isso é **validação de formato**, não consulta de existência ou situação no RUNT. Não prova que o veículo está registrado, nem substitui conferir o documento físico ou identificar o tipo de veículo. Séries especiais, diplomáticas e estrangeiras não são inferidas desses grupos comuns: exigem mapeamento próprio antes de serem habilitadas para novos cadastros. Não foi afirmado que a expressão contempla todas as categorias de placas colombianas.

### Fontes oficiais consultadas em 30/11/2026

- Ministerio de Transporte, conceito de 08/08/2025, radicado 20251341014701: três letras/três dígitos para veículos; séries de motocicletas com três letras/dois dígitos e uma letra final, além da série de cinco caracteres. https://mintransporte.gov.co/info/mintransporte/media/anexos/JIoSctnJ.pdf
- RNDC, dicionário de veículos do manual Web Service v3: rígidos/tractocamiones com três letras/três números e remolques com R seguido de cinco números. https://rndc.mintransporte.gov.co/LinkClick.aspx?fileticket=024lc_Rpl0k%3D&language=es-MX&tabid=204
- INVIAS, manual de solicitantes: registro de remolque/semirremolque com seis caracteres e prefixo R ou S. Essa referência amplia o prefixo em relação ao manual RNDC citado, que descreve R. https://tramites.invias.gov.co/Publica/formato/Manual_Solicitantes.pdf

## Mensagens do país ativo

O erro de placa no Brasil só apresenta os exemplos brasileiros. O erro da Colômbia só apresenta os exemplos colombianos. Isso se aplica à mensagem junto ao campo e às mensagens de erro retornadas pelo servidor, em português, espanhol e inglês. A escolha é feita pelo país ativo da operação; a autorização e a planilha continuam derivadas do contexto do servidor.

## Histórico, fila e idempotência

Registros existentes não são alterados nem apagados. Consultas ao histórico continuam aceitando a normalização antiga para encontrar placas gravadas anteriormente. Reenvios de chegadas, comandos de pré-cadastro e inclusões de estoque **já confirmados** usam a regra de normalização anterior para comparar a solicitação original; continuam exigindo o mesmo hash, autor, unidade e país. O navegador não escolhe essa exceção.

Um pedido antigo ainda não confirmado, contendo uma placa fora dos grupos agora suportados, permanece na fila com erro para correção/cancelamento pelo fluxo existente; não é descartado nem alterado automaticamente. Novos cadastros e pré-cadastros são validados na tela e no servidor.

## Testes

**324 testes Node passaram**, com Google/Drive/Sheets e DOM simulados: 25 acesso, 33 chegada, 47 operação, 14 sessão, 109 interface, 49 gravação incremental, 30 Colômbia, 13 fila e 4 medições.

Novos cenários: entrada com duas linhas, tempo correto de espera, abertura de todos os dados, aprovação/pendência sem entrada automática, transferência dentro da conferência e resposta atrasada, mensagens exclusivas por país nos três idiomas, formatos colombianos comuns e rejeição de sequências arbitrárias, pré-cadastro antes da fila e reenvio/histórico de registros legados sem modificar o conteúdo.

Execute: `for f in testes/*.cjs; do node "$f" || exit 1; done`.

Não houve renderização em navegador real, uso de tablet físico, acesso às planilhas/Drive/Apps Script reais ou consulta ao RUNT. A limitação de navegador do ambiente de teste permanece; estes testes não constituem homologação operacional ou verificação legal de um veículo.

## Conferência operacional

1. Em BR e CO, abra Entrada: duas linhas por veículo, com espera desde a chegada. Toque e confira documento, todas as placas e os dados. Uma transferência deve manter o botão de consultar as informações dentro do formulário.
2. Confira registro aprovado e pendente: o primeiro ainda precisa confirmar entrada; o segundo não permite avançar enquanto não confirmado. Motivos de aprovação continuam no painel.
3. No Brasil, erre uma placa: deve aparecer apenas ABC-1234/ABC1D23. Na Colômbia, teste ABC123, R12345 e erro 123456; a mensagem não deve mencionar o modelo brasileiro. Repita em PT/ES/EN.
4. Confira no tablet nomes/empresas longos, toque no cartão, os temas e a legibilidade da informação completa no formulário. Confirme os exemplos reais com a operação antes de habilitar tipos especiais ou estrangeiros.

---

# Ajuste v0.25 — avaliação em segundo plano e saída conforme a carga

Atualização para **Brasil e Colômbia**, a partir de 0419bcb (v0.24).

## Arquivos e publicação

Substitua **Index.html, Estilos.html, ColombiaUI.html, Chegada.gs, Operacao.gs e Colombia.gs**. Estilos e ColombiaUI são arquivos HTML; os demais .gs mantêm o tipo Script. Salve todos antes de publicar **Deploy → Manage deployments → Edit → Version → New version → Deploy**, no projeto que atende ao link atual. O rodapé deve mostrar **teste 0.25**.

Não é necessário executar preparação ou migração em nenhum país. Não há novos cabeçalhos, abas, escopos ou propriedades. Os novos metadados são gravados no JSON dos eventos existentes. Não apague a fila nem os arquivos do Drive para instalar.

## Envio para avaliação

**RETER agora usa a mesma fila persistente de entrada e saída.** Após salvar localmente, o formulário fecha e a sincronização continua em segundo plano. Não espera o Apps Script responder para liberar a interface. Cliques repetidos são impedidos durante a persistência local; se ela falhar, o formulário permanece aberto com os dados.

O registro fica pendente/não confirmado até a resposta real do servidor. Só depois aparece como aguardando autorização no painel. A fila conserva checklist, motivos, causas e assinaturas em caso de falha/reenvio. Corrigir uma retenção que falhou recupera as respostas da solicitação; não transforma a solicitação em entrada física. O servidor continua validando estado, identidade, escopo e revisão.

## Causas de não conformidade no Brasil

A configuração de inspeção agora retorna um catálogo explícito por país, reutilizando as opções já existentes:

- **Pneus:** perno, aro/rin, desgaste inferior a 5 mm, pressão inadequada, defeito visível e Outro.
- **Interior da carroceria/carreta:** sujeira, odor/substância contaminante, resíduos, filtração de luz, piso, solda e Outro. Não aplica ao Brasil a causa “não está vazio”, pois uma carreta pode chegar carregada legitimamente.
- Permite múltiplas causas. **Outro exige descrição**, e a seleção é validada antes da fila e no servidor. Causas ocultas não deixam campos obrigatórios presos no formulário.

Novas inspeções brasileiras enviam **BR-2**. A retenção e a entrada guardam a versão e as causas efetivamente respondidas. Aprovações antigas com texto livre continuam utilizáveis sem exigir reavaliação apenas por esta atualização. Os pedidos antigos sem versão continuam aceitos pelo contrato legado para preservar fila/histórico; novos formulários usam o contrato estruturado. A Colômbia permanece em **CO-2**, sem trocar seu checklist por regras brasileiras.

## Saída: carga não depende de carreta

A pergunta **Está saindo com carga? Sim/Não** aparece em todos os veículos, inclusive carro, caminhonete ou caminhão sem carreta. Não é possível inferir carregamento pela quantidade de placas. Isso substitui o comportamento da v0.23/v0.24 que ocultava a pergunta sem carreta.

- Antes de responder, somente a conferência universal do veículo aparece.
- **Sim:** mostra Carga e acondicionamento e Lacres conferidos, sem resposta pré-selecionada. Mantém documentos, lacres e fotos exigidos pelo fluxo atual.
- **Não:** oculta essas duas avaliações, desabilita a validação delas e limpa respostas antigas. Elas são gravadas explicitamente como não aplicáveis, sem inventar “Conforme”. A condição do veículo permanece obrigatória.
- Sem carreta **com carga** continua exibindo as duas avaliações, porque pode haver carga num carro ou caminhão rígido.
- Não foi criada dispensa automática de documentos/lacres por ser um veículo com uma placa. A foto motorista + caminhão da Colômbia e o destino colombiano continuam obrigatórios conforme as regras existentes.

Novas saídas usam **SAIDA-2**. O servidor rejeita NA como resposta de carregamento nesse contrato e exige NA apenas nos itens realmente não aplicáveis quando o operador respondeu Não. Pedidos antigos sem essa versão preservam o formato e a idempotência anteriores, inclusive os que usavam NA sem carreta.

## Marca

O cabeçalho usa os SVGs corporativos da **Colgate-Palmolive**, em azul para o tema claro e branco para o escuro, incorporados como data URI. O aplicativo não depende de uma chamada externa para exibir a marca nem usa pasta do Drive para isso.

Fontes oficiais dos arquivos, consultadas em 30/11/2026:
- https://www.colgatepalmolive.com/content/dam/cp-sites-aem/corporate/corporate/global/logo-new.svg
- https://www.colgatepalmolive.com/content/dam/cp-sites-aem/corporate/corporate/global/logo-white-colgate-palmolive.svg
- Contexto da identidade: https://www.colgatepalmolive.com/en-us/news/brand-identity-refresh-2025

Os direitos sobre a marca permanecem com a Colgate-Palmolive.

## Testes e limites

**311 testes passaram no Node**, com Google/Drive/Sheets e DOM simulados: 25 acesso, 33 chegada, 47 operação, 14 sessão, 100 interface, 49 gravação incremental, 26 Colômbia, 13 fila e 4 medições. A base v0.24 também foi executada antes da alteração: 296 testes passaram.

Novos cenários incluem retenção enfileirada e fechamento após persistência, falha local mantendo formulário, duplo clique, seleção de causas no Brasil, Outro, causas ocultas, aprovação legada, carro carregado, avaliações ocultas na saída vazia, validação SAIDA-2, reenvio idempotente e preservação das exigências colombianas. A suíte de interface agora aguarda cenários assíncronos antes de gerar o relatório.

Execute na raiz: `for f in testes/*.cjs; do node "$f" || exit 1; done`.

Não houve gravação em Apps Script, planilhas ou Drive reais, nem uso de tablet físico. A tentativa de instalar o navegador de teste foi recusada pelo servidor de download com HTTP 403; portanto não houve renderização/validação visual real nesta sessão. Os testes não são homologação de carga ou concorrência com usuários reais.

## Validação operacional curta

1. Confira teste 0.25 e o logo nos dois temas. Em BR, marque Pneus não conforme, selecione causas e teste Outro sem descrição: deve impedir envio antes da fila.
2. Complete a vistoria/assinaturas e envie para avaliação. O formulário deve fechar após salvar no dispositivo; aguarde a confirmação. O veículo continua fora da planta, com bloqueio da próxima etapa enquanto pendente.
3. Aprove como GERENTE/ADMINISTRADOR autorizado e confirme a entrada como vigilante. Confira também um registro antigo aprovado: não deve exigir preencher causas novas.
4. Abra saída de veículo com uma placa e sem carreta. A pergunta de carga deve aparecer. Sim mostra as avaliações de carga/lacres; Não as esconde. Trocar a resposta limpa o que deixou de se aplicar.
5. Faça o mesmo em CO e confira destino, foto conjunta e fotos de lacre aplicáveis. Confira a linha de controle, estoque físico e ausência de eventos duplicados após reenvio.

---

# Ajuste v0.24 — entrada com ação única e saída compacta

**Brasil e Colômbia.** A atualização altera apresentação e encaminhamento da ação de entrada; os serviços de autenticação, aprovações, fotos e persistência permanecem os existentes.

## Instalação no Apps Script

1. No projeto que atende ao aplicativo atual (inclusive se for a nova cópia da planilha), crie um arquivo **HTML chamado Estilos** e copie **Estilos.html** do repositório.
2. Substitua **Index.html**. Ele inclui Estilos pelo HtmlService; salve os dois arquivos antes de testar.
3. Publique **Deploy → Manage deployments → Edit → Version → New version → Deploy**. Se o projeto copiado ainda não tiver implantação, use New deployment. Abra o Web app URL dessa implantação.
4. O rodapé mostra **teste 0.24**, permitindo conferir se o link está abrindo a versão nova.

Não é necessário executar prepararControle, prepararOperacao ou migração em nenhum país nesta atualização. Não há novas abas, colunas, permissões ou propriedades. Não exclua solicitações pendentes para atualizar a interface.

## Entrada e restrição manual

A vistoria tem **um único botão principal**, além de Cancelar:

- Sem impedimento: **Confirmar entrada**.
- Pergunta não conforme, registro já retido, nova avaliação de vistoria ou texto em **Motivo para avaliação**: **Enviar para aprovação**.
- O campo explica que o texto é uma restrição explícita. Por exemplo, o vigilante pode descrever sinais observados de incapacidade do condutor para entrar/conduzir. Não precisa marcar artificialmente uma pergunta mecânica como não conforme.
- Observações informativas da chegada e do histórico não viram bloqueios automáticos.
- Só marcar uma opção ou digitar não envia o registro; é necessário clicar e aguardar confirmação do servidor.
- A retenção utiliza a ação RETER existente e não registra entrada física. São mantidas as exigências atuais de checklist, causas, assinaturas e justificativa. Uma pré-retenção sem motivo preenchido exige que o vigilante informe o motivo.
- A aprovação do gestor libera a confirmação posterior da entrada. Vistoria e motivo aprovados continuam protegidos; **Nova vistoria** inicia outra avaliação. A mudança de idioma só traduz a ação.

## Saída no tablet

Cada cartão é um botão com duas linhas:

1. **Nome do motorista · placa do veículo**.
2. **Empresa · permanência na planta**.

Não exibe código técnico, finalidade, datas, carretas, aprovação, observações ou botão de foto na lista. Nome e empresa muito longos são abreviados visualmente, com texto completo disponível na conferência.

Ao tocar, o vigilante abre o formulário com:

- Identificação completa, finalidade e empresa.
- Placas na chegada e **placas efetivas para a saída**, atualizadas ao trocar carretas.
- Permanência na planta.
- Documentos, observações, restrição avaliada e autor da decisão em um bloco de detalhes da chegada, quando existem.
- Foto de lacre de entrada acessível nesse bloco, sem baixar imagens na lista.
- Campos e fotos obrigatórios de saída conforme o país, sem retirar as regras existentes.

Solicitação pendente continua sinalizada como **Não confirmado** e o cartão fica desabilitado, inclusive após outra chamada terminar. Ela não é uma autorização de movimentação. Concluídos continuam fora da lista de saída.

## Visual e organização

Os estilos agora ficam em **Estilos.html**, com uma única definição por componente: tipografia mais clara, superfícies suaves, abas compactas, menos bordas pesadas e hierarquia consistente. Mantidos claro/vermelho e escuro/azul, foco visível, alvos de toque, respostas sem pré-seleção e preferência por movimento reduzido. A coluna de aprovações e o estoque permanecem presentes nas três etapas. No retrato, os painéis auxiliares ficam compactos acima da operação; na paisagem usam a coluna lateral.

## Verificação desta entrega

**90 testes de frontend passaram em JavaScript V8 com DOM simulado**, executando testes/navegacao.cjs com adaptadores em memória para fs/path/vm/assert. Primeiro os 73 testes anteriores passaram no mesmo executor; depois passaram os 17 novos cenários. Não houve execução nativa do Node nem da suíte completa nesta sessão: o ambiente de comandos ficou indisponível. Os demais resultados da v0.23 abaixo são históricos, não uma nova execução.

Cobertura nova: ação única, motivo livre com checklist conforme em BR/CO, texto informativo sem retenção, pré-retenção, motivo aprovado e nova avaliação, troca de idioma, duas linhas por cartão, conferência de todas as placas/documentos, troca de carreta, cronômetro local, pendência bloqueada, ausência de instante e uso seguro de textContent. Conferidos também inclusão do arquivo de estilos, chaves dos três idiomas e IDs estáticos únicos.

Para executar no Node: `node testes/navegacao.cjs`. Para regressão completa: `for f in testes/*.cjs; do node "$f" || exit 1; done`.

**Validação externa pendente:** aparência/renderização real, tablet retrato/paisagem e fluxo integrado no Apps Script/Drive/Sheets. Não houve acesso a esses ambientes reais e não foi declarada homologação operacional.

## Roteiro curto

1. Em BR e CO, como SEGURANCA, responda conforme e descreva um impedimento no Motivo para avaliação. O botão deve mudar para Enviar para aprovação. Envie: o veículo permanece fora e aparece no painel.
2. Como GERENTE/ADMINISTRADOR autorizado, avalie e decida com justificativa. Volte como segurança: confirme a entrada com a vistoria aprovada; não deve solicitar nova aprovação sem alteração.
3. Confira que a saída mostra só duas linhas por veículo. Abra um com duas carretas, notas/lacres e foto: placas visíveis imediatamente; demais dados no bloco da chegada. Troque de carreta e confira a atualização das placas efetivas.
4. Registre a saída e confira a pendência e posterior confirmação. Ela deve desaparecer da saída somente após confirmação, preservando as regras de estoque.
5. No tablet, confira claro/escuro, nomes longos, toque no cartão, rolagem, seleção do checklist e a ausência de rolagem horizontal.

---

# Ajuste v0.23 — placas, carretas e controles para tablet

Atualização para **Brasil e Colômbia**, baseada no main de 1701585. Substitua **Chegada.gs, Operacao.gs, Patio.gs e Index.html**, salve e publique em **Deploy → Manage deployments → Edit → Version → New version → Deploy**. Reabra o link `/exec`. **Não é necessário executar função de preparação/migração de planilhas nesta atualização** se a operação já estava preparada. Não há novos cabeçalhos, abas ou escopos. As funções de preparação citadas nas versões anteriores abaixo continuam destinadas àquelas instalações/migrações.

- Brasil aceita os modelos `ABC-1234`/`ABC1234` e `ABC1D23`, com normalização, na chegada e na inclusão manual. Colômbia mantém a validação própria de placas; não recebe a expressão brasileira.
- A saída usa as carretas efetivamente escolhidas. Sem carreta, a pergunta carregado/descarregado fica oculta e o evento guarda **NA**, sem declarar veículo vazio. Com carreta, exige escolha Sim/Não. O servidor rejeita NA com carreta. Reenvios antigos com Sim/Não continuam compatíveis.
- Notas, lacres e remitos usam **um único + ao lado do primeiro campo**; os itens seguintes têm × com espaço e alvo de toque de 44px. A segunda carreta de troca só aparece após selecionar a primeira e tocar em +; limpar a primeira remove a segunda. Duplicidade de placas é sinalizada no formulário.
- HUD nas três etapas: somente **placa e tempo na planta**, restrito à unidade atual. Em telas largas fica lateral; em retrato fica acima do formulário, com altura limitada e rolagem própria. ↻ atualiza o estoque da saída aberta ou o painel, sem botão adicional no formulário.
- **GERENTE ou ADMINISTRADOR**, autorizado na unidade de qualquer dos dois países, pode usar **+ no HUD** para incluir carreta fisicamente presente, com placa válida e motivo obrigatório. Segurança não consegue nem por chamada direta ao servidor. O horário é o da inclusão: não foi inventado um horário antigo de entrada. Carreta já presente no país e placa de veículo trator dentro da planta são rejeitadas.
- Inclusão excepcional é auditada em **Eventos_v3**, ação `PATIO_ADICIONAR`, com autor real, país/unidade, motivo e horário do servidor. Não cria chegada de motorista nem viagem no relatório. O lock das movimentações também protege inclusões; reenvio da mesma solicitação não duplica evento, e outro pedido para placa já dentro é rejeitado. A saída remove apenas as carretas levadas; deixar a original e pegar outra preserva o estoque físico. Para reinscrever depois de uma saída, use uma nova inclusão física.
- Espera é **chegada → entrada**; permanência é **entrada → saída**. As filas exibem o tempo correndo, derivado dos instantes salvos e do relógio recebido do servidor, atualizado localmente a cada 30s sem nova consulta para o cronômetro. O HUD mede entrada física da carreta → agora. Esses tempos não identificam início/fim efetivo de carga/descarga.
- Na Colômbia, destino e foto motorista + caminhão continuam obrigatórios mesmo sem carreta; lacre sem fatura continua possível e exige sua foto. No Brasil, sem carreta ou descarregado, as notas e lacres opcionais são abertos pelo +; foto continua obrigatória quando há lacre. Não foram alterados checklists, aprovações, configurações de acesso ou arquivos do Drive.

## Validação da v0.23

**279 testes simulados aprovados**: 25 acesso, 33 chegada, 47 operação, 14 sessão, 73 frontend, 45 gravação, 25 Colômbia, 13 fila e 4 medições. Execute `for f in testes/*.cjs; do node "$f" || exit 1; done` na raiz. Cobrem placas antiga/nova, escopo país/unidade, acesso direto por segurança, motivo obrigatório, inclusão/reenvio, troca/retirada/reinclusão, NA apenas sem carreta, preservação do histórico, relógio do servidor e + por toque em DOM simulado. Não são testes de concorrência com clientes reais.

Tentativa de validação visual com Playwright não pôde abrir o Chromium: `/usr/bin/chromium` existe como launcher, mas `/usr/lib/chromium/chromium` está ausente. Não houve renderização real, teste em tablet físico, nem acesso ao Apps Script, às planilhas ou ao Drive reais. Estilos e comportamento foram verificados nos testes locais; o aspecto visual precisa da conferência abaixo.

## Roteiro operacional curto — repetir em BR e CO

1. Como SEGURANCA, registre chegada com placa válida do país. No BR teste `ABC-1234`, `ABC1D23` e erro `AB12345`; CO continua aceitando seu modelo `ABC123`. Use dados de teste autorizados e não reutilize documento/placa com visita ativa.
2. Antes da entrada, a carreta não deve estar no HUD. Confira os documentos, checklist e assinaturas; após confirmação real da entrada, veja a placa com tempo correndo. A fila de saída mostra permanência desde a entrada.
3. Como GERENTE/ADMINISTRADOR, na mesma unidade, + do HUD → placa de outra carreta fisicamente presente + motivo → confirmar. Confira a linha auditada em Eventos_v3 caso necessário. Reenvio não duplica; tentar incluir de novo deve avisar que já está dentro. SEGURANCA não deve ter esse +.
4. Abra saída → trocar carretas → selecione a primeira no estoque. A segunda só abre por +. Uma placa repetida deve bloquear o formulário. Teste também sem carreta: não aparece carregado/descarregado. Na CO continue preenchendo destino/foto conjunta.
5. Com carreta, marque carregado e confira as estrelas de nota/lacre, + ao lado de cada campo, foto do lacre obrigatória e falta de dados bloqueando antes do envio. Sem carreta no BR, confira o + opcional de documentos.
6. Após confirmação da saída, a carreta levada sai do HUD; a deixada permanece com seu horário original. Troque de unidade/país e confira que o estoque não vaza. Registros antigos, aprovações e arquivos devem permanecer.
7. Em tablet retrato e paisagem, teste toque no +/×/↻, rolagem do HUD, legibilidade e modos claro/escuro. Compare tempos e estoque com o movimento físico. Homologue antes de ampliar o uso.

---

# Ajuste v0.22.1 — diagnóstico de login multipaís

Substitua **Code.gs e Index.html**, salve e publique uma **New version** no Deploy. Não execute preparação de planilhas para corrigir autorização.

A tela inicial informa quando faltam unidades de um país, quando o perfil não permite multipaís ou quando os códigos/estado de país e unidade estão incorretos. O erro genérico não manda mais voltar a uma seleção de unidades que ainda não abriu. As regras de acesso permanecem restritas; a alteração não concede acesso automaticamente.

Para uma conta ADMINISTRADOR acessar Brasil e Colômbia:

- Uma única linha por e-mail na aba central **Usuarios**.
- **Pais:** `BR;CO` (ou `CO;BR`), com ponto e vírgula. Não escrever `Brasil;Colombia`.
- **Unidades:** ao menos um código ativo de cada país. Exemplo: `BR-JAGUARE;CO30`, usando códigos realmente cadastrados na aba Unidades.
- **Perfil:** `ADMINISTRADOR`. **Status:** `ATIVO`.
- Na aba **Paises**, manter duas linhas separadas: uma com Pais `BR` e outra com `CO`. Nunca juntar os países nessa aba. Cada um possui sua própria planilha operacional.

Depois de corrigir a configuração, clique em **Tentar novamente**. Não apague cookies, dados do navegador ou solicitações pendentes. Se a configuração já estiver correta, confirme que a implantação publicada utiliza o Code.gs com suporte multipaís; salvar o arquivo no editor não substitui a versão publicada do aplicativo.

**263 testes simulados aprovados**, incluindo login recusado por país sem unidade, correção da mesma linha seguida de login válido e mensagens específicas de configuração. Sem acesso à configuração real da conta do solicitante; o diagnóstico exato depende dos dados preenchidos nela.

---

# Colgate v0.22 — Planilha colombiana com controle consolidado

## Atualizar da v0.21

1. Substitua **Operacao.gs, Colombia.gs e FotosDrive.gs**. Crie o arquivo de script **ControleCO.gs** (nome ControleCO no editor).
2. Para administrador multipaís, abra o aplicativo e selecione **Colômbia**. No editor, com conta ADMINISTRADOR autorizada nesse país, execute **prepararOperacao**.
3. Essa preparação cria **Control_CO**, reconstrói as viagens existentes pelos eventos, aplica cores, filtros e larguras e coloca a aba no início. Não apaga registros, eventos, fotos ou cadastros.
4. Publique uma **New version** e reabra os dispositivos. Não há novo escopo Google nem alteração do controle brasileiro.
5. Se fotos antigas aparecerem como pendentes de migração, execute **atualizarLinksFotos**, como administrador CO, até o retorno indicar zero conversões. O comando converte até vinte fotos antigas de entrada por execução e atualiza os links do controle.

## O que o gestor deve consultar

**Control_CO** tem uma linha por viagem com status atual, horários de Bogotá, motorista/documento/telefone, placas, finalidade, documentos da carga, contêiner, chegada, entrada, saída, espera/permanência, checklists, registro das assinaturas, decisão gerencial e três links identificados:

- Foto sello entrada: foto do lacre na entrada.
- Foto sello salida: foto do lacre na saída.
- Foto conductor y vehículo: foto conjunta exigida na saída colombiana.

As colunas são agrupadas por cores: identificação/situação, chegada, entrada/aprovação e saída. Cabeçalho e primeiras colunas congelados, filtro e texto ajustado. As colunas internas ID e versões de checklist ficam ocultas. Não existem hashes de solicitação, bytes de imagem ou assinaturas em base64 no controle visível. As assinaturas originais permanecem preservadas nos eventos; o relatório indica seu registro.

O status é reconstruído de Chegadas_v2 + Eventos_v3. Uma saída gravada resulta em **Finalizado — fuera de planta**. O sistema não inventa uma saída que não existe no histórico; se uma viagem ainda aparecer aguardando, conferir se há evento SAIDA para ela. A aba técnica Chegadas_v2 conserva o snapshot original da chegada e por isso seu status isolado não acompanha a movimentação.

## Organização das abas

Visíveis: **Control_CO**, **Motoristas_v3**, **Veiculos_CO_v1**, **Produtos_v2** e **Transportadoras_v2**.

Ocultas, preservadas e utilizadas pelo sistema: Chegadas_v2, Eventos_v3, Fotos_v3, Fotos_Saida_v1, Fotos_Conjunto_CO_v1, Cadastros_CO_v1 e SolicitacoesCanceladas_v1. Ocultar melhora a navegação; não muda permissões nem é uma proteção de acesso.

Cadastros_CO_v1 é o histórico interno dos comandos de pré-cadastro. Pode estar vazio mesmo com viagens: a chegada normal alimenta Motoristas_v3 diretamente. As três abas de fotos são armazenamento por finalidade, não relatórios duplicados. Seus links agora aparecem na mesma linha do controle, permitindo consultar tudo sem percorrer abas técnicas.

Gravações comuns atualizam somente a linha da viagem, inclusive depois de ordenar o controle. Reexecutar prepararOperacao reconstrói o relatório sem duplicar viagens ou modificar fontes. Não edite manualmente valores derivados do controle esperando preservá-los: eles serão recalculados.

## Validação

**260 testes simulados aprovados**, incluindo reconstrução de histórico concluído, atualização incremental após ordenação, três links distintos, preservação das fontes/cadastros e visibilidade das abas. Sem acesso à planilha real, sem implantação na conta Colgate e sem teste visual real no Google Sheets nesta alteração.

---

# Colgate v0.21 — Chegada mais clara na Colômbia

## Atualizar da v0.20

Substitua **Index.html e ColombiaUI.html**, publique uma **New version** e reabra o aplicativo. Não há migração de planilha nem mudança de permissão.

- Pré-cadastros saiu do meio dos campos e passou para uma ação secundária no topo da chegada. A explicação deixa claro que a chegada normal já cadastra o motorista automaticamente; pré-cadastro serve para antecipar ou corrigir dados.
- Transportadora mantém sua posição ao trocar a finalidade, evitando a reorganização inesperada dos campos.
- Número do contêiner mostra o exemplo **ICSU4065506** e explica: quatro letras, seis números de série e um dígito verificador. A conferência existente continua mostrando o dígito esperado e exigindo confirmação física.
- Produtos colombianos usam busca por código/nome e caixas de seleção por toque, sem Ctrl/Cmd. A busca não apaga os produtos já selecionados. A seleção é obrigatória nas finalidades aplicáveis e conserva o contrato de gravação existente.
- Cabeçalho, espaçamento e grupos da chegada foram ajustados para leitura no tablet, preservando os temas e o painel de aprovações.

**256 testes simulados passaram**, incluindo seleção/filtragem/coleta dos produtos e preservação da posição da transportadora. Não houve teste visual no tablet físico ou execução contra planilha real nesta alteração.

---

# Colgate v0.20 — Administrador multipaís e conferência de contêiner

## Atualizar da v0.19.1

1. Substitua **Code.gs, Index.html e ColombiaUI.html** e publique uma **New version**.
2. Não precisa executar preparação de planilhas ou migração. As colunas da aba central Usuarios permanecem iguais.
3. Para um administrador operar dois países, mantenha **uma única linha para o e-mail** na aba **Usuarios**:

| Campo | Exemplo |
|---|---|
| Pais | BR;CO |
| Unidades | BR-JAGUARE;CO30 |
| Perfil | ADMINISTRADOR |
| Status | ATIVO |

Use exatamente os códigos existentes nas abas Paises e Unidades. O exemplo autoriza somente Jaguaré e CO30. Para outras unidades, acrescente seus códigos separados por ponto e vírgula, como já ocorre hoje. Cada país listado deve ter ao menos uma unidade atribuída, estar ativo e possuir sua própria planilha. Não duplique o e-mail em duas linhas.

O usuário precisa reabrir o aplicativo para atualizar as autorizações do login. Aparece um seletor de países no topo. A troca apresenta as unidades do país escolhido e limpa os dados visuais da unidade anterior. O outro país não recebe acesso por ser administrador: ambos precisam estar explicitamente cadastrados na mesma linha. Os demais perfis continuam com um único país; a tela não oferece acesso multipaís para GERENTE ou SEGURANCA.

A troca usa a sessão validada, sem releitura das tabelas centrais e sem renovar suas quatro horas. A unidade de cada requisição resolve o país/planilha no servidor dentro dos acessos autorizados: um envio em andamento não muda de destino quando se altera o país na tela. A fila persistente conserva as solicitações e apresenta/processa as do país ativo. Não apague pendências para trocar de país. Operações administrativas executadas no editor mantêm o último país escolhido, depois de validar novamente a configuração e os perfis.

## Contêiner colombiano

A fórmula do dígito verificador já existia no servidor. Agora o campo de Exportação mostra também a conferência durante o preenchimento:

- Com quatro letras e seis números, mostra o dígito esperado.
- Com o número completo, informa se o dígito coincide; divergência destaca o campo e impede envio.
- Aceita colagem com espaços/hífens e normaliza as letras para maiúsculas.
- Não completa nem corrige o dígito automaticamente. O vigilante compara com a identificação física e confirma a conferência.
- Alterar o número desmarca a confirmação física anterior.
- Exemplo do gerente: **ICSU4065506**. Resto dez produz dígito **zero**, e não dez.

## Validação

**254 testes simulados**: 23 acesso, 33 chegada, 41 operação, 14 sessão, 63 frontend, 45 gravação, 18 Colômbia, 13 fila e 4 medições. Incluem administração em dois países, bloqueio de perfis/unidades não autorizados, conservação do vencimento da sessão, gravação correta de envios após troca e o exemplo do contêiner. Não houve implantação ou autenticação real na conta Colgate nem teste visual em tablet nesta atualização.

---

# Ajuste visual v0.19.1 — seleção de fotos

Substitua **Index.html e ColombiaUI.html** e publique uma **New version**. Não exige preparação de planilha.

A seleção de foto usa somente o campo nativo. O botão duplicado Selecionar arquivo foi removido. A remoção fica no **× sobre a prévia**, exibido apenas depois de selecionar uma imagem. O seletor nativo aceita imagens; as opções de câmera/galeria dependem do dispositivo. Obrigatoriedade e envio das fotos permanecem iguais.

---

# Colgate v0.19 — Operação colombiana

## Instalar a partir da v0.18

1. Conclua ou reenvie pendências antes de atualizar. Não limpe os dados dos navegadores.
2. Substitua **Code.gs, Chegada.gs, Operacao.gs, FotosDrive.gs, Cancelamentos.gs, Index.html e Fila.html**.
3. Crie o arquivo de script **Colombia.gs** e o arquivo HTML **ColombiaUI.html**. O nome no editor deve ser Colombia e ColombiaUI, respectivamente. Os demais arquivos continuam necessários, incluindo Patio.gs.
4. Como **ADMINISTRADOR cadastrado no país CO**, execute **prepararOperacao**. Cria e formata três abas adicionais sem apagar fontes: Cadastros_CO_v1, Veiculos_CO_v1 e Fotos_Conjunto_CO_v1.
5. Com o mesmo perfil/país, execute **migrarCadastrosColombia** para importar placas históricas ainda ausentes. É idempotente e não substitui tipos/observações editados manualmente.
6. Execute **verificarConfiguracaoColombia**. Confira CO30, CO20, CP39, endereços, fuso e catálogos no resultado. Essa função só lê e não altera o controle.
7. Publique uma **New version** no Deploy e reabra nos dispositivos dos dois países. Não há novo escopo Google. Não é necessário preparar ou migrar o Brasil novamente.

## O que mudou

Regras CO ficam em Colombia.gs, entregues ao frontend na configuração autenticada. ColombiaUI.html concentra os componentes exclusivos. Brasil conserva suas finalidades e checklists. A entrada CO-2 contém os 16 itens confirmados do checklist anterior e das adições colombianas, sem calço. Pneus e contêiner têm causas múltiplas e Outro obrigatório. A vistoria aprovada é preservada com a versão e causas, independentemente do idioma.

Pré-cadastro no botão **Cadastros de motoristas e veículos**, na chegada. Selecione a entidade, informe documento/placa e use Consultar para carregar os dados antes de editar. O histórico de veículos aparece após a consulta por placa. Salvar usa a mesma fila persistente; somente a confirmação do servidor significa cadastro gravado. Documento e placa não são vinculados permanentemente. O histórico append dos comandos fica em Cadastros_CO_v1. Observações de viagens anteriores aparecem automaticamente ao sair dos campos documento/placa, dentro das unidades autorizadas; informação histórica não bloqueia uma viagem nova.

As oito finalidades usam os campos próprios. Reciclagem e Outra aceitam empresa/pessoa livre. Notas, remitos e lacres usam campos individuais com botões. Exportação vazia admite lacre sem fatura e exige foto do lacre na entrada. A saída CO exige destino, foto conjunta do motorista/caminhão e, quando há lacre de saída, uma foto própria do lacre. Carga declarada carregada exige notas/lacres; sem carga os documentos podem ficar vazios. Fotos são arquivos distintos no Drive, com links privados nas abas de fotos. O usuário do link precisa ter acesso ao arquivo no Drive; não foi criado compartilhamento público. O aplicativo mantém a visualização autenticada por viagem e unidade.

Em novas movimentações CO, fotos são persistidas antes do evento que efetiva entrada/saída. Se houver falha, o evento não conclui a movimentação; reenvios reaproveitam os arquivos já criados. Checklist, eventos e cadastros seguem idempotência e proteção contra conflitos. Só a confirmação real autoriza considerar a gravação concluída.

Bogotá é o fuso operacional CO, independentemente do tablet. Espanhol é o padrão sem preferência; preferência por conta e idioma do usuário são respeitados. Modos claro/escuro e painel permanente de aprovações permanecem.

## Dependências externas e matriz

Veja [PENDENCIAS-COLOMBIA.md](PENDENCIAS-COLOMBIA.md). O formulário completo original de saída não foi fornecido: ficaram os três itens confirmados, versionados, sem System Liberation. Não foi afirmado atendimento integral a um formulário desconhecido. Unidades, endereços e catálogos precisam de conferência na planilha real.

## Validação

**245 testes automatizados simulados**: 18 acesso, 33 chegada, 41 operação, 14 sessão, 61 frontend, 44 gravação, 17 específicos CO, 13 fila e 4 medições. Serviços Google/Drive e DOM são simulados. Não houve autenticação Colgate nem execução contra planilhas reais. A tentativa de validação com Playwright constatou ausência do executável do navegador; não constitui teste visual.

Execute: `for f in testes/*.cjs; do node "$f" || exit 1; done`

## Roteiro curto na Colômbia

1. Conferir diagnóstico e catálogos. Validar login CO sem acesso BR e restrição por unidade.
2. Pré-cadastrar motorista e veículo. Consultar documento na chegada, verificar telefone, editar e consultar novamente. Verificar histórico de placa.
3. Registrar cada finalidade; testar várias notas/lacres/remitos e importação com duas faturas recusada no formulário.
4. Registrar exportação vazia com lacre sem fatura: a entrada exige foto do lacre e duas assinaturas.
5. Marcar pneu/contêiner não conforme, escolher causas e Outro. Confirmar retenção sem entrada. Segurança não aprova; gestor aprova ou rejeita com motivo. Conferir entrada após aprovação e nova avaliação após alteração.
6. Na saída, conferir destino, placas físicas, checklist, foto conjunta e foto separada do lacre quando aplicável. Simular falha de conexão e reenvio; não liberar veículo enquanto houver envio pendente.
7. Abrir os links do Drive com as contas autorizadas; conferir tablet em retrato/paisagem, idiomas e temas. Repetir um fluxo brasileiro como regressão operacional.

---

# Colgate v0.18 — Entrada após aprovação e telefone na chegada

## Atualizar da v0.17

1. Substitua **Index.html e Operacao.gs**.
2. Publique uma **New version** no Deploy e reabra o aplicativo nos dispositivos.
3. Não é necessário preparar a planilha novamente: não há novas abas, colunas ou permissões.

Na entrada de um registro **LIBERADO**, a vistoria e os motivos aprovados são apresentados para consulta e enviados exatamente como foram aprovados. Não é necessário responder de novo ao checklist. A portaria ainda informa os dados da entrada física, fornece as assinaturas e, quando aplicável, a foto do lacre. A autorização permanece vinculada ao gestor que decidiu.

Se algo mudou, o botão **Alterar vistoria / nova avaliação** reabre as respostas. O operador deve informar o motivo e enviar para uma nova aprovação; isso não libera uma entrada automaticamente. O servidor continua verificando o estado real e os motivos autorizados sob a trava da operação. A comparação de checklists usa o conteúdo dos itens e causas, sem depender da ordem das propriedades do JSON.

A chegada brasileira agora mostra **Telefone**, obrigatório nos novos formulários, assim como já ocorria na Colômbia. Ao consultar o CPF, nome, empresa e telefone são preenchidos pelo cadastro **Motoristas_v3**. Correções digitadas enquanto a consulta está em andamento são preservadas. Cadastros históricos sem telefone precisam receber o número manualmente; o sistema não consegue recuperar números que nunca foram informados. O backend mantém a compatibilidade com solicitações antigas já salvas na fila que não continham telefone.

Validação: **222 testes automatizados simulados**, incluindo o fluxo retenção → aprovação → entrada, preservação da autoria da autorização, bloqueio de motivos novos, reenvio idempotente, telefone salvo e preenchido pelo CPF e preservação de edições manuais. Não houve teste em tablet físico ou execução contra planilhas reais nesta atualização.

---

# Colgate v0.17 — Painel permanente de aprovações e horário das transferências

## Atualizar da v0.16

1. Substitua **Index.html e Operacao.gs**.
2. Publique uma **New version** no Deploy e reabra o aplicativo.
3. Não é necessário preparar a planilha novamente. Não há novas abas, colunas ou permissões Google.

As informações de transferência mostram data e hora no fuso **America/Sao_Paulo**, independentemente do fuso do tablet. O formato segue o idioma selecionado; em português, por exemplo, **22/11/2026, 12:07**. Os detalhes são apresentados em pares de rótulo e valor, com espaçamento e adaptação a telas menores. O instante UTC original permanece no registro para auditoria.

O painel **Aguardando aprovação** aparece à direita de Chegada, Entrada e Saída. Os registros pendentes deixam a lista comum de entrada e aparecem nesse painel com motorista, placa, finalidade, empresa e motivos. O painel acompanha a rolagem, tem contador, estado vazio e atualização manual. Em telas estreitas, vira uma faixa recolhível no topo, alinhada à direita, para não cobrir o formulário. A atualização em segundo plano a cada 30 segundos funciona nas três telas, nos dois países, quando o aplicativo está visível e sem formulário de movimentação aberto.

Ao marcar uma resposta **Não conforme**, o botão de confirmação passa para **Enviar para aprovação**. O envio usa a retenção existente no servidor, guarda checklist, causas e assinaturas e mantém o veículo fora da planta. Os motivos do checklist preenchem automaticamente a divergência quando ela não foi digitada. Não exige foto de entrada física nessa retenção; essa foto continua obrigatória na entrada efetiva quando houver nota.

Todos os operadores autorizados da unidade podem acompanhar as pendências. Somente **GERENTE (gestor)** e **ADMINISTRADOR** podem aprovar ou rejeitar, com justificativa obrigatória. A restrição é validada no servidor e continua respeitando as unidades e o país do usuário. A tela de decisão mostra as respostas e causas do checklist. Aprovação não registra entrada física: o guarda precisa concluir essa etapa depois. Um checklist já aprovado com os mesmos motivos pode seguir para entrada; alterar os motivos exige nova avaliação.

**217 testes automatizados aprovados**, com serviços Google, Drive, DOM e armazenamento simulados. Incluem fuso diferente do tablet, encaminhamento automático para retenção, decisão por perfil e manutenção do veículo fora da planta. Não houve teste visual no tablet físico nem execução com planilhas reais nesta atualização.

---

# Colgate v0.16 — Destinos e transferências entre plantas brasileiras

## Atualizar da versão 0.15

1. Antes de atualizar, conclua ou reenvie operações pendentes nos dispositivos. Não limpe os dados do navegador.
2. Substitua **Chegada.gs, Operacao.gs e Index.html** pelos arquivos deste repositório. Preserve os outros arquivos da versão 0.15.
3. Publique uma **New version** no Deploy e reabra o aplicativo nos tablets. Quem já preparou a versão 0.15 não precisa executar outra preparação: esta atualização usa as mesmas abas e permissões. Em instalação anterior, siga a preparação da versão 0.15 abaixo.
4. Confira na configuração central se **Imigrantes, Anchieta e Jaguaré** estão cadastradas como unidades ativas do Brasil, com códigos próprios, apontando para a mesma planilha brasileira do país. Cada usuário continua vendo somente as unidades atribuídas a ele. Uma sessão já aberta só reconhece mudanças de configuração ao renovar o login.

## Comportamento da versão 0.16

- Destinos brasileiros: Imigrantes, Anchieta, Jaguaré (unidades ativas cadastradas, excluindo a unidade atual), RCR, Gylog, CD Nysseis, K&G, Provider e Outro. Outro abre um campo obrigatório. Destinos externos não criam recebimentos entre unidades. Veículos descarregados continuam dispensados de destino, conforme regra anterior.
- Havendo qualquer lacre na saída, a foto é obrigatória no formulário e no servidor, inclusive nos casos raros de saída descarregada com nota/lacre. Reenvios de saídas históricas já gravadas sem foto continuam idempotentes.
- Ao abrir uma saída, o sistema consulta as carretas presentes no pátio. Se a carreta original já saiu com outro cavalo, abre a troca automaticamente e exige conferência explícita das carretas selecionadas ou da saída sem carreta. A confirmação consulta o estoque novamente antes de entrar na fila de gravação. A gravação final também valida sob trava: a conferência prévia não reserva uma carreta.
- Saída carregada com destino a outra unidade interna gera automaticamente uma viagem na fila de entrada dessa unidade, com motorista, documento, telefone, empresa, cavalo, carretas efetivamente levadas, notas e lacres de saída. Não exige outro cadastro manual na chegada. O registro significa **aguardando entrada**, podendo ainda estar em trânsito: não marca entrada física nem adiciona as carretas ao pátio do destino.
- A fila de entrada brasileira atualiza em segundo plano a cada 30 segundos enquanto está visível e sem formulário aberto; também pode ser atualizada manualmente. Não há atualização em tempo real via push.
- O botão **Verificar informações da transferência** mostra origem, dados do motorista e carga e a foto do lacre enviada na saída. O servidor só permite consultar esses dados por uma viagem recebida na unidade autorizada, sem conceder acesso geral aos registros de outra planta.
- A conferência de entrada continua exigindo checklist, assinaturas e foto local quando houver notas. A foto da origem é uma referência para comparação, preservada separadamente da foto de entrada.
- Reenvios usam uma chave derivada da saída: não duplicam a viagem no destino e reparam falhas parciais. Se já existir motorista ou veículo ativo no destino, a saída é recusada antes da gravação. A saída só está confirmada após a confirmação do servidor; uma solicitação ainda pendente no ícone de sincronização não é uma liberação física.

Validação: **210 testes automatizados com serviços Google, DOM e armazenamento simulados**. Não houve teste com planilhas reais, conta Colgate ou tablet físico nesta atualização.

---

# Colgate v0.15 — Troca de carretas, foto de saída, cancelamento e EPI

## Instalar

1. Feche o aplicativo nos dispositivos. Procure concluir/reenviar pendências antes de atualizar, mas **não apague os dados do navegador** se houver uma falha sem confirmação.
2. Substitua **Chegada.gs, Operacao.gs, FotosDrive.gs, Index.html e Fila.html**.
3. Crie dois arquivos de script: **Patio** (Patio.gs) e **Cancelamentos** (Cancelamentos.gs).
4. Salve e execute **prepararOperacao** como ADMINISTRADOR de cada país utilizado. No Brasil, Controle_BR passa automaticamente de 33 para **36 colunas**, preservando as colunas existentes e reconstruindo as linhas a partir das fontes.
5. Publique uma **New version** no Deploy e reabra pelo mesmo endereço, com a mesma conta/perfil do navegador. Code.gs e appsscript.json permanecem iguais; não há novo escopo.

A preparação cria **Fotos_Saida_v1** e **SolicitacoesCanceladas_v1**. As novas colunas de Controle_BR são Carreta Saída, Carreta 2 Saída e Foto Lacre Saída. As carretas da chegada continuam nas colunas originais. Fontes e arquivos anteriores não são apagados.

## Troca de carretas

O formulário de saída oferece “Trocar as carretas na saída?”. Ao escolher Sim, dois seletores são preenchidos pelo servidor com as carretas registradas fisicamente dentro da unidade atual. Uma seleção vazia permite sair sem carreta. Não há campo livre para inventar placas. Enquanto a consulta não termina, não é possível confirmar uma troca; existe botão para atualizar a lista.

O estoque é calculado pelos eventos ENTRADA/SAIDA, separado por país e unidade. A chegada na portaria não coloca a carreta dentro da planta. Uma carreta deixada pelo cavalo que sai continua no estoque. Uma carreta levada por outro cavalo sai do estoque, e uma segunda tentativa de saída com ela é recusada. A conferência final ocorre sob a mesma trava da gravação, usando os dados reais naquele momento. O cavalo não é alterado por essa opção.

As entradas e saídas históricas são consideradas. Como versões anteriores não registravam trocas, o histórico antigo pressupõe saída com as carretas de chegada; trocas físicas antigas não registradas não podem ser inferidas automaticamente. Confira o estoque físico antes de adotar a nova opção em operação. A versão não cria cadastro avulso manual de carretas.

## Foto do lacre de saída

Ao preencher um lacre na saída, aparece a opção de foto, **opcional**. É compactada e enviada ao Drive, com referência em Fotos_Saida_v1 e link na última coluna de Controle_BR. A foto da entrada permanece em Fotos_v3/coluna Foto Lacre. Os arquivos são distintos por etapa, mesmo que a imagem seja a mesma. Remover o lacre limpa a foto que ainda estava no formulário. A busca de histórico permite abrir também a foto de saída quando existente.

## Cancelar solicitação com erro

No popup de sincronização, uma solicitação em FALHA oferece Cancelar solicitação. O servidor verifica conta, país, unidade e identificador usando a trava de gravação. Se nada foi gravado, registra o cancelamento e bloqueia um eventual envio atrasado com a mesma identificação; só então a fila remove os dados locais.

Se a operação já consta na fonte/eventos, a interface orienta reenviar para finalizar a confirmação/reparar uma falha parcial. Cancelar a solicitação não desfaz uma entrada/saída física já registrada. Sem resposta do servidor ou sem conexão, os dados ficam preservados. Um reenvio fica bloqueado enquanto o cancelamento está sendo verificado. O registro de cancelamento fica na aba técnica para auditoria.

Reenvios de entradas/retencões já gravadas na versão anterior continuam podendo confirmar o checklist histórico sem inventar respostas de EPI. Novas solicitações precisam responder os itens atuais. Uma retenção/autorização antiga pode precisar de nova avaliação antes de uma entrada com checklist atualizado.

## Três itens de EPI

Entrada no Brasil e na Colômbia acrescenta **colete refletivo, bota de segurança e capacete**. São três perguntas, sem opção N/A. Usam as mesmas respostas Conforme/Não conforme e exigência de causa da inspeção existente. Não conformidade segue o fluxo de retenção e autorização, sem liberação automática. O servidor também exige as respostas.

**Validação:** 201 testes locais com serviços Google/Drive, DOM e armazenamento simulados. Novos cenários cobrem estoque após troca, indisponibilidade após outra saída, saída sem carreta, links de fotos separados, cancelamento com confirmação/bloqueio de envio tardio, autoria, reenvio histórico e EPI. Migração de 33 para 36 colunas e preservação de viagens também verificadas. Sem acesso a planilhas reais ou teste visual/câmera/assinaturas no tablet nesta atualização.

---

# Colgate v0.14 — Campos individuais de notas e lacres no Brasil

**Instalar:** substitua somente **Index.html**, salve e publique uma New version no Deploy. Nenhuma alteração de planilha, manifesto, escopo ou preparação é necessária. Atualize com a fila vazia.

- Notas e lacres brasileiros deixam de usar uma caixa com um item por linha. Cada nota/lacre tem seu campo; Adicionar outra nota ou Adicionar outro lacre cria mais um campo, com botão Remover para o item adicional.
- O mesmo componente aparece na chegada (quando a finalidade usa essas informações) e na saída. Coleta continua sem nota na chegada; transferência continua exigindo nota e lacre.
- A saída carregada exibe asteriscos visíveis e persistentes nos títulos de nota e lacre, inclusive depois de trocar idioma. Todos os campos adicionais abertos precisam ser preenchidos ou removidos.
- A saída descarregada mantém os botões opcionais da versão anterior. Quando aberta uma nota opcional, também é possível acrescentar mais notas e lacres; remover a nota opcional ou mudar o tipo de saída limpa os itens que ficaram ocultos.
- O servidor continua recebendo as mesmas listas, com limite de 100 itens por lista; o esquema da planilha e a fila de gravação não mudam. Restaurar uma chegada rejeitada antes de gravar preserva cada item da lista.
- O projeto registra em PENDENCIAS-COLOMBIA.md a retomada solicitada para 21/11/2026. As telas colombianas de notas/lacres permanecem para a retomada própria.

**Validação:** 186 testes locais simulados; novos casos conferem múltiplos campos, três lacres, remoção de item intermediário, asterisco após tradução, limpeza de dados ocultos e restauração de listas. Sem teste visual no tablet nesta atualização.

---

# Colgate v0.13.1 — Reparar links das fotos

Substitua **Operacao.gs e FotosDrive.gs**, salve e execute **atualizarLinksFotos** no editor como ADMINISTRADOR do país. Essa função converte até 20 fotos antigas por vez e corrige os links em Fotos_v3 e Controle_BR, sem reconstruir ou alterar as outras informações do relatório. Repita enquanto o log indicar fotos convertidas; quando indicar 0, os links existentes já foram reparados. Depois publique uma New version para novas movimentações. Atualize com a fila vazia.

O relatório agora grava o **URL real do arquivo** como texto da célula e aplica também o hyperlink. Não depende mais do marcador “Disponível no sistema”. Reconstruções e atualizações da viagem preservam o endereço. Sem foto no Drive, uma imagem legada recebe indicação explícita de conversão, em vez de aparentar ter link. O caminho de criação do hyperlink não ignora silenciosamente uma falha da API.

A conta que abre o link precisa de acesso à pasta do país no Drive. A autorização do aplicativo, as pastas e o manifesto são os da versão 0.13; não há escopo novo nesta correção. Não é necessário executar prepararOperacao novamente apenas para reparar links. A conversão não duplica arquivos e a imagem antiga só é substituída depois de salva.

Validação: **181 testes locais simulados**, incluindo reparo de célula com marcador, URL e hyperlink reais na simulação, preservação das demais colunas e reconstrução sem perder o link. Sem acesso à planilha/Drive real ou confirmação de prévia visual no Google Sheets.

---

# Colgate v0.13 — Abas de apoio, fotos no Drive e saída descarregada

## Instalar

1. Esvazie a fila e feche o aplicativo nos dispositivos durante a atualização.
2. Substitua **Operacao.gs, Index.html e appsscript.json**. Adicione um arquivo de script chamado **FotosDrive** e copie FotosDrive.gs. Code.gs, Chegada.gs e Fila.html permanecem iguais.
3. Se o manifesto não estiver visível: Project Settings → Show "appsscript.json" manifest file in editor. O manifesto adiciona o escopo **https://www.googleapis.com/auth/drive** usado pelo DriveApp. O Google pedirá nova autorização para Drive; o escopo é amplo, embora o código trabalhe nas pastas de fotos do aplicativo. Não há serviço avançado a ativar.
4. Salve e execute **prepararOperacao** com ADMINISTRADOR de cada país. Isso formata as respectivas abas e cria uma pasta privada Logistica_Fotos_BR ou Logistica_Fotos_CO. O link da pasta aparece no Execution log. O país é o da conta cadastrada; não se altera o cadastro de país automaticamente.
5. Compartilhe a pasta do país com as contas que precisam abrir as fotos (Leitor). Se o web app executa como o usuário que acessa, operadores que enviam fotos também precisam de permissão de Editor na pasta. Se executa como proprietário, esse proprietário precisa de acesso para gravar. Compartilhar a planilha não concede automaticamente acesso à pasta do Drive. O código não envia convites nem muda compartilhamento.
6. Publique uma **New version** e reabra o aplicativo. Os operadores podem precisar autorizar o novo escopo, conforme a implantação.

## Abas formatadas

Chegadas_v2, Motoristas_v3, Eventos_v3, Fotos_v3, Produtos_v2 e Transportadoras_v2 recebem cabeçalhos com cores próprias, filtro, primeiras colunas e linha de cabeçalho fixas, larguras maiores, linhas alternadas e espaçamento. A formatação também cobre linhas vazias já existentes para acomodar novos registros. Células técnicas com JSON/assinaturas e imagens antigas são exibidas com corte visual, evitando linhas gigantes; o conteúdo completo é preservado. A configuração visual de Controle_BR permanece a mesma.

No Brasil as fontes técnicas continuam ocultas; sua formatação pode ser vista ao reexibir a aba. As três abas de relatório arquivadas da versão 0.12 não são refeitas nem reativadas. Na Colômbia o esquema de abas existente é mantido, sem criar um relatório brasileiro ou renomear cabeçalhos técnicos.

## Fotos

Novas fotos são salvas como JPEG no Drive, em pastas separadas por país. A coluna Imagem de Fotos_v3 passa a guardar o URL direto do arquivo, mantendo o esquema de cinco colunas. Controle_BR usa um link **Ver foto no Drive**; o arquivo abre no visualizador do Drive. O aplicativo continua mostrando a imagem após conferir unidade e país e verificar a pasta do arquivo. Arquivos não são publicados nem compartilhados por link automaticamente.

Reenvio usa nome determinístico por viagem/solicitação/conteúdo para recuperar um arquivo criado antes de uma falha parcial, sem criar outra cópia. Se uma foto antiga da chegada for substituída por uma da entrada, o arquivo anterior não é apagado do Drive. A duração real da gravação passa a incluir o upload; a fila e as medições continuam funcionando.

**Fotos antigas:** execute **migrarFotosParaDrive** como administrador do país. Converte até 20 imagens Base64 por execução, substituindo a célula somente depois de salvar no Drive. Repita até o log indicar 0 fotos convertidas. Depois execute prepararOperacao novamente para atualizar os links do relatório. Sem conversão, as fotos antigas continuam acessíveis pelo aplicativo e o relatório mantém o link anterior para elas. Migração não muda o compartilhamento das pastas.

## Saída descarregada

Ao escolher Não em “O veículo está saindo carregado?”, destino, notas e lacres ficam ocultos/desabilitados. Destino não é exigido nem gravado nessa situação. Um botão Adicionar nota (opcional) revela o campo de nota; só depois de preenchê-la surge Adicionar lacre (opcional). Ao abrir um extra, é preciso preenchê-lo ou removê-lo pelo respectivo botão. Remover a nota também remove/limpa o lacre. Trocar de carregado para descarregado limpa os dados agora ocultos.

Saída carregada continua exigindo destino, nota e lacre. O servidor também impede lacre sem nota em saída descarregada e mantém as demais conferências de checklist, assinaturas e calço.

**Validação:** 179 testes locais com serviços Google, Drive, DOM e armazenamento simulados. Cobrem formatação sem alterar valores, manutenção de Controle_BR, países separados, link direto, migração em lotes, reenvio sem duplicar arquivo e fluxo dos extras na saída. Não houve acesso ao Drive/Sheets real nem teste visual no tablet nesta atualização.

---

# Colgate v0.12 — Relatório único e espaçamento da placa adicional

## Atualização necessária

1. Deixe a fila de solicitações vazia e feche o aplicativo nos dispositivos durante a atualização.
2. Substitua **Operacao.gs e Index.html** e salve. Os demais arquivos permanecem na versão 0.11.
3. Como ADMINISTRADOR do Brasil, selecione **prepararOperacao** no editor e clique Run. Isso cria/popula/formata Controle_BR a partir das fontes existentes. Aguarde a conclusão.
4. Publique uma **New version** no Deploy e reabra o aplicativo.

Nesta versão a preparação é necessária, pois a gravação brasileira passa a exigir a aba Controle_BR. Não é necessário editar cabeçalhos manualmente ou alterar permissões. Preparação repetida não duplica viagens. O esquema de outros países permanece igual.

## Relatório consolidado

**Controle_BR** substitui Chegadas_BR, Entradas_BR e Saidas_BR como relatório operacional. Uma linha por ID de viagem reúne as mesmas 33 colunas que já existiam em Saidas_BR, desde a chegada até a saída, inclusive para veículos aguardando entrada ou ainda dentro da planta. A linha é atualizada por ID, preservando o funcionamento se a ordem da tabela for alterada.

As três abas antigas são **ocultadas e preservadas sem reescrever seus dados**, como histórico da transição. Deixam de receber atualizações e podem ser reexibidas pelo menu do Google Sheets, se necessário. Fontes Chegadas_v2, Eventos_v3 e Fotos_v3 continuam sendo os registros técnicos do sistema; o cadastro Motoristas_v3 e os catálogos também são preservados. A consolidação utiliza essas fontes, sem importar edições manuais feitas apenas nos relatórios antigos.

Cada chegada, entrada, retenção, autorização ou saída altera somente **uma linha de relatório**, em vez de três. A reconstrução completa continua restrita à preparação administrativa.

## Apresentação

- Cabeçalhos por grupo: identificação em azul escuro, chegada em vermelho, entrada em azul e saída em verde.
- Cabeçalho e três primeiras colunas fixos, filtro e linhas alternadas.
- Larguras maiores para motorista, transportadora, notas, lacres, divergências e checklists.
- Texto com quebra de linha, alinhamento vertical central e altura ajustada ao conteúdo. A formatação geral ocorre na preparação; a linha movimentada recebe quebra/altura ajustadas sem reconstruir toda a tabela.
- No aplicativo, botão Remover placa adicional separado do campo por 12 px, em linha própria e com área de toque de pelo menos 48 px.

**Validação:** 171 testes locais com serviços Google/DOM simulados. Incluem migração com preservação dos relatórios antigos, uma única linha por viagem, nova preparação sem duplicação, gravação apenas da viagem alterada e chamadas de formatação/filtro/larguras. Aparência da planilha real e do tablet ainda deve ser conferida após instalar.

---

# Colgate v0.11 — Finalidade visível, horário brasileiro e assinaturas

**Atualização:** substitua **Code.gs, Chegada.gs, Operacao.gs e Index.html**, salve e publique uma New version no Deploy. Fila.html e appsscript.json permanecem iguais. Atualize com a fila vazia: novas entradas e retenções exigem as duas assinaturas. Não há mudança de cabeçalhos ou escopos.

- Nos cartões de entrada/saída, a finalidade aparece antes da transportadora: “Transferência · Transportadora”. O cabeçalho do formulário também apresenta finalidade, empresa, motorista e placas.
- As unidades brasileiras atuais (todas em São Paulo) usam **America/Sao_Paulo**, mesmo se a coluna Fuso do país ou a sessão antiga estiver em UTC. Chegada, entrada, saída e relatórios exibem esse horário. Colômbia continua usando seu fuso cadastrado.
- UTC permanece nas colunas técnicas InstanteUTC/Instante UTC e nos cálculos de duração. Isso preserva os instantes reais e a auditoria. Data/hora de chegada exibidas são calculadas a partir do instante original, inclusive para datas antigas salvas com formatação UTC e para viradas de dia.
- Novos registros e linhas movimentadas ficam corrigidos automaticamente. Para corrigir também todas as linhas antigas das abas **Chegadas_BR, Entradas_BR e Saidas_BR**, um ADMINISTRADOR pode executar **prepararOperacao** uma vez no editor após substituir os arquivos. Essa reconstrução preserva as fontes/eventos/cadastros e não inventa assinaturas antigas. Campos de data local antigos na fonte técnica não são sobrescritos; a exibição/reconstrução usa o instante original.
- A entrada brasileira recebe os mesmos dois espaços separados da Colômbia: **assinatura do motorista** e **assinatura do vigilante**. Ambas precisam ser preenchidas. Retenção no módulo de entrada segue a mesma regra já usada pela Colômbia. O servidor rejeita uma assinatura ausente, além da conferência na interface. As assinaturas são persistidas no evento; não são enviadas na listagem pública de viagens. Registros históricos sem assinatura não são alterados.

**Validação:** 169 testes locais, com serviços/DOM simulados. Novos casos verificam ausência de cada assinatura, persistência separada, finalidade antes da empresa, Brasil com cadastro UTC, horário de entrada e virada de dia no fuso de São Paulo. Sem teste visual/desenho de assinatura no tablet ou acesso a planilhas reais nesta atualização.

---

# Colgate v0.10 — Bloqueios antes do envio e saída carregada

**Atualização:** substitua **Chegada.gs, Operacao.gs e Index.html**, salve e publique uma New version no Deploy. Não precisa executar prepararOperacao nem alterar cabeçalhos. Atualize sem solicitações pendentes: as novas regras exigem informações que a versão anterior não enviava. Code.gs, Fila.html e manifesto permanecem iguais.

- Transferência no Brasil exige ao menos uma nota e um lacre. Obrigatoriedade aparece no formulário e é conferida novamente no servidor. A lista de lacres se abre ao preencher notas.
- A placa brasileira de uma nova chegada segue o formato Mercosul **ABC1D23** (três letras, número, letra, dois números). Ao sair do campo, espaços/hífen são removidos e letras ficam maiúsculas; erros aparecem junto ao campo. O envio bloqueia a placa inválida antes de criar pendência. O servidor aplica o mesmo formato. Registros históricos com placa de formato antigo são preservados. A regra não altera as placas colombianas.
- Checklist de entrada não oferece N/A para mecânica, vazamentos, pneus, estrutura, luzes e espelhos; na Colômbia, pneus, reserva e extintor também precisam de avaliação. N/A permanece para interior da carreta, cobertura/travessas/lona, outros achados, contêiner e portas/ancoragens. O servidor rejeita N/A nos itens universais, inclusive em payload adulterado.
- A saída exige responder explicitamente **“O veículo está saindo carregado?”**, sem resposta pré-selecionada. “Sim” exige nota e lacre e não permite N/A para carga/lacres do checklist. “Não” permite notas/lacres opcionais. A decisão fica no evento de saída; as colunas atuais dos relatórios não mudam. A informação depende da conferência do vigilante.
- O botão Ver foto do lacre não aparece nos cartões da fila de entrada. Na saída, só aparece quando a viagem tem foto realmente armazenada. O painel consulta apenas os IDs das fotos para essa indicação, sem carregar todas as imagens. A foto continua sendo capturada no formulário de entrada quando há nota, conforme v0.9.

**Validação:** 164 testes locais, com Google/DOM/armazenamento simulados. Novos casos conferem transferência sem documentos, saída carregada, ausência de escolha sobre carga, N/A indevido, foto ausente, placa inválida antes do envio e campos condicionais. Não é teste visual da implantação/tablet e não mede latência Google.

---

# Colgate v0.9 — Cadastro de motoristas e foto na entrada

**Atualizar de 0.8:** substitua **Chegada.gs, Operacao.gs e Index.html**, salve e publique uma New version no Deploy. Mantenha Code.gs, Fila.html e o manifesto atuais. Atualize somente quando a fila de solicitações estiver vazia. Não mudam os escopos nem as colunas das abas operacionais existentes.

## Alterações

- “Últimas chegadas” foi retirada da tela. Entrada e saída continuam disponíveis, assim como busca de histórico pelo botão existente.
- A primeira chegada confirmada cadastra o motorista em **Motoristas_v3**, na mesma planilha operacional do país. A aba é criada automaticamente quando necessária; prepararOperacao também a prepara. País, documento, nome, empresa, telefone, instante e última viagem ficam registrados. As próximas visitas atualizam o cadastro, sem duplicar o documento. Reenvio de uma chegada antiga não desfaz dados de visita posterior. Não sobrescreve uma aba legada Motoristas.
- Ao completar o CPF brasileiro (ou sair do campo de documento em outros países), a busca em segundo plano preenche nome e empresa. Campos continuam editáveis. Respostas de outro documento, unidade, país ou sessão são descartadas; dados digitados manualmente durante a busca não são sobrescritos. Empresa que não esteja no catálogo ativo exige seleção manual. A busca não preenche placas, checklist, aprovação ou situação de segurança social a partir de visitas anteriores.
- Unidades autorizadas de um mesmo país compartilham o cadastro desse país. Conta sem autorização para o país/unidade não consulta esse cadastro pela API. Registros históricos anteriores à atualização não são importados automaticamente para o cadastro: novas chegadas confirmadas o alimentam.
- **Coleta no Brasil não mostra nem grava notas na chegada.** Notas da coleta podem ser registradas na saída, como antes.
- “Placa da carreta” não tem mais “se houver”. O botão **+** ao lado cria o campo da segunda carreta no Brasil, com opção de removê-lo. As três colunas existentes (cavalo e até duas carretas) são preservadas; não há expansão ilimitada de placas.
- Foto do lacre saiu da chegada. No módulo de entrada, a presença de pelo menos uma nota/fatura salva na viagem mostra a foto e a torna obrigatória ao confirmar a entrada física. Sem nota, não mostra nem aceita foto. Reter/solicitar aprovação não exige a foto de entrada. No Brasil, a lista de lacres da chegada aparece apenas quando há nota; a confirmação segue conferindo as regras no servidor.
- Foto continua compactada e protegida pela unidade; fotos antigas não são apagadas. Uma foto nova da entrada pode substituir a foto legada da chegada da mesma viagem. A impressão digital da imagem integra a idempotência do evento, sem colocar a imagem inteira no JSON do checklist. Se houver falha parcial após gravar evento/cadastro, repetir a mesma solicitação repara o restante sem duplicar.

A regra da foto usa **notas realmente vinculadas à viagem**, não apenas a finalidade selecionada. Não adiciona obrigatoriedade de nota para finalidades brasileiras que atualmente permitem nota opcional.

**Validação:** 156 testes locais com serviços Google/DOM/armazenamento simulados. Inclui consulta e isolamento por país, atualização sem duplicidade, resposta atrasada de CPF, edição manual durante busca, placa adicional, foto obrigatória/indevida e reparação de falhas parciais. Sem gravação em planilhas reais ou validação visual da câmera/tablet nesta atualização.

---

# Colgate v0.8 — Interface simplificada para portaria e tablet

**Atualização de 0.7 para 0.8:** substitua somente **Index.html** no Apps Script, salve e publique uma New version no Deploy. Code.gs, Chegada.gs, Operacao.gs, Fila.html e o manifesto permanecem os da versão 0.7. Não altera abas, dados ou permissões. Confirme que não há solicitações pendentes antes de atualizar a implantação.

- O ícone ↻ no canto superior direito abre as solicitações em um popup. Quantidade e movimento indicam envios; uma exclamação vermelha indica falha. O indicador considera todas as unidades autorizadas desta conta e país. Reenvio e correção segura continuam disponíveis, e a exportação CSV fica recolhida em “Tempos de desempenho” dentro do popup. A correção de formulário exige estar na unidade correspondente.
- O ícone de tema aparece ao lado: sol no modo claro (branco/vermelho), lua no modo escuro (preto/azul). Preferência salva localmente quando permitido. Controles têm nome acessível, foco visível e área de toque de 48 px; animação respeita redução de movimento.
- Saída apresenta somente caminhões ainda dentro da planta. Concluídos/recusados continuam nas fontes e relatórios, sem lista na tela de saída. Uma view específica para supervisores não faz parte desta atualização.
- IDs técnicos permanecem no processamento e na planilha, mas não aparecem em cartões, histórico ou cabeçalhos de entrada/saída.
- Checklist usa grupos de opções grandes (Conforme/Não conforme/N/A), sem marcar tudo automaticamente. Não conformidade exige causa e recebe destaque. Formulários mostram quantidade de obrigatórios preenchidos, destacam faltantes e focam o primeiro inválido. Campos condicionais entram no contador quando aplicáveis; assinaturas ainda são conferidas separadamente.
- Antes do envio, a interface impede saída com não conformidade/calço não devolvido e entrada divergente sem autorização. O servidor continua validando tudo. Validar no cliente não concede autorização e não substitui a validação real.

A fila, a sessão e as medições de 0.7 continuam funcionando. Não foi alterado o armazenamento Google nem prometida redução da duração real de gravação. Testes locais usam DOM/serviços simulados; o Chromium local não iniciou por restrição do ambiente, portanto esta versão ainda precisa de conferência visual no tablet e na implantação real, especialmente nos dois temas.

---

# Colgate v0.7 — Resposta imediata e medição de desempenho

## Instalação 0.6 → 0.7

Substitua Code.gs, Chegada.gs, Operacao.gs e Index.html. Crie também um arquivo **HTML chamado Fila** e copie Fila.html. Salve e publique em Deploy → Manage deployments → Edit → Version → New version → Deploy; reabra /exec. Não muda escopos, cadastros ou colunas e não precisa executar prepararOperacao novamente.

## Uso

Chegada, entrada e saída guardam a solicitação no IndexedDB do navegador antes de liberar o formulário. Um cartão aparece imediatamente na lista de solicitações do dispositivo, com “Salvando — não confirmado”. Os registros confirmados mantêm seu estado real até o recibo; sua próxima etapa fica bloqueada enquanto houver gravação pendente. Outros caminhões podem ser atendidos sem esperar o Google. Retenção, aprovação e recusa continuam exigindo confirmação síncrona.

Há somente uma gravação em voo por página. Falhas preservam os dados e oferecem reenvio com o mesmo identificador, sem duplicar fonte/evento. Uma rejeição explícita antes de iniciar qualquer escrita, na primeira tentativa, permite corrigir os dados; assinaturas de movimentos devem ser refeitas. Após envio incerto ou recuperação da fila, mantém-se o identificador e não se permite descartar silenciosamente. A fila recupera solicitações ao reabrir no mesmo navegador/perfil/origem e pausa quando a sessão expira. Faça login novamente com a mesma conta. Uma falha exige tocar em Reenviar.

Pendências pertencem à conta, país e unidade autorizados. Fotos e assinaturas necessárias ao reenvio ficam temporariamente no armazenamento local, sendo removidas depois da confirmação. Não limpe os dados do navegador, troque perfil ou atualize a implantação com solicitações pendentes. O armazenamento pode ser bloqueado pelo navegador/política corporativa: nesse caso a solicitação não é aceita e o formulário permanece preenchido. Teste primeiro no tablet utilizado na operação.

## Medições e comparação futura com banco de dados

O botão Exportar tempos (CSV) exporta até 500 confirmações por conta neste dispositivo: tempo até persistência local/liberação lógica da interface, espera na fila, ida e volta da chamada, tempo medido dentro do servidor e etapas (trava, acesso/estrutura, validação/leitura, gravação, relatórios e flush). “Fora do servidor” é a diferença entre ida/volta e execução medida: inclui transporte, inicialização e serialização; não representa somente rede. Tempo da interface não mede pintura física da tela. A hora oficial continua sendo gerada pelo servidor ao processar a operação, portanto uma fila longa altera a distância entre clique e horário registrado.

As métricas não contêm nome, documento, placa, foto ou assinatura. Execuções também registram duração/etapas no log do Apps Script. Erros não entram na série de confirmações bem-sucedidas. A resposta imediata da tela não reduz por si só a duração da gravação Google.

Para apresentar ao coordenador, execute o mesmo conjunto de chegadas/entradas/saídas nas duas versões, mesmo dispositivo/rede e volume de histórico; compare mediana e percentil 95 de confirmação, fila, servidor e tempo da interface. A versão com banco de dados será uma implementação separada. Não há aqui medições reais de latência ou promessa de gravação instantânea.

Testes locais usam serviços, DOM e armazenamento simulados. IndexedDB real, permissões corporativas, comportamento visual no tablet e tempos Google precisam de validação na implantação.

---

# Histórico da implementação até 0.6

# Colgate v0.6 — Chegada, Entrada e Saída

## Gravação incremental — versão 0.6

A gravação anterior reconstruía Chegadas_BR, Entradas_BR e Saidas_BR inteiras em cada chegada, entrada, saída ou aprovação. Essa reconstrução relia o histórico e até as imagens de todos os lacres, além de reescrever linhas de viagens que não tinham mudado.

Agora a movimentação grava a fonte/evento e atualiza somente a linha da viagem em cada uma das três abas. A localização usa o ID da viagem, preservando o funcionamento quando as abas estão ordenadas de formas diferentes. As linhas dos demais motoristas não são reescritas.

O caminho de gravação reaproveita os dados e eventos que já foram lidos. A conferência de existência de foto lê apenas a coluna de IDs; uma foto nova consulta os metadados, e uma repetição consulta o conteúdo somente da foto correspondente. As imagens de outras viagens não são carregadas para atualizar o status de um caminhão.

Permanecem a trava de concorrência, revisão do registro, conferências de etapa/unidade/perfil, identificação da conta e idempotência. A confirmação continua após SpreadsheetApp.flush() e a atualização das três linhas: não há sucesso antecipado nem envio de gravação em segundo plano.

A reconstrução completa de relatórios continua disponível em prepararOperacao, para migração ou reparo administrativo. Se houve falha parcial após gravar um evento, repetir a mesma solicitação repara as linhas daquela viagem sem duplicar o evento. Não altere manualmente os IDs das abas geradas.

**Atualização de 0.5 para 0.6:** substitua Chegada.gs e Operacao.gs, salve e publique uma New version no Deploy. Index.html também contém a identificação 0.6 e pode ser atualizado junto. Não muda nenhuma coluna, cadastro, permissão ou propriedade; não é necessário executar prepararOperacao para instalar esta versão.

Nos testes com vinte viagens prévias, chegada/entrada/saída alteraram somente três linhas de relatório no total, e as demais permaneceram intactas. O teste também verificou que uma movimentação não lê o conteúdo das fotos dos outros lacres. Os testes são simulados e não medem latência do serviço Google real. A chamada ao Apps Script, a leitura de dados operacionais e a confirmação efetiva ainda podem levar algum tempo; esta atualização remove o trabalho repetido identificado no código, sem prometer gravação instantânea.

## Navegação sem espera de leitura — versão 0.5

Corrigida uma segunda causa de demora: a versão anterior ainda buscava o painel a cada troca de aba e desabilitava todos os controles durante a leitura. Agora Chegada, Entrada e Saída abrem com os dados que já estão na memória da página, e o checklist pode ser aberto enquanto uma atualização de leitura está em andamento.

A seleção inicial de uma unidade recebe configuração, últimas chegadas e filas numa única chamada após o login. Reabrir uma unidade durante a mesma sessão aproveita os dados já carregados. Ao navegar com dados de mais de quinze segundos, ou tocar em Atualizar lista, a consulta roda em segundo plano sem bloquear os botões. Não há consulta repetida a cada clique em abas com dados recentes, nem consulta automática periódica enquanto a tela permanece parada.

Um indicador informa quando os registros estão sendo atualizados ou quando a atualização falhou. Em caso de falha de leitura, os dados anteriores continuam visíveis. A gravação física de chegada/entrada/saída continua exigindo confirmação do servidor e impede duplo envio.

Após confirmação de gravação, o recibo atualiza imediatamente as listas locais; uma leitura em segundo plano verifica os demais registros. Respostas antigas de leitura são descartadas se a unidade, sessão ou revisão local mudaram, evitando desfazer visualmente uma operação já confirmada. Ao enviar uma operação, o servidor continua validando a revisão real da viagem para impedir decisões sobre registros alterados por outro dispositivo.

O leitor do painel agora consulta apenas as fontes necessárias e agrupa os eventos por viagem, sem conferir novamente todas as abas de relatório. A gravação e a preparação das abas continuam com suas validações.

**Atualização de 0.4 para 0.5:** substitua Index.html, Operacao.gs e Chegada.gs no Apps Script. Salve e publique uma New version no Deploy. Code.gs e appsscript.json não mudaram; não precisa executar prepararOperacao nem refazer cadastros. Reabra o endereço /exec após atualizar.

Os testes de lógica assíncrona em testes/navegacao.cjs cobrem trinta trocas de aba sem RPC após a carga, uso de checklist durante leitura, descarte de respostas antigas, isolamento de unidade e proteção contra duplo envio. Isso comprova o comportamento da lógica; não é uma medição de latência ou teste visual no Apps Script real. A primeira carga, fotos buscadas no servidor e confirmação de gravações ainda podem levar segundos conforme o Google e a conexão.

## Sessão de quatro horas — alteração da versão 0.4

O login consulta Usuarios, Paises e Unidades, valida status/perfil e guarda uma cópia da autorização no servidor, nas propriedades da própria conta. Por quatro horas as operações usam essa cópia; não consultam bloqueios nem reabrem a planilha de controle para autorização. A troca de unidade e das três telas usa a mesma sessão.

Mudanças em bloqueio, perfil, país, unidades autorizadas e configuração do país passam a valer no próximo login, ao reabrir o aplicativo ou após vencer a sessão. Não há prazo deslizante: usar o sistema não estende as quatro horas. A expiração é conferida no servidor, independentemente do reinício do navegador pela administração. Expirar a sessão do aplicativo não encerra a conta Google no navegador.

As conferências de unidade, ID de viagem, etapa e perfil continuam existindo contra os dados da sessão. As validações de negócio e as leituras/gravações de viagens e catálogos operacionais continuam necessárias. A aprovação gerencial usa o perfil validado no início da sessão.

Ao vencer, o aplicativo pede nova entrada e não reenvia uma gravação automaticamente. Confira a lista antes de repetir uma operação. Não precisa criar propriedades novas: o armazenamento de sessão é automático e não há mudança de escopos.

Quem já instalou a versão 0.3 precisa apenas substituir Code.gs, Chegada.gs, Operacao.gs e Index.html, salvar e publicar uma New version no Deploy. Não é preciso refazer os cadastros ou executar prepararOperacao novamente, pois esta atualização não muda as colunas das planilhas. Para instalações anteriores, siga a preparação abaixo.

O teste de desempenho verificou zero aberturas da planilha de controle em cinquenta conferências de unidade e num ciclo completo de chegada/entrada/saída após o login. Isso elimina essas consultas repetidas; o tempo de resposta final ainda depende dos demais serviços do Apps Script e precisa ser medido na implantação.

Esta atualização mantém os cadastros e as chegadas da versão 0.2. Use o mesmo projeto de TESTE e a mesma planilha de controle.

## 1. Atualização no Apps Script

1. Substitua o conteúdo dos arquivos Code.gs, Chegada.gs e Index.html pelos novos arquivos do pacote.
2. Crie um arquivo Script chamado Operacao e cole o conteúdo de Operacao.gs.
3. Mantenha appsscript.json como está no pacote: os escopos continuam sendo identidade de e-mail e planilhas. Não são adicionadas permissões de Drive ou Gmail.
4. Salve. Não copie os arquivos de referencias/ nem testes/ para o editor.
5. Confira seu perfil ADMINISTRADOR na aba Usuarios e o país correto (BR ou CO).
6. Selecione prepararOperacao e clique em Run. Execute uma vez com uma conta administradora de cada país que receberá a atualização.
7. Deploy → Manage deployments → Edit → Version: New version → Deploy.
8. Reabra /exec no navegador; feche as telas antigas da versão 0.2 para evitar gravações com o código anterior.

Não precisa executar prepararControle nem refazer usuários/unidades/países. Os catálogos existentes são preservados.

## 2. Três telas

| Tela | Momento | Ação |
|---|---|---|
| Chegada | Motorista apresenta os documentos na portaria | Registrar chegada; veículo continua fora da planta |
| Entrada | Vigilante confere e confirma o ingresso físico | Checklist, TAG quando aplicável, calço, divergência e confirmação de entrada |
| Saída | Caminhão deixa a planta | Checklist de saída, destino, NF/lacre se houver, devolução do calço e conclusão |

As telas são alternadas pelos três botões no topo. Botões têm área de toque de pelo menos 48 px, formulários em duas colunas no tablet e uma coluna em telas estreitas, e janelas de checklist com rolagem. O fluxo não é offline; aguarde confirmação do servidor antes de considerar registrada a movimentação. Não há sucesso simulado.

O ID de viagem acompanha todas as etapas. O registro de aprovação não é uma entrada física: a viagem fica liberada, mas só muda para Dentro da planta quando o vigilante confirma a entrada.

## 3. Planilha do Brasil

A preparação cria as três abas abaixo. As três mantêm uma linha por viagem, o mesmo ID e o mesmo status atual, incluindo os campos ainda em branco das etapas futuras. Registros da versão 0.2 são reaproveitados automaticamente, sem apagar a fonte.

### Chegadas_BR — 16 colunas

ID Viagem; Unidade; Status Atual; Data Chegada; Hora Chegada; Finalidade; Transportadora; Nome Motorista; CPF; Placa Cavalo; Placa Carreta; Placa Carreta 2; Agente Chegada; NF Chegada; Lacre Origem; Foto Lacre.

### Entradas_BR — mesmas 16, mais 9

Data Entrada; Hora Entrada; Agente Entrada; N° TAG; Tempo Retenção; Controle Calço; Divergência / Liberação; Autorizado por; Checklist Entrada.

### Saidas_BR — mesmas 25, mais 8

Data Saída; Hora Saída; Agente Saída; Tempo Permanência; Destino; NF Saída; Lacre Saída; Checklist Saída.

Os status distinguem aguardando entrada (fora), pendente de avaliação (fora), aguardando autorização (fora), liberado aguardando entrada física, dentro da planta, concluído e recusado (fora).

As três abas são visualizações geradas pelo sistema: não altere nelas status, horários ou checklists manualmente, pois os valores daquela viagem serão regenerados na próxima movimentação ou numa reconstrução administrativa. Os dados técnicos ficam em Chegadas_v2, Eventos_v3 e Fotos_v3, ocultados no Brasil. Ocultar uma aba organiza a tela; não cria uma nova camada de permissão para quem tem acesso direto à planilha. As demais abas antigas não são removidas.

Se uma atualização de visualização falhar após gravar um evento, o registro do evento é preservado. Repetir exatamente a mesma operação repara as visualizações sem duplicar o evento. Um administrador também pode executar prepararOperacao para reconstruí-las a partir das fontes preservadas.

## 4. Tempos

- Tempo Retenção = chegada na portaria → confirmação de entrada física.
- Tempo Permanência = confirmação de entrada física → confirmação de saída.
- Cálculo feito no servidor com os instantes UTC; exibição no fuso cadastrado do país.

Esses intervalos não isolam o serviço de carregar/descarregar. Para medir somente o serviço seriam necessários eventos adicionais de início e fim. A versão não inventa esses horários.

## 5. Regras brasileiras

NF de chegada, lacre de origem, NF de saída e lacre de saída são opcionais; listas recebem um valor por linha. Transportadora continua vindo do catálogo ativo. Na transferência, a própria unidade não aparece como origem e também é bloqueada no servidor. Outras unidades ativas do mesmo país ficam disponíveis; o cadastro do usuário define onde ele pode operar, não necessariamente todos os locais que podem constar como origem.

O campo TAG aparece somente em unidade brasileira cujo código ou nome cadastrado contém IMIGRANTES. Com o cadastro atual, BR-IMIGRANTES/CD Imigrantes é identificado automaticamente. Uma TAG enviada para outra unidade é rejeitada pelo servidor.

Na entrada, o controle de calço tem Próprio, Emprestado ou Não se aplica. Se emprestado, a saída exige confirmar a devolução. O checklist de entrada não usa a pergunta de calço: o controle fica separado.

A versão inclui uma base de checklist brasileiro (mecânica, fluidos, pneus, estrutura, luzes, espelhos, interior, cobertura e outras condições) e checklist de saída (veículo, carga, lacres), com Conforme, Não conforme e N/A. Os itens precisam ser confirmados pelo responsável operacional antes do uso real, pois podem variar conforme unidade/finalidade. Os checklists específicos do protótipo antigo por finalidade ainda não foram migrados integralmente.

## 6. Divergência e autorização

1. Vigilante preenche o checklist e a causa de cada não conformidade.
2. Informa o motivo da retenção e usa Reter / solicitar autorização. Nenhuma entrada física é registrada.
3. Usuário GERENTE ou ADMINISTRADOR com acesso à mesma unidade vê Autorizar entrada e Recusar entrada.
4. A decisão exige justificativa e grava o nome/e-mail autenticado. Não existe campo para digitar um nome e simular quem autorizou.
5. Após aprovação, o vigilante confirma a entrada física. Mudança do checklist aprovado ou introdução de outra divergência exige nova avaliação.
6. A saída só conclui com checklist sem não conformidades e devolução do calço emprestado confirmada. Não há autorização excepcional de saída nesta versão.

Consultas e gravações conferem país, unidade e perfil contra a sessão de quatro horas, e validam o ID da viagem e a revisão do registro operacional. Se outra pessoa já atualizou a viagem, a tentativa desatualizada é rejeitada: feche a janela, atualize a lista e confira o novo estado.

## 7. Foto do lacre e assinaturas

Na chegada há captura/seleção opcional da foto do lacre, com prévia. O navegador reprocessa a imagem em JPEG e a reduz para até aproximadamente 30 KB para guardar em Fotos_v3. Não é um arquivo original de alta resolução: confira se o número continua legível antes de salvar. O limite de entrada é 20 MB; imagens incompatíveis ou que não podem ser reduzidas são recusadas. Não há upload para o Drive nem mudança de escopo.

Na interface, Ver foto do lacre faz uma consulta autenticada e limitada à unidade da viagem. Nas três abas brasileiras a coluna Foto Lacre recebe um link para o aplicativo, se há URL de implantação disponível. A abertura desse link também exige conta e unidade autorizadas. Um registro da versão anterior sem imagem continua sem imagem.

Na Colômbia, a entrada usa os itens de contêiner, pneus, reserva, portas/ancoragens/soldas e extintor; não mostra controle de calço. Há espaços separados para assinatura do motorista e do guarda com toque/caneta. As assinaturas são PNGs pequenos, preservados nos eventos técnicos, sem envio ao navegador nas listas gerais. Não há fotografia conjunta motorista/caminhão na saída colombiana nesta entrega; isso permanece na lista de requisitos a integrar. As novas abas compactas foram criadas só para o Brasil.

## 8. Teste recomendado

1. Faça uma chegada de teste em BR-JAGUARE, sem NF e sem lacre se não houver.
2. Confira o ID e status na aba Chegadas_BR.
3. Toque em Entrada e selecione o veículo. TAG não deve aparecer em Jaguaré.
4. Preencha checklist e calço; confirme a entrada. Confira que a viagem saiu da fila de entrada e apareceu na tela Saída.
5. Confira o tempo de retenção e os dados do guarda em Entradas_BR.
6. Na Saída, informe destino, checklist e lacre/NF se houver. Se o calço foi emprestado, confirme a devolução.
7. Confirme a saída; o status deve ficar Concluído nas três abas. A lista de concluídos fica abaixo dos caminhões dentro da planta.
8. Teste uma divergência em outra viagem: retenha, autorize com conta gerencial e só então confirme a entrada física.
9. No tablet, teste rolagem da janela de checklist, botões e foto; na Colômbia, teste também as duas assinaturas.

## 9. Preservação e pendências

Os dados do controle, catálogos e Chegadas_v2 não são apagados. A migração não importa automaticamente Registros, Motoristas, Checklists ou filas do sistema original anterior à versão 0.2. Não use a versão nova em paralelo com a antiga como se compartilhassem fila e bloqueios. A consulta de documentação/bloqueios antigos de Motoristas continua sendo uma integração pendente.

Esta versão já registra o ciclo chegada/entrada/saída e a autorização de entrada. Ainda precisam ser concluídos os requisitos específicos restantes por país/unidade, os checklists específicos legados, cadastros prévios de motoristas e a homologação operacional.

## 10. Validação

Relatórios de acesso, chegada e operação estão no pacote, com testes executáveis em testes/. Usam serviços Google simulados; não gravam nas suas planilhas. Incluem ciclo completo, tempos, duplicidades, autorização por conta, isolamento de unidades, migração e reparo de visualizações. Sintaxe dos quatro arquivos e estrutura estática das três telas foram verificadas. O teste visual interativo no navegador/tablet e as gravações reais precisam ser feitos na sua implantação.

Testes adicionais de sessão: testes/sessao.cjs e VALIDACAO-SESSAO.txt. Documentação do armazenamento por conta: https://developers.google.com/apps-script/guides/properties.

Testes adicionais de gravação incremental: testes/gravacao.cjs e VALIDACAO-GRAVACAO.txt.






