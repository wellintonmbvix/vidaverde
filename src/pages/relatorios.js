import { gerarRelatorio } from "../api.js";
import { celula, mensagem } from "../ui.js";
import { formatarData, formatarMoeda, linhaVazia } from "./helpers.js";

export function telaRelatorios(raiz) {
  const agora = new Date();
  raiz.innerHTML = `
    <section>
      <div class="cabecalho-pagina">
        <div><p class="sobretitulo">VIDA VERDE / INDICADORES</p><h1>Relatórios</h1></div>
      </div>
      <form id="form-relatorio" class="cartao filtros">
        <label>Mês
          <select name="mes" required>
            <option value="1">Janeiro</option><option value="2">Fevereiro</option>
            <option value="3">Março</option><option value="4">Abril</option>
            <option value="5">Maio</option><option value="6">Junho</option>
            <option value="7">Julho</option><option value="8">Agosto</option>
            <option value="9">Setembro</option><option value="10">Outubro</option>
            <option value="11">Novembro</option><option value="12">Dezembro</option>
          </select>
        </label>
        <label>Ano <input name="ano" type="number" min="2000" step="1" required /></label>
        <div class="acoes"><button type="submit">Gerar relatório</button></div>
      </form>
      <p id="msg-relatorio" class="mensagem" role="status" hidden></p>
      <div id="resultado-relatorio"></div>
    </section>
  `;

  const form = raiz.querySelector("#form-relatorio");
  const msg = raiz.querySelector("#msg-relatorio");
  const resultado = raiz.querySelector("#resultado-relatorio");
  form.elements.mes.value = String(agora.getMonth() + 1);
  form.elements.ano.value = String(agora.getFullYear());

  function renderizar(relatorio) {
    resultado.innerHTML = `
      <div class="grade-indicadores">
        <article class="indicador"><span>Campanhas realizadas</span><strong id="rel-campanhas"></strong></article>
        <article class="indicador"><span>Voluntários participantes</span><strong id="rel-voluntarios"></strong></article>
        <article class="indicador"><span>Mudas distribuídas</span><strong id="rel-mudas"></strong></article>
        <article class="indicador"><span>Doações recebidas</span><strong id="rel-doacoes"></strong></article>
      </div>
      <div class="cartao tabela-cartao">
        <div class="secao-titulo"><h2>Campanhas no período</h2><span id="periodo-relatorio" class="contador"></span></div>
        <div class="tabela-rolagem">
          <table><thead><tr><th>Campanha</th><th>Data</th><th>Participantes</th><th>Mudas</th><th>Doações</th></tr></thead><tbody id="lista-relatorio"></tbody></table>
        </div>
      </div>
    `;
    resultado.querySelector("#rel-campanhas").textContent = relatorio.campanhas_realizadas ?? 0;
    resultado.querySelector("#rel-voluntarios").textContent =
      relatorio.total_voluntarios_participantes ?? 0;
    resultado.querySelector("#rel-mudas").textContent = Number(
      relatorio.total_mudas_distribuidas ?? 0,
    ).toLocaleString("pt-BR");
    resultado.querySelector("#rel-doacoes").textContent = formatarMoeda(relatorio.total_doacoes);
    resultado.querySelector("#periodo-relatorio").textContent = relatorio.periodo
      ? `${String(relatorio.periodo.mes).padStart(2, "0")}/${relatorio.periodo.ano}`
      : "";

    const corpo = resultado.querySelector("#lista-relatorio");
    if (!Array.isArray(relatorio.campanhas)) {
      throw new Error("A API retornou os dados das campanhas em formato inválido.");
    }
    if (!relatorio.campanhas.length) {
      linhaVazia(corpo, 5, "Nenhuma campanha no período selecionado.");
      return;
    }
    for (const campanha of relatorio.campanhas) {
      const linha = document.createElement("tr");
      celula(linha, campanha.nome);
      celula(linha, formatarData(campanha.data));
      celula(linha, campanha.participantes ?? 0);
      celula(linha, Number(campanha.mudas ?? 0).toLocaleString("pt-BR"));
      celula(linha, formatarMoeda(campanha.doacoes));
      corpo.append(linha);
    }
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    mensagem(msg, "Gerando relatório...", "info");
    resultado.replaceChildren();
    try {
      const relatorio = await gerarRelatorio({
        mes: Number(form.elements.mes.value),
        ano: Number(form.elements.ano.value),
      });
      renderizar(relatorio);
      mensagem(msg, "", "info");
    } catch (erro) {
      mensagem(msg, erro.message);
    } finally {
      botao.disabled = false;
    }
  });

  form.requestSubmit();
}
