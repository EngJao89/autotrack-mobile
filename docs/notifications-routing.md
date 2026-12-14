# Tratamento de notificações e navegação por papel (ATP-68)

Push e toques na caixa levam o usuário/mecânico à tela certa **dentro do grupo de rotas do papel**, com checagens de segurança.

Catálogo canônico de `eventType`, destinatários, textos e formato do `data` do push: **`autotrack-api` ADR 0008** ([`0008-push-event-catalog.md`](https://github.com/EngJao89/autotrack-api/blob/master/docs/adr/0008-push-event-catalog.md), ATP-62). Este doc cobre só o tratamento no cliente.

## Estados do app

| Estado | Comportamento |
| --- | --- |
| **Foreground** | Banner/som/lista (`setNotificationHandler`); atualiza contador + badge; `dataRefreshNonce` recarrega dashboard |
| **Background** | Toque → fila `pendingNotificationOpen` → flush após sessão pronta **e** escolha de papel concluída |
| **Cold start** | `getLastNotificationResponseAsync` na montagem; destino guardado se ainda não autenticado / até sair de `choose-role` |

## Roteamento

| Recurso | Owner | Mechanic |
| --- | --- | --- |
| `mechanic_link` | `/(tabs)/profile/links/[id]` | `/(mechanic)/profile/links/[id]` |
| `vehicle` | `/(tabs)/vehicles/[vehicleId]` | `/(mechanic)/vehicles/[vehicleId]` |
| `maintenance` | Home + sheet detalhe (fetch por id se filtro de veículo ocultar a linha) | Home + sheet detalhe |
| `estimate` | Caixa (sem sheet) | Home + sheet orçamento (fetch por id se filtro ocultar) |
| desconhecido / sem recurso | Caixa do papel | Caixa do papel |

## Segurança

1. `intendedRole` / `audienceRole` diferente do papel da sessão → alerta + caixa (sem abrir o recurso).
2. `userId` / `accountUserId` ≠ perfil atual → alerta + caixa.
3. Probe API (`getMechanicLink` / `getMaintenance` / `getRepairEstimate` / `getVehicle`) → 404/403 → mensagem clara + caixa.
4. Logout descarta pending; cold start **antes** do login preserva o destino até autenticar (sem exibir dados do payload na UI de auth).

## Código

| Peça | Path |
| --- | --- |
| Lifecycle | `src/features/notifications/PushNotificationsLifecycle.tsx` |
| Parse / gate / open | `lib/parseNotificationData.ts`, `navigateFromNotification.ts`, `openNotificationNavigation.ts` |
| Store | `store/notificationsStore.ts` |
