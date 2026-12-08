# Arquivamento H1 em grupos — v0.31

Atualização sobre a v0.30, sem alteração destrutiva do esquema H1, IDs, arquivos do Drive ou compartilhamentos. [Roteiro copiável](../ATUALIZAR-ARQUIVAMENTO-GRUPOS.txt). Não houve execução nas planilhas corporativas nesta entrega.

## Organização e parâmetros

`ArquivoLote.gs` controla seleção, fases, prazo e retomada. `ArquivoLoteDados.gs` compartilha faixas de fotos, relatórios, pacotes, índices e observações. As regras centrais de elegibilidade, autenticação e estoque continuam nos serviços existentes. Os construtores puros de pacotes/índices/projeções são compartilhados com o caminho individual.

Modelo: `grupo:5`, `lote:50`, `limiteMs:180000`, `intervaloMinutos:5`. Os parâmetros são campos dos JSONs ARQUIVAMENTO_BR/CO; não são novas propriedades separadas. Limites aceitos: grupo 1–5, lote 1–100, orçamento 1.000–180.000 ms, intervalo 5/10/15/30/60 minutos. Sem grupo, assume 1 e preserva o caminho/revisão anterior; os outros valores omitidos conservam seus padrões antigos. O grupo é um teto, não um mínimo: uma a quatro elegíveis são processadas sem aguardar completar cinco. Viagens encerradas hoje permanecem recentes em retencaoDias:0. SEM_CANDIDATO retorna diagnostico.impedidos e totalAtivas; minimoGrupo é 1. Grupo maior que 1 participa do hash de revisão. A alteração desses parâmetros exige simulação/revisão administrativa por país.

Não há novos cabeçalhos ou abas. Instalar os dois arquivos Script novos e substituir Arquivo.gs, ArquivoDados.gs, ArquivoConsulta.gs e Index.html. Código sem os módulos/construtores necessários falha antes de executar o grupo. Históricos já preparados, IDs e propriedades de sal/ordem/lease permanecem.

## Protocolo

1. Sob ScriptLock, resolver jobs pendentes primeiro. Qualquer restauração pendente no país impede nova limpeza. Sem pendentes, selecionar até cinco elegíveis, numerar eventos uma vez, capturar versões com leituras compartilhadas e salvar jobs/auditoria por viagem.
2. Fora do lock e com lease, conferir fotos, copiar partes/manifestos por partição em matrizes e verificar conteúdo/identidade/hash. Persistir COPIADO sob lock. Jobs COPIADO de outra execução reconferem referências de foto. Grupos podem atravessar anos, com os arquivos autorizados separados.
3. Sob ScriptLock, ler fontes atuais uma vez, revalidar elegibilidade/versão e preparar ou reutilizar checkpoint verificado. Persistir REMOVENDO, índices e ocultação. Conferir todas as faixas/ordens antes de remover linhas contíguas dos membros. Quantidades extras ou versões diferentes são impedidas; posições de linha só vivem nessa seção protegida.
4. Fora do lock, sob lease, publicar observações, consulta, relatório e diário em matrizes; preservar links privados e confirmar o diário. A portaria pode gravar outras viagens entre etapas. Reenvios localizam o pacote verificado.
5. Sob ScriptLock, conferir lease/configuração, publicar índices ARQUIVADO, limpar ocultação e salvar CONCLUIDO/auditoria em grupo.

Isso não é uma transação atômica entre arquivos. Cada viagem conserva ciclo, versão e estado H1. Uma falha pode deixar PREPARADO, COPIADO ou REMOVENDO; a próxima execução continua sem duplicar dados. Conflito anterior à remoção é isolado por viagem; outras versões copiadas permanecem disponíveis para continuar depois. Um erro interrompe a execução e fica registrado para conferência; não se apagam fontes para contorná-lo.

O lease continua exclusivo por país. Fontes e estoque usam o mesmo ScriptLock da aplicação. Não são criados escritores concorrentes por viagem, nem se usa UserLock ou CacheService como controle persistente. Estados e manifestos da v0.30, restauração e rearquivamento foram testados no caminho novo.

## Tempo e logs

