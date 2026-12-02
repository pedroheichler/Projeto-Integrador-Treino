# Kronos — Treino e Dieta

Aplicativo Android para organizar treinos semanais (sozinho ou em squad), registrar séries e cargas, acompanhar dieta, hidratação e medidas corporais, e montar ou ajustar treinos com um assistente de IA.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `android/` | App Android em Java: WebView e backend embutido (servidor HTTP + SQLite) |
| `src/` | Interface (React + TypeScript), empacotada dentro do app |
| `server/` | Servidor em Spring Boot + PostgreSQL, com a mesma API do backend embutido |
| `public/` | Ícone e arquivos estáticos |

Detalhes de cada parte: [android/README.md](android/README.md) e [server/README.md](server/README.md).

## Dois modos de uso

O app fala sempre com a mesma API. O que muda é onde ela roda:

| | Modo local (padrão) | Ligado ao servidor |
|---|---|---|
| Onde ficam os dados | No próprio aparelho (SQLite) | No servidor (PostgreSQL) |
| Squads | Só entre contas do mesmo aparelho | Entre celulares diferentes |
| Kronos IA | Desligado | Ligado |
| Sem internet | Funciona sempre | Abre com a última cópia do plano; o que for registrado sobe quando a conexão voltar |
| Configuração | Nenhuma | Arquivo `.env.android` com o endereço do servidor |

## Requisitos

- Node.js 20 ou mais recente
- Android Studio (JDK 17+ e Android SDK 36)

## Instalação e execução

```bash
npm install
```

Abra a pasta `android/` no Android Studio e clique em **Run** (emulador ou celular com depuração USB). O build do Gradle compila a interface automaticamente.

Pela linha de comando:

```bash
cd android
./gradlew assembleDebug        # Windows: gradlew.bat assembleDebug
```

O APK sai em `android/app/build/outputs/apk/debug/app-debug.apk`.

## Ligar o app ao servidor

1. Coloque o servidor no ar (passo a passo em [server/README.md](server/README.md)).
2. Na raiz do projeto, copie `.env.example` para `.env.android` e informe o endereço:

   ```
   VITE_API_URL=https://seu-endereco/api
   ```

3. Gere o app de novo.

Sem o arquivo `.env.android`, o app usa o modo local e nenhuma variável é necessária.

## Testes

```bash
npm run lint                                  # checagem de tipos da interface
npm test                                      # 69 testes da interface: fila offline, séries, descanso, dieta, IA e histórico
cd server && ./gradlew test                   # 48 testes do servidor, incluindo as regras RN01 a RN05
cd android && ./gradlew testDebugUnitTest     # 20 testes do app: câmera, notificação e ligação com a interface
```

## Recursos do aparelho

| Recurso | Onde é usado | Código |
|---|---|---|
| Notificação | Avisa o fim do descanso entre as séries, mesmo com o app em segundo plano ou a tela apagada | `RestNotifier`, `RestAlarmReceiver`, `NativeBridge` |
| Câmera | Foto de perfil, foto do squad e foto da refeição para a IA | `PhotoPicker` |
| Arquivos | Escolha de foto da galeria; as fotos enviadas ficam na área de arquivos do app | `PhotoPicker`, `ApiServer` |

O app não declara a permissão de câmera: a foto é tirada pelo aplicativo de câmera do aparelho e gravada num arquivo do próprio app. A permissão de notificação é pedida no primeiro descanso (Android 13 ou mais recente).

## Regras de negócio

| Regra | Onde está |
|---|---|
| RN01: a sequência só conta o dia em que todos os exercícios do treino foram concluídos | `RpcService` (`completed_training_days`) |
| RN02: recorde é a série concluída de maior carga; no empate, a de mais repetições | `RpcService` (`exercise_personal_records`) |
| RN03: meta de água sugerida pelo peso (35 ml/kg), editável | Tela de Dieta (`src/components/Dieta.tsx`) |
| RN04: só o admin gera ou revoga o código de convite e remove membros | `RpcService` e `AccessRules` |
| RN05: a IA só sugere ajuste de carga em exercício com 3 ou mais execuções registradas | `AiService` (servidor) |

As regras RN01, RN02 e RN04 existem nos dois backends: `android/.../backend/RpcService.java` e `server/.../rules/RpcService.java`.

## Base de exercícios

O app traz uma base com 873 exercícios em português, cada um com músculos trabalhados, equipamento, nível e passo a passo. Ela é usada em três lugares:

- **Sugestões ao digitar:** ao criar ou editar um exercício, o campo de nome sugere exercícios da base (por nome, músculo ou equipamento). O nome continua livre.
- **Como fazer:** no treino do dia, os exercícios que estão na base mostram o passo a passo e os músculos trabalhados.
- **Volume por grupo muscular:** o gráfico da aba Progresso usa os músculos registrados na base; para nomes digitados à mão, continua usando o palpite pelo nome.

A base fica em `public/exercicios.json` e vai dentro do app, então funciona sem internet. Ela só é carregada quando alguma tela precisa dela.

**Fonte:** [gugeldev/exercicios-bd-ptbr](https://github.com/gugeldev/exercicios-bd-ptbr), tradução para o português do [free-exercise-db](https://github.com/yuhonas/free-exercise-db). Licença CC0 1.0 (domínio público). As imagens do projeto original não foram incluídas, porque não têm a mesma licença dos dados.

Para atualizar a base (a versão usada fica registrada no próprio arquivo):

```bash
node scripts/importar-exercicios.mjs            # versão fixada no script
node scripts/importar-exercicios.mjs <commit>   # outra versão do repositório de origem
```
