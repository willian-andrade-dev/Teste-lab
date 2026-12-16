## Revisão v0.35

Saída compacta e validação local de CPF de ajudante restritas ao Brasil. Fluxo colombiano preservado e suíte de regressão simulada aprovada. Não houve conexão ou alteração de planilhas reais nesta revisão.

## Interface brasileira v0.34

Correções compactas restritas aos componentes BR; título do HUD compartilhado recebeu um contêiner sem alterar estoque ou regras colombianas. Regressões colombianas e isolamento passaram em simulação. Sem consulta ou migração de planilhas reais nesta revisão.

# v0.33 — regras novas restritas ao Brasil

A implementação brasileira e a matriz dos 21 itens estão em [docs/OPERACAO-BR.md](docs/OPERACAO-BR.md). Novos arquivos de acesso/controlador não mudam a sessão de quatro horas nem as regras colombianas. A finalidade SERVICO, ajudantes, bloqueios/ocorrências, qualidade e contador novos são BR. Foto conjunta, catálogo colombiano e checklists CO permanecem próprios.

Integrações externas e migrações corporativas não foram executadas. Capacidades: Imigrantes confirmada como 207 carretas, não 207 conjuntos. Pendências: fontes/gabarito/lista de serviços, capacidades restantes, regras de excesso, troca do cavalo, eventual delegação de autorização externa e homologação real. Requisitos colombianos anteriores não são declarados resolvidos por esta entrega.

---

# v0.32 — complementos desta entrega

| Pedido | Situação | Evidência / limite |
|---|---|---|
| Arquivar 1–4 com teto cinco | Já existente e validado; diagnóstico complementado | Testes com 1, 2, 3, 4 e 5, reconciliação/estoque/fotos/reenvio. SEM_CANDIDATO informa impedimentos. Não houve reprodução de mínimo cinco. |
| Catálogo externo com duas abas | Concluído em código/testes | CatalogoColombia.gs; mapeamento declarativo; produtos e matéria-prima no seletor existente; validação no servidor, zeros e status opcional. |
| Isolamento e acesso | Preservado nos testes | BR permanece local; país/unidade autorizados antes de ler origem; nenhuma mudança de escopos ou compartilhamento. |
| Diagnóstico de códigos conflitantes | Concluído em código/testes | verificarCatalogoColombia lista abas/linhas/descrições no log administrativo antes de falhar; ignora cache; não altera origem. Resolução dos conflitos reais depende da conferência com o responsável pelo catálogo. |
| Reenvios e indisponibilidade | Concluído em código/testes | Códigos históricos/hash preservados; origem inacessível e conflitos impedem novas gravações, sem fallback silencioso. |
| Planilha corporativa | Dependência externa | Foto de produto terminado recebida: cabeçalhos na linha 4. Usuário confirmou a mesma estrutura para matéria-prima. Modelo atualizado em CATALOGO_CO.txt; conferir grafia exata das abas. ID privado, acesso e dados reais ainda não conferidos. |
| Homologação operacional | Dependência externa | Executar verificarCatalogoColombia como ADMINISTRADOR/CO e testar um material de cada aba. Nenhum acesso Google/tablet nesta sessão. |

---

# v0.31 — matriz de arquivamento BR/CO

