import { Router } from "express";
import db from "../db.js";
import { erroApi } from "../respostas.js";

const router = Router();

function periodo(query) {
  const agora = new Date();
  if (
    (query.mes !== undefined && typeof query.mes !== "string") ||
    (query.ano !== undefined && typeof query.ano !== "string")
  ) {
    return null;
  }
  const mes = query.mes === undefined ? agora.getMonth() + 1 : Number(query.mes);
  const ano = query.ano === undefined ? agora.getFullYear() : Number(query.ano);
  if (!Number.isInteger(mes) || mes < 1 || mes > 12) return null;
  if (!Number.isInteger(ano) || ano < 2000 || ano > 9999) return null;
  const inicio = `${ano}-${String(mes).padStart(2, "0")}-01`;
  const fim = new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10);
  return { mes, ano, inicio, fim };
}

router.get("/", async (req, res) => {
  const intervalo = periodo(req.query);
  if (!intervalo) {
    return erroApi(
      res,
      400,
      "ERRO_VALIDACAO",
      "Informe mês (1-12) e ano válido (a partir de 2000)",
    );
  }
  const { inicio, fim } = intervalo;
  const [[campanhasFeitas], [voluntarios], [mudas], [doacoes], [campanhas]] = await Promise.all([
    db.execute(
      `SELECT COUNT(*) AS total
           FROM campanha_ambiental
          WHERE data_fim BETWEEN ? AND ?`,
      [inicio, fim],
    ),
    db.execute(
      `SELECT COUNT(DISTINCT p.id_voluntario) AS total
           FROM participacao p
           JOIN campanha_ambiental c ON c.id_campanha = p.id_campanha
          WHERE c.data_fim BETWEEN ? AND ?`,
      [inicio, fim],
    ),
    db.execute(
      `SELECT COALESCE(SUM(quantidade), 0) AS total
           FROM distribuicao_mudas
          WHERE data_distribuicao BETWEEN ? AND ?`,
      [inicio, fim],
    ),
    db.execute(
      `SELECT COALESCE(SUM(valor), 0) AS total
           FROM doacao_financeira
          WHERE data_doacao BETWEEN ? AND ?`,
      [inicio, fim],
    ),
    db.execute(
      `SELECT c.id_campanha AS id,
                c.nome,
                DATE_FORMAT(c.data_fim, '%Y-%m-%d') AS data,
                (SELECT COUNT(DISTINCT p.id_voluntario)
                   FROM participacao p
                  WHERE p.id_campanha = c.id_campanha) AS participantes,
                (SELECT COALESCE(SUM(d.quantidade), 0)
                   FROM distribuicao_mudas d
                  WHERE d.id_campanha = c.id_campanha
                    AND d.data_distribuicao BETWEEN ? AND ?) AS mudas,
                (SELECT COALESCE(SUM(d.valor), 0)
                   FROM doacao_financeira d
                  WHERE d.id_campanha = c.id_campanha
                    AND d.data_doacao BETWEEN ? AND ?) AS doacoes
           FROM campanha_ambiental c
          WHERE c.data_fim BETWEEN ? AND ?
          ORDER BY c.data_fim, c.nome`,
      [inicio, fim, inicio, fim, inicio, fim],
    ),
  ]);

  res.json({
    periodo: { mes: intervalo.mes, ano: intervalo.ano },
    campanhas_realizadas: Number(campanhasFeitas[0].total),
    total_voluntarios_participantes: Number(voluntarios[0].total),
    total_mudas_distribuidas: Number(mudas[0].total),
    total_doacoes: Number(doacoes[0].total),
    campanhas: campanhas.map((campanha) => ({
      ...campanha,
      id: Number(campanha.id),
      participantes: Number(campanha.participantes),
      mudas: Number(campanha.mudas),
      doacoes: Number(campanha.doacoes),
    })),
  });
});

export default router;
