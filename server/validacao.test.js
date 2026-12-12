import assert from "node:assert/strict";
import test from "node:test";
import { validarCampanha, validarDoacao, validarLogin, validarVoluntario } from "./validacao.js";
import { dataValida } from "./respostas.js";

test("validates CPF in formatted and numeric forms", () => {
  const voluntario = {
    nome: "Pessoa Voluntária",
    email: "pessoa@example.org",
    telefone: "(27) 99999-9999",
  };
  assert.equal(validarVoluntario({ ...voluntario, cpf: "123.456.789-00" }), null);
  assert.equal(validarVoluntario({ ...voluntario, cpf: "12345678900" }), null);
  assert.match(validarVoluntario({ ...voluntario, cpf: "123.456.789-0X" }), /CPF inválido/);
});

test("accepts only real ISO calendar dates", () => {
  assert.equal(dataValida("2024-02-29"), true);
  assert.equal(dataValida("2025-02-29"), false);
  assert.equal(dataValida("2025-13-01"), false);
});

test("enforces the documented login credential limits", () => {
  assert.equal(validarLogin({ email: "coord@example.org", senha: "senha123" }), null);
  assert.match(validarLogin({ email: "coord@example.org", senha: "123" }), /6 caracteres/);
});

test("rejects campaigns with an invalid date order", () => {
  const campanha = {
    nome: "Plantio comunitário",
    local: "Vitória",
    data_inicio: "2025-07-20",
    data_fim: "2025-07-19",
    objetivo: "Recuperar uma área degradada",
    quantidade_mudas_prevista: 100,
  };
  assert.match(validarCampanha(campanha), /Data de término/);
});

test("requires a positive numeric donation amount", () => {
  const doacao = {
    campanha_id: 1,
    nome_doador: "Doador",
    valor: 0.01,
    data_doacao: "2025-01-01",
  };
  assert.equal(validarDoacao(doacao), null);
  assert.match(validarDoacao({ ...doacao, valor: 0 }), /maior que zero/);
  assert.match(validarDoacao({ ...doacao, valor: "1.00" }), /maior que zero/);
});
