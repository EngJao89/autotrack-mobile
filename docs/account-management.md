# Gerenciar conta: sair, excluir conta e privacidade (ATP-53)

Card Notion: [Gerenciar conta: sair, excluir conta e privacidade de dados](https://app.notion.com/p/Gerenciar-conta-sair-excluir-conta-e-privacidade-de-dados-427e535b5fd6812bb391c1230fb9dc4a)

Concentra no Perfil as ações de conta. Tela de entrada: botão **Gerenciar conta** na aba Perfil.

## Rotas

| Rota | Tela |
| --- | --- |
| `/profile` | `ProfileScreen` (inclui **Sair**) |
| `/profile/account` | `ManageAccountScreen` (privacidade + exclusão) |
| `/profile/privacy` | `PrivacyScreen` |

`src/app/(tabs)/profile.tsx` virou a pasta `profile/` (Stack), como já é feito em `vehicles/`. A aba continua sendo `profile`.

## Sair

Fica no Perfil (ATP-50) e chama `signOut()`: cancela requisições pendentes, limpa o slice da sessão (perfil, veículo selecionado) e encerra o Firebase. O `AuthGate` leva ao login.

## Política de exclusão da API (conferida, não presumida)

Fonte: `autotrack-api/docs/auth-and-user-lifecycle.md` e `prisma/schema.prisma`.

- `DELETE /v1/users/:id` é **exclusão física** (`204`), só do próprio usuário (`403` para outro id).
- Veículos, e por cascata manutenções e orçamentos, são removidos (`onDelete: Cascade`).
- **Não há** soft-delete nem anonimização; isso está adiado para uma futura tarefa de LGPD.
- Um segundo `DELETE` retorna `404` (o guard não acha mais o usuário pelo `firebaseUid`).

A card de origem da API (ATP-30) não traz a política de exclusão. Quem a documenta é o repositório da API, citado acima.

## Ordem das operações

Implementada em `useAuth().deleteAccount()` (`src/features/auth/AuthProvider.tsx`); regras puras em `features/auth/lib/accountDeletion.ts`.

1. **Login recente.** `getIdTokenResult(true).authTime` precisa estar dentro de 4 min (o Firebase aceita ~5). Senão falha com `REAUTH_REQUIRED` e a UI pede senha atual (e-mail/senha) ou um novo login com Google.
2. **API:** `DELETE /v1/users/:id`. Falha aqui não altera nada (`API_FAILED`, `apiDeleted: false`). `404` conta como sucesso, então o retry é seguro.
3. **Firebase:** `deleteUser`. Remove a identidade e revoga os tokens.

Por que nessa ordem: o Firebase só remove a identidade com login recente. Reautenticar antes (passo 1) garante que o passo 3 não falhe por isso depois que os dados da API já foram apagados.

### Falha parcial

Se o passo 3 falhar (rede, por exemplo), os dados da API já foram excluídos e a identidade ainda existe:

- O erro vem com `apiDeleted: true`.
- A UI mostra a mensagem e troca o botão para **Concluir exclusão**, sem cancelar e sem pedir de novo a palavra de confirmação.
- O retry refaz o fluxo; o `DELETE` responde `404` (tratado como já excluído) e só o Firebase é tentado de novo.
- Se o Firebase pedir login recente de novo, a UI pede a reautenticação.

Enquanto isso o usuário continua logado; não se chama `refreshProfile` nesse estado, porque o bootstrap recriaria um perfil vazio.

### Depois da exclusão

`cancelPendingApiRequests()`, `clearSessionClientState()` e status `unauthenticated`: o `AuthGate` leva ao login. O app não guarda token em store nem em storage (`getCurrentIdToken` lê do `currentUser`, que deixa de existir), e o Firebase invalida os tokens do usuário removido.

## Fluxo de confirmação (duas etapas)

1. **Aviso**: lista as consequências (perfil, veículos, manutenções, orçamentos, acesso, irreversível) → **Continuar**.
2. **Confirmação**: digitar `EXCLUIR` + reautenticação quando necessária → **Excluir minha conta definitivamente**.

No modo mock (`EXPO_PUBLIC_API_MOCK=true`) o passo da API é pulado (não há dados reais), e só a identidade Firebase é removida.

## Privacidade

`PrivacyScreen` lista, por categoria, **quais dados** são tratados e **para quê**, montado a partir do schema da API e das telas (conta, dados cadastrais, veículos, manutenções, orçamentos), mais a política de exclusão acima.

O texto **não** inventa política jurídica: não há prazo de retenção, base legal, controlador nem compartilhamento com terceiros.

> **Pendente (responsável):** revisar `src/features/profile/lib/privacyContent.ts`. Enquanto `PRIVACY_TEXT_REVIEWED = false`, a tela exibe o selo **Texto em revisão**. Após a aprovação, trocar para `true`.

## Arquivos

| Caminho | Papel |
| --- | --- |
| `src/services/api/users.ts` | `deleteCurrentUser` (`DELETE /v1/users/:id`) |
| `src/features/auth/lib/accountDeletion.ts` | Janela de login recente, `AccountDeletionError`, palavra de confirmação (puro, testável) |
| `src/features/auth/services/session.ts` | Reautenticação (senha/Google), `hasRecentSignIn`, `deleteFirebaseIdentity` |
| `src/features/auth/AuthProvider.tsx` | `deleteAccount`, `hasRecentSignIn`, `reauthenticateWith*`, `signInMethod` |
| `src/features/auth/hooks/useGoogleSignIn.ts` | Opção `onIdToken` para reutilizar o prompt do Google na reautenticação |
| `src/features/profile/components/DeleteAccountFlow.tsx` | Fluxo de exclusão em duas etapas |
| `src/features/profile/screens/ManageAccountScreen.tsx` / `PrivacyScreen.tsx` | Telas |
| `src/features/profile/lib/privacyContent.ts` | Textos de privacidade e consequências |

## Testes

`npm test` cobre a janela de login recente, método de login, palavra de confirmação, `AccountDeletionError` e o conteúdo de privacidade. A integração real (Firebase + API) exige um build com credenciais e foi verificada apenas por tipos, lint e testes unitários.
