# Roteiro da apresentação — Kronos (N2)

Para a mostra de 07 a 11/12/2026. Tempo previsto: cerca de 15 minutos de fala e demonstração, mais as perguntas da banca. Ajuste ao tempo que o professor der.

O Igor apresenta sozinho, do começo ao fim. Mesmo assim, **os três precisam estar presentes**: pelo documento norteador, a banca faz arguição individual, e quem faltar sem justificativa fica com zero no item da apresentação. Gabriel e Pedro ficam ao lado para as perguntas e para ajudar com o celular, se precisar.

## Antes de começar (10 minutos antes)

- Abrir o app no celular **3 minutos antes**: o servidor gratuito dorme depois de 15 minutos parado e leva até 2 minutos para acordar.
- Entrar com a conta de **administrador** no celular do Igor e, se der, com a de **membro** em outro celular, na mão de um colega. As senhas estão no arquivo de instruções da entrega.
- Deixar o celular espelhado no projetor (cabo ou app de espelhamento) ou levar prints de reserva: as capturas estão em `docs/capturas/`.
- Internet: testar o Wi-Fi da sala ou usar os dados do celular.
- Não pedir treino à IA para dias que já têm treino montado: ela substitui o treino daquele dia. Use sábado ou domingo.

## 1. Abertura e problema (2 min)

> "Boa tarde. Somos a equipe Kronos: eu sou o Igor, coordenador, e estes são o Gabriel e o Pedro. Eu vou apresentar o projeto, e nós três estamos aqui para as perguntas."

- **O problema:** quem treina em academia costuma anotar carga em papel ou no bloco de notas, perde o histórico, não sabe se está evoluindo e separa treino e dieta em apps diferentes. Treinar junto com amigos também é difícil de acompanhar.
- **A proposta:** um aplicativo Android que junta treino, dieta e progresso num lugar só, com treino em grupo (squad) e um assistente de IA que monta treinos.
- **Para quem:** pessoas que treinam musculação, sozinhas ou em grupo.

## 2. O que o aplicativo faz (3 min)

- **Treino:** monta o plano da semana, marca as séries com carga e repetições, cronômetro de descanso com aviso no celular, sequência de dias treinados e recordes.
- **Dieta:** água com meta calculada pelo peso, refeições com calorias e macronutrientes, peso e medidas com gráfico de tendência.
- **Squad:** um cria o grupo e vira **administrador**; os outros entram com um código de convite e veem o mesmo plano. Só o administrador gera o código e remove membros (são os 2 perfis do requisito R2).
- **Kronos IA:** pede em português "monta um treino de pernas para quarta" e o treino entra no plano. As conversas ficam guardadas.
- **Regras de negócio** (vale citar pelo menos três):
  - RN01, sequência: o dia só conta quando todos os exercícios do dia foram feitos.
  - RN02, recorde: é a série de maior carga; no empate, a de mais repetições.
  - RN03, meta de água: 35 ml por kg de peso.
  - RN04, só o administrador gerencia o squad.
  - RN05, a IA só sugere aumentar a carga de um exercício depois de 3 treinos registrados dele.

## 3. Demonstração (5 min)

Com a conta de administrador. Vá falando o que está fazendo enquanto mexe no celular:

1. **Hoje:** mostrar o treino do dia, marcar uma série com carga, mostrar o descanso contando. Se der tempo, sair do app e mostrar a notificação de fim do descanso chegando.
2. **Semana:** incluir um exercício e mostrar a busca na base de 873 exercícios em português.
3. **Progresso:** volume por grupo muscular e evolução de cargas.
4. **Dieta:** registrar um copo de água; mostrar o gráfico de peso na aba Corpo.
5. **Kronos IA:** pedir "Monte um treino de ombros para sábado com 4 exercícios", mostrar o cartão "Treino adicionado" e ir em Semana → Sábado para ver o treino gravado. Abrir **Conversas** para mostrar o histórico.
6. **Configurações:** mostrar o código de convite (só o administrador vê). Se houver um segundo celular com a conta de membro, mostrar que ele vê o mesmo plano, mas sem os botões de administrador.
7. **Câmera:** trocar a foto de perfil, mostrando a escolha entre câmera e galeria.

Se a internet cair, mostrar que o treino continua funcionando: a série marcada fica guardada no celular e sobe quando a conexão volta.

## 4. Como foi construído (3 min)

Em palavras simples, sem precisar mostrar código:

