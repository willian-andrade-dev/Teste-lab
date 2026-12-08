# Dicionário de dados H1

## Regras gerais

Fonte histórica oficial: `Pacotes_H1` + `Manifestos_H1`. O JSON recomposto contém `schema`, `viagem`, `eventos`, `ordemEventos`, `fotos` e `relatorio`. Projeções podem ser reconstruídas a partir desses fatos. Os IDs originais são preservados; traduções são apenas apresentação.

Todas as colunas-fonte são gravadas como texto. UTC é ISO 8601; datas locais usam o fuso operacional do país. Strings vazias dos legados são preservadas; a exportação analítica converte métricas ausentes em null. Zero só significa intervalo medido inferior a um minuto ou igual a zero, nunca horário ausente. Durações são minutos inteiros, com piso de segundos/60; intervalo negativo é recusado.

## viagem — Chegadas_v2 (posição zero no JSON)

| Posição | Campo | Tipo lógico | Origem / significado | Ausência / valores |
|---:|---|---|---|---|
| 0 | ID | string | Chegadas_v2: Identificador estável da viagem; UUID ou recebimento derivado. | Obrigatório |
| 1 | Solicitacao | string | Chegadas_v2: Chave original da chegada ou reserva de transferência. | Obrigatório |
| 2 | Resumo | string SHA-256/Base64 | Chegadas_v2: Hash canônico da requisição da chegada, apesar do nome legado Resumo. | Obrigatório |
| 3 | Pais | enum | Chegadas_v2: País do contexto autorizado: BR ou CO. | Obrigatório |
| 4 | Unidade | string | Chegadas_v2: Código da unidade autorizada. | Obrigatório |
| 5 | Status | enum | Chegadas_v2: Estado inicial imutável; o estado final é derivado dos eventos. | Obrigatório |
| 6 | InstanteUTC | ISO UTC | Chegadas_v2: Instante de criação/chegada; na reserva automática é a saída da origem. | Obrigatório |
| 7 | DataLocal | yyyy-MM-dd | Chegadas_v2: Data local de criação da fonte; não substituir evento de confirmação. | Obrigatório |
| 8 | HoraLocal | HH:mm:ss | Chegadas_v2: Hora local da fonte. | Obrigatório |
| 9 | Fuso | IANA timezone | Chegadas_v2: Fuso operacional da gravação. | Obrigatório |
| 10 | RegistradoPor | email | Chegadas_v2: Identidade autenticada do autor da fonte. | Obrigatório |
| 11 | NomeOficial | string | Chegadas_v2: Nome original do oficial, preservado. | Obrigatório |
| 12 | Finalidade | enum | Chegadas_v2: Finalidade canônica do país; ver FINALIDADES_ em Chegada.gs. | Obrigatório |
| 13 | Documento | string | Chegadas_v2: Documento normalizado; nunca número SQL, mantém zeros iniciais. | Obrigatório |
| 14 | Motorista | string | Chegadas_v2: Nome no momento da viagem, independente do cadastro atual. | Obrigatório |
| 15 | Telefone | string | Chegadas_v2: Telefone no momento da viagem, incluindo + e zeros. | Vazio permitido em legado |
| 16 | Empresa | string | Chegadas_v2: Transportadora/empresa/pessoa no fato original. | Conforme finalidade |
| 17 | Placa1 | string | Chegadas_v2: Placa do veículo normalizada. | Obrigatório |
| 18 | Placa2 | string | Chegadas_v2: Primeira carreta na chegada. | Vazio = não registrada/não aplicável |
| 19 | Placa3 | string | Chegadas_v2: Segunda carreta na chegada. | Vazio = não registrada/não aplicável |
| 20 | SeguridadeSocial | enum SIM/NAO | Chegadas_v2: Seguridade social da visita; não é atributo permanente do motorista. | Vazio = legado/não aplicável |
| 21 | Infracao | enum SIM/NAO | Chegadas_v2: Infração informada na visita. | Vazio = legado/não aplicável |
| 22 | OrdemCarga | string | Chegadas_v2: Ordem de carregamento. | Conforme finalidade |
| 23 | Faturas | JSON string[] | Chegadas_v2: Faturas/notas da chegada, preservadas como texto. | [] = nenhuma informada |
| 24 | Lacres | JSON string[] | Chegadas_v2: Lacres de origem/contêiner vazio. | [] = nenhum informado |
| 25 | Remitos | JSON string[] | Chegadas_v2: Remessas/remitos. | [] = nenhum informado |
| 26 | BodegaOrigem | string | Chegadas_v2: Unidade/bodega de origem. | Vazio = não aplicável/informado |
| 27 | Container | string | Chegadas_v2: Número completo do contêiner, incluindo dígito verificador. | Conforme finalidade |
| 28 | ContainerConfirmado | enum SIM/NAO | Chegadas_v2: Conferência física do número. | Vazio = não aplicável/legado |
| 29 | Comodato | string | Chegadas_v2: Número de comodato. | Conforme finalidade |
| 30 | Produtos | JSON string[] | Chegadas_v2: Códigos de produtos como texto; referência de catálogo da época. | [] = nenhum informado |
| 31 | Destino | string | Chegadas_v2: Destino de chegada/exportação; saída também pode ter destino próprio no evento. | Conforme finalidade |
| 32 | AreaDestino | string | Chegadas_v2: Área de destino. | Conforme finalidade |
| 33 | StatusAduaneiro | enum | Chegadas_v2: NACIONALIZADO ou DEPOSITO_ADUANEIRO. | Vazio = não aplicável |
| 34 | Observacao | string | Chegadas_v2: Observação original da chegada. | Vazio = não informada |