| Requisito | Situação | Evidência / limite |
|---|---|---|
| 1. Diagnóstico | Concluído | Fontes, projeções, relações e leituras mapeadas em docs/ARQUIVAMENTO.md. |
| 2. Isolamento | Concluído em código/testes | País/ano/unidade/perfil conferidos; IDs resolvidos no servidor. Sem mudança de compartilhamentos. |
| 3. Base ativa | Concluído em código/testes | Fechamento diário opcional do dia local anterior, janela 00–04; abertas/recentes e dependências impedidas; cadastros/cancelamentos conservados. |
| 4. Histórico integral | Concluído em código/testes | Pacotes versionados, manifestos, relatórios, referências privadas e assinaturas originais. |
| 5. Elegibilidade | Concluído em código/testes | Estado terminal por eventos, idade, escopo, IDs/chaves e partição. Legado sem saída comprovada é impedido. |
| 6. Transferências | Concluído em código/testes | Cadeia pendente impede origem; fonte arquivada consultável pelo destino autorizado, inclusive em outro ano. |
| 7. Estoque | Concluído em código/testes | Checkpoint A/B verificado, ordem dos eventos e testes em ambas as ordens de arquivamento. |
| 8. Cópia/remoção/retomada | Concluído em código/testes | Grupos de ate cinco compartilham faixas, com progresso por viagem e retomada entre etapas.  Copia fora do lock, verifica partes/hash e revalida antes de remover. Retoma falhas parciais. |
| 9. Concorrência | Concluído com limites documentados | ScriptLock para fontes/estoque/confirmacao; lease para projecoes fora dele. Escrita agrupada e checkpoint reutilizavel. Limpeza ainda depende do volume; sem teste real de carga. |
| 10. Reenvios | Concluído em código/testes | Tipo/solicitação, ator, hash e escopo preservados; sem recriar movimentos, transferências ou fotos. |
| 11. Cadastros/observações | Existente preservado e complementado | Cadastro atual ativo; observações por documento/placas de chegada/saída com origem/data; sem bloqueio automático. |
| 12. Consultas/relatórios | Concluído em código/testes | Página de gestão, filtros, paginação e relatório de uma linha por viagem publicada. |
| 13. BI/SQL/ML | Concluído para preparação | Dicionário H1, pseudonimização, exportação incremental, correções/DELETE e importador SQLite/CSV. Sem modelo de ML. |
| 14. Tempos | Concluído conforme regra acordada | Estimativa entre entrada/saída do vigilante com método versionado. Medição direta e agendamento permanecem futuros. |
| 15. Administração | Concluído em código/testes | Preparação, simulação, revisão, lote, consulta, reconciliação, restauração e gatilhos privados opcionais. |
| 16. Desempenho | Medido em simulação | Cinco viagens: 1.583 → 429 chamadas instrumentadas, 1.171 → 309 sob lock; setValues 92 → 20.  509 → 382 chamadas instrumentadas; 439 → 282 sob lock; 11 → 0 escritas historicas sob lock.  4.188 → 722 células lidas pelo painel; quatro leituras em ambos. Índices/auditoria continuam crescendo. |
| 17. Testes | Concluído localmente | 459 aprovações: 454 Node simulados + 5 Python/SQLite. Relatórios no repositório. |
| 18. Entrega | Concluído no repositório | Código, configuração, funções, recuperação, matriz, roteiro e dicionário. Implantação Google cabe ao responsável. |
| Configuração real | Dependência externa | IDs anuais, acessos conforme política existente, consentimento e primeira simulação real. Sem consulta às planilhas corporativas. |
| Homologação visual/operacional | Dependência externa | Sem Apps Script/Drive/gatilhos/tablet reais. Chromium incompleto e download HTTP 403; roteiro visual disponível. |

Guia: [docs/ARQUIVAMENTO.md](docs/ARQUIVAMENTO.md). Contrato: [docs/DICIONARIO-DADOS.md](docs/DICIONARIO-DADOS.md).

As dependências colombianas anteriores de formulário original e homologação real permanecem abaixo; o arquivamento não as declara resolvidas.

---

# Atualização v0.27 — transferências brasileiras e buscas de HUD

| Pedido | Situação | Evidência / limite |
|---|---|---|
| Transferência passa pela portaria antes da entrada | Implementado e testado | Reserva EM_TRANSITO; confirmação CONF_CHEGADA separada de ENTRADA. Exclusivo do Brasil. |
| HUD minimalista permanente | Implementado e testado | Duas linhas; origem/viagem, mais antigas primeiro; documentos e foto ao abrir. |
| Cronômetro de viagem e espera separados | Implementado e testado | 00:20→02:30 = 2h10; espera começa na chegada confirmada. Horários de servidor, fuso operacional. |
| Busca por motorista / placa | Implementado e testado | Filtros locais sem RPC, parcial e sem acento; busca de pátio também na Colômbia. |
| Histórico, estoque e sincronização | Implementado e testado | Confirmação não registra entrada física; reenvio e dois operadores sem duplicação; cancela pendências sem apagar reserva. |
| Fluxo colombiano | Preservado nos testes | Nenhuma transferência automática brasileira aplicada à CO; checklist, fotos e permissões mantidos. |
| Homologação real | Dependência externa | Sem Apps Script/Drive/planilhas/tablet reais ou renderização visual nesta sessão. |

