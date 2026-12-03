# Relatório de testes

Rascunho da seção de testes do relatório técnico final (item 3 da N2). Reúne os testes automatizados, o roteiro de testes funcionais com o resultado obtido e o registro dos defeitos encontrados e corrigidos.

As sessões de usabilidade com usuários externos não estão neste arquivo: elas dependem de pessoas reais e devem ser registradas pela equipe (modelo no fim).

## 1. Testes automatizados

| Conjunto | Comando | Quantidade | O que cobre |
|---|---|---|---|
| Servidor | `cd server && ./gradlew test` | 48 | Autenticação, isolamento de dados entre usuários e squads, RN01, RN02, RN04 e RN05, envio de fotos e tratamento de erros, sobre um PostgreSQL real |
| Interface | `npm test` | 69 | Fila de registros sem conexão, marcação das séries, cronômetro de descanso, cálculos de dieta e peso (RN03), conversa com a IA, histórico de conversas e análise de refeições |
| Aplicativo Android | `cd android && ./gradlew testDebugUnitTest` | 20 | Notificação do fim do descanso, escolha entre câmera e galeria e ligação da tela com a interface |

Todos os testes passaram na última execução, em 30/11/2026.

## 2. Roteiro de testes funcionais

**Como foi executado.** Em 30/11/2026, no computador, com o backend Java do aplicativo (o mesmo código que vai no APK, com SQLite) e a interface em uma janela do tamanho de um celular (412 × 915). Os casos de servidor foram executados contra o servidor local com PostgreSQL.

**O que falta.** A coluna "No aparelho" deve ser preenchida pela equipe ao repetir o roteiro com o APK instalado em um celular. Câmera, galeria, notificação, teclado e botão voltar só podem ser conferidos no aparelho.

