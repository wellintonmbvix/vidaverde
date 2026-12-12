SET NAMES utf8mb4;
USE vida_verde;

-- Conta de desenvolvimento. Troque a senha antes de publicar o sistema.
-- E-mail: coordenador@vidaverde.org | Senha: vidaverde123
INSERT INTO usuario (nome, email, senha, perfil) VALUES
  (
    'Coordenador Vida Verde',
    'coordenador@vidaverde.org',
    '$2b$10$.K.Rxv8rX2Bg5wlsKViP9ucKBhLWIG0jzdsEy2uqkBsg/6Kvo9IeC',
    'Coordenador'
  );

SET @coordenador_id = LAST_INSERT_ID();

INSERT INTO voluntario (nome, cpf, telefone, email, endereco) VALUES
  (
    'Ana Exemplo',
    '11122233301',
    '(27) 99999-1001',
    'ana.exemplo@example.org',
    'Vitória, ES'
  ),
  (
    'Bruno Exemplo',
    '22233344402',
    '(27) 99999-1002',
    'bruno.exemplo@example.org',
    'Vila Velha, ES'
  ),
  (
    'Carla Exemplo',
    '33344455503',
    '(27) 99999-1003',
    'carla.exemplo@example.org',
    'Serra, ES'
  );

SET @primeiro_voluntario_id = LAST_INSERT_ID();

INSERT INTO campanha_ambiental
  (nome, `local`, data_inicio, data_fim, objetivo, qtd_prevista_mudas, descricao, id_usuario)
VALUES
  (
    'Recuperação da Nascente do Córrego Azul',
    'Parque Estadual da Fonte Grande, Vitória',
    '2026-09-05',
    '2026-09-05',
    'Recuperar a vegetação nativa no entorno da nascente.',
    180,
    'Ação concluída com espécies nativas da Mata Atlântica.',
    @coordenador_id
  ),
  (
    'Mutirão de Reflorestamento da Serra Verde',
    'Área de preservação da Serra, ES',
    '2026-11-15',
    '2026-12-31',
    'Ampliar a cobertura vegetal e envolver a comunidade local.',
    350,
    'Campanha em andamento, com atividades aos fins de semana.',
    @coordenador_id
  ),
  (
    'Plantio Comunitário no Parque das Flores',
    'Parque das Flores, Vila Velha',
    '2027-02-10',
    '2027-02-10',
    'Plantar mudas nativas e promover educação ambiental.',
    220,
    'Campanha planejada para o próximo período de chuvas.',
    @coordenador_id
  );

SET @campanha_concluida_id = LAST_INSERT_ID();
SET @campanha_andamento_id = @campanha_concluida_id + 1;
SET @campanha_planejada_id = @campanha_concluida_id + 2;
SET @segundo_voluntario_id = @primeiro_voluntario_id + 1;
SET @terceiro_voluntario_id = @primeiro_voluntario_id + 2;

INSERT INTO participacao
  (id_voluntario, id_campanha, funcao, horas_trabalhadas, presenca)
VALUES
  (@primeiro_voluntario_id, @campanha_concluida_id, 'Coordenação do plantio', 6.00, 1),
  (@segundo_voluntario_id, @campanha_concluida_id, 'Preparação do solo', 5.50, 1),
  (@segundo_voluntario_id, @campanha_andamento_id, 'Organização de materiais', 4.00, 1),
  (@terceiro_voluntario_id, @campanha_andamento_id, 'Plantio de mudas', 3.50, 1),
  (@primeiro_voluntario_id, @campanha_planejada_id, 'Apoio no plantio', NULL, 1);

INSERT INTO doacao_financeira
  (nome_doador, valor, data_doacao, forma_pagamento, observacao, id_campanha)
VALUES
  (
    'Mercado Raiz',
    1250.00,
    '2026-09-04',
    'Pix',
    'Apoio à recuperação da nascente.',
    @campanha_concluida_id
  ),
  (
    'Comunidade da Serra',
    680.50,
    '2026-12-01',
    'Transferência',
    'Contribuição coletiva para compra de ferramentas.',
    @campanha_andamento_id
  );

INSERT INTO distribuicao_mudas
  (especie_muda, quantidade, data_distribuicao, local_distribuicao, observacao, id_campanha)
VALUES
  (
    'Ipê-amarelo',
    90,
    '2026-09-05',
    'Entorno da Nascente do Córrego Azul',
    'Plantio de espécies nativas.',
    @campanha_concluida_id
  ),
  (
    'Pau-brasil',
    45,
    '2026-09-05',
    'Trilha de acesso à nascente',
    'Mudas fornecidas pelo viveiro parceiro.',
    @campanha_concluida_id
  ),
  (
    'Jacarandá',
    75,
    '2026-11-22',
    'Área de preservação da Serra, ES',
    'Primeira etapa da campanha em andamento.',
    @campanha_andamento_id
  );
