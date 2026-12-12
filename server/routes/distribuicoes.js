import { Router } from "express";
import db from "../db.js";
import { erroApi, idPositivo, mapaReferencia } from "../respostas.js";
import { validarDistribuicao } from "../validacao.js";

const router = Router();
const CAMPOS = `
  d.id_distribuicao AS id,
  d.id_campanha AS campanha_id,
  c.nome AS campanha_nome,
  d.quantidade AS quantidade_mudas,
  d.especie_muda AS especie,
  d.local_distribuicao,
  DATE_FORMAT(d.data_distribuicao, '%Y-%m-%d') AS data_registro`;

function normalizar(distribuicao) {
  return {
    ...distribuicao,
    id: Number(distribuicao.id),
    campanha_id: Number(distribuicao.campanha_id),
    quantidade_mudas: Number(distribuicao.quantidade_mudas),
  };
}

function filtroCampanha(query) {
  if (query.campanha_id === undefined) return { where: "", valores: [] };
  const campanhaId = idPositivo(query.campanha_id);
  if (!campanhaId) return { erro: "ID de campanha inválido" };
  return { where: "WHERE d.id_campanha = ?", valores: [campanhaId] };
}

router.get("/", async (req, res) => {
  const filtro = filtroCampanha(req.query);
  if (filtro.erro) return erroApi(res, 400, "ERRO_VALIDACAO", filtro.erro);

  const [linhas] = await db.execute(
    `SELECT ${CAMPOS}
       FROM distribuicao_mudas d
       JOIN campanha_ambiental c ON c.id_campanha = d.id_campanha
       ${filtro.where}
      ORDER BY d.data_distribuicao DESC, d.id_distribuicao DESC`,
    filtro.valores,
  );
  const [totais] = await db.execute(
    `SELECT COUNT(*) AS total, COALESCE(SUM(d.quantidade), 0) AS total_mudas
       FROM distribuicao_mudas d
       ${filtro.where}`,
    filtro.valores,
  );
  res.json({
    data: linhas.map(normalizar),
    total: Number(totais[0].total),
    total_mudas: Number(totais[0].total_mudas),
  });
});

router.post("/", async (req, res) => {
  const erro = validarDistribuicao(req.body);
  if (erro) return erroApi(res, 400, "ERRO_VALIDACAO", erro);

  try {
    const [resultado] = await db.execute(
      `INSERT INTO distribuicao_mudas
        (id_campanha, quantidade, especie_muda, local_distribuicao, data_distribuicao)
       VALUES (?, ?, ?, ?, ?)`,
      [
        req.body.campanha_id,
        req.body.quantidade_mudas,
        req.body.especie.trim(),
        req.body.local_distribuicao?.trim() || null,
        req.body.data_registro,
      ],
    );
    const [linhas] = await db.execute(
      `SELECT ${CAMPOS}
         FROM distribuicao_mudas d
         JOIN campanha_ambiental c ON c.id_campanha = d.id_campanha
        WHERE d.id_distribuicao = ?`,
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
