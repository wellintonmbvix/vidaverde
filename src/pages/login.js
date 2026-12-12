import { entrar } from "../api.js";
import { mensagem } from "../ui.js";

export function telaLogin(raiz, aoEntrar) {
  raiz.innerHTML = `
    <main class="login">
      <div class="login-marca" aria-hidden="true">VV</div>
      <h1>Vida Verde</h1>
      <p class="subtitulo">Gestão de campanhas ambientais</p>
      <form id="form-login" class="cartao">
        <label>E-mail
          <input name="email" type="email" required autocomplete="username" />
        </label>
        <label>Senha
          <input name="senha" type="password" required autocomplete="current-password" />
        </label>
        <p id="msg-login" class="mensagem" role="status" hidden></p>
        <button type="submit">Entrar</button>
      </form>
    </main>
  `;

  const form = raiz.querySelector("#form-login");
  const msg = raiz.querySelector("#msg-login");

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    mensagem(msg, "Validando acesso...", "info");

    try {
      await entrar(form.elements.email.value.trim(), form.elements.senha.value);
      aoEntrar();
    } catch (erro) {
      mensagem(msg, erro.message);
      form.elements.senha.value = "";
      form.elements.senha.focus();
    } finally {
      botao.disabled = false;
    }
  });
}
