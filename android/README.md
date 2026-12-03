# Kronos — App Android

App Android em Java que roda o Kronos. O backend também é Java e roda dentro do próprio app, com os dados no aparelho. Para usar o servidor no lugar dele, veja [../server/README.md](../server/README.md).

```
┌──────────────── App Android (Java) ─────────────────┐
│  MainActivity ── WebView ──► http://127.0.0.1:8765  │
│                                  │                  │
│  ApiServer (NanoHTTPD)  ◄────────┘                  │
│   ├─ /           → frontend React (assets/www)      │
│   ├─ /api/auth   → AuthService   (cadastro/login)   │
│   ├─ /api/query  → QueryService  (CRUD genérico)    │
│   ├─ /api/rpc/*  → RpcService    (regras de negócio)│
│   └─ /api/files  → fotos de perfil e de squad       │
│                         │                           │
│                    SQLite (Database)                │
└─────────────────────────────────────────────────────┘
```

## Como rodar

1. Na raiz do projeto: `npm install`
2. Abra a pasta `android/` no Android Studio e clique em **Run**.

O Gradle roda o `npm run build:android` sozinho quando algum arquivo do frontend muda. O resultado vai para `app/src/main/assets/www`.

Pela linha de comando: `cd android` e depois `gradlew assembleDebug`. O APK sai em `app/build/outputs/apk/debug/`.

## O que funciona no modo local

- Cadastro e login (senha guardada como hash PBKDF2, sessão por token)
- Treino: plano da semana, exercícios, séries/cargas, sessão de treino, progresso
- Sequência de dias: só conta o dia com o treino concluído por inteiro (RN01)
- Recordes: série concluída de maior carga e, no empate, mais repetições (RN02)
- Dieta: água, refeições, rotina alimentar, favoritos, peso e medidas
- Squads: criar e entrar por código; o admin gera ou revoga o código e remove membros (RN04)
- Fotos de perfil e de squad, pela câmera ou pela galeria
- Notificação no fim do descanso entre as séries, mesmo com o app em segundo plano

No modo local os squads só funcionam entre contas do mesmo aparelho, porque o banco fica nele, e a IA fica desligada (a chave da IA não pode ir dentro do app). Os dois passam a funcionar com o app ligado ao servidor.

## Estrutura do código Java

| Arquivo | Função |
|---|---|
| `KronosApplication` | Sobe o backend quando o app abre |
| `MainActivity` | WebView com o frontend, botão voltar, barras do sistema e a ligação com os recursos do aparelho |
| `PhotoPicker` | Câmera e galeria para os campos de foto da interface |
| `NativeBridge` | O que a interface pode pedir ao aparelho (disponível na página como `KronosNative`) |
| `RestNotifier` e `RestAlarmReceiver` | Alarme e notificação do fim do descanso entre as séries |
| `backend/ApiServer` | Servidor HTTP: rotas da API, fotos e arquivos do frontend |
| `backend/Database` | Esquema SQLite (tabelas do app) |
| `backend/AuthService` | Cadastro, login, logout, validação de token |
| `backend/QueryService` | select/insert/update/upsert/delete com filtros, validando tabelas e colunas |
| `backend/RpcService` | Regras de negócio: sequência, recordes, convite e membros do squad, sessão de treino, dieta |

## Testes

```
gradlew testDebugUnitTest
```

São 20 testes que rodam no computador, sem emulador (Robolectric): o alarme e a notificação do fim do descanso, a escolha entre câmera e galeria e a ligação da tela com a interface.

Se o projeto estiver numa pasta com acento no caminho (ex: `C:\Programação\...`), o Gradle não encontra as classes de teste no Windows. Nesse caso, aponte uma letra de unidade para a pasta e rode por ela:

```
subst K: "C:\caminho\com\acento\Treino"
K:
cd android
gradlew testDebugUnitTest
```

## Desenvolvendo o frontend com hot reload

Com o app aberto no emulador, rode:

```
adb forward tcp:8765 tcp:8765
npm run dev
```

O Vite repassa `/api` para o backend do emulador.

## Ligado ao servidor

Com o arquivo `.env.android` na raiz do projeto apontando para o servidor, a interface passa a falar com ele em vez do backend embutido:

```
VITE_API_URL=https://seu-endereco/api
```

O Gradle refaz a interface quando esse arquivo muda. O backend embutido continua no app, só deixa de ser chamado.

## Gerar o APK de release assinado

1. Crie a chave de assinatura uma única vez (guarde o arquivo e as senhas: sem eles não dá para atualizar o app depois):

   ```
   keytool -genkeypair -v -keystore android/kronos-release.jks -alias kronos -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Crie o arquivo `android/keystore.properties` (ele não vai para o repositório):

   ```
   storeFile=kronos-release.jks
   storePassword=senha-do-arquivo
   keyAlias=kronos
   keyPassword=senha-da-chave
   ```

3. Gere o APK: `cd android` e depois `gradlew assembleRelease`. Ele sai em `app/build/outputs/apk/release/`.

Sem o `keystore.properties`, o `assembleRelease` gera um APK sem assinatura, que o Android não instala.
