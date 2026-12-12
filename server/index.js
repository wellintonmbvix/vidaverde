import "dotenv/config";
import express from "express";
import db from "./db.js";
import auth, { autenticar } from "./auth.js";
import campanhas from "./routes/campanhas.js";
import distribuicoes from "./routes/distribuicoes.js";
import doacoes from "./routes/doacoes.js";
import relatorios from "./routes/relatorios.js";
import voluntarios from "./routes/voluntarios.js";
import { erroApi } from "./respostas.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("Defina JWT_SECRET com pelo menos 32 caracteres no arquivo .env");
  process.exit(1);
}

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (_req, res) => {
  await db.execute("SELECT 1");
  res.json({ status: "ok", app: "VidaVerde", banco: "ok", hora: new Date().toISOString() });
});

app.use("/api/auth", auth);
app.use("/api", autenticar);
app.use("/api/voluntarios", voluntarios);
app.use("/api/campanhas", campanhas);
app.use("/api/doacoes", doacoes);
app.use("/api/distribuicoes", distribuicoes);
app.use("/api/relatorios", relatorios);

app.use((_req, res) => {
  erroApi(res, 404, "NAO_ENCONTRADO", "Rota não encontrada");
});

app.use((error, _req, res, _next) => {
  if (error.type === "entity.parse.failed") {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Corpo JSON inválido");
  }
  console.error("Erro não tratado na API:", error);
  erroApi(res, 500, "ERRO_INTERNO", "Erro interno do servidor");
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`API Vida Verde rodando em http://localhost:${PORT}`);
});
