# Relatório técnico final — rascunho

Rascunho do relatório da N2, na ordem do Apêndice A.2 do documento norteador. O que está escrito aqui foi conferido no repositório e no servidor hospedado em 02/12/2026. Os trechos entre colchetes dependem da equipe e precisam ser preenchidos antes de gerar o PDF (`PI2026-2_Kronos_N2.pdf`).

## 1. Atualização do documento de projeto e alterações de escopo

As seções 1 a 6 do documento de projeto (contexto, problema, objetivos, público-alvo, requisitos e regras de negócio) continuam válidas. As seções 7.1, 8 e 8.1 mudaram; o texto novo está em `docs/atualizacao-do-documento.md`.

Alterações de escopo desde a N1:

| Alteração | Motivo |
|---|---|
| A proposta inicial de Flutter com Firebase foi substituída por um aplicativo Android em Java, com a interface em React e TypeScript dentro de uma WebView e um backend Java embutido | [Rascunho, a confirmar pela equipe com o motivo real da decisão:] A interface já existia como aplicação web em React e TypeScript. Empacotá-la em um aplicativo Android nativo em Java permitiu reaproveitá-la sem reescrever as telas, e o código nativo cuida do que depende do aparelho: câmera, notificações, armazenamento e funcionamento sem internet pelo backend embutido. O resultado é um APK instalável, como exige a seção 4 do documento norteador, e não uma página web sem empacotamento |
| Inclusão do servidor em Spring Boot com PostgreSQL, com a mesma API do backend embutido | Atender à persistência remota (R6) e permitir squads entre aparelhos e a IA |
| O Kronos IA passou a rodar pelo servidor, com a API da Anthropic | A chave de acesso não pode ficar dentro do aplicativo (RNF04) |
| Inclusão de uma base de 873 exercícios em português (domínio público, CC0) | Sugerir nomes, mostrar como executar cada exercício e classificar o volume por grupo muscular |
| A entidade Recorde deixou de ser uma tabela | O recorde é calculado a partir das séries executadas (RN02), sem duplicar o dado |
| Exclusão de exercício passou a arquivar em vez de apagar | Preservar séries, recordes e sequência de quem já treinou o exercício |
| Notificação do fim do descanso e câmera implementadas no código nativo | Atender ao recurso nativo do dispositivo (R8) |

## 2. Funcionalidades implementadas e requisitos R1 a R14

O mapeamento completo, com a localização no código, está em `docs/conformidade-tecnica.md` (Apêndice C). Resumo por requisito funcional do documento de projeto:

| Requisito | Situação | Observação |
|---|---|---|
| RF01 Cadastro e autenticação, com perfis | Implementado | Administrador e membro do squad |
| RF02 Registro de treino com séries, repetições, carga e RPE | Implementado | |
| RF03 Sequência e recordes | Implementado | RN01 e RN02 |
| RF04 Progresso semanal | Implementado | Aba Progresso |
| RF05 Hidratação com meta e histórico de 7 dias | Implementado | RN03 |
| RF06 Refeições dentro de uma rotina alimentar | Implementado | Com favoritos e cópia do dia anterior |
| RF07 Kronos IA | Implementado no servidor | Só funciona com o aplicativo ligado ao servidor; as conversas ficam guardadas e podem ser reabertas |
| RF08 Squads com convite por código | Implementado | RN04 |
| RF09 Metas pessoais (água, calorias e proteína) | Implementado | |
| RF10 Tema claro e escuro | Implementado | |
| RF11 Persistência local e sincronização | Implementado | SQLite no modo local; fila offline no modo servidor |

## 3. Telas e fluxos principais

As capturas abaixo foram feitas em 02/12/2026 com o aplicativo ligado ao servidor hospedado, numa janela do tamanho de um celular (412 × 915 pixels), usando as contas de teste da seção 9. [Se a equipe tirar as capturas no aparelho físico, substituir estas.]

