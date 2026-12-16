# Contrato de dados BR-3

Versão de aplicação 0.34; snapshot `operacaoBR.versao = BR-3`; pacotes históricos continuam H1 com campo opcional adicional. Não usar textos traduzidos como códigos. Instantes em UTC ISO; exibir no fuso America/Sao_Paulo. Identificadores/documentos/telefones/placas/códigos são texto.

| Estrutura/campo | Tipo e valores | Fonte / significado de vazio |
|---|---|---|
| Visitas_BR_v1.Viagem/Unidade/Solicitacao | string | IDs originais da chegada; uma linha imutável por viagem. |
| Visitas_BR_v1.InstanteUTC | ISO UTC | Instante original da chegada/transferência. |
| Visitas_BR_v1.Dados | JSON | Snapshot operacaoBR; não é atualizado por mudança de catálogo ou cadastro. |
| operacaoBR.tipo | TRANSPORTE / SERVICO | Derivado no servidor da finalidade, não do nome da empresa. |
| operacaoBR.categoria | MOTORISTA / FORNECEDOR / TERCEIRO / VISITANTE | Categoria obtida do cadastro atual no servidor; MOTORISTA quando não houver categoria. Snapshot preservado em reenvios. Solicitações antigas explícitas mantêm compatibilidade. |
| operacaoBR.subtipo/descricao | string | Código configurado ou OUTRO + descrição; vazios fora de serviço. |
| operacaoBR.ajudantes | array de {documento,nome,categoria:AJUDANTE} | Vínculo da visita; [] quando não há ajudante ou não se aplica. |
| operacaoBR.direcaoPallets | TRAZENDO / LEVANDO / vazio | Escolha explícita apenas em MOV_PALLET. |
| Registradores BR.ID | string | Chave estável da solicitação, evento ou projeção. |
| Registradores BR.Chave | string | Documento normalizado em pessoas/integração; DOC\|documento ou PLACA\|placa em restrições; ID viagem em checklists/tempos. |
| Unidade | string | Unidade autorizada do comando; vazio em sincronização nacional sem unidade única. |
| InstanteUTC | ISO UTC | Instante do fato; integração usa instante da resposta de origem. |
| Autor / NomeAutor | string | Identidade e nome reais da conta que registrou/importou; não vêm do navegador. |
| Acao | código estável | BLOQUEAR, DESBLOQUEAR, ALERTAR, RESOLVER, CADASTRO, CADASTRAR_PLACA, ESTOQUE_MANUAL, ATUALIZAR, RESPOSTA, ENTRADA, RETER, SAIDA, PROJECAO, SUCESSO ou FALHA, conforme tabela. |
| Dados | JSON | Conteúdo tipado e documentado abaixo. |
| Hash | string SHA-256/base64 | Integridade do comando; não é uma assinatura eletrônica nem prova de autoria externa. |
| Pessoas_BR_v1.Dados | {documento,nome,empresa,telefone,categoria} | Cadastro atual; uma linha por documento. Campos opcionais ausentes ficam vazios, não zero. |
| Pessoas_Historico_BR_v1 | mesmo contrato de registrador | Atualizações de cadastro, preservando fatos anteriores e seus vínculos. |
| Restricoes_BR_v1.Dados.prazo | 6_MESES / 1_ANO / PERMANENTE | Prazo informado no bloqueio. |
| inicioUTC/fimUTC | ISO / vazio | Permanente tem fim vazio; período de calendário com dia limitado ao último do mês. |
| motivo/referencia | string | Motivo obrigatório; referencia aponta ao evento original em resolução/desbloqueio. |
| restritivo | boolean | Alerta false exige conferir; true impede entrada até resolução. Documento bloqueado é sempre restritivo. |
| referenciaViagem/evidenciaFotoEntrada | string / vazio | Vínculo validado e link privado já existente; vazio não implica evidência coletada. |
| Placas_BR_v1.Dados | {placa,tipo,motivo,viagem/referencia} | Tipo VEICULO/CARRETA; cadastro não representa presença física. |
| Integracoes_BR_v1.Dados.estado | APROVADO / REPROVADO / PENDENTE | Todas as questões configuradas corretas / alguma errada / alguma não respondida. |
| documento/nome/empresa/telefone/id | string | Dados da origem configurada; ID opcional da resposta. |
| origemUTC/criterioHash | ISO / hash | Versão cronológica da resposta e regra usada na classificação. |
| Estado público de integração | DESATIVADA / APROVADO / REPROVADO / PENDENTE / NAO_ENCONTRADO / ORIGEM_INDISPONIVEL | DESATIVADA não bloqueia; sem evidência/fonte válida não gera APROVADO. |
| Sincronizacoes_BR_v1.Dados | JSON de contagens/erro/snapshot/proximoIndice/concluida | Progresso recuperável por conjunto da origem; não é um cursor global SQL. |
| Transportadoras_BR_v1 | ID,Nome,Status,OrigemUTC,SincronizadoUTC | Status ATIVO/INATIVO; OrigemUTC fica vazio se não existe instante confiável na origem. |
| Checklists_BR_v1.Dados | {viagem,placas,versao,checklist,causas,assinaturas,evidencias,divergencia,referenciaSolicitacao} | Projeção por evento de vistoria; estado conforme/não conforme/NA conforme versão aplicável. |
| assinaturas | {evento,motorista:boolean,guarda:boolean} | Referência ao evento original/H1, onde estão os dados originais. Não contém bytes das imagens. |
| evidencias | hashes de foto existentes ou vazio | Não inventa fotos ausentes. |
| Tempos_BR_v1.Dados.*Min | number (minutos) / null | Duração válida; zero é intervalo real zero, null é dado ausente. |
| esperaMin | minutos | Chegada confirmada à portaria → entrada física. |
| permanenciaMin | minutos | Entrada física → saída física. |
| viagemMin | minutos / null | Saída da origem → confirmação da chegada; não presumir chegada em transferência antiga sem confirmação. |
| retencaoMin | minutos / null | Soma de intervalos RETER→APROVAR/REJEITAR comprovados. |
| estimativaCargaDescargaMetodo | ENTRADA_SAIDA_VIGILANTE_V1 | Proxy operacional acordada; não é tempo direto de doca. |
| excessos | objeto de boolean/null | Somente limites administrativos configurados. Não equivale a atraso sem agendamento. |
| Evento.Dados.autorizadorExterno | string | Nome declarado pelo operador como autorizador por e-mail. |
| canalAutorizacao/referenciaEmail | EMAIL_INFORMADO / string ou vazio | Canal declarado; não há consulta nem comprovação automática do e-mail. |
| Evento.Autor/Nome | string | Quem registrou a aprovação no sistema; preservado separadamente do autorizador informado. |
| ocorrenciasConferidas | array de IDs | Referências reconhecidas na entrada; não resolve ocorrências automaticamente. |
| lacresConferidos | boolean | Conferência física explícita em transferência aplicável. |
| placasConferidas | array de strings | Placas efetivas de saída, sem inferir confirmação de escolhas anteriores. |
| vazioConfirmado | boolean | Confirmação explícita de saída vazia. |

Os registros permanentes novos não são exportados por padrão para a base analítica pseudonimizada H1. Checklists/qualidade contêm placas e identidade do agente por exigência operacional; aplicar os acessos corporativos existentes ao destino. Não compartilhar publicamente. Para análise nova de ajudantes ou bloqueios será necessário um contrato analítico específico que exclua documentos/fotos/assinaturas desnecessários.

O campo opcional `operacaoBR` acompanha os pacotes de arquivo completos para auditoria. As consultas analíticas anteriores mantêm seu contrato e pseudonimização. `Checklists_BR_v1` não substitui os eventos como fonte oficial, e `Tempos_BR_v1` não substitui os instantes originais.

