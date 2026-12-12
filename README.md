# Vida Verde

Sistema de gestão de campanhas ambientais, voluntários, doações financeiras e distribuição de mudas.
Projeto Integrador Extensionista (ADS).

Aplicação local com frontend Vite+, API Node.js/Express e banco MySQL.

## Pré-requisitos

- Node.js 22 ou mais recente
- Vite+ (`vp`), instalado conforme https://viteplus.dev/guide/
- MySQL 8 ou mais recente rodando na máquina
- Git

## Como rodar

1. Clone o repositório e entre na pasta:

   ```
   git clone https://github.com/wellintonmbvix/vidaverde.git
   cd vidaverde
   ```

2. Instale as dependências:

   ```
   vp install
   ```

3. Crie o banco e os dados de demonstração. No cliente MySQL (`mysql -u root -p`):

   ```
   SOURCE database/schema.sql;
   SOURCE database/seed.sql;
   ```

   Também é possível abrir e executar os dois arquivos, nessa ordem, no MySQL Workbench,
   HeidiSQL ou DBeaver. **Atenção:** `schema.sql` apaga e recria o banco `vida_verde`.

4. Copie `.env.example` para `.env` e preencha as credenciais do MySQL. No Windows (PowerShell):

   ```
   Copy-Item .env.example .env
   ```

   Defina `JWT_SECRET` com pelo menos 32 caracteres aleatórios. Para gerar uma chave no PowerShell:

   ```
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

5. Em um terminal, inicie a API:

   ```
   vp run api
   ```

6. Em outro terminal, inicie o frontend:

   ```
   vp dev
   ```

7. Abra http://localhost:5173 e entre com a conta de demonstração.

## Usuário de demonstração

| E-mail                    | Senha        |
| ------------------------- | ------------ |
| coordenador@vidaverde.org | vidaverde123 |

O seed também inclui voluntários, campanhas, participações, doações e distribuições de mudas.
Troque a senha de demonstração e a chave JWT antes de disponibilizar o sistema fora do ambiente local.

Para gerar outro hash de senha, use `node server/gerar-hash.js NOVA_SENHA` e atualize o campo
`senha` na instrução correspondente em `database/seed.sql`.

## Variáveis de ambiente

| Variável                 | Para que serve                                        |
| ------------------------ | ----------------------------------------------------- |
| `PORT`                   | Porta da API (padrão `3000`)                          |
| `DB_HOST`, `DB_PORT`     | Endereço e porta do MySQL                             |
| `DB_USER`, `DB_PASSWORD` | Usuário e senha do MySQL                              |
| `DB_NAME`                | Nome do banco (`vida_verde`)                          |
| `JWT_SECRET`             | Segredo que assina os tokens; mínimo de 32 caracteres |
| `JWT_EXPIRES_IN`         | Validade do token (padrão `8h`)                       |

## Rotas da API

| Método    | Rota                             | Token? |
| --------- | -------------------------------- | ------ |
| GET       | `/api/health`                    | não    |
| POST      | `/api/auth/login`                | não    |
| GET, POST | `/api/voluntarios`               | sim    |
| GET, PUT  | `/api/voluntarios/:id`           | sim    |
| GET       | `/api/voluntarios/:id/historico` | sim    |
| GET, POST | `/api/campanhas`                 | sim    |
| GET       | `/api/campanhas/:id`             | sim    |
| POST      | `/api/campanhas/:id/voluntarios` | sim    |
| GET, POST | `/api/doacoes`                   | sim    |
| GET, POST | `/api/distribuicoes`             | sim    |
| GET       | `/api/relatorios`                | sim    |

O contrato completo está em `openapi.yaml`. Requisições de exemplo para a extensão REST Client
do VS Code estão em `api.http`.

## Backup do banco

```
mysqldump -u root -p vida_verde > backup.sql
```

Para restaurar:

```
mysql -u root -p vida_verde < backup.sql
```

## Estrutura

```
database/   schema.sql e seed.sql
server/     API Express e rotas
src/        frontend (main.js, api.js, ui.js, pages/, style.css)
api.http    requisições para teste manual da API
openapi.yaml contrato OpenAPI
```
