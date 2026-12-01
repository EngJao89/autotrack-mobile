# Foto de perfil (ATP-52)

Card Notion: [Adicionar foto de perfil do usuário](https://app.notion.com/p/Adicionar-foto-de-perfil-do-usu-rio-427e535b5fd6814a9a8ef46758896c32).

Permite escolher, enviar, exibir e remover a foto do perfil na aba **Perfil**. Sem foto, o avatar continua mostrando as iniciais.

## Decisões

| Tema | Decisão |
| --- | --- |
| Armazenamento do arquivo | **Firebase Storage**, pelo app, no bucket de `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`. |
| Caminho | `users/{uid}/avatars/{nonce}.jpg`. Um nome novo a cada envio: a foto anterior nunca é sobrescrita. |
| Referência | A **API** guarda só a URL pública de download (`avatarUrl`), via `PATCH /v1/users/:id`. Storage guarda o binário; o negócio continua na API ([ADR 0002](./adr/0002-persistence-owned-by-api.md)). |
| Escopo deste ciclo | Só o **mobile**. O campo `avatarUrl` na `autotrack-api` ainda não existe (ver [Pendência](#pendência-da-api)). |

## Fluxo

1. Toque no avatar na aba Perfil: **Escolher da galeria**, **Tirar foto** ou **Cancelar**. No web, abre direto o seletor de arquivo.
2. Permissão de galeria ou câmera. Se negada, a mensagem orienta a liberar nas configurações do aparelho.
3. `expo-image-picker` com recorte quadrado (`allowsEditing`, `aspect: [1, 1]`).
4. Validação (`lib/avatar.ts`): tipo de imagem (JPEG, PNG, WebP, HEIC) e tamanho até 15 MB.
5. `expo-image-manipulator`: redimensiona para 512 × 512 px e comprime em JPEG (qualidade 0,8).
6. Upload resumable para o Storage, com progresso (`Enviando foto… N%`) e botão **Cancelar envio**.
7. `PATCH /v1/users/:id` com `{ avatarUrl }` e atualização do cache da sessão (`applyProfileUpdate`).
8. Remove a foto anterior do Storage (melhor esforço).

**Remover foto:** botão **Remover foto** no cabeçalho (só quando há foto). Envia `avatarUrl: null` e depois apaga o arquivo.

**Falhas:**

- Upload falha: mostra mensagem, nada é salvo no perfil.
- Upload ok, mas o `PATCH` falha: o arquivo recém-enviado é apagado (sem órfão) e o perfil mantém a foto anterior.
- Modo mock (`EXPO_PUBLIC_API_MOCK`): a ação fica desabilitada, como na edição do perfil.

## Arquivos

| Caminho | Papel |
| --- | --- |
| `src/features/profile/lib/avatar.ts` | Regras puras: validação, caminho, nome do arquivo, progresso, mensagens de erro (testável) |
| `src/features/profile/lib/avatar.test.ts` | Testes unitários (`npm test`) |
| `src/features/profile/services/avatarStorage.ts` | Adapter do Firebase Storage: preparar imagem, upload com cancelamento, remoção |
| `src/features/profile/hooks/useProfileAvatar.ts` | Fluxo completo: escolher/câmera, upload, salvar na API, limpeza |
| `src/features/profile/components/ProfileHeader.tsx` | Avatar tocável, status, cancelar e remover |
| `src/features/profile/screens/ProfileScreen.tsx` | Menu de opções e ligação com o hook |
| `src/services/api/users.ts` / `types.ts` | `updateCurrentUser` aceita `avatarUrl` (campo opcional) |
| `app.json` | Plugin `expo-image-picker` com as mensagens de permissão em pt-BR |

## Regras de segurança

**Firebase Storage** (configurar no console do projeto; não há `firebase.json` neste repositório):

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /users/{uid}/avatars/{file} {
      allow read, delete: if request.auth != null && request.auth.uid == uid;
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
    }
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

- O app só lê e grava o próprio caminho. A remoção de outros caminhos é ignorada no código (`isOwnedAvatarPath` e a checagem do bucket).
- A URL de download tem token: quem tiver o link acessa a imagem. Não há listagem pública. Não logar a URL.

## Pendência da API

A spec publicada (`/api/docs-json`) não tem `avatarUrl`. Até a `autotrack-api` aceitar o campo, o `PATCH` retorna `400` (`forbidNonWhitelisted`) e o envio falha com a mensagem de salvamento. Para a API:

- Incluir `avatarUrl` (`string | null`, URL https) em `UpdateUserDto` / `PutUserDto` e em `UserResponseDto` / `UserProfileResponseDto`.
- Validar que a URL pertence ao bucket do projeto e ao caminho `users/{uid}/avatars/` do próprio usuário.

## Pendências do mobile

- **Exclusão de conta:** `DELETE /v1/users/:id` não apaga objetos do Storage. Antes de liberar a feature, a exclusão do app deve remover `users/{uid}/` (ver [account-management.md](./account-management.md)).
- **Dev build:** `expo-image-picker` e `expo-image-manipulator` têm código nativo. O Expo Go já inclui os dois, mas as permissões do `app.json` só valem em build novo.

## Testes

- Unitários: `npm test` (inclui `src/features/profile/lib/avatar.test.ts`).
- Manual: é preciso a API com `avatarUrl` e o Storage configurado. Até lá, o fluxo termina em erro ao salvar no perfil.
