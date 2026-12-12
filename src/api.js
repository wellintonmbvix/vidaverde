// Todas as chamadas a API passam por este modulo.
const API_PREFIXO = "/api";
const CHAVE_TOKEN = "vidaverde_token";
const CHAVE_NOME = "vidaverde_usuario";
const CHAVE_PERFIL = "vidaverde_perfil";

export function lerToken() {
  return typeof localStorage === "undefined" ? null : localStorage.getItem(CHAVE_TOKEN);
}

export function lerNomeUsuario() {
  return typeof localStorage === "undefined" ? null : localStorage.getItem(CHAVE_NOME);
}

export function lerUsuario() {
  if (typeof localStorage === "undefined") return null;
  const usuario = localStorage.getItem(CHAVE_PERFIL);
  return usuario ? JSON.parse(usuario) : null;
}

export function sair() {
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(CHAVE_TOKEN);
    localStorage.removeItem(CHAVE_NOME);
    localStorage.removeItem(CHAVE_PERFIL);
  }
}

async function requisicao(metodo, url, corpo) {
  const opcoes = {
    method: metodo,
    headers: {},
  };

  if (corpo !== undefined) {
    opcoes.headers["Content-Type"] = "application/json";
    opcoes.body = JSON.stringify(corpo);
  }

  const token = lerToken();
  if (token) {
    opcoes.headers.Authorization = `Bearer ${token}`;
  }

  const resposta = await fetch(url, opcoes);
  if (resposta.status === 204) return null;

  let dados = null;
  const texto = await resposta.text();
  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch {
      dados = texto;
    }
  }

  if (!resposta.ok) {
    const mensagem =
      dados && typeof dados === "object" ? dados.erro || dados.message || dados.mensagem : dados;
    throw new Error(mensagem || `Erro ${resposta.status}`);
  }

  return dados;
}

function montarUrl(caminho, parametros) {
  if (!parametros) return `${API_PREFIXO}${caminho}`;

  const pesquisa = new URLSearchParams();
  for (const [chave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== null && valor !== "") {
      pesquisa.set(chave, String(valor));
    }
  }

  const query = pesquisa.toString();
  return `${API_PREFIXO}${caminho}${query ? `?${query}` : ""}`;
}

export async function entrar(email, senha) {
  const dados = await requisicao("POST", `${API_PREFIXO}/auth/login`, {
    email,
    senha,
  });

  if (typeof localStorage !== "undefined") {
    localStorage.setItem(CHAVE_TOKEN, dados.token);
    localStorage.setItem(CHAVE_NOME, dados.usuario?.nome || "");
    localStorage.setItem(CHAVE_PERFIL, JSON.stringify(dados.usuario || {}));
  }

  return dados.usuario;
}

export const login = entrar;

export const verificarApi = () => requisicao("GET", `${API_PREFIXO}/health`);

export function listarVoluntarios(filtros = {}, ativo, page, limit) {
  if (typeof filtros === "string") {
    filtros = { nome: filtros, ativo, page, limit };
  }
  return requisicao("GET", montarUrl("/voluntarios", filtros));
}

export function obterVoluntario(id) {
  return requisicao("GET", `${API_PREFIXO}/voluntarios/${id}`);
}

export const buscarVoluntario = obterVoluntario;

export function cadastrarVoluntario(voluntario) {
  return requisicao("POST", `${API_PREFIXO}/voluntarios`, voluntario);
}

export function editarVoluntario(id, voluntario) {
  return requisicao("PUT", `${API_PREFIXO}/voluntarios/${id}`, voluntario);
}

export function obterHistoricoVoluntario(id) {
  return requisicao("GET", `${API_PREFIXO}/voluntarios/${id}/historico`);
}

export const listarHistoricoVoluntario = obterHistoricoVoluntario;
export const obterHistorico = obterHistoricoVoluntario;

export function listarCampanhas(filtros = {}, dataInicio, dataFim, page) {
  if (typeof filtros === "string") {
    filtros = {
      status: filtros,
      data_inicio: dataInicio,
      data_fim: dataFim,
      page,
    };
  }
  return requisicao("GET", montarUrl("/campanhas", filtros));
}

export function cadastrarCampanha(campanha) {
  return requisicao("POST", `${API_PREFIXO}/campanhas`, campanha);
}

export const criarCampanha = cadastrarCampanha;

export function obterCampanha(id) {
  return requisicao("GET", `${API_PREFIXO}/campanhas/${id}`);
}

export function associarVoluntarioCampanha(idCampanha, participacao) {
  return requisicao("POST", `${API_PREFIXO}/campanhas/${idCampanha}/voluntarios`, participacao);
}

export const associarVoluntario = associarVoluntarioCampanha;

export function listarDoacoes(filtros = {}, dataInicio, dataFim) {
  if (typeof filtros === "number") {
    filtros = {
      campanha_id: filtros,
      data_inicio: dataInicio,
      data_fim: dataFim,
    };
  }
  return requisicao("GET", montarUrl("/doacoes", filtros));
}

export function registrarDoacao(doacao) {
  return requisicao("POST", `${API_PREFIXO}/doacoes`, doacao);
}

export function listarDistribuicoes(filtros = {}) {
  if (typeof filtros === "number") {
    filtros = { campanha_id: filtros };
  }
  return requisicao("GET", montarUrl("/distribuicoes", filtros));
}

export function registrarDistribuicao(distribuicao) {
  return requisicao("POST", `${API_PREFIXO}/distribuicoes`, distribuicao);
}

export function gerarRelatorio(filtros = {}) {
  return requisicao("GET", montarUrl("/relatorios", filtros));
}
