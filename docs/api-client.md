# Cliente HTTP (Axios) — AutoTrack Mobile

Documento da **ATP-40**. Centraliza o consumo da `autotrack-api` e a integração com o ambiente publicado no Render.

## Decisão

- Transporte: **Axios** (`src/services/api/client.ts`), instância compartilhada.
- Identidade: continua no **Firebase Auth**; a API recebe só `Authorization: Bearer <firebase-id-token>`.
- Domínio (perfil/veículos/manutenções/orçamentos): HTTP na API via módulos em `src/services/api/`.
- Estado/cache: **Zustand** (ATP-3) — Axios **não** substitui a camada de estado.

## Configuração

| Variável | Papel |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Base da API **sem** `/v1` (dev: `http://localhost:3333` · prod: `https://autotrack-api-5r68.onrender.com`) |
| `EXPO_PUBLIC_API_TIMEOUT_MS` | Timeout Axios (default `30000`) |
| `EXPO_PUBLIC_API_MOCK` | Fallback explícito de perfil se a API falhar — **não** usar como sucesso silencioso |
| `EXPO_PUBLIC_APP_ENV` / `APP_VARIANT` | Ambiente (ATP-70) — produção rejeita localhost; ver [environments.md](./environments.md) |

Paths nos serviços já incluem o prefixo `/v1/…` (ex.: `/v1/health`, `/v1/vehicles`). Não coloque `/v1` no `baseURL`.

Ambiente publicado verificado: `GET /v1/health` e OpenAPI em `/api/docs-json`.

## Auth e sessão

1. Token obtido **no momento da request** (`getCurrentIdToken` ou `idToken` explícito).
2. Rotas públicas (`skipAuth: true`): ex. health.
3. **401**: no máximo **uma** renovação forçada do ID Token, coordenada entre requests concorrentes; sem loop.
4. Mutações **não** têm retry automático por timeout/rede (evita duplicar efeitos).
5. Logout / troca de conta chama `cancelPendingApiRequests()` e limpa o Zustand.

Falha HTTP **não** encerra a sessão Firebase automaticamente.

## Módulos