## eventos — Eventos_v3

| Posição | Campo | Tipo lógico | Origem / significado | Ausência |
|---:|---|---|---|---|
| 0 | ID Evento | string | Identidade imutável do evento | Não permitida |
| 1 | Solicitacao | string | Chave do comando/reenvio | Não permitida |
| 2 | Hash | SHA-256/Base64 | Hash de ação/dados normalizados | Legados podem exigir conferência |
| 3 | ID Viagem | string | FK da viagem; manuais/checkpoints usam IDs técnicos próprios | Não permitida |
| 4 | Unidade | string | Unidade do contexto autenticado | Checkpoint é do país e usa vazio |
| 5 | Pais | enum BR/CO | País autorizado | Não permitida |
| 6 | Acao | enum | CONF_CHEGADA, RETER, APROVAR, REJEITAR, ENTRADA, SAIDA; PATIO_ADICIONAR/PATIO_CHECKPOINT não são viagens | Não permitida |
| 7 | Instante UTC | ISO UTC | Horário real do servidor | Não inventar quando ausente |
| 8 | Autor | email | Conta autenticada original | Não substituir pelo arquivador |
| 9 | Nome | string | Nome original da conta | Não substituir pelo cadastro atual |
| 10 | Dados | JSON objeto | Conteúdo original preservado sem tradução | Depende da ação |

Campos possíveis em Dados: `checklist` (mapa item → estado/causa), `causas` (opcoes/outro), `versaoChecklist`, `versaoChecklistSaida`, `assinaturas` (motorista/guarda em espaços separados), `divergencia`, `justificativa`, `tag`, `calco`, `devolucaoCalco`, `carregado`, `destino`, `destinoCodigo`, `faturas`, `lacres`, `placasCarretasSaida`, `observacao`, `fotoLacreHash`, `fotoConjuntoHash` e `saidaOrigem`. O conjunto exato depende da versão do formulário; não completar chaves antigas com respostas atuais.

Estados de checklist: CONFORME, NAO_CONFORME e NA somente quando permitido pela versão. As causas são códigos estáveis, com descrição separada para OUTRO. As assinaturas/imagens são dados restritos do pacote, não da exportação analítica.

`ordemEventos` contém pares `[ID Evento, sequência global textual]` para os eventos da viagem. Não ordenar movimentos com UTC igual arbitrariamente. `Arquivo_Ordem_v1` e `ARQUIVO_SEQUENCIA_PAIS` conservam a continuidade; a sequência não é um horário.

## fotos

Cada chave identifica a aba original: Fotos_v3 (lacre de entrada), Fotos_Saida_v1 (lacre de saída) ou Fotos_Conjunto_CO_v1 (motorista e caminhão juntos). Cada linha preserva cinco campos: ID Viagem, Solicitacao, Unidade, Pais e Imagem.

