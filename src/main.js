import "./style.css";
import { lerNomeUsuario, lerToken, sair } from "./api.js";
import { telaCampanhas } from "./pages/campanhas.js";
import { telaDoacoes } from "./pages/doacoes.js";
import { telaDistribuicoes } from "./pages/distribuicoes.js";
import { telaLogin } from "./pages/login.js";
import { telaRelatorios } from "./pages/relatorios.js";
import { telaUsuario } from "./pages/usuario.js";
import { telaVoluntarios } from "./pages/voluntarios.js";

const app = document.querySelector("#app");

function mostrarApp() {
  app.innerHTML = `
    <header class="topo">
      <a class="marca" href="#" aria-label="Vida Verde, início">Vida Verde</a>
      <nav aria-label="Navegação principal">
        <button data-tela="campanhas">Campanhas</button>
        <button data-tela="voluntarios">Voluntários</button>
        <button data-tela="doacoes">Doações</button>
        <button data-tela="distribuicoes">Mudas</button>
        <button data-tela="relatorios">Relatórios</button>
      </nav>
      <button id="conta" class="usuario"></button>
      <button id="sair" class="secundario">Sair</button>
    </header>
    <main id="conteudo"></main>
  `;

  const conteudo = app.querySelector("#conteudo");
  const telas = {
    campanhas: telaCampanhas,
    voluntarios: telaVoluntarios,
    doacoes: telaDoacoes,
    distribuicoes: telaDistribuicoes,
    relatorios: telaRelatorios,
    usuario: telaUsuario,
  };

  app.querySelector("#conta").textContent = lerNomeUsuario() || "Minha conta";
  app.querySelector("#conta").onclick = () => telas.usuario(conteudo);

  for (const botao of app.querySelectorAll("nav button")) {
    botao.onclick = () => {
      for (const item of app.querySelectorAll("nav button")) {
        item.classList.toggle("ativo", item === botao);
      }
      telas[botao.dataset.tela](conteudo);
    };
  }

  app.querySelector(".marca").onclick = (evento) => {
    evento.preventDefault();
    app.querySelector('nav button[data-tela="campanhas"]').click();
  };

  app.querySelector("#sair").onclick = () => {
    sair();
    iniciar();
  };

  app.querySelector('nav button[data-tela="campanhas"]').click();
}

function iniciar() {
  if (lerToken()) mostrarApp();
  else telaLogin(app, mostrarApp);
}

iniciar();
