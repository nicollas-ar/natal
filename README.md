# O que é o Natal? — Paróquia Santo Antônio do Limão

Livro interativo em Flask, com nove capítulos/atividades e aventura integrada ao papel, sem iframe. O ranking usa PostgreSQL (Neon) ou SQLite local.

## Executar
```
pip install -r requirements.txt
python app.py
```
Render: build `pip install -r requirements.txt`, start `gunicorn app:app`. Configure DATABASE_URL, SECRET_KEY e ADMIN_SENHA (senha do painel /admin; sem ela o painel fica fechado). A tabela de ranking existente é preservada; pontuações antigas continuam visíveis, embora o novo jogo use outra escala.
  
## Estrutura
- templates/index.html: livro, história e atividades.
- templates/ilustracoes/: desenhos do livro em SVG (traço de tinta e textura de papel definidos em _defs.svg).
- templates/_convite.html: última página, convite para a Peça de Natal. Data, hora e local ficam em PECA, no app.py.
- templates/jogo.html: mesmo livro, aberto na aventura.
- static/css/chronicle.css: estilo editorial responsivo.
- static/js/book.js: navegação, virada de folhas e atividades de leitura.
- static/js/cannon.js: canhão, oito perguntas e mensagem de Natal baseada nas respostas.
- static/css/style.css: estilos compartilhados das demais rotas.
- app.py: rotas, API e persistência.

Rotas: /, /jogo, /ranking, /saude, /convite.ics (salvar a peça na agenda), GET /api/ranking, POST /api/partida e POST /api/ranking.

## Convite e "Eu vou!"
Na última página, o botão **Eu vou!** pede nome, idade e paróquia de origem e grava na tabela `presencas` (criada sozinha).

## Painel /admin
Não tem link no site: acesse digitando `/admin` no endereço. Pede a senha de `ADMIN_SENHA`.
Mostra indicadores (total, nossa paróquia × outras, crianças, idade média, faixas etárias, paróquias, confirmações por dia),
a lista com busca e opção de remover, e gera PDF (`/admin/pdf?ordem=nome|paroquia|idade|data`) com uma coluna para marcar quem chegou.
