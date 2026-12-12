import { lerUsuario } from "../api.js";

export function telaUsuario(raiz) {
  const usuario = lerUsuario() || {};
  raiz.innerHTML = `
    <section>
      <div class="cabecalho-pagina">
        <div>
          <p class="sobretitulo">SESSÃO ATUAL</p>
          <h1>Minha conta</h1>
        </div>
      </div>
      <article class="cartao conta-cartao">
        <div class="avatar" aria-hidden="true"></div>
        <div class="conta-dados">
          <h2 id="conta-nome"></h2>
          <dl>
            <div><dt>E-mail</dt><dd id="conta-email"></dd></div>
            <div><dt>Perfil</dt><dd id="conta-perfil"></dd></div>
          </dl>
          <p class="mensagem info">Os dados da conta são gerenciados pelo serviço de autenticação.</p>
        </div>
      </article>
    </section>
  `;

  raiz.querySelector("#conta-nome").textContent = usuario.nome || "Usuário autenticado";
  raiz.querySelector("#conta-email").textContent = usuario.email || "Não informado";
  raiz.querySelector("#conta-perfil").textContent = usuario.perfil || "Não informado";
}