| | |
|---|---|
| ![Login](capturas/01-login.png) Figura 1 — Login | ![Cadastro](capturas/02-cadastro.png) Figura 2 — Cadastro |
| ![Treino — Hoje](capturas/03-treino-hoje.png) Figura 3 — Treino, aba Hoje | ![Treino — Semana](capturas/04-treino-semana.png) Figura 4 — Treino, aba Semana |
| ![Novo exercício](capturas/05-novo-exercicio-busca.png) Figura 5 — Inclusão de exercício com busca na base | ![Treino — Progresso](capturas/06-treino-progresso.png) Figura 6 — Treino, aba Progresso |
| ![Dieta — Hidratação](capturas/07-dieta-hidratacao.png) Figura 7 — Dieta, Hidratação | ![Dieta — Refeições](capturas/08-dieta-refeicoes.png) Figura 8 — Dieta, Refeições |
| ![Dieta — Corpo](capturas/09-dieta-corpo.png) Figura 9 — Dieta, Corpo | ![Kronos IA](capturas/10-ia-inicio.png) Figura 10 — Kronos IA |
| ![Conversa com a IA](capturas/11-ia-conversa.png) Figura 11 — Conversa com o Kronos IA | ![Histórico de conversas](capturas/12-ia-historico.png) Figura 12 — Histórico de conversas |
| ![Configurações do administrador](capturas/13-configuracoes-admin.png) Figura 13 — Equipe vista pelo administrador: código de convite e remoção de membros | ![Configurações do membro](capturas/14-configuracoes-membro.png) Figura 14 — Equipe vista pelo membro, sem os controles de administrador (RN04) |

| Tela | O que o usuário faz |
|---|---|
| Login e cadastro | Cria a conta ou entra com e-mail e senha |
| Treino — Hoje | Vê o treino do dia, registra cargas, marca séries, acompanha o descanso e a sequência |
| Treino — Semana | Monta o plano: inclui, edita e exclui exercícios de cada dia |
| Treino — Progresso | Acompanha a semana, o volume por grupo muscular e a evolução das cargas |
| Dieta — Hidratação | Registra água e acompanha a meta do dia e os últimos 7 dias |
| Dieta — Refeições | Registra refeições na rotina alimentar e acompanha calorias e macronutrientes |
| Dieta — Corpo | Registra peso e medidas e vê a tendência |
| Kronos IA | Pede um treino ou um ajuste em linguagem natural e reabre conversas anteriores |
| Configurações | Edita perfil e foto, cria ou entra em squad, gerencia convite e membros, sai da conta |

Fluxo principal: o usuário entra, monta o plano na aba Semana (ou pede ao Kronos IA), executa o treino na aba Hoje marcando as séries e acompanha a evolução na aba Progresso.

## 4. Arquitetura implementada e decisões técnicas

A descrição completa e o esquema da Figura 2 estão em `docs/atualizacao-do-documento.md`. Decisões que merecem justificativa na arguição:

- **Dois backends com a mesma API.** O backend embutido (Java, NanoHTTPD e SQLite) faz o aplicativo funcionar sem internet e sem servidor. O servidor (Spring Boot e PostgreSQL) acrescenta squads entre aparelhos e a IA. Como as rotas são as mesmas, a interface não muda: só o endereço da API, definido no build.
- **Interface em WebView.** A interface em React é empacotada nos arquivos do aplicativo e servida pelo backend embutido. O que depende do aparelho é feito em código nativo: câmera e galeria (`PhotoPicker`), notificação (`RestNotifier`), botão voltar e barras do sistema (`MainActivity`).
- **API genérica de consulta com validação.** `QueryService` aceita operações sobre uma lista fechada de tabelas e colunas. No servidor, `AccessRules` restringe cada consulta aos dados que o usuário pode ver.
- **Regras de negócio no backend.** RN01, RN02 e RN04 ficam em `RpcService`, nos dois backends, para valerem independentemente da tela.
- **Fila de registros sem conexão.** Cada registro de série passa por `offlineQueue.ts`: sem rede, fica guardado no aparelho e sobe quando a conexão volta.
- **Fim do descanso por alarme do sistema.** A contagem da tela para quando o aplicativo sai da frente; por isso o aviso é agendado no sistema (`AlarmManager`) e não depende da tela.
- **Chave da IA só no servidor.** O aplicativo nunca recebe a chave; ele chama `/api/ai` com a sessão do usuário.

## 5. Relatório de testes

Em `docs/roteiro-de-testes.md`: testes automatizados (137 no total: 48 do servidor, 69 da interface e 20 do aplicativo Android), roteiro de testes funcionais com resultado esperado e obtido e registro de 25 defeitos, com severidade e correção.

