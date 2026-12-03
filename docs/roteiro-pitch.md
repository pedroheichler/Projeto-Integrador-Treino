# Roteiro do pitch — Kronos (5 minutos)

Fala do Igor, slide por slide, para os 7 slides do "Kronos — Pitch de Negócio". O tempo de cada slide está entre parênteses; somados, dão 5 minutos. O texto é para ser dito com as próprias palavras, não lido.

Gabriel e Pedro ficam ao lado: a banca pode fazer perguntas a qualquer um dos três.

## Slide 1 — Capa (30 s)

> "Boa tarde. Nós somos a equipe Kronos: eu sou o Igor, e estes são o Gabriel e o Pedro. O Kronos é um aplicativo Android que junta treino, dieta e treino em grupo no mesmo lugar."

## Slide 2 — O problema (45 s)

> "Quem treina hoje vive pulando de app em app. As séries e as cargas ficam num caderno, numa planilha ou num app de treino. A dieta, a água e as medidas ficam em outros aplicativos. E quem treina sozinho perde motivação, porque não tem com quem comparar o próprio progresso. No fim, a pessoa não sabe se está evoluindo."

## Slide 3 — A solução (45 s)

> "O Kronos reúne tudo isso. No treino, a pessoa monta o plano da semana, registra cada série com carga e repetições, acompanha a sequência de dias treinados e os recordes. Na dieta, registra água, refeições, peso e medidas, e vê a evolução num gráfico. E com os squads, cria um grupo ou entra com um código de convite e treina junto com os amigos, todos com o mesmo plano. Além disso, tem o Kronos IA: a pessoa pede em português, por exemplo, 'monta um treino de pernas para quarta', e o treino já entra no plano."

## Slide 4 — Produto (1 min)

> "O aplicativo já está funcionando no Android. Ele é um app nativo em Java, com um servidor e um banco SQLite dentro do próprio celular, então funciona mesmo sem internet. As telas são feitas em React e TypeScript. A conta é protegida: a senha nunca é guardada como texto, só como hash, e cada usuário só enxerga os próprios dados."

Se der tempo, mostrar o app no celular por uns 20 segundos: a tela Hoje com o treino do dia e o cartão "Treino adicionado" depois de pedir um treino à IA.

## Slide 5 — Modelo de negócio (1 min)

> "Como o Kronos se sustenta? O básico é gratuito: treino e dieta. A inteligência artificial fica no plano Premium, por R$ 19,90 por mês ou R$ 149,90 por ano: o chat que monta treinos, a análise de comida e o resumo semanal. A IA é o que tem custo para nós, porque cada pergunta usa um serviço pago, então faz sentido ela estar no plano pago. E o terceiro caminho são parcerias: academias, personal trainers e nutricionistas usando os squads para acompanhar os alunos."

## Slide 6 — Próximos passos (45 s)

> "Os próximos passos para virar produto: colocar uma imagem de cada exercício mostrando a postura correta, depois vídeos curtos de execução, e trocar aos poucos as telas para Java nativo, uma de cada vez."

**Atenção — o item 1 do slide está desatualizado.** O servidor em Spring Boot com PostgreSQL **já foi feito e está no ar**: é ele que guarda os dados fora do celular, permite o squad entre celulares diferentes e roda a IA. Duas opções:

- **Melhor:** trocar o item 1 do slide por outro próximo passo, como "Publicar na Play Store" ou "Lembretes de treino e de água".
- **Se não der para mexer no slide,** dizer: "O primeiro item, o servidor, nós já concluímos: ele está no ar e é o que permite o squad entre celulares e a IA."

## Slide 7 — Encerramento (15 s)

> "O Kronos coloca treino, dieta e squad no mesmo lugar. O código está todo no GitHub, no endereço da tela. Obrigado, e estamos à disposição para perguntas."

## Perguntas prováveis da banca

| Pergunta | Resposta curta |
|---|---|
| Por que WebView e não Flutter ou React Native? | [Confirmar o motivo real da equipe.] A interface já existia em React; empacotar num app Android nativo em Java permitiu reaproveitá-la e usar os recursos do aparelho em código nativo. |
| Funciona sem internet? | Sim. O app tem um servidor com banco dentro do próprio celular. O que for registrado sem conexão fica guardado e sobe quando a internet volta. |
| Onde fica a chave da IA? | Só no servidor. O app pede para o servidor, e a chave nunca vai para o celular nem para o GitHub. |
| Que recurso do celular vocês usam? | A notificação do fim do descanso, que chega mesmo com o app fechado, e a câmera e a galeria para a foto de perfil. |
| Quais são as regras de negócio? | Sequência só conta com o treino do dia completo; recorde é a série de maior carga; meta de água de 35 ml por kg; só o administrador gerencia o squad; a IA só sugere aumentar a carga depois de 3 treinos registrados do exercício. |
| Como vocês testaram? | 137 testes automatizados, um roteiro com 38 casos de teste, 25 defeitos registrados e corrigidos e as sessões com usuários de fora da equipe. |
| De onde veio o preço do Premium? | [Confirmar com a equipe como chegaram a R$ 19,90.] |
| Usaram IA para fazer o trabalho? | Sim, como apoio na programação, na revisão e na documentação, e isso está declarado no relatório. |
