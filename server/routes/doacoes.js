import { Router } from "express";
import db from "../db.js";
import { dataValida, erroApi, idPositivo, mapaReferencia } from "../respostas.js";
import { validarDoacao } from "../validacao.js";

const router = Router();
const CAMPOS = `
  d.id_doacao AS id,
  d.id_campanha AS campanha_id,
  c.nome AS campanha_nome,
  d.nome_doador,
  d.valor,
  DATE_FORMAT(d.data_doacao, '%Y-%m-%d') AS data_doacao,
  d.observacao`;

function normalizar(doacao) {
  return {
    ...doacao,
    id: Number(doacao.id),
    campanha_id: Number(doacao.campanha_id),
    valor: Number(doacao.valor),
  };
}

function filtrosDoacoes(query) {
  const condicoes = [];
  const valores = [];
  if (query.campanha_id !== undefined) {
    const campanhaId = idPositivo(query.campanha_id);
    if (!campanhaId) return { erro: "ID de campanha inválido" };
    condicoes.push("d.id_campanha = ?");
    valores.push(campanhaId);
  }
  for (const chave of ["data_inicio", "data_fim"]) {
    if (query[chave] !== undefined) {
      if (!dataValida(query[chave])) return { erro: `${chave} inválida` };
      condicoes.push(`d.data_doacao ${chave === "data_inicio" ? ">=" : "<="} ?`);
      valores.push(query[chave]);
    }
  }
  if (query.data_inicio && query.data_fim && query.data_fim < query.data_inicio) {
    return { erro: "Período inválido" };
  }
  return {
    where: condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "",
    valores,
  };
}

router.get("/", async (req, res) => {
  const filtros = filtrosDoacoes(req.query);
  if (filtros.erro) return erroApi(res, 400, "ERRO_VALIDACAO", filtros.erro);

  const [linhas] = await db.execute(
    `SELECT ${CAMPOS}
       FROM doacao_financeira d
       JOIN campanha_ambiental c ON c.id_campanha = d.id_campanha
       ${filtros.where}
      ORDER BY d.data_doacao DESC, d.id_doacao DESC`,
    filtros.valores,
  );
  const [totais] = await db.execute(
    `SELECT COUNT(*) AS total, COALESCE(SUM(d.valor), 0) AS total_arrecadado
       FROM doacao_financeira d
       ${filtros.where}`,
    filtros.valores,
  );
  res.json({
    data: linhas.map(normalizar),
    total: Number(totais[0].total),
    total_arrecadado: Number(totais[0].total_arrecadado),
  });
});

router.post("/", async (req, res) => {
  const erro = validarDoacao(req.body);
  if (erro) return erroApi(res, 400, "ERRO_VALIDACAO", erro);
  if (!dataValida(req.body.data_doacao)) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Data da doação inválida (use AAAA-MM-DD)");
  }

  try {
    const [resultado] = await db.execute(
      `INSERT INTO doacao_financeira
        (id_campanha, nome_doador, valor, data_doacao, observacao)
       VALUES (?, ?, ?, ?, ?)`,
      [
        req.body.campanha_id,
        req.body.nome_doador.trim(),
        req.body.valor,
        req.body.data_doacao,
        req.body.observacao?.trim() || null,
      ],
    );
    const [linhas] = await db.execute(
      `SELECT ${CAMPOS}
         FROM doacao_financeira d
         JOIN campanha_ambiental c ON c.id_campanha = d.id_campanha
        WHERE d.id_doacao = ?`,
      [resultado.insertId],
    );
    res.status(201).json(normalizar(linhas[0]));
  } catch (error) {
    if (mapaReferencia(error)) {
      return erroApi(res, 404, "NAO_ENCONTRADO", "Campanha não encontrada");
    }
    throw error;
  }
});

export default router;
