# Ambientes de desenvolvimento e produção (ATP-70)

Separação explícita entre **development** e **production** no Mobile. A API correspondente vive em `autotrack-api` (porta `3333` local / Render em produção).

## Ambientes

| Ambiente | API | Identidade do app |
| --- | --- | --- |
| **development** | `http://localhost:3333` (ou IP/túnel) | `AutoTrack Dev`, package/bundle `*.dev`, scheme `autotrackmobile-dev` |
| **production** | `https://autotrack-api-5r68.onrender.com` | `AutoTrack`, `com.autotrack.mobile`, scheme `autotrackmobile` |

Não há fallback silencioso entre ambientes nem para mock. `EXPO_PUBLIC_API_MOCK=true` precisa ser explícito.

## Variáveis

| Variável | Papel |
| --- | --- |
| `APP_VARIANT` | Seleciona identidade nativa no `app.config.ts` (`development` \| `production`) |
| `EXPO_PUBLIC_APP_ENV` | Espelho runtime (`development` \| `production`) |
| `EXPO_PUBLIC_API_URL` | Base da API **sem** `/v1` |
| `EXPO_PUBLIC_API_MOCK` | Mock de perfil só quando `true` |
| `EXPO_PUBLIC_API_TIMEOUT_MS` | Timeout Axios |

Validação fail-fast (`src/config/appEnvironment.ts`):

- URL ausente/inválida → erro claro
- **production** exige HTTPS e rejeita localhost / `10.0.2.2` / LAN

## Como rodar

```bash
# Desenvolvimento (padrão)
cp .env.example .env   # ajuste Firebase / Google
npm run start:dev

# Conferir config pública embutida
npx expo config --type public
```

Perfis EAS (`eas.json`):

```bash
# Development client (internal)
bunx eas-cli build --profile development

# Produção (EXPO_PUBLIC_API_URL deve vir do environment `production` no Expo dashboard)
bunx eas-cli build --profile production
```

Defina `EXPO_PUBLIC_API_URL` (e Firebase) no [dashboard de Environment variables](https://docs.expo.dev/eas/environment-variables/) por ambiente EAS — **não** cole a URL de produção no perfil `development` nem localhost no `production`.

## Localhost no dispositivo

| Alvo | URL |
| --- | --- |
| iOS Simulator | `http://localhost:3333` |
| Android Emulator | `http://localhost:3333` (o cliente reescreve para `10.0.2.2`) |
| Aparelho físico | `http://<IP-LAN>:3333` ou `npx expo start --tunnel` + API acessível |

HTTP cleartext e ATS local networking ficam **somente** em builds `development` (`expo-build-properties` + `NSAllowsLocalNetworking`). Produção é HTTPS.

## Indicador visual

Builds de desenvolvimento mostram um badge discreto `DEV` (`EnvironmentBadge`). Produção não exibe rótulos técnicos de ambiente.

## Firebase

Hoje o mobile usa um único conjunto `EXPO_PUBLIC_FIREBASE_*`. Avaliar projetos Firebase distintos por ambiente (ou justificar um só) e garantir que o ID token de um ambiente só seja aceito pela API correspondente — decisão a registrar junto com a parte API desta task.

## Push remoto (ATP-66)

Push exige **development/production build** (não Expo Go), `EXPO_PUBLIC_EAS_PROJECT_ID`, FCM V1 no EAS e `GOOGLE_SERVICES_JSON` como variável de arquivo. iOS depende de Apple Developer (Android primeiro). Guia completo: [push-credentials.md](./push-credentials.md). Decisão de provedor: [ADR 0005](./adr/0005-expo-push-api.md).

## API (repositório `autotrack-api`)

Escopo complementar (não neste repo):

- Validação na inicialização (porta, banco, CORS, Swagger, logs) por ambiente
- Banco separado; local nunca usa connection string de produção
- Segredos só no Render / gerenciador de secrets
- Documentar no README da API os mesmos pares de URL
