# ADR 0005 — Expo Push API como provedor de envio de push

- **Status:** Aceito
- **Data:** 2026-04-13
- **Escopo:** Transversal (Mobile obtém token; API envia; credenciais FCM/APNs no Expo)
- **Responsáveis / revisores:** time AutoTrack (registro via PR ATP-66)

## Contexto e problema

Push remoto no AutoTrack precisa funcionar em **development builds** e **produção** (não no Expo Go). No Android, o Expo exige credenciais **FCM V1**; no iOS, conta Apple Developer e chave **APNs**. O cliente já registra `ExponentPushToken` / `ExpoPushToken` e a API (ATP-63) persiste esses tokens. Falta fechar **quem envia** a mensagem: Expo Push API ou FCM/APNs direto.

## Restrições relevantes

- Stack Mobile: Expo SDK 57, `expo-notifications`, EAS Build (`eas.json`).
- API NestJS no Render deve enviar push sem embutir SDKs nativos de FCM/APNs no mobile.
- Tokens já modelados como formato Expo (`docs/push-devices.md` na `autotrack-api`).
- Segredos (service account FCM, APNs `.p8`, access token Expo) **não** versionados; `google-services.json` tratado como arquivo secreto/variável de arquivo (ATP-66).
- Conta Apple Developer pode estar indisponível no portfólio — Android primeiro.

## Alternativas consideradas

1. **Expo Push API (escolhida)** — Mobile obtém Expo push token; API chama `https://exp.host/--/api/v2/push/send` (ou `expo-server-sdk`); Expo entrega via FCM V1 / APNs usando credenciais no projeto EAS. Prós: alinhado ao token já persistido; credenciais de plataforma ficam no Expo; ferramenta de teste oficial. Contras: dependência do serviço Expo; latência/indireção extra.
2. **FCM / APNs direto** — Mobile usaria device token nativo; API falaria com FCM HTTP v1 e APNs. Prós: controle fino. Contras: duplica gestão de credenciais na API; incompatível com o contrato atual de `PushDevice.pushToken` (formato Expo); mais superfície de ops.
3. **Manter só inbox in-app** — não atende o objetivo de push remoto em builds reais.

## Decisão

**Estado atual (confirmado):**

- O provedor de **envio** é a **Expo Push API**.
- O Mobile usa `expo-notifications` + `getExpoPushTokenAsync({ projectId })` (ver `src/features/notifications/lib/registerForPush.ts`).
- Credenciais de plataforma (FCM V1 Android, APNs iOS) são configuradas no **projeto Expo / EAS**, não na API.
- A API armazena e (quando ATP-64 estiver ativo) envia para tokens Expo; opcionalmente exige `EXPO_ACCESS_TOKEN` (enhanced push security) no Render.

**Intenção / limitação registrada:**

- **Android primeiro:** FCM V1 + development build Android é o caminho de aceite imediato.
- **iOS:** exige Apple Developer paga + identificadores `com.autotrack.mobile` / `.dev` + chave APNs no EAS. Sem conta, iOS fica documentado como bloqueado; não bloqueia a entrega Android.

## Consequências

### Positivas

- Um único formato de token (Expo) entre Mobile e API.
- Credenciais FCM/APNs gerenciadas pelo EAS (`eas credentials`), com rotação fora do repositório.
- Teste manual com [Expo push notifications tool](https://expo.dev/notifications) sem API completa.

### Custos, riscos e limitações

- Builds reais obrigatórios (dev client / production) — Expo Go não valida push remoto.
- Sem `extra.eas.projectId` (ou `EXPO_PUBLIC_EAS_PROJECT_ID`), o cliente não obtém token.
- Enhanced security no dashboard Expo exige o mesmo access token na API (Render).
- iOS pode ficar fora do portfólio até existir conta Apple Developer.

## Plano de adoção / migração

1. Documentar passo a passo operacional em [`../push-credentials.md`](../push-credentials.md) (ATP-66).
2. Ligar `projectId` e `googleServicesFile` via `app.config.ts` + variáveis EAS/arquivo.
3. Upload FCM V1 no EAS; gerar development build Android; testar com a ferramenta Expo.
4. API (ATP-64): enviar via Expo Push API; configurar `EXPO_ACCESS_TOKEN` no Render quando a segurança reforçada estiver ligada.
5. Quando houver Apple Developer: `eas credentials` iOS → APNs → build iOS.

## Referências

- [Expo push notifications setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- [FCM V1 credentials](https://docs.expo.dev/push-notifications/fcm-credentials/)
- [Sending notifications (Expo Push Service)](https://docs.expo.dev/push-notifications/sending-notifications/)
- `autotrack-api` — `docs/push-devices.md` (ATP-63); serviço de envio (ATP-64); catálogo de eventos [ADR 0008](https://github.com/EngJao89/autotrack-api/blob/master/docs/adr/0008-push-event-catalog.md) (ATP-62)
- Tarefas: ATP-66 (credenciais/builds), ATP-64 (cliente push mobile), ATP-63 (devices API), ATP-62 (catálogo)

## Histórico

| Data | Evento |
| --- | --- |
| 2026-04-13 | Registro inicial (ATP-66): Expo Push API escolhida; Android primeiro |
