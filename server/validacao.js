import { dataValida } from "./respostas.js";

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORMATO_CPF = /^\d{3}\.\d{3}\.\d{3}-\d{2}$|^\d{11}$/;
const STATUS_CAMPANHA = new Set(["planejada", "em_andamento", "concluida"]);

function objeto(dados) {
  return dados !== null && typeof dados === "object" && !Array.isArray(dados);
}

function texto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

export function validarLogin(dados) {
  if (!objeto(dados)) return "Informe e-mail e senha";
  const email = texto(dados.email);
  if (!email || !dados.senha) return "Informe e-mail e senha";
  if (!FORMATO_EMAIL.test(email)) return "E-mail inválido";
  if (typeof dados.senha !== "string") return "Senha inválida";
  if (email.length > 254) return "E-mail excede o limite de caracteres";
  if (dados.senha.length < 6) return "Senha deve ter ao menos 6 caracteres";
  if (Buffer.byteLength(dados.senha, "utf8") > 72) return "Senha excede o limite suportado";
  return null;
}

export function validarVoluntario(dados) {
  if (!objeto(dados)) return "Informe os dados do voluntário";
  if (!texto(dados.nome)) return "Nome é obrigatório";
  if (texto(dados.nome).length > 150) return "Nome pode ter no máximo 150 caracteres";
  if (!FORMATO_CPF.test(texto(dados.cpf))) {
    return "CPF inválido (use 000.000.000-00)";
  }
  if (!FORMATO_EMAIL.test(texto(dados.email))) return "E-mail inválido";
  if (texto(dados.email).length > 254) return "E-mail excede o limite de caracteres";
  if (!texto(dados.telefone)) return "Telefone é obrigatório";
  if (texto(dados.telefone).length > 30) return "Telefone pode ter no máximo 30 caracteres";
  if (dados.endereco != null && typeof dados.endereco !== "string") {
    return "Endereço inválido";
  }
  if (texto(dados.endereco).length > 255) {
    return "Endereço pode ter no máximo 255 caracteres";
  }
  return null;
}

export function validarCampanha(dados) {
  if (!objeto(dados)) return "Informe os dados da campanha";
  if (!texto(dados.nome)) return "Nome da campanha é obrigatório";
  if (texto(dados.nome).length > 150) return "Nome pode ter no máximo 150 caracteres";
  if (!texto(dados.local)) return "Local da campanha é obrigatório";
  if (texto(dados.local).length > 150) return "Local pode ter no máximo 150 caracteres";
  if (!dataValida(dados.data_inicio)) return "Data de início inválida (use AAAA-MM-DD)";
  if (dados.data_fim != null && !dataValida(dados.data_fim)) {
    return "Data de término inválida (use AAAA-MM-DD)";
  }
  if (dados.data_fim && dados.data_fim < dados.data_inicio) {
    return "Data de término deve ser igual ou posterior à data de início";
  }
  if (!texto(dados.objetivo)) return "Objetivo da campanha é obrigatório";
  if (
    !Number.isSafeInteger(dados.quantidade_mudas_prevista) ||
    dados.quantidade_mudas_prevista < 1 ||
    dados.quantidade_mudas_prevista > 4294967295
  ) {
    return "Quantidade prevista de mudas deve ser um inteiro maior que zero";
  }
  return null;
}

export function validarParticipacao(dados) {
  if (!objeto(dados)) return "Informe os dados da participação";
  if (
    !Number.isSafeInteger(dados.voluntario_id) ||
    dados.voluntario_id < 1 ||
    dados.voluntario_id > 4294967295
  ) {
    return "Voluntário é obrigatório";
  }
  if (dados.funcao != null && typeof dados.funcao !== "string") return "Função inválida";
  if (texto(dados.funcao).length > 100) return "Função pode ter no máximo 100 caracteres";
  if (
    dados.horas_trabalhadas != null &&
    (!Number.isFinite(dados.horas_trabalhadas) ||
      dados.horas_trabalhadas < 0 ||
      dados.horas_trabalhadas > 9999.99)
  ) {
    return "Horas trabalhadas deve ser um número igual ou maior que zero";
  }
  if (dados.presenca != null && typeof dados.presenca !== "boolean") {
    return "Presença deve ser verdadeira ou falsa";
  }
  return null;
}

export function validarDoacao(dados) {
  if (!objeto(dados)) return "Informe os dados da doação";
  if (
    !Number.isSafeInteger(dados.campanha_id) ||
    dados.campanha_id < 1 ||
    dados.campanha_id > 4294967295
  ) {
    return "Campanha é obrigatória";
  }
  if (!texto(dados.nome_doador)) return "Nome do doador é obrigatório";
  if (texto(dados.nome_doador).length > 150) {
    return "Nome do doador pode ter no máximo 150 caracteres";
  }
  if (!Number.isFinite(dados.valor) || dados.valor <= 0 || dados.valor > 9999999999.99) {
    return "Valor da doação deve ser maior que zero";
  }
  if (!dataValida(dados.data_doacao)) return "Data da doação inválida (use AAAA-MM-DD)";
  if (dados.observacao != null && typeof dados.observacao !== "string") {
    return "Observação inválida";
  }
  return null;
}

export function validarDistribuicao(dados) {
  if (!objeto(dados)) return "Informe os dados da distribuição";
  if (
    !Number.isSafeInteger(dados.campanha_id) ||
    dados.campanha_id < 1 ||
    dados.campanha_id > 4294967295
  ) {
    return "Campanha é obrigatória";
  }
  if (
    !Number.isSafeInteger(dados.quantidade_mudas) ||
    dados.quantidade_mudas < 1 ||
    dados.quantidade_mudas > 4294967295
  ) {
    return "Quantidade deve ser um inteiro maior que zero";
  }
  if (!texto(dados.especie)) return "Espécie da muda é obrigatória";
  if (texto(dados.especie).length > 100) {
    return "Espécie pode ter no máximo 100 caracteres";
  }
  if (dados.local_distribuicao != null && typeof dados.local_distribuicao !== "string") {
    return "Local de distribuição inválido";
  }
  if (dados.local_distribuicao != null && texto(dados.local_distribuicao).length > 255) {
    return "Local pode ter no máximo 255 caracteres";
  }
  if (!dataValida(dados.data_registro)) return "Data do registro inválida (use AAAA-MM-DD)";
  return null;
}

export function statusCampanhaValido(status) {
  return STATUS_CAMPANHA.has(status);
}