Atualizar **Index.html, Estilos.html e Operacao.gs** a partir da v0.26 e publicar **New version**, rodapé **teste 0.27**. Sem migração obrigatória; reconstrução opcional do Controle_BR antigo e roteiro no início do README. **343 testes Node simulados aprovados.** Dependências colombianas anteriores permanecem.

---

# Atualização v0.26 — entrada compacta e formatos de placa

| Pedido | Situação | Evidência / limite |
|---|---|---|
| Entrada minimalista como saída | Implementado e testado | Duas linhas: nome/placa e empresa/espera. Mesmo componente, sem duplicar regras. |
| Detalhes somente ao abrir | Implementado e testado | Placas/documento e dados da chegada no formulário; transferência mantida dentro da conferência. |
| Mensagem exclusiva do país | Implementado e testado | PT/ES/EN: BR só exemplos BR, CO só exemplos CO; campo e mensagem de servidor. |
| Validação CO | Implementada para grupos comuns | Veículo ABC123, motos ABC12D/ABC12, remolques R12345/S12345; não é consulta ao RUNT. Fontes oficiais e distinções no README. |
| Placas especiais/estrangeiras | Dependência de configuração operacional | Não se presumiu que a regra de grupos comuns cubra todas as categorias. Confirmar formatos reais antes de habilitar novos casos. |
| Registros históricos e reenvio | Preservados nos testes | Leitura legada e reenvio já confirmado mantêm formato/hash/autor/escopo. Pendência inválida é conservada para correção. |
| Tablet/renderização real | Dependência externa | Mesmo CSS compacto da saída, DOM simulado; sem revisão visual real. |

Atualizar Index.html, Estilos.html, ColombiaUI.html, Chegada.gs, Colombia.gs e Patio.gs; publicar New version e conferir teste 0.26. Sem preparação/migração de planilha. 324 testes Node simulados aprovados.

As dependências anteriores de formulário original completo, configuração real e homologação operacional permanecem.

---

# Atualização v0.25 — sincronização e aplicabilidade

| Pedido | Situação | Evidência / limite |
|---|---|---|
| Avaliação sem esperar gravação no servidor | Implementado e testado | RETER usa fila persistente; modal fecha só após persistência local; confirmação e autorização continuam distintas. |
| Logo Colgate-Palmolive | Implementado | SVGs oficiais incorporados em claro/escuro; fontes no README. Sem renderização real nesta sessão. |
| Causas selecionáveis também no Brasil | Implementado e testado | BR-2 para pneus/interior; catálogo compartilhado explicitamente, sem copiar causa “não está vazio”. CO-2 preservado. |
| Carga/lacres somente quando sai com carga | Implementado e testado | SAIDA-2 oculta e limpa itens não aplicáveis; servidor valida. |
| Carro sem carreta pode sair carregado | Implementado e testado | Pergunta Sim/Não independente de número de placas; documentos/fotos aplicáveis preservados. |
| Registros/pedidos antigos | Preservados nos testes | Vistorias antigas aprovadas e reenvios legados conservam a versão original. |

Atualizar Index.html, Estilos.html, ColombiaUI.html, Chegada.gs, Operacao.gs e Colombia.gs; salvar e publicar New version. Rodapé teste 0.25. Nenhuma preparação/migração de planilha necessária.

311 testes Node com serviços Google/Drive/Sheets e DOM simulados passaram. Sem validação real de tablet/Apps Script/Drive/planilha; download do navegador de teste retornou HTTP 403. As dependências do formulário original completo de saída e da configuração real permanecem abertas.

---

# Atualização v0.24 — operação mais compacta