## 6. Sessões de usabilidade

[A preencher pela equipe depois das 5 sessões, seguindo `docs/roteiro-usabilidade.md`: quem participou (perfil, sem dados pessoais), taxa de conclusão de cada tarefa, nota média de facilidade, principais problemas observados e os ajustes feitos por causa deles.]

## 7. Limitações e evolução

Limitações identificadas:

- O servidor usa o plano gratuito do Render: dorme após 15 minutos sem uso e o banco expira 30 dias depois de criado (31/12/2026).
- No modo local, os squads só funcionam entre contas do mesmo aparelho e a IA fica desligada.
- No modo local, a API interna não separa os dados de contas diferentes do mesmo aparelho (defeito D23 do relatório de testes).
- As telas de treino estão concentradas em um único arquivo (`src/App.tsx`), o que dificulta a manutenção.
- A notificação do fim do descanso depende de o usuário permitir notificações (Android 13 ou mais recente).
- [Limitações observadas no teste em aparelho físico e nas sessões de usabilidade.]

Proposições de evolução:

- Dividir `src/App.tsx` em componentes por aba.
- Sincronizar os dados do modo local com o servidor quando o usuário criar uma conta remota.
- Publicar o aplicativo em loja e assinar o pacote de release.
- Lembretes de hidratação e de treino por notificação.

## 8. Declaração de uso de ferramentas de inteligência artificial

[Texto a confirmar e completar pela equipe. O documento norteador (seção 9.1) exige a declaração com as finalidades de uso, e a arguição pode pedir a explicação de qualquer trecho do código.]

A equipe utilizou um assistente de inteligência artificial generativa (Claude, da Anthropic) como apoio nas seguintes finalidades:

- revisão do código e busca de defeitos, com a escrita dos testes automatizados que reproduzem cada defeito;
- implementação de correções e de partes do servidor, do backend embutido e da interface;
- redação de documentação técnica (arquivos README, mensagens de commit e rascunhos deste relatório e do relatório de testes).

[Completar: quais partes foram escritas diretamente pelos integrantes, como o conteúdo gerado foi revisado e quem responde por cada parte na arguição.]

O próprio aplicativo também usa inteligência artificial como funcionalidade (Kronos IA, pela API da Anthropic), o que é descrito nas seções 2 e 4.

## 9. Instalação, execução e administração

- **Instalação do aplicativo (Android 8 ou mais recente):**
  1. Copiar o arquivo `Kronos-1.0.0.apk` para o celular (por cabo, Google Drive ou WhatsApp, enviado como documento).
  2. Abrir o arquivo. O Android pede para permitir a instalação de fontes desconhecidas para o aplicativo usado para abrir o APK; é preciso permitir.
  3. Se o Play Protect avisar que o aplicativo não foi verificado, tocar em "Instalar mesmo assim": o pacote não está publicado em loja.
  4. Abrir o Kronos e entrar com uma das contas abaixo ou criar uma conta nova. O primeiro acesso depois de um tempo parado pode levar até 2 minutos (ver "Servidor").
  5. No Android 13 ou mais recente, aceitar a permissão de notificações quando ela aparecer, para receber o aviso do fim do descanso.
- **Geração do APK:** `npm install` na raiz e `gradlew assembleDebug` na pasta `android/`. Detalhes em `README.md` e `android/README.md`.
- **Servidor:** hospedado no Render, em `https://kronos-server.onrender.com` (verificação em `/api/health`). No plano gratuito ele dorme após 15 minutos sem uso, e o primeiro acesso pode levar um minuto ou mais. Execução local, variáveis de ambiente e hospedagem em `server/README.md`.
- **Administração:** as tabelas do servidor são criadas pelas migrações na primeira execução; a chave da IA é definida pela variável `ANTHROPIC_API_KEY`.

Credenciais de teste por perfil:

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador do squad | `admin@kronos.example` | [incluir só no PDF: o repositório é público] |
| Membro do squad | `membro@kronos.example` | [incluir só no PDF: o repositório é público] |

O APK da entrega está ligado ao servidor. Em um APK gerado no modo local não há contas prontas: cada aparelho começa vazio e a conta é criada na primeira abertura.
