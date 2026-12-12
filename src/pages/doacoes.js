import { listarCampanhas, listarDoacoes, registrarDoacao } from "../api.js";
import { celula, mensagem } from "../ui.js";
import {
  extrairLista,
  formatarData,
  formatarMoeda,
  linhaVazia,
  preencherSelect,
} from "./helpers.js";

export function telaDoacoes(raiz) {
  raiz.innerHTML = `
    <section>
      <div class="cabecalho-pagina">
        <div><p class="sobretitulo">VIDA VERDE / ARRECADAÇÃO</p><h1>Doações financeiras</h1></div>
      </div>
      <form id="filtro-doacoes" class="cartao filtros">
        <label>Campanha <select name="campanha_id"><option value="">Todas</option></select></label>
        <label>Data inicial <input name="data_inicio" type="date" /></label>
        <label>Data final <input name="data_fim" type="date" /></label>
        <div class="acoes"><button type="submit">Filtrar</button><button type="reset" class="secundario">Limpar</button></div>
      </form>
      <div class="cartao tabela-cartao">
        <div class="secao-titulo"><h2>Doações registradas</h2><span id="total-arrecadado" class="contador"></span></div>
        <div class="tabela-rolagem">
          <table><thead><tr><th>Data</th><th>Campanha</th><th>Doador</th><th>Valor</th><th>Observação</th></tr></thead><tbody id="lista-doacoes"></tbody></table>
        </div>
      </div>
      <form id="form-doacao" class="cartao formulario">
        <div class="secao-titulo"><div><p class="sobretitulo">NOVA ENTRADA</p><h2>Registrar doação</h2></div></div>
        <div class="grade">
          <label>Campanha <select name="campanha_id" required></select></label>
          <label>Nome do doador <input name="nome_doador" required maxlength="150" /></label>
          <label>Valor (R$) <input name="valor" type="number" min="0.01" step="0.01" required /></label>
          <label>Data da doação <input name="data_doacao" type="date" required /></label>
          <label class="largo">Observação <textarea name="observacao" rows="2"></textarea></label>
          <p id="msg-doacao" class="mensagem largo" role="status" hidden></p>
          <div class="acoes largo"><button type="submit">Registrar doação</button></div>
        </div>
      </form>
    </section>
  `;

  const filtro = raiz.querySelector("#filtro-doacoes");
  const form = raiz.querySelector("#form-doacao");
  const msg = raiz.querySelector("#msg-doacao");
  const corpo = raiz.querySelector("#lista-doacoes");

  async function carregar(filtros = {}) {
    linhaVazia(corpo, 5, "Carregando doações...");
    try {
      const resultado = await listarDoacoes(filtros);
      const doacoes = extrairLista(resultado);
      corpo.replaceChildren();
      raiz.querySelector("#total-arrecadado").textContent =
        resultado.total_arrecadado !== undefined
          ? `Total: ${formatarMoeda(resultado.total_arrecadado)}`
          : `${doacoes.length} registros`;
      if (!doacoes.length) {
        linhaVazia(corpo, 5, "Nenhuma doação encontrada.");
        return;
      }
      for (const doacao of doacoes) {
        const linha = document.createElement("tr");
        celula(linha, formatarData(doacao.data_doacao));
        celula(linha, doacao.campanha_nome || doacao.campanha || `Campanha ${doacao.campanha_id}`);
        celula(linha, doacao.nome_doador);
        celula(linha, formatarMoeda(doacao.valor));
        celula(linha, doacao.observacao);
        corpo.append(linha);
      }
    } catch (erro) {
      raiz.querySelector("#total-arrecadado").textContent = "";
      linhaVazia(corpo, 5, erro.message);
    }
  }

  async function iniciar() {
    try {
      const campanhas = extrairLista(await listarCampanhas({}));
      const rotulo = (campanha) => campanha.nome;
      preencherSelect(filtro.elements.campanha_id, campanhas, "id", rotulo, "Todas");
      preencherSelect(form.elements.campanha_id, campanhas, "id", rotulo, "Selecione uma campanha");
      form.elements.data_doacao.value = new Date().toLocaleDateString("sv-SE");
      await carregar();
    } catch (erro) {
      mensagem(msg, erro.message);
      linhaVazia(corpo, 5, erro.message);
    }
  }

  filtro.addEventListener("submit", (evento) => {
    evento.preventDefault();
    carregar(Object.fromEntries(new FormData(filtro)));
  });
  filtro.addEventListener("reset", () => setTimeout(() => carregar(), 0));

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const dados = {
      campanha_id: Number(form.elements.campanha_id.value),
      nome_doador: form.elements.nome_doador.value.trim(),
      valor: Number(form.elements.valor.value),
      data_doacao: form.elements.data_doacao.value,
      observacao: form.elements.observacao.value.trim() || null,
    };
    try {
      await registrarDoacao(dados);
      mensagem(msg, "Doação registrada com sucesso.", "sucesso");
      const campanha = form.elements.campanha_id.value;
      form.reset();
      form.elements.campanha_id.value = campanha;
      form.elements.data_doacao.value = new Date().toLocaleDateString("sv-SE");
      await carregar();
    } catch (erro) {
      mensagem(msg, erro.message);
    }
  });

  iniciar();
}