| Mudança | Situação | Limite |
|---|---|---|
| Ação única na entrada | Implementada e verificada em DOM simulado | Motivo manual, checklist não conforme e pré-retenção usam RETER; não há envio automático apenas ao marcar/digitar. |
| Motivo manual e observação informativa | Implementado e verificado | Campo explícito para avaliação; observações de chegada/histórico não bloqueiam automaticamente. |
| Aprovação seguida de entrada | Preservada nos testes de interface | Vistoria e motivo aprovados não são alterados pela tradução; decisão real continua no servidor existente. |
| Saída em duas linhas | Implementada e verificada | Nome/placa e empresa/permanência; pendência continua desabilitada. |
| Conferência ao abrir a saída | Implementada e verificada | Todas as placas, troca efetiva, documentos e foto de entrada acessível nos detalhes. |
| Visual claro/vermelho e escuro/azul | Estilos reorganizados | Estilos.html; revisão visual em navegador/tablet real não realizada. |

**Atualização:** criar HTML **Estilos** e copiar Estilos.html; substituir Index.html, salvar e publicar New version no projeto correto. Rodapé teste 0.24. Nenhuma função de preparação/migração nova.

**Verificação:** 90 testes de frontend em V8/DOM simulado com adaptadores em memória; os 73 anteriores passaram antes das alterações. Ambiente de comandos indisponível, sem Node nativo ou nova execução da suíte completa de backend. Apps Script, Drive, planilhas e tablet reais não foram acessados.

As dependências externas do formulário original completo de saída, configuração real e homologação operacional permanecem abertas. Veja o roteiro no README.

---

# Atualização v0.23 — carretas e tablet nos dois países

| Pedido | Situação | Evidência / limite |
|---|---|---|
| Placas antigas e Mercosul no Brasil | Concluído | Validação cliente/servidor normaliza ambos. Colômbia mantém seu formato próprio. |
| Sem carreta não pergunta carregado/descarregado | Concluído | Usa NA explícito, rejeitado se houver carreta de saída; destino e foto conjunta CO preservados. |
| Cronômetros de espera e permanência | Concluído | Instantes persistidos + relógio do servidor; atualização local sem RPC por cronômetro. Não mede etapas não registradas de carga/descarga. |
| + único ao lado de nota/lacre | Concluído | Também em remitos CO, rótulos acessíveis em três idiomas e remoção individual. Testes DOM simulados. |
| HUD com placa/tempo e ↻ | Concluído | Derivado do estoque físico, unidade atual; confirmação de entrada/saída atualiza HUD. |
| Gestor adiciona carreta manualmente | Concluído | GERENTE/ADMINISTRADOR autorizado, placa e motivo, autor real e hora no evento; idempotência e lock; não cria chegada. Tempo começa na inclusão. |
| Segunda carreta de saída sob demanda | Concluído | Apenas após primeira + toque em +; limpar primeira limpa segunda; duplicidade sinalizada no campo. |
| Visual tablet retrato/paisagem | Implementado; validação externa | CSS responsivo e DOM simulado; tentativa Playwright bloqueada por ausência do binário Chromium, sem renderização real. |

**Atualizar:** Chegada.gs, Operacao.gs, Patio.gs e Index.html; salvar e publicar New version. Nenhuma migração ou execução administrativa nova em BR/CO já preparado. Inclusão manual pelo aplicativo com GERENTE/ADMINISTRADOR. 279 testes locais simulados aprovados. Consulte o roteiro da v0.23 no README.

O formulário original completo de saída, a configuração/planilha real e a homologação física continuam dependências externas, conforme a matriz anterior abaixo.

---

# Organização da planilha — v0.22

Control_CO passa a ser o relatório operacional consolidado, com status calculado dos eventos e links das fotos por finalidade. Fontes técnicas são preservadas e ocultadas por prepararOperacao. A conferência da planilha real continua dependendo de executar a preparação na conta autorizada e validar as viagens existentes.

As pendências externas do checklist original de saída e da configuração real não foram consideradas encerradas por essa alteração.

---

# Colômbia — situação da versão 0.19

Implementação baseada na versão 0.18 do repositório. Esta matriz distingue implementação de validação externa; testes locais não comprovam dados da planilha real.

