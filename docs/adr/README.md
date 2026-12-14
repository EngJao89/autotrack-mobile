# Architecture Decision Records (ADR) — autotrack-mobile

Registros leves de decisões de arquitetura deste repositório (Expo / React Native).

Numeração é **independente** por repositório. Referências cruzadas usam:

`autotrack-mobile ADR NNNN — título` ou `autotrack-api ADR NNNN — título`.

## Processo

1. **Propor** — copie [`template.md`](./template.md), preencha contexto, alternativas e decisão; status `Proposto`.
2. **Revisar** — abra PR; revisores validam evidência (código, docs, testes) e se o escopo está claro.
3. **Aceitar** — após merge/review, status `Aceito` e data de registro.
4. **Substituir** — nova ADR com status `Aceito`; a antiga fica `Substituído` com link para a nova. Não apague histórico.
5. **Correção editorial** — typos/links sem mudar a decisão: edite a ADR existente, sem novo número.

### Regras

- Uma decisão significativa por ADR.
- Distinguir **estado atual** de **intenção futura**.
- Não inventar justificativa retrospectiva; confirme com código/docs/PRs.
- Não incluir senhas, tokens, chaves privadas ou service accounts.
- Backlog de ADRs futuras fica **separado** das aceitas (abaixo).

## Índice — ADRs aceitas / registradas

| Nº | Título | Status | Escopo | Link |
| --- | --- | --- | --- | --- |
| 0001 | Firebase Authentication como provedor de identidade | Aceito | Transversal | [0001-firebase-identity-provider.md](./0001-firebase-identity-provider.md) |
| 0002 | Persistência de negócio na API (não no mobile) | Aceito | Transversal | [0002-persistence-owned-by-api.md](./0002-persistence-owned-by-api.md) |
| 0003 | Fronteira API/Mobile: REST `/v1` e contratos | Aceito | Transversal | [0003-api-mobile-boundary.md](./0003-api-mobile-boundary.md) |
| 0004 | Zustand para estado cliente compartilhado | Aceito | Mobile | [0004-zustand-client-state.md](./0004-zustand-client-state.md) |
| 0005 | Expo Push API como provedor de envio de push | Aceito | Transversal | [0005-expo-push-api.md](./0005-expo-push-api.md) |

## Decisões transversais (outros repositórios)

| Tema | Onde registrar detalhe de API | Espelho / impacto mobile |
| --- | --- | --- |
| Identidade Firebase + perfil local | `autotrack-api` (ADR correspondente, quando existir) | [0001](./0001-firebase-identity-provider.md) |
| PostgreSQL/Prisma e evolução SQLite | `autotrack-api` (fonte de verdade da persistência) | [0002](./0002-persistence-owned-by-api.md) |
| REST `/v1`, OpenAPI, responsabilidades | Ambos; contratos de integração no mobile em [0003](./0003-api-mobile-boundary.md) | — |
| Catálogo de eventos e regras de push | [`autotrack-api` ADR 0008](https://github.com/EngJao89/autotrack-api/blob/master/docs/adr/0008-push-event-catalog.md) (ATP-62) | Tipos/labels e parse do `data` em `src/features/notifications/`; roteamento em [`../notifications-routing.md`](../notifications-routing.md) |

## Backlog (ainda não aceitos como decisão fechada)

Estes temas existem no produto, mas **não** estão registrados como ADR `Aceito` nesta entrega:

- Cache remoto definitivo (TanStack Query ou equivalente) — ver [0004](./0004-zustand-client-state.md) e [`../state-management.md`](../state-management.md)
- Navegação definitiva (além do Expo Router atual)
- Geração de cliente TypeScript a partir de OpenAPI — plano na API ([ATP-12](https://github.com/EngJao89/autotrack-api/blob/master/docs/openapi-client-plan.md))
- Integração ponta a ponta veículos/manutenções — fronteira documentada em [api-mobile-boundary.md](https://github.com/EngJao89/autotrack-api/blob/master/docs/api-mobile-boundary.md) (ATP-13)
- ADR formal de feature-first (hoje coberto por [`../architecture.md`](../architecture.md); promover a ADR quando estabilizar)

## Documentação relacionada (não-ADR)

| Doc | Papel |
| --- | --- |
| [`../architecture.md`](../architecture.md) | Guia feature-first e limites de módulo (ATP-7) |
| [`../state-management.md`](../state-management.md) | Ownership de estado, políticas e PoC (ATP-3) |
| [`../auth.md`](../auth.md) | Como configurar e usar auth no app (ATP-31/32) |
| [`../design-system.md`](../design-system.md) | Tokens e primitivos UI (ATP-8) |
| [`../notifications-routing.md`](../notifications-routing.md) | Tratamento de push e navegação por papel (ATP-68); catálogo canônico na API ADR 0008 |
