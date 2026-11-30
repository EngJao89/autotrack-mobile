# Tela de perfil do usuário (ATP-50)

Card Notion: [Criar tela de perfil do usuário no Mobile](https://app.notion.com/p/Criar-tela-de-perfil-do-usu-rio-no-Mobile-427e535b5fd681ff94a5d8251ad9f399)

Nova aba **Perfil** na navegação principal (última posição, sem alterar as demais). Mostra os dados do usuário logado.

## Escopo entregue

- Cabeçalho com avatar provisório (iniciais do nome), nome e e-mail.
- Seções de dados pessoais: **Telefone**, **Documento** (CPF/CNPJ conforme `documentType`) e **CNH**.
- Campos ausentes mostram **Não informado**.
- Documento e CNH **mascarados por padrão** (ex.: `•••.•••.•••-09`); botão para mostrar/ocultar na própria tela.
- Estados: loading, erro com **Tentar novamente** e **Perfil indisponível**.
- Atualização manual: botão **Atualizar perfil**.
- Pontos de entrada: **Sair** (funcional, limpa dados da sessão); **Gerenciar conta** abre as telas de privacidade e exclusão de conta ([account-management.md](./account-management.md), ATP-53); **Editar perfil** aparece desabilitado, como "em breve", para a atividade seguinte.

## Dados e cache

- Fonte: `useAuth().profile` (slice `useSessionStore`), carregado da API pelo cliente Axios compartilhado no login (`POST /v1/auth/bootstrap`, fallback `GET /v1/users/me`).
- Atualização manual chama `refreshProfile()`, que invalida o slice e recarrega.
- Cache coerente por usuário: o slice é indexado por `identityKey` (uid Firebase).
- Logout ou troca de conta chama `clearSessionClientState()` e `cancelPendingApiRequests()`.
- Respostas atrasadas são descartadas pelo `profileRequestId` da store.
- Modo mock (`EXPO_PUBLIC_API_MOCK=true`) exibe o badge **Mock API** e um aviso: não é integração real.

## Contrato da API (ATP-49)

Parte Mobile da [Disponibilizar perfil do usuário autenticado na API para o Mobile](https://app.notion.com/p/Disponibilizar-perfil-do-usu-rio-autenticado-na-API-para-o-Mobile-427e535b5fd681a7bc9de57f876fe532). Detalhes do contrato em [api-client.md](./api-client.md#perfil-do-usuário-atp-49).

- Perfil lido de `GET /v1/users/me`, tipado como `UserProfile` (sem `firebaseUid`).
- A tela formata os dados do contrato antes de exibir: documento (`529.982.247-25`) e telefone (`+55 (11) 99999-9999`); documento e CNH continuam mascarados por padrão.
- `ApiError.fieldErrors` expõe os erros por campo do `PATCH` para a atividade de edição.
- Lacunas registradas para outras atividades: edição do perfil, foto de perfil e política de exclusão de conta.

## Arquivos

| Caminho | Papel |
| --- | --- |
| `src/app/(tabs)/profile/index.tsx` | Rota da aba (re-exporta `ProfileScreen`); `account` e `privacy` são rotas irmãs (ATP-53) |
| `src/features/profile/screens/ProfileScreen.tsx` | Tela e estados |
| `src/features/profile/components/ProfileHeader.tsx` | Avatar, nome e e-mail |
| `src/features/profile/components/ProfileFieldRow.tsx` | Linha label/valor |
| `src/features/profile/lib/format.ts` | Fallback, formatação de documento/telefone, máscara, rótulo do documento (puro, testável) |
| `src/services/api/users.ts` / `types.ts` / `errors.ts` | Cliente de usuários, `UserProfile` e `fieldErrors` (ATP-49) |
| `src/features/profile/lib/format.test.ts` | Testes unitários (`npm test`) |
| `src/components/navigation/tabIcons.ts` | Ícone da aba Perfil (`person.crop.circle` / `account_circle`) |
| `src/components/app-tabs.tsx` / `app-tabs.web.tsx` | Trigger da aba Perfil |

## Fora de escopo

- Edição de dados (`PATCH /v1/users/:id`) — atividade própria.
- Foto de perfil — o avatar é provisório, até a atividade de foto.