| Requisito | Situação | Evidência / limite |
|---|---|---|
| Isolamento país/unidade e sessão de 4h | Já existente e validado | Testes de acesso, sessão, cadastro e foto. Nenhuma nova consulta central por operação. |
| Oito finalidades e campos de chegada | Concluído | Reciclagem aceita empresa/pessoa livre; listas de faturas, remitos e lacres com botões; importação limita a uma fatura. |
| Lacre de contêiner vazio sem fatura | Concluído | Exportação preserva lacre e exige foto na entrada. |
| Motoristas: cadastro, consulta e atualização | Concluído | Pré-cadastro no botão Cadastros, telefone, histórico append e fila persistente. |
| Veículos: cadastro e histórico independente | Concluído | Veiculos_CO_v1, consulta por placa, histórico de viagens no pré-cadastro, sem vínculo permanente com motorista. |
| Observações anteriores automáticas | Concluído | Consulta ao sair dos campos documento/placa; últimos 20 registros com notas nas unidades autorizadas. Não representa bloqueio automático. |
| Checklist de entrada ampliado | Concluído | CO-2: 16 itens confirmados, sem calço, incluindo condições anteriores e EPI; N/A somente em itens configurados. |
| Causas selecionáveis | Concluído | Pneus/contêiner, múltipla escolha, Outro com descrição; servidor valida códigos. |
| Retenção, aprovação e entrada | Já existente e validado / complementado | Preserva versão, causas e vistoria aprovada; mudança real exige nova avaliação; segurança não decide. |
| Checklist completo de saída | Dependência externa | O projeto e os requisitos fornecidos não contêm as perguntas originais completas. Mantidos veículo, carga e lacres, versão CO-SAIDA-CONFIRMADO-1. Não foi inventado formulário. System Liberation não está presente. Precisamos do formulário colombiano original de saída, com itens e regras N/A. |
| Foto motorista + caminhão | Concluído | Obrigatória em novas saídas CO, arquivo separado da foto de lacre; prévia, remoção, câmera/arquivo. |
| Fotos do lacre e Drive | Concluído | Obrigatoriedade por lacre CO, links privados, nomes por finalidade, reenvio idempotente; falha em foto CO não conclui nova movimentação. |
| Estoque e troca de carreta | Já existente e validado | Teste CO de troca e tentativa de retirar carreta indisponível. |
| Bogotá e três idiomas | Concluído | Fuso fixado no servidor; preferência de idioma salva por conta; espanhol padrão CO sem preferência; causas traduzidas. |
| Tablet / acessibilidade | Implementado; validação externa | Mantido layout responsivo e botões de toque. Testes DOM simulados; Playwright instalado, mas sem executável de navegador. Não houve revisão visual real. |
| CO30, CO20, CP39 e endereços | Dependência externa | Executar verificarConfiguracaoColombia como administrador CO e comparar com tabela abaixo. Não houve acesso à configuração real nesta entrega. |
| Produtos e transportadoras reais | Dependência externa | Diagnóstico retorna quantidade de ativos; validar códigos/nomes com a operação. |

## Conferência das unidades reais

| Código | Endereço esperado informado pelo solicitante |
|---|---|
| CO30 | Lote La Magdalena, vía Cencar Aeropuerto, Calzada Izquierda KM 10 +578, Palmira |
| CO20 | Carrera 1 #40-108, Manzanares, Cali |
| CP39 | Calle 39 #1-35, Manzanares, Cali |

O diagnóstico é somente leitura. Não cria unidades nem altera permissões de usuários.

## Migração e compatibilidade

1. Instalar todos os arquivos indicados no README.
2. Como ADMINISTRADOR vinculado ao país CO, executar prepararOperacao.
3. Executar migrarCadastrosColombia; repetir retorna zero importados. Preserva edições manuais.
4. Executar verificarConfiguracaoColombia e conferir os resultados com a tabela acima.
5. Publicar New version e validar na Colômbia.

Não altera colunas das fontes antigas. Novas abas: Cadastros_CO_v1 (histórico dos comandos de cadastro), Veiculos_CO_v1 e Fotos_Conjunto_CO_v1. Motoristas_v3 continua sendo o cadastro atual dos motoristas. A migração não inventa tipos de veículo: antigos entram como NA até conferência.

Checklists novos usam CO-2. Reenvios de eventos já gravados conservam o contrato antigo, assim como entradas com uma vistoria antiga já aprovada. Solicitações antigas de uma vistoria ainda não gravada devem ser revistas: se necessário, cancelar a solicitação pelo painel, aguardar a confirmação do cancelamento e preencher o checklist novo. Não limpar o navegador nem apagar a fila.


