# O que é o Natal? — Paróquia Santo Antônio do Limão

Livro interativo de Natal com o jogo **Canhão de Natal** e ranking online.
Feito em Flask, com banco PostgreSQL no Neon.

## Estrutura

```
app.py              # servidor Flask + API do ranking
templates/          # index.html (livro) e jogo.html (jogo)
static/             # css, js e imagens
requirements.txt
Procfile
```

## Rotas

| Rota | O que faz |
|---|---|
| `/` | Livro interativo |
| `/jogo` | Jogo (também aparece dentro do livro) |
| `GET /api/ranking?limite=10` | Top do ranking |
| `POST /api/partida` | Inicia uma partida (bilhete assinado) |
| `POST /api/ranking` | Salva `{nome, pontos, bilhete}` |

Cada partida só pode ser salva uma vez, e pontuações impossíveis para o tempo jogado são recusadas.

## Variáveis de ambiente

| Nome | Valor |
|---|---|
| `DATABASE_URL` | String de conexão do Neon (`postgresql://...`) |
| `SECRET_KEY` | Qualquer texto longo e aleatório |

Sem `DATABASE_URL`, o app usa um arquivo `natal.db` (SQLite) para testes locais.
A tabela `ranking` é criada sozinha na primeira vez que o app sobe.

## Rodar no computador

```bash
pip install -r requirements.txt
python app.py
```

Abra http://127.0.0.1:5000

## Deploy no Render

- **Build command:** `pip install -r requirements.txt`
- **Start command:** `gunicorn app:app`
- Em *Environment*, adicione `DATABASE_URL` e `SECRET_KEY`.