Imagem é URL privada do Drive ou imagem JPEG legada em data URL. O arquivo do Drive e sua permissão não são modificados. Link válido estruturalmente não substitui a verificação de existência/acesso realizada antes do arquivamento. Foto conjunta e foto de lacre nunca compartilham o mesmo papel por inferência.

`relatorio` contém nome e linha da projeção anterior. `Relatorio_H1` é a projeção atual de consulta em planilha; herda os campos do Controle_BR/Control_CO documentados no próprio cabeçalho e acrescenta versão/horário de arquivamento. Mantém uma linha por viagem; restauração retira apenas essa projeção histórica, sem apagar o pacote.

## Metadados e controles

| Estrutura / campo | Tipo | Regra | Esquema / ausência |
|---|---|---|---|
| Arquivo_Meta_H1.Pais/Ano/Schema | strings | Proprietário da partição e H1 | Uma linha obrigatória |
| Pacotes_H1.Chave | string | Viagem + versão + parte | Única por parte |
| Pacotes_H1.Versao | hash | Hash do pacote lógico completo | Obrigatória |
| Pacotes_H1.Parte | inteiro textual | Base zero, sequência sem lacunas | Obrigatória |
| Pacotes_H1.ConteudoJSON | string | Parte de até 28.000 caracteres | Não é JSON isolado necessariamente |
| Pacotes_H1.HashParte | hash | Hash da parte | Obrigatório |
| Manifestos_H1.Partes/HashPacote | inteiro textual / hash | Confere quantidade e conteúdo recomposto | Obrigatórios |
| Arquivo_Indice_v1.Chave | string | V\|viagem, R\|tipo\|solicitação ou T\|transferência | Case-sensitive |
| Índice.Pais/Unidade/Autor/Hash | strings | Conferidos antes de confirmar reenvio | Não confiar no navegador |
| Índice.Ano/Particao/Versao | strings | Localização configurada no servidor | Não remapear ano usado |
| Índice.Estado | enum | REMOVENDO, ARQUIVADO, RESTAURANDO, RESTAURADO | Não representa entrada física |
| Índice.ResumoJSON | JSON | Resumo somente nas referências V | Vazio em R/T |
| Lotes.Ciclo | string | Identidade da tentativa/arquivamento/restauração | Nova para nova publicação |
| Lotes.Estado | enum | PREPARADO, COPIADO, REMOVENDO, CONCLUIDO, CONFLITO, REAVALIADO, RESTAURANDO, RESTAURADO | Não apagar para recomeçar |
| Lotes.UTC/Erro | UTC / string | Progresso atual e último erro | Erro vazio quando concluído |
| Auditoria | linhas append-only | Ciclo, viagem, país, unidade, estado, UTC, autor e detalhes | Preserva transições anteriores |
| Patio_Base_A/B | linhas | Placa, unidade, viagem de origem, entradaUTC | Zero linhas pode representar pátio vazio |
| PATIO_CHECKPOINT.Dados | JSON | Slot válido, quantidade e hash da base | Não apagar isoladamente |
| Observações | linhas recentes | Documento/placa, viagem, unidade, UTC e resumo | Até 20 por chave/unidade; completo no histórico |
| Correcoes_H1 | linhas append-only | Solicitação, viagem, hash, autor, UTC, motivo, alterações e resultado | Não modifica fonte original |

Hashes são SHA-256/Base64 de `JSON.stringify` conforme hashV3_. As estruturas produzidas têm ordem determinística de campos/linhas; a fonte Dados dos eventos permanece opaca. Ordenação das chaves de alterações analíticas é normalizada. O hash de partes comprova integridade, não substitui autorização.

## Diário analítico e exportação

Envelope: `pais`, `unidade`, `ano`, `schema:H1`, `inicioCursor`, `cursor`, `proximoCursor`, `aguardandoConfirmacao` e `registros`. Cursor é posição zero-based no diário, inclusive linhas de outras unidades examinadas; conservar o retorno do servidor. Não confundir cursor com quantidade de resultados.

