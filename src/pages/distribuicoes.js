import { listarCampanhas, listarDistribuicoes, registrarDistribuicao } from "../api.js";
import { celula, mensagem } from "../ui.js";
import { extrairLista, formatarData, linhaVazia, preencherSelect } from "./helpers.js";

export function telaDistribuicoes(raiz) {
  raiz.innerHTML = `
    <section>
      <div class="cabecalho-pagina">
        <div><p class="sobretitulo">VIDA VERDE / REFLORESTAMENTO</p><h1>Distribuição de mudas</h1></div>
      </div>
      <form id="filtro-distribuicoes" class="cartao filtros">
        <label>Campanha <select name="campanha_id"><option value="">Todas</option></select></label>
        <div class="acoes"><button type="submit">Filtrar</button><button type="reset" class="secundario">Limpar</button></div>
      </form>
      <div class="cartao tabela-cartao">
        <div class="secao-titulo"><h2>Distribuições registradas</h2><span id="total-mudas" class="contador"></span></div>
        <div class="tabela-rolagem">
          <table><thead><tr><th>Data</th><th>Campanha</th><th>Espécie</th><th>Quantidade</th><th>Local</th></tr></thead><tbody id="lista-distribuicoes"></tbody></table>
        </div>
      </div>
      <form id="form-distribuicao" class="cartao formulario">
        <div class="secao-titulo"><div><p class="sobretitulo">NOVO REGISTRO</p><h2>Registrar distribuição</h2></div></div>
        <div class="grade">
          <label>Campanha <select name="campanha_id" required></select></label>
          <label>Espécie de muda <input name="especie" required maxlength="100" /></label>
          <label>Quantidade <input name="quantidade_mudas" type="number" min="1" step="1" required /></label>
          <label>Data <input name="data_registro" type="date" required /></label>
          <label class="largo">Local de distribuição <input name="local_distribuicao" maxlength="255" /></label>
          <p id="msg-distribuicao" class="mensagem largo" role="status" hidden></p>
          <div class="acoes largo"><button type="submit">Registrar distribuição</button></div>
        </div>
      </form>
    </section>
  `;

  const filtro = raiz.querySelector("#filtro-distribuicoes");
  const form = raiz.querySelector("#form-distribuicao");
  const msg = raiz.querySelector("#msg-distribuicao");
  const corpo = raiz.querySelector("#lista-distribuicoes");

  async function carregar(filtros = {}) {
    linhaVazia(corpo, 5, "Carregando distribuições...");
    try {
      const resultado = await listarDistribuicoes(filtros);
      const distribuicoes = extrairLista(resultado);
      corpo.replaceChildren();
      raiz.querySelector("#total-mudas").textContent =
        resultado.total_mudas !== undefined
          ? `${resultado.total_mudas} mudas distribuídas`
          : `${distribuicoes.length} registros`;
      if (!distribuicoes.length) {
        linhaVazia(corpo, 5, "Nenhuma distribuição encontrada.");
        return;
      }
      for (const distribuicao of distribuicoes) {
        const linha = document.createElement("tr");
        celula(linha, formatarData(distribuicao.data_registro));
        celula(linha, distribuicao.campanha_nome || `Campanha ${distribuicao.campanha_id}`);
        celula(linha, distribuicao.especie);
        celula(linha, distribuicao.quantidade_mudas);
        celula(linha, distribuicao.local_distribuicao);
        corpo.append(linha);
      }
    } catch (erro) {
      raiz.querySelector("#total-mudas").textContent = "";
      linhaVazia(corpo, 5, erro.message);
    }
  }

  async function iniciar() {
    try {
      const campanhas = extrairLista(await listarCampanhas({}));
      const rotulo = (campanha) => campanha.nome;
      preencherSelect(filtro.elements.campanha_id, campanhas, "id", rotulo, "Todas");
      preencherSelect(form.elements.campanha_id, campanhas, "id", rotulo, "Selecione uma campanha");
      form.elements.data_registro.value = new Date().toLocaleDateString("sv-SE");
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
      quantidade_mudas: Number(form.elements.quantidade_mudas.value),
      especie: form.elements.especie.value.trim(),
      local_distribuicao: form.elements.local_distribuicao.value.trim() || null,
      data_registro: form.elements.data_registro.value,
    };
    try {
      await registrarDistribuicao(dados);
      mensagem(msg, "Distribuição registrada com sucesso.", "sucesso");
      const campanha = form.elements.campanha_id.value;
      form.reset();
      form.elements.campanha_id.value = campanha;
      form.elements.data_registro.value = new Date().toLocaleDateString("sv-SE");
      await carregar();
    } catch (erro) {
      mensagem(msg, erro.message);
    }
  });

  iniciar();
}
