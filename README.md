# O que é o Natal? — Paróquia Santo Antônio do Limão

Livro interativo em Flask, com nove capítulos/atividades e aventura integrada ao papel, sem iframe. O ranking usa PostgreSQL (Neon) ou SQLite local.

## Executar
```
pip install -r requirements.txt
python app.py
```
Render: build `pip install -r requirements.txt`, start `gunicorn app:app`. Configure DATABASE_URL e SECRET_KEY. A tabela de ranking existente é preservada; pontuações antigas continuam visíveis, embora o novo jogo use outra escala.

## Estrutura
- templates/index.html: livro, história e atividades.
- templates/jogo.html: mesmo livro, aberto na aventura.
- static/css/chronicle.css: estilo editorial responsivo.
- static/js/book.js: navegação, virada de folhas e atividades de leitura.
- static/js/cannon.js: canhão, oito perguntas e mensagem de Natal baseada nas respostas.
- static/css/style.css: estilos compartilhados das demais rotas.
- app.py: rotas, API e persistência.

Rotas: /, /jogo, /ranking, /saude, GET /api/ranking, POST /api/partida e POST /api/ranking.
