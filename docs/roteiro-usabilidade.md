# Sessões de teste de usabilidade

Roteiro para as 5 sessões exigidas pelo documento norteador (seção 6.3): no mínimo 5 pessoas de fora da equipe, do público do aplicativo. Cada sessão leva de 15 a 20 minutos. Os resultados entram na tabela do fim de `docs/roteiro-de-testes.md` e na seção 6 do relatório técnico.

## Antes da sessão

- **Participante:** alguém que treina ou já treinou em academia e não participou do desenvolvimento. Anote só o primeiro nome (ou "P1", "P2"...), a idade aproximada e há quanto tempo treina.
- **Aparelho:** o celular do participante, com o APK instalado, ou o de um integrante. Abra o app uns 3 minutos antes: o servidor gratuito dorme e demora para acordar.
- **Conta:** o participante cria a própria conta na tarefa 1.
- **Consentimento:** explique que o teste avalia o aplicativo, não a pessoa, que ela pode parar quando quiser e que nada pessoal será publicado.
- **Papéis:** um integrante conduz e lê as tarefas; outro anota. Quem conduz não ajuda nem explica a tela; se a pessoa travar por mais de 2 minutos, a tarefa conta como "não concluída" e passa para a próxima.
- **Pensar em voz alta:** peça para a pessoa ir falando o que está pensando enquanto usa.

## Tarefas

Leia uma de cada vez, exatamente como está escrito.

| # | Tarefa | Concluída quando |
|---|---|---|
| T1 | "Crie uma conta no aplicativo." | A tela de treino aparece |
| T2 | "Monte o treino de segunda-feira com dois exercícios de peito." | Os dois exercícios aparecem na segunda, na aba Semana |
| T3 | "Hoje é dia de treino: faça de conta que fez a primeira série de um exercício, com 20 kg e 10 repetições." | A série aparece marcada e o descanso começa a contar |
| T4 | "Registre que você bebeu um copo de água." | A barra de hidratação aumenta |
| T5 | "Registre o seu almoço de hoje." | A refeição aparece no almoço |
| T6 | "Peça para a IA um treino de pernas para quarta-feira." | O cartão "Treino adicionado" aparece e o treino está na quarta |
| T7 | "Abra de novo a conversa que você teve com a IA." | A conversa reaparece pelo botão Conversas |
| T8 | "Troque a sua foto de perfil." | A foto nova aparece nas Configurações |

## O que anotar em cada tarefa

| Campo | Como preencher |
|---|---|
| Resultado | Concluída, concluída com ajuda ou não concluída |
| Tempo | Aproximado, em minutos |
| Erros | O que a pessoa tentou e não funcionou (toque no lugar errado, voltou de tela, etc.) |
| Frases ditas | Comentários em voz alta que mostram dúvida ou surpresa, entre aspas |

## Perguntas no fim

1. De 1 (muito difícil) a 5 (muito fácil), quão fácil foi usar o aplicativo?
2. O que foi mais difícil ou confuso?
3. O que você mais gostou?
4. Você usaria o aplicativo no seu treino? Por quê?

## Ficha da sessão

Copie uma por participante.

```
Participante: ____   Idade aprox.: ____   Treina há: ____   Data: __/__/2026
Aparelho: ____________________   Conduziu: ________   Anotou: ________

T1  [ ] concluída  [ ] com ajuda  [ ] não concluída   Tempo: ___  Observações: __________
T2  [ ] concluída  [ ] com ajuda  [ ] não concluída   Tempo: ___  Observações: __________
T3  [ ] concluída  [ ] com ajuda  [ ] não concluída   Tempo: ___  Observações: __________
T4  [ ] concluída  [ ] com ajuda  [ ] não concluída   Tempo: ___  Observações: __________
T5  [ ] concluída  [ ] com ajuda  [ ] não concluída   Tempo: ___  Observações: __________
T6  [ ] concluída  [ ] com ajuda  [ ] não concluída   Tempo: ___  Observações: __________
T7  [ ] concluída  [ ] com ajuda  [ ] não concluída   Tempo: ___  Observações: __________
T8  [ ] concluída  [ ] com ajuda  [ ] não concluída   Tempo: ___  Observações: __________

Facilidade (1 a 5): ___
Mais difícil: _______________________________________________
Mais gostou: ________________________________________________
Usaria? ____________________________________________________
```

## Depois das 5 sessões

1. Junte os problemas que apareceram em mais de uma sessão. Eles têm prioridade.
2. Para cada problema, decida: corrigir agora, registrar como limitação ou não corrigir (com o motivo). O documento norteador pede o registro das correções decorrentes das sessões.
3. Registre os problemas corrigidos como defeitos (D26 em diante) em `docs/roteiro-de-testes.md`, com severidade e correção.
4. Escreva a síntese na seção 6 do relatório: quem participou, taxa de conclusão por tarefa, nota média de facilidade, principais problemas e o que foi ajustado.
