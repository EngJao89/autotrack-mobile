# Credenciais e builds para push (ATP-66)

Infraestrutura para **push remoto** em builds reais (development client ou production).  
Decisão de provedor: **Expo Push API** — ver [ADR 0005](./adr/0005-expo-push-api.md).

> Push remoto **não** funciona no Expo Go. Use um development build ou um build de produção.

Documentação oficial (SDK 57):

- [Push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- [FCM V1 credentials](https://docs.expo.dev/push-notifications/fcm-credentials/)
- [Sending with Expo Push Service](https://docs.expo.dev/push-notifications/sending-notifications/)
- [EAS environment variables (incl. file vars)](https://docs.expo.dev/eas/environment-variables/)

---

## Estado do repositório

| Item | Status |
| --- | --- |
| Provedor de envio | Expo Push API ([ADR 0005](./adr/0005-expo-push-api.md)) |
| Plugin `expo-notifications` | Configurado em `app.json` (canal `default`, ícone/cor) |
| Perfis EAS | `development` e `production` em `eas.json` |
| `extra.eas.projectId` | Via `EXPO_PUBLIC_EAS_PROJECT_ID` em `app.config.ts` (obrigatório para token) |
| `android.googleServicesFile` | Via variável de arquivo `GOOGLE_SERVICES_JSON` (não versionar) |
| FCM V1 no EAS | Manual: `eas credentials` / dashboard (service account JSON) |
| APNs / iOS | **Limitação:** depende de Apple Developer paga — Android primeiro |
| API Render | Segredos de envio documentados abaixo (ATP-64) |

---

## 1. Projeto EAS e `projectId`

1. Instale e autentique o CLI:

```bash
npx eas-cli@latest login
npx eas-cli@latest init   # se o projeto ainda não estiver vinculado
```

2. Copie o UUID do projeto (dashboard Expo → Project settings, ou o valor gravado em `extra.eas.projectId` após o `init`).

3. Defina localmente e nos environments EAS (`development` / `production`):

```bash
# .env (local) — público, não é segredo
EXPO_PUBLIC_EAS_PROJECT_ID=<uuid-do-projeto-eas>
```

```bash
npx eas-cli@latest env:set --name EXPO_PUBLIC_EAS_PROJECT_ID \
  --value <uuid-do-projeto-eas> \
  --environment development \
  --visibility plaintext

npx eas-cli@latest env:set --name EXPO_PUBLIC_EAS_PROJECT_ID \
  --value <uuid-do-projeto-eas> \
  --environment production \
  --visibility plaintext
```

Sem `projectId`, `registerForPushNotificationsAsync` retorna `no_project_id`.

Confira a config pública:

```bash
npx expo config --type public
```

---

## 2. Android — FCM V1 + `google-services.json`

O Firebase Auth do app **Web** já existe (`EXPO_PUBLIC_FIREBASE_*`). Para FCM no Android:

1. No [Firebase Console](https://console.firebase.google.com/) do mesmo projeto (ex.: o de `EXPO_PUBLIC_FIREBASE_PROJECT_ID`):
   - Adicione um app **Android** com package:
     - development: `com.autotrack.mobile.dev`
     - production: `com.autotrack.mobile`
   - Baixe `google-services.json` (um arquivo por package / variante, se separados).
2. **Service account (FCM V1)** — Settings → Service accounts → Generate new private key.  
   O JSON da service account é **segredo**. Não versione. Adicione ao `.gitignore` (já coberto por `service-account*.json` / `*-firebase-adminsdk*.json`).
3. Envie a chave ao Expo:

```bash
npx eas-cli@latest credentials
# Android → production (e development, se IDs distintos)
# → Google Service Account → FCM V1 → Upload new service account key
```

   Ou: Expo dashboard → Project → Credentials → Android → FCM V1 service account key.

4. **`google-services.json` como variável de arquivo** (ATP-66 — não versionar chaves/arquivos de config Google):

```bash
# Local: coloque o arquivo fora do git e aponte no .env
GOOGLE_SERVICES_JSON=./google-services.json
```

No dashboard Expo → **Environment variables** → Create → tipo **File**, nome `GOOGLE_SERVICES_JSON`, visibility **Secret**, environments `development` / `production` (anexe o `google-services.json` do package correspondente: `*.dev` vs produção).

Via CLI (`--value` = path local do arquivo a enviar):

```bash
npx eas-cli@latest env:set --name GOOGLE_SERVICES_JSON --type file \
  --value ./google-services.json --environment development --visibility secret
npx eas-cli@latest env:set --name GOOGLE_SERVICES_JSON --type file \
  --value ./google-services.json --environment production --visibility secret
```

`app.config.ts` lê `GOOGLE_SERVICES_JSON` (obrigatório no path do build Android) e preenche `android.googleServicesFile`. Sem a variável, o campo não é definido — o build de push Android falhará na obtenção do token FCM.

Se a API key dentro do `google-services.json` estiver restrita no Google Cloud, permita **FCM Registration API** e **Firebase Installations API** (ou deixe irrestrita em desenvolvimento).

---

## 3. iOS — APNs (limitação registrada)

| Requisito | Notas |
| --- | --- |
| Apple Developer Program (paga) | Obrigatória para push em device |
| Bundle IDs | `com.autotrack.mobile.dev` (dev) · `com.autotrack.mobile` (prod) |
| Chave APNs | Gerada no Apple Developer → Keys; o EAS pode criar/associar no primeiro `eas build` / `eas credentials` |

**Decisão de entrega (ATP-66):** se a conta Apple Developer **não** estiver disponível, **entregar e validar Android primeiro**. iOS permanece bloqueado até:

```bash
npx eas-cli@latest credentials
# iOS → Push Notifications → gerar/associar APNs key
npx eas-cli@latest build --profile development --platform ios
```

Dispositivos de teste iOS precisam estar registrados no provisioning antes do primeiro build de device.

---

## 4. Plugin e perfis de build

Já configurados:

- Plugin `expo-notifications` em `app.json` (`defaultChannel: default`).
- `eas.json`:
  - `development` — `developmentClient: true`, `distribution: internal`, `APP_VARIANT=development`
  - `production` — `autoIncrement`, `APP_VARIANT=production`

Defina no dashboard EAS (por environment) também `EXPO_PUBLIC_API_URL`, Firebase Web e Google OAuth — ver [environments.md](./environments.md). **Não** misture localhost em `production` nem URL de produção no profile `development` sem intenção explícita.

---

## 5. Gerar development build (Android)

```bash
npx eas-cli@latest login
# Garanta EXPO_PUBLIC_EAS_PROJECT_ID + GOOGLE_SERVICES_JSON + FCM V1 no EAS

npx eas-cli@latest build --profile development --platform android
```

Instale o artefato no emulador (Google Play services) ou aparelho físico. Depois:

```bash
npm run start:dev
```

Abra o **development build** (não o Expo Go), autentique, ative push em Preferências de notificações e copie o `ExponentPushToken[…]` (logs / UI de debug conforme ATP-64).

---

## 6. Testar com a ferramenta Expo

1. Abra [https://expo.dev/notifications](https://expo.dev/notifications).
2. Cole o Expo push token do device.
3. Título/corpo de teste → **Send a Notification**.
4. A notificação deve aparecer no aparelho/emulador.

Falha comum: FCM V1 não enviado ao EAS, `google-services.json` ausente no build, ou app rodando no Expo Go.

---

## 7. API no Render — variáveis e rotação

O envio server-side (ATP-64) usa a Expo Push API. No serviço Render da `autotrack-api`:

| Variável | Obrigatoriedade | Uso |
| --- | --- | --- |
| `EXPO_ACCESS_TOKEN` | Recomendada quando “Enhanced push security” estiver ligada no dashboard Expo | Header `Authorization: Bearer …` nas chamadas a `https://exp.host/--/api/v2/push/send` |
| (nenhuma chave FCM/APNs) | — | Credenciais de plataforma ficam no **EAS**, não na API |

### Rotação

1. **Expo access token:** dashboard Expo → Access tokens → criar novo → atualizar `EXPO_ACCESS_TOKEN` no Render → invalidar o antigo.
2. **FCM service account:** gerar nova chave no Google Cloud/Firebase → `eas credentials` (upload) → remover a chave antiga no Google.
3. **APNs key:** nova chave no Apple Developer → associar no EAS → revogar a anterior após validar.

Nunca versionar esses valores. Documentar rotação no runbook da API quando ATP-64 mergear o sender.

---

## 8. Checklist de aceite (Mobile / ops)

- [ ] ADR 0005 revisada (Expo Push API).
- [ ] `EXPO_PUBLIC_EAS_PROJECT_ID` local + EAS environments.
- [ ] App Android no Firebase + FCM V1 no EAS.
- [ ] `GOOGLE_SERVICES_JSON` como file env (local + EAS); arquivo **fora** do git.
- [ ] `npx eas-cli build --profile development --platform android` instalado.
- [ ] Token Expo obtido no development build; push de teste via [expo.dev/notifications](https://expo.dev/notifications).
- [ ] Limitação iOS registrada (sem Apple Developer → Android only).
- [ ] `EXPO_ACCESS_TOKEN` planejado/configurado no Render quando a API habilitar envio + enhanced security.

---

## Referências de código

| Peça | Caminho |
| --- | --- |
| Config dinâmica | `app.config.ts` |
| Perfis EAS | `eas.json` |
| Plugin notificações | `app.json` → `plugins` |
| Registro de token | `src/features/notifications/lib/registerForPush.ts` |
| Ambientes | [environments.md](./environments.md) |
