/**
 * Privacy information shown in the app (ATP-53).
 *
 * The task forbids inventing a legal policy: this file only describes which data the app and the
 * API handle (taken from the autotrack-api schema and the app screens) and what each is used for
 * inside the product. No retention periods, legal bases, controller identity or third-party
 * sharing claims are made here — those need the owner's review.
 *
 * `PRIVACY_TEXT_REVIEWED` must only become `true` after the responsible person approves the text;
 * until then the screen says so.
 */
export const PRIVACY_TEXT_REVIEWED = false;

export type PrivacyItem = {
  id: string;
  title: string;
  /** Data handled. */
  data: string;
  /** What it is used for inside the app. */
  purpose: string;
};

export const PRIVACY_ITEMS: readonly PrivacyItem[] = [
  {
    id: 'account',
    title: 'Conta e acesso',
    data: 'E-mail e nome. O login é feito pelo Firebase Authentication (e-mail e senha ou Google); a API do AutoTrack não guarda sua senha.',
    purpose: 'Identificar sua conta e proteger o acesso aos seus dados.',
  },
  {
    id: 'profile',
    title: 'Dados cadastrais (opcionais)',
    data: 'Telefone, CPF ou CNPJ e CNH.',
    purpose: 'Completar o seu perfil. Documento e CNH ficam ocultos por padrão na tela de perfil.',
  },
  {
    id: 'mechanic-profile',
    title: 'Perfil profissional do mecânico',
    data: 'Nome profissional ou da oficina, documento (CPF/CNPJ), telefone de contato, cidade, endereço de atendimento, especialidades e descrição.',
    purpose:
      'Exibir e editar os dados profissionais da conta de mecânico. O documento profissional fica oculto por padrão; proprietários vinculados veem só a visão pública (sem documento).',
  },
  {
    id: 'vehicles',
    title: 'Veículos',
    data: 'Marca, modelo, versão, ano, placa, cor, combustível e quilometragem.',
    purpose: 'Identificar e acompanhar os seus veículos.',
  },
  {
    id: 'maintenances',
    title: 'Manutenções',
    data: 'Tipo, status, descrição, data, quilometragem, custo, oficina e observações.',
    purpose: 'Manter o histórico de manutenção de cada veículo.',
  },
  {
    id: 'estimates',
    title: 'Orçamentos de reparo',
    data: 'Título, descrição, itens (peças e mão de obra), valores e status.',
    purpose: 'Registrar e comparar orçamentos de reparo dos seus veículos.',
  },
];

/** Factual description of the account deletion policy of the API (docs/auth-and-user-lifecycle.md). */
export const DELETION_POLICY_TEXT =
  'Ao excluir a conta, seu perfil e os dados vinculados (veículos, manutenções e orçamentos) são removidos da API de forma definitiva, e o seu acesso é removido do Firebase. Não há como desfazer.';

/** Consequences listed before the user confirms the deletion. */
export const DELETION_CONSEQUENCES: readonly string[] = [
  'Seu perfil e seus dados cadastrais serão excluídos.',
  'Todos os seus veículos serão excluídos.',
  'As manutenções e os orçamentos desses veículos também serão excluídos.',
  'Seu acesso será removido: você não poderá entrar novamente com esta conta.',
  'A exclusão é definitiva e não pode ser desfeita.',
];