| Nº | Caso | Passos | Resultado esperado | Resultado obtido | No aparelho |
|---|---|---|---|---|---|
| CT01 | Cadastro | Abrir o app, tocar em "Cadastre-se", informar nome, e-mail e senha | Conta criada e tela de treino aberta | Conforme esperado | |
| CT02 | Login com senha errada | Informar e-mail válido e senha errada | Mensagem "E-mail ou senha incorretos." | Conforme esperado | |
| CT03 | Sair e entrar de novo | Em Configurações, tocar em "Sair"; entrar com a mesma conta | Sessão encerrada; ao entrar, o plano de treino volta como estava | Conforme esperado com o botão antigo de sair; repetir com o botão em Configurações | |
| CT04 | Incluir exercício | Em Semana, tocar em "Adicionar exercício", escolher um nome sugerido e salvar | Exercício aparece no dia, com séries, repetições e descanso | Conforme esperado | |
| CT05 | Validação do exercício | Abrir o editor e salvar com o nome vazio | Mensagem "Dê um nome ao exercício." e nada é gravado | Conforme esperado | |
| CT06 | Cancelar a inclusão | Abrir o editor de um exercício novo e tocar em "Cancelar" | Nenhum exercício é criado | Conforme esperado | |
| CT07 | Alterar exercício | Editar o número de séries de 3 para 4 e depois de 4 para 3 | As séries marcadas acompanham a mudança e o "concluído" é recalculado | Conforme esperado | |
| CT08 | Excluir exercício | Excluir um exercício já treinado | Ele sai do plano; a sequência e o recorde continuam | Conforme esperado | |
| CT09 | Registrar séries | Informar cargas (40, 42,5 e 45 kg) e marcar as três séries | Séries salvas e exercício concluído automaticamente | Conforme esperado | |
| CT10 | Recorde (RN02) | Concluir uma série com carga maior que a anterior | Selo "RECORDE" no exercício | Conforme esperado | |
| CT11 | Sequência (RN01) | Concluir todos os exercícios do dia | "Sequência: 1 dia" e "1 de 1 treinos" na semana | Conforme esperado | |
| CT12 | Sequência com treino parcial (RN01) | Concluir só parte dos exercícios do dia | O dia não entra na sequência | Conforme esperado (conferido na API) | |
| CT13 | Cronômetro de descanso | Marcar uma série de um exercício com descanso de 60 s | Contagem regressiva na tela; "Pular" encerra o descanso | Conforme esperado | |
| CT14 | Notificação do descanso (R8) | Marcar uma série, sair do app e aguardar o fim do descanso | Notificação "Descanso acabou" com o app em segundo plano | Verificado por testes automatizados; pendente no aparelho | |
| CT15 | Resetar o dia | Tocar em "Resetar" com séries marcadas | Séries desmarcadas; cargas anotadas permanecem | Conforme esperado | |
| CT16 | Como fazer | Abrir "Como fazer" de um exercício da base | Músculos trabalhados, equipamento, nível e passo a passo | Conforme esperado | |
| CT17 | Persistência local (R5) | Registrar séries, fechar e abrir o app | Os registros continuam | Conforme esperado | |
| CT18 | Água | Tocar em +200 ml e +500 ml; depois em "Desfazer último registro" | Total de 700 ml e, depois, 200 ml | Conforme esperado | |
| CT19 | Meta de água (RN03) | Registrar o peso de 80 kg | "Sugerido: 2.800 ml (35 ml/kg)" | Conforme esperado | |
| CT20 | Refeição | Incluir uma refeição de 650 kcal em uma refeição da rotina | Refeição listada e totais do dia atualizados | Conforme esperado | |
| CT21 | Rotina alimentar | Abrir "Minha rotina" na primeira vez | Seis refeições padrão, sem duplicar | Conforme esperado | |
| CT22 | Peso e tendência | Registrar pesos em datas diferentes | Gráfico com a média de 7 dias e variação com o período correto | Verificado por testes automatizados | |
| CT23 | Criar squad | Em Configurações, criar um squad | Usuário vira administrador; aviso de que o plano pessoal fica guardado | Conforme esperado | |
| CT24 | Entrar em squad | Com outra conta, informar o código de convite | Conta entra como membro; código errado é recusado | Conforme esperado | |
| CT25 | Permissões do membro (RN04) | Como membro, procurar as opções de código e de remoção | Só o administrador vê e usa essas opções | Conforme esperado; a recusa ao membro foi conferida direto na API | |
| CT26 | Trocar o código de convite (RN04) | Como administrador, gerar um novo código | O código antigo deixa de valer | Conforme esperado | |
| CT27 | Sair do squad | Tocar em "Sair do squad" e confirmar | Plano pessoal volta com as cargas anteriores | Conforme esperado | |
| CT28 | Administrador sai do squad | O administrador sai de um squad com outro membro | O membro mais antigo passa a ser administrador | Conforme esperado | |
| CT29 | Foto de perfil pela galeria (R8) | Em Configurações, trocar a foto escolhendo um arquivo | Foto enviada e exibida; arquivo acima de 5 MB é reduzido | Conforme esperado no computador; pendente no aparelho | |
| CT30 | Foto de perfil pela câmera (R8) | Em Configurações, trocar a foto escolhendo "Câmera" | Câmera abre; a foto tirada vira a foto de perfil | Verificado por testes automatizados; pendente no aparelho | |
| CT31 | Tema claro | Alternar o tema | Todos os textos legíveis nos dois temas | Conforme esperado | |
| CT32 | IA desligada no modo local | Abrir a aba IA sem servidor | Aviso de que a IA funciona com o app ligado ao servidor | Conforme esperado | |
| CT33 | Kronos IA — montar treino (R7) | Com o servidor, pedir um treino para um dia | Treino gravado no dia e cartão "treino adicionado" | Conforme esperado em 01/12/2026, com a chave real, depois da correção do defeito D24 (antes, só o primeiro exercício era gravado) | |
| CT34 | RN05 | Com o servidor, pedir ajuste de carga de um exercício com menos de 3 execuções | A IA não sugere ajuste de carga para ele | Verificado por testes automatizados; pendente com a chave real | |
| CT35 | Squad entre aparelhos (R6) | Com o servidor, entrar no mesmo squad em dois celulares | Os dois veem o mesmo plano e os membros | Conforme esperado em 01/12/2026, no servidor hospedado, com as duas contas em janelas separadas do navegador; pendente em dois aparelhos | |
| CT36 | Registro sem conexão (R5 e R6) | Com o servidor, desligar a internet, marcar séries e religar | Aviso de pendências; os registros sobem quando a rede volta | Verificado por testes automatizados; pendente no aparelho | |
| CT37 | Atualização do app | Instalar a versão nova sobre a anterior, com dados | Os dados continuam; o banco é atualizado para a versão 2 | Conforme esperado (banco criado na versão 1 e aberto na 2) | |
| CT38 | Histórico de conversas com a IA | Com o servidor, conversar com a IA, tocar em Nova conversa, abrir Conversas, reabrir a anterior, fechar e abrir o app de novo e apagar a conversa | A conversa aparece na lista, reabre com pergunta e resposta, continua lá depois de reabrir o app e some ao apagar | Conforme esperado em 01/12/2026, com a API real, no navegador | |

## 3. Defeitos registrados e correções

Severidade: **Alta** impede um fluxo principal ou causa perda de dados; **Média** produz resultado errado, com alternativa; **Baixa** é falha de apresentação.

