import { celula } from "../ui.js";

export function extrairLista(resposta) {
  if (Array.isArray(resposta)) return resposta;
  if (resposta && Array.isArray(resposta.data)) return resposta.data;
  throw new Error("A API retornou uma lista em formato inválido.");
}

export function linhaVazia(tbody, colunas, texto) {
  const linha = document.createElement("tr");
  const celulaVazia = document.createElement("td");
  celulaVazia.colSpan = colunas;
  celulaVazia.textContent = texto;
  linha.append(celulaVazia);
  tbody.replaceChildren(linha);
}

export function opcaoVazia(select, texto) {
  select.replaceChildren(new Option(texto, ""));
}

export function preencherSelect(select, itens, valor, rotulo, placeholder) {
  opcaoVazia(select, placeholder);
  for (const item of itens) {
    select.add(new Option(rotulo(item), item[valor]));
  }
}

export function formatarData(data) {
  if (!data) return "";
  const partes = String(data).slice(0, 10).split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : data;
}

export function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor) || 0);
}

export function linhaComCelulas(tbody, valores) {
  const linha = document.createElement("tr");
  for (const valor of valores) celula(linha, valor);
  tbody.append(linha);
  return linha;
}

export function botaoAcao(rotulo, classe, aoClicar) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.textContent = rotulo;
  if (classe) botao.className = classe;
  botao.addEventListener("click", aoClicar);
  return botao;
}
