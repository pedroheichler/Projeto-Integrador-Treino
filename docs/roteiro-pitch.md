# Roteiro do pitch — Kronos (5 minutos)

Fala do Igor, slide por slide, para os 7 slides do "Kronos — Pitch de Negócio". O tempo de cada slide está entre parênteses; somados, dão 5 minutos. O texto é para ser dito com as próprias palavras, não lido.

Gabriel e Pedro ficam ao lado: a banca pode fazer perguntas a qualquer um dos três.

## Slide 1 — Capa (30 s)

> "Boa tarde. Nós somos a equipe Kronos: eu sou o Igor, e estes são o Gabriel e o Pedro. O Kronos junta treino, dieta e squad no mesmo app. É um aplicativo Android para organizar os treinos da semana, registrar séries e cargas e acompanhar a dieta, a hidratação e as medidas do corpo."

## Slide 2 — O problema (45 s)

> "Hoje, quem treina vive em vários apps. O treino fica num lugar: as séries e as cargas vão para um caderno, uma planilha ou um app de treino. A dieta fica em outro: refeições, água e medidas espalhadas em apps diferentes. E quem treina sozinho perde a motivação e não tem com quem comparar o próprio progresso."

## Slide 3 — A solução (45 s)

> "O Kronos reúne tudo em um só app. No treino, a pessoa monta o plano da semana, escolhe os exercícios, registra séries e cargas durante a sessão e acompanha a sequência de dias treinados e o progresso. Na dieta, registra a água, as refeições, a rotina alimentar com os favoritos, o peso e as medidas. Nos squads, cria um grupo ou entra com um código e treina junto com os amigos. E tem o Kronos IA: a pessoa pede em português, por exemplo 'monte um treino de pernas para quarta', e o treino entra no plano. A IA também analisa uma refeição pela foto e escreve o resumo da semana."

## Slide 4 — Produto (1 min)

> "O beta já está funcionando no Android. É um app nativo em Java, com um backend próprio dentro do app: um servidor HTTP com banco SQLite, por isso funciona mesmo sem internet. A interface é feita em React com TypeScript e vai empacotada no app por uma WebView. A conta é segura: no cadastro e no login, a senha é guardada só em hash, com PBKDF2, e a sessão usa um token. E tem a nuvem: um servidor em Spring Boot com PostgreSQL guarda os dados fora do celular e liga o squad entre aparelhos diferentes. A IA é chamada por esse servidor, então a chave nunca vai para dentro do app."

Se der tempo, mostrar o app no celular por uns 20 segundos: a tela Hoje com o treino do dia e o cartão "Treino adicionado" depois de pedir um treino à IA.

## Slide 5 — Modelo de negócio (1 min)

> "Isto é uma proposta de como o Kronos pode gerar receita, em três frentes. O básico é grátis: treino e dieta. A IA fica no Premium, por R$ 19,90 por mês ou R$ 149,90 por ano, com o chat, a análise de comida e o resumo semanal. Faz sentido ela ser paga, porque cada pergunta à IA tem custo para nós. E a terceira frente são as parcerias: academias, personal trainers e nutricionistas acompanhando os alunos pelos squads."

## Slide 6 — Próximos passos (45 s)

> "Para ir do beta ao produto, temos quatro passos, e nenhum deles está no app ainda. Primeiro, publicar na Play Store, para qualquer pessoa instalar. Segundo, fotos dos exercícios: uma imagem de cada um mostrando a postura correta. Terceiro, vídeos curtos ensinando como executar cada exercício. E quarto, trocar as telas da WebView por telas em Java, uma de cada vez."

## Slide 7 — Encerramento (15 s)

> "Treino, dieta e squad: o progresso todo no mesmo lugar. O código está no GitHub, no endereço da tela. Obrigado, e estamos à disposição para perguntas."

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
