SET NAMES utf8mb4;

DROP DATABASE IF EXISTS vida_verde;
CREATE DATABASE vida_verde
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE vida_verde;

-- =========================================================
-- Sistema de Gestão para ONG Vida Verde
-- MER: Usuário, Voluntário, Campanha Ambiental,
-- Participação, Doação Financeira e Distribuição de Mudas
-- SGBD: MySQL 8+
-- =========================================================

CREATE TABLE usuario (
    id_usuario INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome       VARCHAR(150) NOT NULL,
    email      VARCHAR(254) NOT NULL,
    senha      VARCHAR(255) NOT NULL COMMENT 'Armazenar somente hash seguro da senha',
    perfil     ENUM('Administrador', 'Coordenador', 'Voluntario') NOT NULL,
    ativo      TINYINT(1) NOT NULL DEFAULT 1,
    criado_em  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_usuario),
    CONSTRAINT uq_usuario_email UNIQUE (email),
    CONSTRAINT chk_usuario_ativo CHECK (ativo IN (0, 1))
) ENGINE = InnoDB;

CREATE TABLE voluntario (
    id_voluntario INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome          VARCHAR(150) NOT NULL,
    cpf           CHAR(11) NOT NULL COMMENT 'CPF com 11 dígitos, sem pontuação',
    telefone      VARCHAR(30) NOT NULL,
    email         VARCHAR(254) NOT NULL,
    endereco      VARCHAR(255) NULL,
    data_cadastro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario    INT UNSIGNED NULL,
    ativo         TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (id_voluntario),
    CONSTRAINT uq_voluntario_cpf UNIQUE (cpf),
    CONSTRAINT uq_voluntario_email UNIQUE (email),
    CONSTRAINT uq_voluntario_usuario UNIQUE (id_usuario),
    CONSTRAINT fk_voluntario_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT chk_voluntario_cpf CHECK (cpf REGEXP '^[0-9]{11}$'),
    CONSTRAINT chk_voluntario_ativo CHECK (ativo IN (0, 1))
) ENGINE = InnoDB;

CREATE TABLE campanha_ambiental (
    id_campanha      INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome              VARCHAR(150) NOT NULL,
    local             VARCHAR(255) NOT NULL,
    data_inicio       DATE NOT NULL,
    data_fim          DATE NULL,
    objetivo          TEXT NOT NULL,
    qtd_prevista_mudas INT UNSIGNED NOT NULL DEFAULT 0,
    descricao         TEXT NULL,
    data_cadastro     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario       INT UNSIGNED NOT NULL,
    PRIMARY KEY (id_campanha),
    CONSTRAINT fk_campanha_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_campanha_datas CHECK (data_fim >= data_inicio),
    CONSTRAINT chk_campanha_qtd_mudas CHECK (qtd_prevista_mudas >= 0)
) ENGINE = InnoDB;

CREATE TABLE participacao (
    id_participacao INT UNSIGNED NOT NULL AUTO_INCREMENT,
    data_participacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    funcao            VARCHAR(100) NULL,
    horas_trabalhadas DECIMAL(6, 2) NULL,
    presenca          TINYINT(1) NOT NULL DEFAULT 1,
    id_voluntario     INT UNSIGNED NOT NULL,
    id_campanha       INT UNSIGNED NOT NULL,
    PRIMARY KEY (id_participacao),
    CONSTRAINT uq_participacao_voluntario_campanha
        UNIQUE (id_voluntario, id_campanha),
    CONSTRAINT fk_participacao_voluntario
        FOREIGN KEY (id_voluntario) REFERENCES voluntario (id_voluntario)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_participacao_campanha
        FOREIGN KEY (id_campanha) REFERENCES campanha_ambiental (id_campanha)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_participacao_presenca CHECK (presenca IN (0, 1)),
    CONSTRAINT chk_participacao_horas CHECK (horas_trabalhadas IS NULL OR horas_trabalhadas >= 0)
) ENGINE = InnoDB;

CREATE TABLE doacao_financeira (
    id_doacao       INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome_doador     VARCHAR(150) NOT NULL,
    valor           DECIMAL(12, 2) NOT NULL,
    data_doacao     DATE NOT NULL,
    forma_pagamento  VARCHAR(50) NULL,
    observacao       TEXT NULL,
    id_campanha     INT UNSIGNED NOT NULL,
    PRIMARY KEY (id_doacao),
    CONSTRAINT fk_doacao_campanha
        FOREIGN KEY (id_campanha) REFERENCES campanha_ambiental (id_campanha)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_doacao_valor CHECK (valor > 0)
) ENGINE = InnoDB;

CREATE TABLE distribuicao_mudas (
    id_distribuicao  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    especie_muda     VARCHAR(120) NOT NULL,
    quantidade       INT UNSIGNED NOT NULL,
    data_distribuicao DATE NOT NULL,
    local_distribuicao VARCHAR(255) NULL,
    observacao       TEXT NULL,
    id_campanha     INT UNSIGNED NOT NULL,
    PRIMARY KEY (id_distribuicao),
    CONSTRAINT fk_distribuicao_campanha
        FOREIGN KEY (id_campanha) REFERENCES campanha_ambiental (id_campanha)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_distribuicao_quantidade CHECK (quantidade > 0)
) ENGINE = InnoDB;

-- Índices auxiliares para consultas por relacionamentos e datas.
CREATE INDEX idx_campanha_data_inicio
    ON campanha_ambiental (data_inicio);
CREATE INDEX idx_doacao_data
    ON doacao_financeira (data_doacao);
CREATE INDEX idx_distribuicao_data
    ON distribuicao_mudas (data_distribuicao);
CREATE INDEX idx_participacao_campanha
    ON participacao (id_campanha);
