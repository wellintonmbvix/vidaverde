import { Router } from "express";
import db from "../db.js";
import { dataValida, erroApi, idPositivo, mapaDuplicidade, mapaReferencia } from "../respostas.js";
import { statusCampanhaValido, validarCampanha, validarParticipacao } from "../validacao.js";

const router = Router();
const STATUS_SQL = `CASE
  WHEN c.data_inicio > CURDATE() THEN 'planejada'
  WHEN c.data_fim IS NOT NULL AND c.data_fim < CURDATE() THEN 'concluida'
  ELSE 'em_andamento'
END`;
const CAMPOS = `
  c.id_campanha AS id,
  c.nome,
  c.\`local\` AS local,
  DATE_FORMAT(c.data_inicio, '%Y-%m-%d') AS data_inicio,
  DATE_FORMAT(c.data_fim, '%Y-%m-%d') AS data_fim,
  c.objetivo,
  c.qtd_prevista_mudas AS quantidade_mudas_prevista,
  ${STATUS_SQL} AS status,
  DATE_FORMAT(c.data_cadastro, '%Y-%m-%d') AS data_cadastro`;

function normalizar(campanha) {
  return {
    ...campanha,
    id: Number(campanha.id),
    quantidade_mudas_prevista: Number(campanha.quantidade_mudas_prevista),
  };
}

router.get("/", async (req, res) => {
  if (req.query.page !== undefined && typeof req.query.page !== "string") {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Página inválida");
  }
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  if (!Number.isSafeInteger(page) || page < 1) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Página inválida");
  }
  if (
    req.query.status !== undefined &&
    (typeof req.query.status !== "string" || !statusCampanhaValido(req.query.status))
  ) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Status de campanha inválido");
  }
  if (req.query.data_inicio && !dataValida(req.query.data_inicio)) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Data inicial inválida");
  }
  if (req.query.data_fim && !dataValida(req.query.data_fim)) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Data final inválida");
  }
  if (req.query.data_inicio && req.query.data_fim && req.query.data_fim < req.query.data_inicio) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Período inválido");
  }

  const condicoes = [];
  const valores = [];
  if (req.query.status) {
    condicoes.push(`${STATUS_SQL} = ?`);
    valores.push(req.query.status);
  }
  if (req.query.data_inicio) {
    condicoes.push("c.data_inicio >= ?");
    valores.push(req.query.data_inicio);
  }
  if (req.query.data_fim) {
    condicoes.push("c.data_inicio <= ?");
    valores.push(req.query.data_fim);
  }
  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";
  const limite = 100;
  const offset = (page - 1) * limite;
  if (!Number.isSafeInteger(offset)) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Página fora do intervalo permitido");
  }
  const [contagem] = await db.execute(
    `SELECT COUNT(*) AS total FROM campanha_ambiental c ${where}`,
    valores,
  );
  const [linhas] = await db.execute(
    `SELECT ${CAMPOS}
       FROM campanha_ambiental c
       ${where}
      ORDER BY c.data_inicio DESC, c.id_campanha DESC
      LIMIT ? OFFSET ?`,
    [...valores, limite, offset],
  );
  res.json({
    data: linhas.map(normalizar),
    total: Number(contagem[0].total),
    page,
  });
});

router.post("/", async (req, res) => {
  const erro = validarCampanha(req.body);
  if (erro) return erroApi(res, 400, "ERRO_VALIDACAO", erro);

  try {
    const [resultado] = await db.execute(
      `INSERT INTO campanha_ambiental
        (nome, \`local\`, data_inicio, data_fim, objetivo, qtd_prevista_mudas, id_usuario)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.body.nome.trim(),
        req.body.local.trim(),
        req.body.data_inicio,
        req.body.data_fim || null,
        req.body.objetivo.trim(),
        req.body.quantidade_mudas_prevista,
        req.usuario.id,
      ],
    );
    const [linhas] = await db.execute(
      `SELECT ${CAMPOS} FROM campanha_ambiental c WHERE c.id_campanha = ?`,
      [resultado.insertId],
    );
    res.status(201).json(normalizar(linhas[0]));
  } catch (error) {
    if (mapaReferencia(error)) {
      return erroApi(res, 401, "NAO_AUTORIZADO", "Usuário da sessão não encontrado");
    }
    throw error;
  }
});

router.get("/:id", async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return erroApi(res, 400, "ERRO_VALIDACAO", "ID de campanha inválido");
  const [linhas] = await db.execute(
    `SELECT ${CAMPOS} FROM campanha_ambiental c WHERE c.id_campanha = ?`,
    [id],
  );
  if (!linhas.length) {
    return erroApi(res, 404, "NAO_ENCONTRADO", "Campanha não encontrada");
  }
  res.json(normalizar(linhas[0]));
});

router.post("/:id/voluntarios", async (req, res) => {
  const campanhaId = idPositivo(req.params.id);
  if (!campanhaId) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "ID de campanha inválido");
  }
  const erro = validarParticipacao(req.body);
  if (erro) return erroApi(res, 400, "ERRO_VALIDACAO", erro);

  const conexao = await db.getConnection();
  try {
    await conexao.beginTransaction();
    const [campanhas] = await conexao.execute(
      "SELECT id_campanha FROM campanha_ambiental WHERE id_campanha = ?",
      [campanhaId],
    );
    if (!campanhas.length) {
      await conexao.rollback();
      return erroApi(res, 404, "NAO_ENCONTRADO", "Campanha não encontrada");
    }
    const [voluntarios] = await conexao.execute(
      "SELECT id_voluntario FROM voluntario WHERE id_voluntario = ?",
      [req.body.voluntario_id],
    );
    if (!voluntarios.length) {
      await conexao.rollback();
      return erroApi(res, 404, "NAO_ENCONTRADO", "Voluntário não encontrado");
    }

    const [resultado] = await conexao.execute(
      `INSERT INTO participacao
        (id_voluntario, id_campanha, funcao, horas_trabalhadas, presenca)
       VALUES (?, ?, ?, ?, ?)`,
      [
        req.body.voluntario_id,
        campanhaId,
        req.body.funcao?.trim() || null,
        req.body.horas_trabalhadas ?? null,
        req.body.presenca ?? true,
      ],
    );
    const [linhas] = await conexao.execute(
      `SELECT p.id_participacao AS id,
              p.id_voluntario AS voluntario_id,
              p.id_campanha AS campanha_id,
              c.nome AS campanha_nome,
              p.funcao,
              p.horas_trabalhadas,
              CAST(p.presenca AS UNSIGNED) AS presenca
         FROM participacao p
         JOIN campanha_ambiental c ON c.id_campanha = p.id_campanha
        WHERE p.id_participacao = ?`,
      [resultado.insertId],
    );
    await conexao.commit();
    const participacao = linhas[0];
    res.status(201).json({
      ...participacao,
      id: Number(participacao.id),
      voluntario_id: Number(participacao.voluntario_id),
      campanha_id: Number(participacao.campanha_id),
      horas_trabalhadas:
        participacao.horas_trabalhadas === null ? null : Number(participacao.horas_trabalhadas),
      presenca: Boolean(participacao.presenca),
    });
  } catch (error) {
    await conexao.rollback();
    if (mapaDuplicidade(error)) {
      return erroApi(res, 409, "CONFLITO", "Voluntário já associado a esta campanha");
    }
    if (mapaReferencia(error)) {
      return erroApi(res, 404, "NAO_ENCONTRADO", "Campanha ou voluntário não encontrado");
    }
    throw error;
  } finally {
    conexao.release();
  }
});

export default router;
