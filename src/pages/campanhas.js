import {
  associarVoluntarioCampanha,
  cadastrarCampanha,
  listarCampanhas,
  listarVoluntarios,
  obterCampanha,
} from "../api.js";
import { celula, mensagem } from "../ui.js";
import { botaoAcao, extrairLista, formatarData, linhaVazia, opcaoVazia } from "./helpers.js";

export function telaCampanhas(raiz) {
  raiz.innerHTML = `
    <section>
      <div class="cabecalho-pagina">
        <div>
          <p class="sobretitulo">VIDA VERDE / GESTÃO</p>
          <h1>Campanhas ambientais</h1>
        </div>
      </div>
      <form id="filtro-campanhas" class="cartao filtros">
        <label>Status
          <select name="status">
            <option value="">Todos os status</option>
            <option value="planejada">Planejada</option>
            <option value="em_andamento">Em andamento</option>
            <option value="concluida">Concluída</option>
          </select>
        </label>
        <label>Início a partir de <input type="date" name="data_inicio" /></label>
        <label>Até <input type="date" name="data_fim" /></label>
        <div class="acoes"><button type="submit">Filtrar</button><button type="reset" class="secundario">Limpar</button></div>
      </form>
      <div class="cartao tabela-cartao">
        <div class="secao-titulo"><h2>Campanhas cadastradas</h2><span id="contagem-campanhas" class="contador"></span></div>
        <div class="tabela-rolagem">
          <table>
            <thead><tr><th>Campanha</th><th>Local</th><th>Início</th><th>Status</th><th></th></tr></thead>
            <tbody id="lista-campanhas"></tbody>
          </table>
        </div>
      </div>
      <div id="detalhe-campanha"></div>
      <form id="form-campanha" class="cartao formulario">
        <div class="secao-titulo"><div><p class="sobretitulo">NOVO PROJETO</p><h2>Criar campanha</h2></div></div>
        <div class="grade">
          <label>Nome <input name="nome" required maxlength="150" /></label>
          <label>Local <input name="local" required maxlength="150" /></label>
          <label>Data de início <input name="data_inicio" type="date" required /></label>
          <label>Data de término <input name="data_fim" type="date" /></label>
          <label>Mudas previstas <input name="quantidade_mudas_prevista" type="number" min="1" step="1" required /></label>
          <label class="largo">Objetivo <textarea name="objetivo" required rows="3"></textarea></label>
          <p id="msg-campanha" class="mensagem largo" role="status" hidden></p>
          <div class="acoes largo"><button type="submit">Criar campanha</button></div>
        </div>
      </form>
    </section>
  `;

  const formFiltro = raiz.querySelector("#filtro-campanhas");
  const form = raiz.querySelector("#form-campanha");
  const msg = raiz.querySelector("#msg-campanha");
  const corpo = raiz.querySelector("#lista-campanhas");
  const detalhe = raiz.querySelector("#detalhe-campanha");

  async function carregar(filtros = {}) {
    linhaVazia(corpo, 5, "Carregando campanhas...");
    try {
      const resultado = await listarCampanhas(filtros);
      const campanhas = extrairLista(resultado);
      corpo.replaceChildren();
      raiz.querySelector("#contagem-campanhas").textContent = `${campanhas.length} encontradas`;
      if (!campanhas.length) {
        linhaVazia(corpo, 5, "Nenhuma campanha encontrada.");
        return;
      }

      for (const campanha of campanhas) {
        const linha = document.createElement("tr");
        celula(linha, campanha.nome);
        celula(linha, campanha.local);
        celula(linha, formatarData(campanha.data_inicio));
        const status = celula(linha, (campanha.status || "").replaceAll("_", " "));
        status.classList.add("status-celula");
        const acoes = celula(linha, "");
        acoes.append(botaoAcao("Ver detalhes", "secundario", () => mostrarDetalhes(campanha.id)));
        corpo.append(linha);
      }
    } catch (erro) {
      raiz.querySelector("#contagem-campanhas").textContent = "";
      linhaVazia(corpo, 5, erro.message);
    }
  }

  async function mostrarDetalhes(id) {
    detalhe.innerHTML = `<section class="cartao detalhe"><p class="mensagem info">Carregando detalhes...</p></section>`;
    try {
      const [campanha, respostaVoluntarios] = await Promise.all([
        obterCampanha(id),
        listarVoluntarios({ limit: 100 }),
      ]);
      const voluntarios = extrairLista(respostaVoluntarios);
      detalhe.innerHTML = `
        <article class="cartao detalhe">
          <div class="secao-titulo"><div><p class="sobretitulo">DETALHES</p><h2 id="detalhe-nome"></h2></div><button id="fechar-detalhe" type="button" class="secundario">Fechar</button></div>
          <dl class="dados-campanha">
            <div><dt>Local</dt><dd id="detalhe-local"></dd></div>
            <div><dt>Período</dt><dd id="detalhe-periodo"></dd></div>
            <div><dt>Status</dt><dd id="detalhe-status"></dd></div>
            <div><dt>Mudas previstas</dt><dd id="detalhe-mudas"></dd></div>
            <div class="largo"><dt>Objetivo</dt><dd id="detalhe-objetivo"></dd></div>
          </dl>
          <form id="form-associacao" class="associacao">
            <h3>Associar voluntário</h3>
            <div class="grade">
              <label>Voluntário <select name="voluntario_id" required></select></label>
              <label>Função <input name="funcao" maxlength="100" /></label>
              <label>Horas trabalhadas <input name="horas_trabalhadas" type="number" min="0" step="0.5" /></label>
              <label class="checkbox-label"><input name="presenca" type="checkbox" checked /> Presença confirmada</label>
              <p id="msg-associacao" class="mensagem largo" role="status" hidden></p>
              <div class="acoes largo"><button type="submit">Associar</button></div>
            </div>
          </form>
        </article>
      `;

      detalhe.querySelector("#detalhe-nome").textContent = campanha.nome || "";
      detalhe.querySelector("#detalhe-local").textContent = campanha.local || "";
      detalhe.querySelector("#detalhe-periodo").textContent =
        `${formatarData(campanha.data_inicio)}${campanha.data_fim ? ` a ${formatarData(campanha.data_fim)}` : ""}`;
      detalhe.querySelector("#detalhe-status").textContent = (campanha.status || "").replaceAll(
        "_",
        " ",
      );
      detalhe.querySelector("#detalhe-mudas").textContent =
        campanha.quantidade_mudas_prevista ?? "Não informado";
      detalhe.querySelector("#detalhe-objetivo").textContent = campanha.objetivo || "";
      detalhe.querySelector("#fechar-detalhe").onclick = () => detalhe.replaceChildren();

      const associacao = detalhe.querySelector("#form-associacao");
      const select = associacao.elements.voluntario_id;
      opcaoVazia(select, "Selecione um voluntário");
      for (const voluntario of voluntarios) {
        select.add(new Option(voluntario.nome, voluntario.id));
      }

      associacao.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const dados = {
          voluntario_id: Number(select.value),
          funcao: associacao.elements.funcao.value.trim() || null,
          horas_trabalhadas: associacao.elements.horas_trabalhadas.value
            ? Number(associacao.elements.horas_trabalhadas.value)
            : null,
          presenca: associacao.elements.presenca.checked,
        };
        try {
          await associarVoluntarioCampanha(id, dados);
          mensagem(
            detalhe.querySelector("#msg-associacao"),
            "Voluntário associado à campanha.",
            "sucesso",
          );
          associacao.reset();
          associacao.elements.presenca.checked = true;
        } catch (erro) {
          mensagem(detalhe.querySelector("#msg-associacao"), erro.message);
        }
      });
    } catch (erro) {
      detalhe.innerHTML = "";
      const aviso = document.createElement("p");
      aviso.className = "mensagem erro";
      aviso.textContent = erro.message;
      detalhe.append(aviso);
    }
  }

  formFiltro.addEventListener("submit", (evento) => {
    evento.preventDefault();
    carregar(Object.fromEntries(new FormData(formFiltro)));
  });
  formFiltro.addEventListener("reset", () => setTimeout(() => carregar(), 0));

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const dados = {
      nome: form.elements.nome.value.trim(),
      local: form.elements.local.value.trim(),
      data_inicio: form.elements.data_inicio.value,
      data_fim: form.elements.data_fim.value || null,
      objetivo: form.elements.objetivo.value.trim(),
      quantidade_mudas_prevista: Number(form.elements.quantidade_mudas_prevista.value),
    };
    try {
      await cadastrarCampanha(dados);
      mensagem(msg, "Campanha criada com sucesso.", "sucesso");
      form.reset();
      await carregar();
    } catch (erro) {
      mensagem(msg, erro.message);
    }
  });

  carregar();
}