| Nº | Defeito | Severidade | Situação | Correção |
|---|---|---|---|---|
| D01 | Excluir um exercício apagava as séries, os recordes e os dias de sequência de todos os membros do squad | Alta | Corrigido | O exercício passa a ser arquivado (`deleted_at`). Commits `17c76ad`, `a85890d` e `e617ce7` |
| D02 | Treino montado depois das 21h (horário de Brasília) não entrava na sequência, porque a data era lida em UTC | Alta | Corrigido | A RN01 recebe o fuso do aparelho. Commit `17c76ad` |
| D03 | Sem conexão, ajustar o peso de uma série apagava a marcação dela; cinco tentativas sem sinal descartavam o registro | Alta | Corrigido | Fila offline revisada. Commit `00fb672` |
| D04 | Com o banco fora do ar o servidor respondia 400, e a interface descartava as séries em vez de guardar para depois | Alta | Corrigido | O servidor responde 503. Commit `0f1b5a9` |
| D05 | O chat da IA mostrava "treino adicionado" sem ter gravado o treino | Alta | Corrigido | O cartão só aparece depois da gravação. Commits `84d7f50` e `e617ce7` |
| D06 | A câmera não abria nos campos de foto e a notificação do fim do descanso nunca aparecia no aplicativo | Alta | Corrigido | Câmera e notificação implementadas no código nativo (`PhotoPicker`, `RestNotifier`) |
| D07 | O histórico de cargas enviado à IA juntava a maior carga com o maior número de repetições de séries diferentes | Média | Corrigido | Commit `6f2acae` |
| D08 | Cancelar a criação de um exercício deixava um "Novo Exercício" no plano | Média | Corrigido | Commit `e617ce7` |
| D09 | Aumentar o número de séries mantinha o exercício como concluído | Média | Corrigido | Commit `e617ce7` |
| D10 | "Resetar" zerava o contador, mas as séries continuavam marcadas | Média | Corrigido | Commit `e617ce7` |
| D11 | "Esta semana" só contava o treino de hoje | Média | Corrigido | Commit `e617ce7` |
| D12 | Na aba Progresso, o dia aparecia completo por causa de um exercício já excluído | Média | Corrigido | Commit `e617ce7` |
| D13 | Com o app aberto de um dia para o outro, água e refeições eram gravadas na data de ontem | Média | Corrigido | Commit `b27ac5e` |
| D14 | Toque duplo em "Adicionar" gravava a refeição duas vezes | Média | Corrigido | Commit `b27ac5e` |
| D15 | A rotina alimentar padrão era criada em dobro quando a tela carregava duas vezes | Média | Corrigido | Commit `17c76ad` |
| D16 | A "média de 7 dias" do peso usava os últimos 7 registros, misturando semanas | Média | Corrigido | Commit `5f825f6` |
| D17 | A foto nova de perfil não aparecia depois de recarregar; falha ao salvar mostrava "Salvo!" | Média | Corrigido | Commit `6222688` |
| D18 | Quando o administrador saía, o squad ficava sem administrador (backend do aplicativo) | Média | Corrigido | Commit `a85890d` |
| D19 | O cronômetro de descanso atrasava quando o app ficava em segundo plano | Média | Corrigido | O tempo que falta passa a vir do relógio (`src/services/restTimer.ts`) |
| D20 | Foto tirada na câmera, com mais de 5 MB, era recusada | Média | Corrigido | A imagem é reduzida antes do envio (`src/services/images.ts`) |
| D21 | O resumo semanal usava uma meta de água diferente da tela e contava séries não concluídas | Baixa | Corrigido | Commit `cbf6170` |
| D22 | Aviso do topo e cronômetro ilegíveis no tema claro | Baixa | Corrigido | Commit `e617ce7` |
| D23 | No modo local, contas diferentes do mesmo aparelho conseguem ler dados umas das outras pela API interna | Baixa | Não corrigido | As telas do aplicativo não fazem essa consulta e o aparelho é pessoal. No servidor, toda consulta é restrita por `AccessRules`. Registrado como limitação |
| D24 | No Kronos IA, o treino gravado traz só o primeiro exercício, embora o texto da resposta descreva todos (3 de 3 tentativas com a API real) | Alta | Corrigido | A ferramenta é estrita e os campos do exercício iam fora da ordem de `required` (`Map.of` não guarda ordem); com isso a API devolvia só o primeiro item. Os campos agora saem em ordem fixa e o teste `camposDoExercicioVaoNaOrdemDoRequired` confere. Commit `b14b209` |
| D25 | No Kronos IA, pedir um treino logo depois de entrar, antes de o plano carregar, terminava com "Não encontrei o dia no seu plano", embora o dia existisse | Média | Corrigido | O chat usava a função de gravar do momento do envio, com o plano ainda vazio; agora usa a da tela atual. Reproduzido e conferido no navegador, com o servidor hospedado. Commit `e0ddb33` |

## 4. Sessões de usabilidade

O documento norteador exige sessões com, no mínimo, 5 usuários externos à equipe, do perfil definido para a aplicação. Preencha uma linha por participante.

| Participante | Perfil (idade, frequência de treino) | Data | Tarefas propostas | Dificuldades observadas | Ajuste decorrente |
|---|---|---|---|---|---|
| | | | | | |
| | | | | | |
| | | | | | |
| | | | | | |
| | | | | | |

Tarefas sugeridas para as sessões: criar a conta; montar o treino de um dia com três exercícios; registrar as séries de um exercício e observar o descanso; registrar água e uma refeição; criar um squad e convidar outra pessoa.