Registro: `sequencia`, `operacao`, `versao`, `atualizadoUTC`, `dados`. UPSERT substitui a visão da viagem; CORRECAO substitui a visão analítica com retificação auditada; DELETE retira a viagem da visão arquivada porque voltou à operação. Aplicar por sequência, com chave de fluxo país/unidade/ano. A mesma sequência reenviada deve ter o mesmo conteúdo.

| Campo em dados | Tipo lógico | Origem / cálculo | Unidade / vazio |
|---|---|---|---|
| schema | enum H1 | Versão do contrato | Obrigatório |
| viagem | string | ID original | Obrigatório |
| pais | enum BR/CO | Contexto original | Obrigatório em UPSERT/CORRECAO |
| unidade | string | Unidade original | Obrigatório em UPSERT/CORRECAO |
| empresa | string | Empresa da viagem; retificação analítica possível | Sem substituir pelo cadastro atual |
| finalidade | enum | Código canônico do país | Sem tradução como identificador |
| situacao | enum | CONCLUIDO ou RECUSADO, derivado dos eventos | Obrigatório |
| motoristaId | string pseudonimizada | SHA-256 de sal privado, país e documento normalizado | Não publicar o sal |
| chegadaUTC | ISO UTC ou null | Chegada normal ou CONF_CHEGADA comprovada | null em transferência legada sem confirmação |
| qualidadeChegada | enum | REGISTRADA / LEGADO_SEM_CONFIRMACAO_PORTARIA | Identifica limite do legado |
| entradaUTC | ISO UTC ou null | Evento ENTRADA | null se nunca entrou |
| saidaUTC | ISO UTC ou null | Evento SAIDA | null em rejeição sem entrada |
| saidaOrigemUTC | ISO UTC ou null | Origem de transferência automática | null se não aplicável |
| tempoViagemMin | inteiro ou null | Saída da origem → CONF_CHEGADA | Minutos; null sem confirmação |
| esperaEntradaMin | inteiro ou null | Chegada comprovada → ENTRADA | Minutos; null se desconhecido |
| permanenciaMin | inteiro ou null | ENTRADA → SAIDA | Minutos |
| tempoCargaDescargaEstimadoMin | inteiro ou null | Mesmo intervalo ENTRADA → SAIDA, conforme definição operacional acordada | Minutos; proxy, não medição direta do empilhador |
| metodoCargaDescarga | enum | ENTRADA_SAIDA_VIGILANTE_V1 | Preservar versão em análises futuras |
| retencaoDivergenciaMin | inteiro ou null | Soma de intervalos RETER → APROVAR/REJEITAR identificados | Minutos; pode se sobrepor à espera |
| fuso | IANA timezone | America/Sao_Paulo ou America/Bogota | Obrigatório |
| origem | string ou null | BodegaOrigem | Não inventar unidade ausente |
| destino | string ou null | Saída.destino ou destino original | null quando não informado |
| produtos | string[] | Códigos da visita | [] = não informados |
| tipoCarga | string opcional | Enriquecimento/retificação analítica administrativa | Ausente até ser informado |

DELETE contém somente schema e viagem. Documento, telefone, nome, placas, fotos, assinaturas e texto livre de observação não integram o conjunto analítico padrão. Dados restritos continuam no histórico integral sob autorização.

## SQLite/CSV

`viagens` é uma visão materializada por país/unidade/viagem: empresa, finalidade, chegada_utc, entrada_utc, saida_utc, carga_descarga_estimada_min e dados_json. Campos de horário/tempo desconhecidos são SQL NULL. `eventos` impede reimportar sequência com outro conteúdo; `cursores` mantém progresso; `versoes` impede evento antigo reaparecer depois de DELETE. O CSV conserva NULL como célula vazia e escapa textos interpretáveis como fórmulas; o SQLite mantém o valor original.

## Qualidade para análise futura

O método atual de carga/descarga foi escolhido pelo responsável: intervalo entre entrada e saída do vigilante. Introduzir medição direta futura como outro método/versionamento, sem reclassificar silenciosamente esses fatos antigos. Para atraso em relação ao compromisso faltam agendamento e tolerância; não transformar duração em atraso automaticamente. Registrar fatores operacionais antes de atribuir causa a motorista/empresa. Nenhum modelo de machine learning foi treinado nesta etapa.