- **Aplicativo Android** em Java, com as telas em React e TypeScript dentro de uma WebView. O que depende do aparelho é feito em código nativo: câmera e galeria, notificação do fim do descanso e armazenamento das fotos.
- **Dois backends com a mesma API:** um embutido no próprio app (SQLite), que funciona sem internet, e um servidor na nuvem (Spring Boot com PostgreSQL, hospedado no Render), que guarda os dados fora do aparelho e permite squad entre celulares diferentes (R5 e R6).
- **Inteligência artificial:** a API da Anthropic (Claude) é chamada pelo servidor, nunca pelo app, para a chave de acesso não ficar exposta dentro do APK (R7).
- **Segurança:** senhas guardadas só como hash; cada usuário só enxerga os próprios dados e os do seu squad; nenhuma senha ou chave fica no código.

## 5. Testes e qualidade (1 min 30)

- **137 testes automatizados:** 48 do servidor, 69 da interface e 20 do aplicativo Android.
- **Roteiro de testes funcionais:** 38 casos com resultado esperado e obtido.
- **25 defeitos registrados** com severidade e correção. Bom exemplo para contar: no teste com a IA real, ela descrevia 4 exercícios, mas só o primeiro era gravado. A causa era a ordem dos campos enviada à API; foi corrigida e ganhou um teste.
- **5 sessões de usabilidade** com pessoas de fora da equipe: [contar o principal problema encontrado e o que foi ajustado].

## 6. Limitações e encerramento (1 min)

- **Limitações:** o servidor está num plano gratuito (dorme quando parado e o banco expira no fim do mês); o app é só para Android; ainda não está publicado na loja.
- **Próximos passos:** publicar na Play Store, lembretes de treino e de água por notificação, e dividir o código das telas de treino em partes menores.

> "O Kronos junta treino, dieta e grupo num app só, funciona sem internet e usa IA para montar treinos. Obrigado, estamos à disposição para perguntas."

## Perguntas que a banca deve fazer

| Pergunta | Resposta curta |
|---|---|
| Por que WebView e não Flutter ou React Native? | [Confirmar o motivo real da equipe.] A interface já existia em React; empacotar num app Android nativo em Java permitiu reaproveitá-la e usar os recursos do aparelho em código nativo. O documento aceita qualquer pilha justificada, desde que seja um app instalável. |
| Como funciona sem internet? | O app tem um backend próprio dentro do celular com SQLite. No modo servidor, os registros feitos sem conexão ficam numa fila no aparelho e sobem quando a rede volta. |
| Onde fica a chave da IA? | Só no servidor, numa variável de ambiente. O app chama o servidor com a sessão do usuário; a chave nunca vai para o celular nem para o GitHub. |
| Como garantem que um usuário não vê os dados do outro? | O servidor confere, em toda consulta, de quem é cada linha (classe `AccessRules`). Há testes automáticos para isso. |
| Qual recurso nativo do aparelho vocês usam? | Notificação do fim do descanso, agendada no alarme do sistema (funciona com o app fechado), e câmera e galeria para a foto de perfil. |
| Onde estão as regras de negócio no código? | RN01, RN02 e RN04 em `RpcService`; RN03 em `waterGoal.ts`; RN05 em `AiService`. |
| Usaram IA para fazer o trabalho? | Sim, como apoio na programação, na revisão e na documentação, e isso está declarado no relatório. Cada um deve saber explicar a parte do código que apresentou. |
| Qual foi o defeito mais difícil? | O da IA que gravava só o primeiro exercício: a causa estava na ordem dos campos enviada à API, e não no app. |

## Para estudar antes

- **Igor:** ensaiar a apresentação inteira pelo menos duas vezes com o celular na mão, de preferência cronometrando. Treinar a demonstração até fazer sem pensar, e decorar as respostas da tabela acima.
- **Gabriel e Pedro:** mesmo sem falar na apresentação, a banca pode perguntar para cada um. Gabriel: requisitos R1 a R14 (`docs/conformidade-tecnica.md`), modelagem dos dados e o relatório de testes. Pedro: arquitetura, código nativo do Android, servidor e integração com a IA.
- **Combinar antes:** se a banca fizer uma pergunta técnica para o Igor que ele não souber responder, ele pode dizer "o Pedro desenvolveu essa parte e explica melhor". Mas o ideal é o Igor saber pelo menos as respostas curtas da tabela.