O prazo é conferido entre fases e antes de admitir outro grupo. Uma reserva baseada na duração anterior evita iniciar outro grupo perto do fim. Uma chamada em andamento não é cancelada. Se o prazo acabar com fontes já removidas, o job permanece REMOVENDO com pacote verificado para retomar a publicação; `pendentes > 0` não significa confirmação de arquivamento.

`executarGrupoArquivamento()` homologa até cinco viagens sem alterar propriedades/revisão; pode retomar jobs antigos antes de escolher novos. `executarLoteArquivamento()` e os gatilhos usam o teto normal, admitindo vários grupos. Só ADMINISTRADOR autorizado a todas as unidades ativas do país pode executar; não há ação na interface da portaria.

`ARQUIVAMENTO_GRUPO`: selecionadas, concluidas, pendentes, etapa, duração e tempos por fase. `ARQUIVAMENTO_LOTE`: processados, pendentes, grupos, duração e viagensPorMinuto. O relógio de processamento não inclui toda a abertura/validação inicial do editor. `ARQUIVO_LOCK` identifica SELECAO_GRUPO, CAPTURA_GRUPO, MARCAR_COPIA_GRUPO, LIMPEZA_GRUPO e CONFIRMACAO_GRUPO. Tempos de fases protegidas incluem espera; exclusivoMs separa o período efetivamente exclusivo.

Motivos de parada: LIMITE_LOTE, SEM_CANDIDATO, ORCAMENTO_TEMPO, RESERVA_TEMPO e FIM_JANELA nos gatilhos. Não se admite outro grupo agendado após a janela; um grupo iniciado pode terminar ou ficar salvo para outra execução. Fora da janela, proprietário/propriedades/relógio são conferidos sem abrir planilhas; antes das bases, há validação completa da conta e do escopo.

## Simulação, reconciliação e compatibilidade

A simulação usa leituras compartilhadas de candidatos e informa limiteGrupo e processamentosPendentes. Pode haver job REMOVENDO a retomar mesmo sem elegíveis ativos. A revisão é da configuração, não uma autorização para ignorar as verificações de cada viagem.

A reconciliação aceita `{cursor:0,limite:50}`, até 100 por página. proximoCursor permite continuar; parcial:true não comprova conferência integral. Leituras de pacotes são compartilhadas por ano. O auxiliar TXT foi atualizado. Executar após concluir o lote; páginas de uma manutenção concorrente não são uma única fotografia transacional.

Atualizar somente código não habilita o novo perfil: configurar/revisar e executar configurarRotinaArquivamento após mudar o intervalo, para substituir o gatilho antigo. Não recriar históricos ou remapear um ano usado. O manifesto opcional de gatilhos é o mesmo; nenhum escopo adicional.

## Medição e limitações

Na mesma fixture de cinco viagens com assinaturas e fotos, comparando o caminho individual otimizado com o grupo:

| Medição simulada | Individual | Grupo |
|---|---:|---:|
| Métodos instrumentados | 1.583 | 429 |
| Métodos sob lock | 1.171 | 309 |
| setValues | 92 | 20 |
| Escritas históricas sob lock | 0 | 0 |

[Resultado reproduzível](../VALIDACAO-ARQUIVAMENTO-GRUPOS.json). Reduções: 72,9%, 73,6% e 78,3%, respectivamente. A instrumentação inclui metadados e não equivale a RPCs ou segundos Google. O teste de 105 viagens valida fontes, relatórios, estoque, paginação e idempotência com relógio simulado; não comprova atendimento de 100+ viagens reais por dia/unidade.

Ainda existem TextFinder, verificações de Drive e trechos críticos de limpeza/índices/checkpoint. Distribuição não contígua das linhas e latência do Google influenciam a duração. Medir o primeiro grupo real, saldo pela manhã e bloqueios antes de ativar. Não prometer SLA ou vazão com base apenas em testes unitários.

A [referência oficial de cotas](https://developers.google.com/apps-script/guides/services/quotas), consultada em 08/12/2026, lista normalmente 6 minutos por execução e, para gatilhos, 6 horas/dia em Workspace ou 90 minutos/dia em conta pessoal. As cotas são compartilhadas pelo criador com outros países/projetos e podem mudar. O orçamento de três minutos reserva margem, mas não impede uma chamada de excedê-lo; interrupções duras dependem dos pontos persistentes e da expiração do lease. Não houve teste de carga, Apps Script/Drive/gatilho ou tablet real executado por esta implementação.
