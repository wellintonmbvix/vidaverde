import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./db.js";
import { erroApi } from "./respostas.js";
import { validarLogin } from "./validacao.js";

const router = Router();

router.post("/login", async (req, res) => {
  const erro = validarLogin(req.body);
  if (erro) return erroApi(res, 400, "ERRO_VALIDACAO", erro);

  const email = req.body.email.trim().toLowerCase();
  const [linhas] = await db.execute(
    `SELECT id_usuario, nome, email, senha, perfil, ativo
       FROM usuario
      WHERE email = ? AND ativo = 1`,
    [email],
  );
  const usuario = linhas[0];
  const senhaConfere = usuario && (await bcrypt.compare(req.body.senha, usuario.senha));
  if (!senhaConfere) {
    return erroApi(res, 401, "NAO_AUTORIZADO", "E-mail ou senha inválidos");
  }

  const perfil = usuario.perfil.toLowerCase();
  const token = jwt.sign(
    { id: Number(usuario.id_usuario), nome: usuario.nome, perfil },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "8h" },
  );
  res.json({
    token,
    usuario: {
      id: Number(usuario.id_usuario),
      nome: usuario.nome,
      email: usuario.email,
      perfil,
      ativo: Boolean(usuario.ativo),
    },
  });
});

export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo !== "Bearer" || !token) {
    return erroApi(res, 401, "NAO_AUTORIZADO", "Token ausente");
  }
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    erroApi(res, 401, "NAO_AUTORIZADO", "Token inválido ou expirado");
  }
}

export default router;
