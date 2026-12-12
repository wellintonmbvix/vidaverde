export function erroApi(res, status, codigo, mensagem) {
  return res.status(status).json({ codigo, mensagem });
}

export function idPositivo(valor) {
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) return null;
  const id = Number(valor);
  return Number.isSafeInteger(id) && id <= 4294967295 ? id : null;
}

export function inteiroPositivo(valor) {
  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

export function dataValida(valor) {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  if (Number(valor.slice(0, 4)) < 1000) return false;
  const data = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

export function paginacao(query) {
  if (
    (query.page !== undefined && typeof query.page !== "string") ||
    (query.limit !== undefined && typeof query.limit !== "string")
  ) {
    return null;
  }
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);
  const offset = (page - 1) * limit;
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !Number.isSafeInteger(offset)
  ) {
    return null;
  }
  return { page, limit, offset };
}

export function mapaDuplicidade(error) {
  return error?.code === "ER_DUP_ENTRY";
}

export function mapaReferencia(error) {
  return error?.code === "ER_NO_REFERENCED_ROW_2";
}
