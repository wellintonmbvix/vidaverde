import { Router } from "express";
import db from "../db.js";
import { erroApi, idPositivo, mapaDuplicidade, paginacao } from "../respostas.js";
import { validarVoluntario } from "../validacao.js";

const router = Router();
const CAMPOS = `
  id_voluntario AS id,
  nome,
  CONCAT(SUBSTRING(cpf, 1, 3), '.', SUBSTRING(cpf, 4, 3), '.', SUBSTRING(cpf, 7, 3), '-', SUBSTRING(cpf, 10, 2)) AS cpf,
  email,
  telefone,
  endereco,
  DATE_FORMAT(data_cadastro, '%Y-%m-%d') AS data_cadastro,
  CAST(ativo AS UNSIGNED) AS ativo`;

function normalizar(voluntario) {
  return { ...voluntario, id: Number(voluntario.id), ativo: Boolean(voluntario.ativo) };
}

function dadosEntrada(dados) {
  return [
    dados.nome.trim(),
    dados.cpf.replace(/\D/g, ""),
    dados.email.trim().toLowerCase(),
    dados.telefone.trim(),
    dados.endereco?.trim() || null,
  ];
}

router.get("/", async (req, res) => {
  const pagina = paginacao(req.query);
  if (!pagina) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Página ou limite inválido");
  }
  if (
    req.query.nome !== undefined &&
    (typeof req.query.nome !== "string" || req.query.nome.length > 150)
  ) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "Filtro de nome inválido");
  }
  if (
    req.query.ativo !== undefined &&
    (typeof req.query.ativo !== "string" || !["true", "false"].includes(req.query.ativo))
  ) {
    return erroApi(res, 400, "ERRO_VALIDACAO", "O filtro ativo deve ser true ou false");
  }

  const condicoes = [];
  const valores = [];
  if (req.query.nome) {
    condicoes.push("nome LIKE ?");
    valores.push(`%${req.query.nome.trim()}%`);
  }
  if (req.query.ativo !== undefined) {
    condicoes.push("ativo = ?");
    valores.push(req.query.ativo === "true" ? 1 : 0);
  }
  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";
  const [contagem] = await db.execute(`SELECT COUNT(*) AS total FROM voluntario ${where}`, valores);
  const [linhas] = await db.execute(
    `SELECT ${CAMPOS}
       FROM voluntario
       ${where}
      ORDER BY nome
      LIMIT ? OFFSET ?`,
    [...valores, pagina.limit, pagina.offset],
  );
  const total = Number(contagem[0].total);
  res.json({
    data: linhas.map(normalizar),
    total,
    page: pagina.page,
    pages: Math.ceil(total / pagina.limit),
  });
});

router.post("/", async (req, res) => {
  const erro = validarVoluntario(req.body);
  if (erro) return erroApi(res, 400, "ERRO_VALIDACAO", erro);

  try {
    const [resultado] = await db.execute(
      `INSERT INTO voluntario (nome, cpf, email, telefone, endereco)
       VALUES (?, ?, ?, ?, ?)`,
      dadosEntrada(req.body),
    );
    const [linhas] = await db.execute(`SELECT ${CAMPOS} FROM voluntario WHERE id_voluntario = ?`, [
      resultado.insertId,
    ]);
    res.status(201).json(normalizar(linhas[0]));
  } catch (error) {
    if (mapaDuplicidade(error)) {
      return erroApi(res, 409, "CONFLITO", "CPF ou e-mail já cadastrado");
    }
    throw error;
  }
});

router.get("/:id", async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return erroApi(res, 400, "ERRO_VALIDACAO", "ID de voluntário inválido");

  const [linhas] = await db.execute(`SELECT ${CAMPOS} FROM voluntario WHERE id_voluntario = ?`, [
    id,
  ]);
  if (!linhas.length) {
    return erroApi(res, 404, "NAO_ENCONTRADO", "Voluntário não encontrado");
  }
  res.json(normalizar(linhas[0]));
});

router.put("/:id", async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return erroApi(res, 400, "ERRO_VALIDACAO", "ID de voluntário inválido");
  const erro = validarVoluntario(req.body);
  if (erro) return erroApi(res, 400, "ERRO_VALIDACAO", erro);

  try {
    const [resultado] = await db.execute(
      `UPDATE voluntario
          SET nome = ?, cpf = ?, email = ?, telefone = ?, endereco = ?
        WHERE id_voluntario = ?`,
      [...dadosEntrada(req.body), id],
    );
    if (!resultado.affectedRows) {
      return erroApi(res, 404, "NAO_ENCONTRADO", "Voluntário não encontrado");
    }
    const [linhas] = await db.execute(`SELECT ${CAMPOS} FROM voluntario WHERE id_voluntario = ?`, [
      id,
    ]);
    res.json(normalizar(linhas[0]));
  } catch (error) {
    if (mapaDuplicidade(error)) {
      return erroApi(res, 409, "CONFLITO", "CPF ou e-mail já cadastrado");
    }
    throw error;
  }
});

router.get("/:id/historico", async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return erroApi(res, 400, "ERRO_VALIDACAO", "ID de voluntário inválido");
  const [voluntarios] = await db.execute(
    "SELECT id_voluntario FROM voluntario WHERE id_voluntario = ?",
    [id],
  );
  if (!voluntarios.length) {
    return erroApi(res, 404, "NAO_ENCONTRADO", "Voluntário não encontrado");
  }
  const [participacoes] = await db.execute(
    `SELECT p.id_participacao AS id,
            p.id_voluntario AS voluntario_id,
            p.id_campanha AS campanha_id,
            c.nome AS campanha_nome,
            p.funcao,
            p.horas_trabalhadas,
            CAST(p.presenca AS UNSIGNED) AS presenca
       FROM participacao p
       JOIN campanha_ambiental c ON c.id_campanha = p.id_campanha
      WHERE p.id_voluntario = ?
      ORDER BY c.data_inicio DESC, p.id_participacao DESC`,
    [id],
  );
  res.json({
    voluntario_id: id,
    participacoes: participacoes.map((item) => ({
      ...item,
      id: Number(item.id),
      voluntario_id: Number(item.voluntario_id),
      campanha_id: Number(item.campanha_id),
      horas_trabalhadas: item.horas_trabalhadas === null ? null : Number(item.horas_trabalhadas),
      presenca: Boolean(item.presenca),
    })),
  });
});

export default router;
