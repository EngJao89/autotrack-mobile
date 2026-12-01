# Tela de perfil do usuário (ATP-50)

Card Notion: [Criar tela de perfil do usuário no Mobile](https://app.notion.com/p/Criar-tela-de-perfil-do-usu-rio-no-Mobile-427e535b5fd681ff94a5d8251ad9f399)

Nova aba **Perfil** na navegação principal (última posição, sem alterar as demais). Mostra os dados do usuário logado.

## Escopo entregue

- Cabeçalho com avatar (foto de perfil, ATP-52, ou iniciais do nome), nome e e-mail.
- Seções de dados pessoais: **Telefone**, **Documento** (CPF/CNPJ conforme `documentType`) e **CNH**.
- Campos ausentes mostram **Não informado**.
- Documento e CNH **mascarados por padrão** (ex.: `•••.•••.•••-09`); botão para mostrar/ocultar na própria tela.
- Estados: loading, erro com **Tentar novamente** e **Perfil indisponível**.
- Atualização manual: botão **Atualizar perfil**.
- Pontos de entrada: **Editar perfil** (ATP-51, abaixo); **Sair** (funcional, limpa dados da sessão); **Gerenciar conta** abre as telas de privacidade e exclusão de conta ([account-management.md](./account-management.md), ATP-53).

## Edição do perfil (ATP-51)

Card Notion: [Editar dados do perfil com validação no Mobile](https://app.notion.com/p/Editar-dados-do-perfil-com-valida-o-no-Mobile-427e535b5fd681c0aec8db03293cdb49). Rota `/profile/edit`, aberta pelo botão **Editar perfil** na aba Perfil.

- Campos editáveis: **nome** (obrigatório), **telefone**, **CPF/CNPJ** e **CNH**. E-mail, id, `firebaseUid` e datas não são editáveis nem enviados.
- Máscaras aplicadas ao digitar: CPF/CNPJ (`529.982.247-25`, `11.222.333/0001-81`) e telefone (`(11) 99999-9999`). O valor enviado é só dígitos (documento e CNH) ou E.164 (telefone, `+5511999999999`).
- **PATCH parcial:** `PATCH /v1/users/:id` com apenas os campos alterados. Campo vazio envia `null` e limpa o valor. Sem alterações, não há requisição.
- **Validação no cliente** (`lib/brDocuments.ts`, `lib/editProfile.ts`): nome obrigatório; telefone brasileiro (DDD + 9 após o DDD em celular, 2–5 em fixo); CPF e CNPJ com dígitos verificadores; CNH com 11 dígitos. A API é a fonte final: erros `400` e `409` aparecem junto ao campo (`ApiError.fieldErrors`).
- **Após sucesso:** `applyProfileUpdate` atualiza o slice `profile` do `sessionStore` com a resposta da API, sem recarregar a sessão. Nome e avatar na aba Perfil são atualizados na hora.
- **Falha:** os valores digitados são mantidos; botão de salvar bloqueado durante o envio (sem duplicidade); `401` mostra aviso de sessão expirada sem descartar o formulário.
- **Descarte:** voltar, cancelar ou gesto com alterações não salvas pede confirmação (`Alert`). Na web, o aviso não é exibido.
- **Modo mock:** a edição fica indisponível (não há registro na API para alterar).

> Dúvida em aberto: a regra exata de CNH e de nome no servidor não está no repositório do Mobile. O cliente valida o formato básico (11 dígitos; nome não vazio). Confirmar com a regra da `autotrack-api` e ajustar `lib/brDocuments.ts` se necessário.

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
| `src/app/(tabs)/profile/edit.tsx` | Rota da edição (ATP-51) |
| `src/features/profile/screens/EditProfileScreen.tsx` / `components/EditProfileForm.tsx` | Tela e formulário de edição (ATP-51) |
| `src/features/profile/lib/editProfile.ts` / `brDocuments.ts` | Estado do formulário, validação, máscaras e patch parcial (puro, testável) |
| `src/features/profile/components/ProfileHeader.tsx` | Avatar, nome e e-mail |
| `src/features/profile/components/ProfileFieldRow.tsx` | Linha label/valor |
| `src/features/profile/lib/format.ts` | Fallback, formatação de documento/telefone, máscara, rótulo do documento (puro, testável) |
| `src/services/api/users.ts` / `types.ts` / `errors.ts` | Cliente de usuários, `UserProfile` e `fieldErrors` (ATP-49) |
| `src/features/profile/lib/format.test.ts` | Testes unitários (`npm test`) |
| `src/components/navigation/tabIcons.ts` | Ícone da aba Perfil (`person.crop.circle` / `account_circle`) |
| `src/components/app-tabs.tsx` / `app-tabs.web.tsx` | Trigger da aba Perfil |

## Fora de escopo

- Foto de perfil: implementada no ATP-52, com a API pendente ([profile-photo.md](./profile-photo.md)). Até lá, sem foto o avatar mostra as iniciais.
- Edição de e-mail (imutável no contrato da API).
