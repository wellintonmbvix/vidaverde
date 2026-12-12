import {
  cadastrarVoluntario,
  editarVoluntario,
  listarVoluntarios,
  obterHistoricoVoluntario,
} from "../api.js";
import { celula, mensagem } from "../ui.js";
import { botaoAcao, extrairLista, linhaVazia } from "./helpers.js";

export function telaVoluntarios(raiz) {
  raiz.innerHTML = `
    <section>
      <div class="cabecalho-pagina">
        <div><p class="sobretitulo">VIDA VERDE / COMUNIDADE</p><h1>Voluntários</h1></div>
      </div>
      <form id="filtro-voluntarios" class="cartao filtros">
        <label>Nome <input name="nome" placeholder="Buscar por nome" /></label>
        <label>Status
          <select name="ativo">
            <option value="">Todos</option>
            <option value="true">Ativos</option>
            <option value="false">Inativos</option>
          </select>
        </label>
        <div class="acoes"><button type="submit">Buscar</button><button type="reset" class="secundario">Limpar</button></div>
      </form>
      <div class="cartao tabela-cartao">
        <div class="secao-titulo"><h2>Cadastro de voluntários</h2><span id="contagem-voluntarios" class="contador"></span></div>
        <div class="tabela-rolagem">
          <table>
            <thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Status</th><th></th></tr></thead>
            <tbody id="lista-voluntarios"></tbody>
          </table>
        </div>
      </div>
      <div id="historico-voluntario"></div>
      <form id="form-voluntario" class="cartao formulario">
        <div class="secao-titulo"><div><p class="sobretitulo">CADASTRO</p><h2 id="titulo-form-voluntario">Adicionar voluntário</h2></div></div>
        <input type="hidden" name="id" />
        <div class="grade">
          <label>Nome <input name="nome" required maxlength="150" /></label>
          <label>CPF <input name="cpf" required inputmode="numeric" placeholder="000.000.000-00" /></label>
          <label>E-mail <input name="email" type="email" required /></label>
          <label>Telefone <input name="telefone" required maxlength="30" /></label>
          <label class="largo">Endereço <input name="endereco" maxlength="255" /></label>
          <p id="msg-voluntario" class="mensagem largo" role="status" hidden></p>
          <div class="acoes largo"><button type="submit">Salvar voluntário</button><button type="reset" class="secundario">Limpar</button></div>
        </div>
      </form>
    </section>
  `;

  const filtro = raiz.querySelector("#filtro-voluntarios");
  const form = raiz.querySelector("#form-voluntario");
  const msg = raiz.querySelector("#msg-voluntario");
  const corpo = raiz.querySelector("#lista-voluntarios");
  const historico = raiz.querySelector("#historico-voluntario");

  async function carregar(filtros = {}) {
    linhaVazia(corpo, 5, "Carregando voluntários...");
    try {
      if (filtros.ativo !== undefined && filtros.ativo !== "") {
        filtros.ativo = filtros.ativo === "true";
      }
      const resultado = await listarVoluntarios({ ...filtros, limit: 100 });
      const voluntarios = extrairLista(resultado);
      corpo.replaceChildren();
      raiz.querySelector("#contagem-voluntarios").textContent = `${voluntarios.length} encontrados`;
      if (!voluntarios.length) {
        linhaVazia(corpo, 5, "Nenhum voluntário encontrado.");
        return;
      }

      for (const voluntario of voluntarios) {
        const linha = document.createElement("tr");
        celula(linha, voluntario.nome);
        celula(linha, voluntario.email);
        celula(linha, voluntario.telefone);
        celula(linha, voluntario.ativo === false ? "Inativo" : "Ativo");
        const acoes = celula(linha, "");
        acoes.append(
          botaoAcao("Editar", "secundario", () => preencherFormulario(voluntario)),
          botaoAcao("Histórico", "secundario", () =>
            carregarHistorico(voluntario.id, voluntario.nome),
          ),
        );
        corpo.append(linha);
      }
    } catch (erro) {
      raiz.querySelector("#contagem-voluntarios").textContent = "";
      linhaVazia(corpo, 5, erro.message);
    }
  }

  function preencherFormulario(voluntario) {
    form.elements.id.value = voluntario.id;
    form.elements.nome.value = voluntario.nome || "";
    form.elements.cpf.value = voluntario.cpf || "";
    form.elements.email.value = voluntario.email || "";
    form.elements.telefone.value = voluntario.telefone || "";
    form.elements.endereco.value = voluntario.endereco || "";
    raiz.querySelector("#titulo-form-voluntario").textContent = "Editar voluntário";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    form.elements.nome.focus();
  }

  async function carregarHistorico(id, nome) {
    historico.innerHTML = `<article class="cartao"><p class="mensagem info">Carregando histórico...</p></article>`;
    try {
      const resultado = await obterHistoricoVoluntario(id);
      const participacoes = resultado.participacoes;
      historico.innerHTML = `
        <article class="cartao tabela-cartao">
          <div class="secao-titulo"><div><p class="sobretitulo">PARTICIPAÇÃO</p><h2 id="titulo-historico"></h2></div><button id="fechar-historico" class="secundario" type="button">Fechar</button></div>
          <div class="tabela-rolagem">
            <table><thead><tr><th>Campanha</th><th>Função</th><th>Horas</th><th>Presença</th></tr></thead><tbody id="corpo-historico"></tbody></table>
          </div>
        </article>
      `;
      historico.querySelector("#titulo-historico").textContent = `Histórico de ${nome}`;
      historico.querySelector("#fechar-historico").onclick = () => historico.replaceChildren();
      const corpoHistorico = historico.querySelector("#corpo-historico");
      if (!Array.isArray(participacoes)) {
        throw new Error("A API retornou o histórico em formato inválido.");
      }
      if (!participacoes.length) {
        linhaVazia(corpoHistorico, 4, "Este voluntário ainda não tem participações.");
        return;
      }
      for (const item of participacoes) {
        const linha = document.createElement("tr");
        celula(linha, item.campanha_nome || `Campanha ${item.campanha_id || ""}`);
        celula(linha, item.funcao || "Não informada");
        celula(linha, item.horas_trabalhadas ?? "—");
        celula(linha, item.presenca === false ? "Não" : "Sim");
        corpoHistorico.append(linha);
      }
    } catch (erro) {
      historico.replaceChildren();
      const aviso = document.createElement("p");
      aviso.className = "mensagem erro";
      aviso.textContent = erro.message;
      historico.append(aviso);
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
      nome: form.elements.nome.value.trim(),
      cpf: form.elements.cpf.value.trim(),
      email: form.elements.email.value.trim(),
      telefone: form.elements.telefone.value.trim(),
      endereco: form.elements.endereco.value.trim() || null,
    };
    try {
      if (form.elements.id.value) {
        await editarVoluntario(form.elements.id.value, dados);
        mensagem(msg, "Dados do voluntário atualizados.", "sucesso");
      } else {
        await cadastrarVoluntario(dados);
        mensagem(msg, "Voluntário cadastrado com sucesso.", "sucesso");
      }
      form.reset();
      form.elements.id.value = "";
      raiz.querySelector("#titulo-form-voluntario").textContent = "Adicionar voluntário";
      await carregar();
    } catch (erro) {
      mensagem(msg, erro.message);
    }
  });

  form.addEventListener("reset", () => {
    form.elements.id.value = "";
    raiz.querySelector("#titulo-form-voluntario").textContent = "Adicionar voluntário";
    historico.replaceChildren();
  });

  carregar();
}