| Módulo | Responsabilidade |
| --- | --- |
| `client.ts` | Instância Axios, `apiRequest`, cancelamento, 401 refresh |
| `errors.ts` | `ApiError` + helpers |
| `health.ts` | `GET /v1/health` |
| `users.ts` | `GET /v1/users/me` (`UserProfile`), `PATCH /v1/users/:id`, `DELETE /v1/users/:id` (`deleteCurrentUser`) — contrato em [Perfil do usuário](#perfil-do-usuário-atp-49) |
| `mechanicProfiles.ts` | Self-service `/v1/mechanic-profiles` (ATP-56) — [Perfil profissional](#perfil-profissional-do-mecânico-atp-56--59) |
| `vehicles.ts` | CRUD `/v1/vehicles` |
| `maintenances.ts` | CRUD manutenções conforme OpenAPI |
| `estimates.ts` | CRUD orçamentos de reparo (ATP-38) |
| `features/auth/services/bootstrapProfile.ts` | `POST /v1/auth/bootstrap` (+ fallback `/users/me`) |

Telas **não** devem criar clientes Axios próprios.

## Perfil do usuário (ATP-49)

Contrato da `autotrack-api` consumido pelo Mobile (fonte: Swagger/`docs/api-mobile-boundary.md` da API).

| Operação | Rota | Resposta | Erros |
| --- | --- | --- | --- |
| Ler perfil | `GET /v1/users/me` (Bearer) | `UserProfile` | `401`; `404` sem bootstrap |
| Ler por id | `GET /v1/users/:id` | `UserProfile` (só o próprio) | `401`; `403` outro id; `404` |
| Atualizar parcial | `PATCH /v1/users/:id` | `ApiUser` | `400` `VALIDATION_ERROR`; `401`; `403`; `404`; `409` |
| Excluir conta | `DELETE /v1/users/:id` | `204` (exclusão física + cascade) | `401`; `403`; `404` (já excluído) — ver [account-management.md](./account-management.md) |

- **Rota do perfil autenticado:** o Mobile usa `GET /v1/users/me`. Não há rota nova nem presunção de rota.
- **`UserProfile` não tem `firebaseUid`.** A identidade do Mobile vem sempre do Firebase (`firebaseUser.uid`), nunca do corpo de `/users/me`. O bootstrap e as mutações (`ApiUser`) ainda trazem o campo.
- **LGPD:** `document` e `cnh` chegam completos, só para o dono. O mascaramento é feito na UI (`features/profile`), que não loga nem persiste esses dados.
- **Formato dos dados:** `document` e `cnh` só com dígitos; `phone` em E.164 (`+5511999999999`); `documentType` `CPF` | `CNPJ`.
- **Foto (ATP-52):** `avatarUrl` (`string | null`) em `PATCH /v1/users/:id` e na resposta do perfil. Campo **ainda não existe na autotrack-api** (spec publicada); o mobile já envia e lê o campo como opcional. Ver [profile-photo.md](./profile-photo.md#pendência-da-api).
- **PATCH:** só os campos enviados mudam e `null` limpa o campo. E-mail, `id`, `firebaseUid` e datas são imutáveis e não são enviados. Normalização e validação ficam no servidor.

## Perfil profissional do mecânico (ATP-56 / 59)

Contrato da `autotrack-api` (ADR 0006). Entidade **separada** do `User` pessoal.

| Operação | Rota | Resposta | Erros |
| --- | --- | --- | --- |
| Criar | `POST /v1/mechanic-profiles` | `MechanicProfile` (`201`) | `400`; `401`; `403` ROLE_REQUIRED; `409` já existe / documento |
| Ler próprio | `GET /v1/mechanic-profiles/me` | `MechanicProfile` (com documento) | `401`; `403`; `404` ainda não criado |
| Atualizar | `PATCH /v1/mechanic-profiles/me` | `MechanicProfile` | `400`; `401`; `403`; `404`; `409` |
| Ler por userId | `GET /v1/mechanic-profiles/:userId` | self → full; owner com vínculo ACTIVE → público (sem documento); demais → `404` | `401`; `404` |

Campos: `displayName` (obrigatório na criação), `document`/`documentType`, `phone`, `city`, `serviceAddress`, `specialties[]`, `description`.  
`specialties: null` no PATCH vira `[]`. Mobile: `features/profile` + `mechanicProfiles.ts`.

## Erros

`ApiError`: `status`, `code`, `requestId`, `body`, `aborted`, `fieldErrors`.  
Corpo de erro da API: `{ statusCode, code, message, errors?: [{ field, messages[] }], requestId }`; `fieldErrors` expõe o `errors[]` (`VALIDATION_ERROR`, `400`) para a UI mostrar a mensagem por campo.  
Cancelamento esperado (`AbortSignal`) → `aborted: true` — UI não deve tratar como falha.

## Testes

- Unitários (sem rede): `src/services/api/errors.test.ts` (`ApiError`, abort helpers).
- Smoke manual: app autenticado → badge **API** no perfil + **Listar veículos (API)**; ou `curl https://autotrack-api-5r68.onrender.com/v1/health`.
- O cliente Axios depende de `env` (React Native); testes de interceptor ficam para harness Expo/Jest futuro.

## Limitações

- Tipos manuais alinhados ao OpenAPI até codegen (ATP-12).
- Cold start Render pode aproximar o timeout — ajuste `EXPO_PUBLIC_API_TIMEOUT_MS` se necessário.
- UI de veículos: `features/vehicles` (ATP-37). Histórico de manutenções: `features/maintenance` (ATP-46). CRUD completo de manutenções e perfil editável permanecem em ATPs próprias.
