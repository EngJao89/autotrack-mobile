# Tela de perfil do usuário (ATP-50 / ATP-59)

Card Notion: [Criar tela de perfil do usuário no Mobile](https://app.notion.com/p/Criar-tela-de-perfil-do-usu-rio-no-Mobile-427e535b5fd681ff94a5d8251ad9f399)

Nova aba **Perfil** na navegação principal (última posição, sem alterar as demais). Mostra os dados do usuário logado.

## Escopo entregue

- Cabeçalho com avatar (foto de perfil, ATP-52, ou iniciais do nome), nome e e-mail.
- **Perfis por papel (ATP-59):** o proprietário vê **dados pessoais** (telefone, documento, CNH); o mecânico vê **dados profissionais** (oficina/`displayName`, contato, documento profissional, local de atendimento, especialidades, descrição). Indicador de papel em ambos.
- Componentes reutilizáveis: `PersonalDataSection`, `MechanicProfessionalSection`, `IncompleteMechanicProfileCard` — a tela não é duplicada por papel.
- Campos ausentes mostram **Não informado** (sem dados fictícios).
- Documento e CNH (ou documento profissional) **mascarados por padrão**; botão para mostrar/ocultar na própria tela.
- **Perfil profissional incompleto:** `GET /v1/mechanic-profiles/me` → `404` exibe CTA **Completar perfil profissional** (sem placeholders inventados).
- Estados: loading, erro com **Tentar novamente** e **Perfil indisponível**.
- Atualização manual: botão **Atualizar perfil** (recarrega o pessoal e, se mecânico, o profissional).
- Pontos de entrada: **Editar perfil** / **Editar perfil profissional** (ATP-51/59); **Sair** (limpa sessão + cache do perfil profissional); **Gerenciar conta** ([account-management.md](./account-management.md), ATP-53).

## Edição do perfil (ATP-51)

Card Notion: [Editar dados do perfil com validação no Mobile](https://app.notion.com/p/Editar-dados-do-perfil-com-valida-o-no-Mobile-427e535b5fd681c0aec8db03293cdb49). Rota `/profile/edit`, aberta pelo botão **Editar perfil** na aba Perfil.

- **Proprietário:** campos editáveis **nome** (obrigatório), **telefone**, **CPF/CNPJ** e **CNH**. E-mail, id, `firebaseUid` e datas não são editáveis nem enviados. `PATCH /v1/users/:id` parcial.
- **Mecânico (ATP-59):** formulário só com campos profissionais — `displayName`, telefone, documento, cidade, endereço, especialidades (vírgula) e descrição. Create → `POST /v1/mechanic-profiles`; update → `PATCH /v1/mechanic-profiles/me`. Campos pessoais/CNH **não aparecem nem são enviados**.
- Máscaras: CPF/CNPJ e telefone BR; valores enviados em dígitos / E.164 / `string[]`.
- **Validação no cliente** (`lib/brDocuments.ts`, `lib/editProfile.ts`, `lib/editMechanicProfile.ts`). A API é a fonte final (`ApiError.fieldErrors`).
- **Após sucesso (pessoal):** `applyProfileUpdate` no `sessionStore`. **Após sucesso (profissional):** `mechanicProfileStore.setProfile`.
- **Falha / descarte / mock:** mesmos padrões da ATP-51 (valores preservados, sem submit duplicado, `Alert` fora da web; mock read-only).

> Dúvida em aberto: a regra exata de CNH e de nome no servidor não está no repositório do Mobile. O cliente valida o formato básico (11 dígitos; nome não vazio). Confirmar com a regra da `autotrack-api` e ajustar `lib/brDocuments.ts` se necessário.

## Dados e cache

- Fonte pessoal: `useAuth().profile` (`useSessionStore`), bootstrap `POST /v1/auth/bootstrap` (+ fallback `GET /v1/users/me`).
- Fonte profissional (mecânico): `useMechanicProfile` / `mechanicProfileStore` → `GET /v1/mechanic-profiles/me` (`404` = incompleto).
- Atualização manual chama `refreshProfile()` e, se mecânico, `refreshMechanicProfile()`.
- Cache por `identityKey` (uid Firebase); logout / troca de conta limpa o session slice e o store profissional (hook limpa quando a identidade some).
- Respostas atrasadas descartadas por `profileRequestId` / `requestId`.
- Modo mock: badge **Mock API**; perfil profissional indisponível no mock.

## Contrato da API (ATP-49 / ATP-56)

Parte Mobile da [Disponibilizar perfil do usuário autenticado na API para o Mobile](https://app.notion.com/p/Disponibilizar-perfil-do-usu-rio-autenticado-na-API-para-o-Mobile-427e535b5fd681a7bc9de57f876fe532). Detalhes em [api-client.md](./api-client.md#perfil-do-usuário-atp-49).

- Perfil pessoal: `GET /v1/users/me` (`UserProfile`).
- Perfil profissional: `POST/GET/PATCH /v1/mechanic-profiles` / `…/me` (ATP-56) — ver [api-client.md](./api-client.md#perfil-profissional-do-mecânico-atp-56--59).
- Formatação e máscara na UI; `ApiError.fieldErrors` no PATCH/POST.

## Arquivos

| Caminho | Papel |
| --- | --- |
| `src/app/(tabs)/profile/index.tsx` | Rota da aba (re-exporta `ProfileScreen`); `account` e `privacy` são rotas irmãs (ATP-53) |
| `src/app/(mechanic)/profile/*` | Mesmas telas no stack do mecânico |
| `src/features/profile/screens/ProfileScreen.tsx` | Tela e estados por papel (ATP-59) |
| `src/app/(tabs)/profile/edit.tsx` | Rota da edição (ATP-51/59) |
| `src/features/profile/screens/EditProfileScreen.tsx` | Escolhe formulário pessoal ou profissional |
| `src/features/profile/components/EditProfileForm.tsx` | Edição pessoal (ATP-51) |
| `src/features/profile/components/EditMechanicProfileForm.tsx` | Create/edit profissional (ATP-59) |
| `src/features/profile/components/PersonalDataSection.tsx` | Seção pessoal reutilizável |
| `src/features/profile/components/MechanicProfessionalSection.tsx` | Seção profissional reutilizável |
| `src/features/profile/components/IncompleteMechanicProfileCard.tsx` | CTA de perfil incompleto |
| `src/features/profile/lib/editProfile.ts` / `editMechanicProfile.ts` / `brDocuments.ts` | Validação e patch (puro, testável) |
| `src/features/profile/hooks/useMechanicProfile.ts` / `store/mechanicProfileStore.ts` | Cache do perfil profissional |
| `src/services/api/mechanicProfiles.ts` / `types.ts` | Cliente e tipos ATP-56 |
| `src/features/profile/lib/format.test.ts` / `editMechanicProfile.test.ts` | Testes unitários (`npm test`) |

## Fora de escopo

- Foto de perfil: implementada no ATP-52, com a API pendente ([profile-photo.md](./profile-photo.md)). Até lá, sem foto o avatar mostra as iniciais.
- Edição de e-mail (imutável no contrato da API).
- Visão pública do mecânico no fluxo de vínculo do proprietário (endpoint `GET /:userId` já tipado; UI fica para task de vínculos).
