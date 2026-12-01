# Relatório técnico final — rascunho

Rascunho do relatório da N2, na ordem do Apêndice A.2 do documento norteador. O que está escrito aqui foi conferido no repositório em 30/11/2026. Os trechos entre colchetes dependem da equipe e precisam ser preenchidos antes de gerar o PDF (`PI2026-2_Kronos_N2.pdf`).

## 1. Atualização do documento de projeto e alterações de escopo

As seções 1 a 6 do documento de projeto (contexto, problema, objetivos, público-alvo, requisitos e regras de negócio) continuam válidas. As seções 7.1, 8 e 8.1 mudaram; o texto novo está em `docs/atualizacao-do-documento.md`.

Alterações de escopo desde a N1:

| Alteração | Motivo |
|---|---|
| A proposta inicial de Flutter com Firebase foi substituída por um aplicativo Android em Java, com a interface em React e TypeScript dentro de uma WebView e um backend Java embutido | [Justificativa da equipe: a decisão foi tomada antes da N1 e está na seção 8 do documento de projeto] |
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
| RF07 Kronos IA | Implementado no servidor | Só funciona com o aplicativo ligado ao servidor |
| RF08 Squads com convite por código | Implementado | RN04 |
| RF09 Metas pessoais (água, calorias e proteína) | Implementado | |
| RF10 Tema claro e escuro | Implementado | |
| RF11 Persistência local e sincronização | Implementado | SQLite no modo local; fila offline no modo servidor |

## 3. Telas e fluxos principais

[Inserir uma captura de cada tela, tirada no aparelho.]

| Tela | O que o usuário faz |
|---|---|
| Login e cadastro | Cria a conta ou entra com e-mail e senha |
| Treino — Hoje | Vê o treino do dia, registra cargas, marca séries, acompanha o descanso e a sequência |
| Treino — Semana | Monta o plano: inclui, edita e exclui exercícios de cada dia |
| Treino — Progresso | Acompanha a semana, o volume por grupo muscular e a evolução das cargas |
| Dieta — Hidratação | Registra água e acompanha a meta do dia e os últimos 7 dias |
| Dieta — Refeições | Registra refeições na rotina alimentar e acompanha calorias e macronutrientes |
| Dieta — Corpo | Registra peso e medidas e vê a tendência |
| Kronos IA | Pede um treino ou um ajuste em linguagem natural |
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

Em `docs/roteiro-de-testes.md`: testes automatizados (125 no total: 44 do servidor, 61 da interface e 20 do aplicativo Android), roteiro de testes funcionais com resultado esperado e obtido e registro de 23 defeitos, com severidade e correção.

## 6. Sessões de usabilidade

[A preencher pela equipe, com base na tabela do fim de `docs/roteiro-de-testes.md`: quem participou, o que foi observado e quais ajustes foram feitos.]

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

- **Instalação do aplicativo:** copiar o arquivo APK para o celular e abrir; o Android pede para permitir a instalação de fontes desconhecidas.
- **Geração do APK:** `npm install` na raiz e `gradlew assembleDebug` na pasta `android/`. Detalhes em `README.md` e `android/README.md`.
- **Servidor:** hospedado no Render, em `https://kronos-server.onrender.com` (verificação em `/api/health`). No plano gratuito ele dorme após 15 minutos sem uso, e o primeiro acesso pode levar um minuto ou mais. Execução local, variáveis de ambiente e hospedagem em `server/README.md`.
- **Administração:** as tabelas do servidor são criadas pelas migrações na primeira execução; a chave da IA é definida pela variável `ANTHROPIC_API_KEY`.

Credenciais de teste por perfil:

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador do squad | `admin@kronos.example` | [incluir só no PDF: o repositório é público] |
| Membro do squad | `membro@kronos.example` | [incluir só no PDF: o repositório é público] |

O APK da entrega está ligado ao servidor. Em um APK gerado no modo local não há contas prontas: cada aparelho começa vazio e a conta é criada na primeira abertura.
