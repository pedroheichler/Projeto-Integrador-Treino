# Apêndice B — Distribuição de responsabilidades e acompanhamento

Ficha do documento norteador, preenchida com o que está registrado no repositório. Os campos entre colchetes dependem da equipe: confira as atribuições antes de entregar.

| Campo | Preenchimento |
|---|---|
| Nome da equipe | Kronos |
| Domínio do problema | Acompanhamento de treino de musculação e de dieta, individual ou em grupo (squad) |
| Pilha tecnológica adotada | Aplicativo Android em Java com interface em React e TypeScript (WebView) e backend embutido com SQLite; servidor em Spring Boot com PostgreSQL; API da Anthropic para o Kronos IA |
| Endereço do repositório | https://github.com/pedroheichler/Projeto-Integrador-Treino |
| Ciclo de referência | N2 — 2º bimestre de 2026/2 |

| Integrante | Matrícula | Atribuições no ciclo | Situação |
|---|---|---|---|
| Pedro Henrique Martins Eichler | [matrícula] | Responsável pelo repositório; desenvolvimento do aplicativo Android, da interface, do servidor e da hospedagem; testes automatizados | [Concluído] |
| Gabriel Vital Al Jawabri | [matrícula] | Documentação e modelagem; [completar: o que fez no ciclo] | [Concluído] |
| Igor Cabral Muniz do Patrocínio | [matrícula] | Coordenação da equipe; [completar: o que fez no ciclo] | [Concluído] |

## Registro do ciclo

| Concluído no ciclo | Replanejado para o ciclo seguinte | Impedimentos identificados |
|---|---|---|
| Aplicativo com os requisitos R1 a R14; servidor hospedado no Render; Kronos IA com a API real e histórico de conversas; notificação do fim do descanso e câmera no código nativo; 137 testes automatizados; roteiro de testes com 38 casos e 25 defeitos registrados | Divisão de `src/App.tsx` em componentes; publicação em loja; lembretes por notificação | Emulador Android indisponível no computador de desenvolvimento (virtualização desligada), o que levou aos testes por Robolectric e no navegador; plano gratuito da hospedagem, que dorme após 15 minutos sem uso e tem banco que expira em 31/12/2026 |

| Coordenador da equipe | Validação do docente responsável |
|---|---|
| Igor Cabral Muniz do Patrocínio | |
