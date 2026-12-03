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
Cada confirmação gera um código e um **vale-foto em PDF** (`/vale-foto/<código>.pdf`) com QR, que dá direito a uma foto com o elenco. O código aparece no painel e no PDF da lista.

## Painel /admin
Não tem link no site: acesse digitando `/admin` no endereço. Pede a senha de `ADMIN_SENHA`.
Mostra indicadores (total, nossa paróquia × outras, crianças, idade média, faixas etárias, paróquias, confirmações por dia),
a lista com busca e opção de remover, e gera PDF (`/admin/pdf?ordem=nome|paroquia|idade|data`) com uma coluna para marcar quem chegou.

## Jogo (Canhão de Belém)
8 etapas com as perguntas do livro e, depois, modo infinito: power-ups (luz tripla, luz rápida, noite calma, anjo da guarda, cometa),
combo de pontos, perguntas bônus a cada 3 etapas e uma "grande tempestade" (chefão) a cada 4. No fim, a criança pode receber
uma de 10 cartinhas de São Nicolau (`static/js/cartinha.js`).

## Jogo bônus: Papai Noel vs. Krampus (3D)
Trazido do repositório `nicollas-ar/pe-a`. Fica em `/krampus` (HTML em `jogos/krampus.html`, arquivos em `static/krampus/`,
three.js 0.160 com licença MIT em `static/krampus/vendor/`). O ranking dele usa a tabela `natal3d_ranking` neste mesmo banco.
O botão "Caçar o Krampus" fica na última página do livro.

### Modelagem 3D
- **Krampus** (`static/krampus/krampus-models.js`): demônio-bode com pelo desgrenhado, chifres anelados, orelhas compridas, presas e língua,
  pernas de bode com cascos fendidos, cauda, correntes e sinos na cintura, cesto de vime nas costas e vara de bétula. Cada variante
  (normal, veloz, voador e os chefões) tem paleta e acessórios próprios; o Rei usa coroa e cetro. Há um modelo simplificado para longe.
  Tudo é desenhado com InstancedMesh (poucas chamadas de desenho mesmo com muitos Krampus).
- **Varinha**: cabo torneado com filete dourado em espiral, azevinho e garras que seguram o cristal (a cor do cristal vem da loja).
- **Moradores e jovens** (`static/krampus/figurantes.js`): Lumi (elfo), Estela, Bento, Clara, o mercador e os 5 jovens, com roupa de inverno,
  rosto, gorros e chapéus. O mesmo arquivo tem o presépio (Maria, José e a manjedoura), o trenó com Papai Noel e renas e o saco do ladrão.
- **Vila**: casas com telhado de duas águas coberto de neve, chaminé, porta com guirlanda e janelas iluminadas; postes vitorianos; presentes com laço;
  gaiolas de gelo cristalinas; enfeites dos chefões (armadura de rocha, cristais, véu de aurora e capa real).
- Os módulos do jogo são importados com `?v=...` em `jogos/krampus.html`: ao mudar um deles, troque a versão (os arquivos estáticos ficam um ano em cache).

### Danilo e o grupo de jovens
O personagem Danilo vem do repositório `nicollas-ar/danilo` (avatar 3D), adaptado em `static/krampus/danilo.js`
(mesma forma, menos polígonos). No jogo, ele é o líder do grupo de jovens: os Krampus prenderam 5 jovens em gaiolas
de gelo e, se ninguém libertar, o grupo vai acabar. São 3 missões novas antes da história da Lumi, com cenas
(câmera de cinema, faixas pretas e legendas; dá para pular).

### Aventuras (`static/krampus/aventuras.js`)
A história tem 4 capítulos e 14 missões. O progresso fica salvo por capítulo neste navegador: quem perde a partida volta no capítulo em que estava.
1. **O grupo de jovens**: libertar os 5 jovens do Danilo.
2. **As luzes da vila**: missões da Lumi, labirinto e torre do castelo.
3. **O presépio roubado**: os Krampus espalham as 4 peças do presépio da peça (estrela, manjedoura, Maria e José), cada partida em lugares diferentes e com emboscadas. As peças voltam ao palco da Peça de Natal, atrás do Danilo.
4. **O Rei da Nevasca**: o céu escurece, um chefão gigante aparece no portão do castelo e chama reforços. No final há festa com fogos e o convite da peça (data e hora vêm de `/api/peca`, ou seja, do `PECA` no app.py).

Durante a partida acontecem **eventos aleatórios** a cada 45–75 s: chuva de estrelas, trenó do Papai Noel soltando presentes,
Krampus ladrão fugindo com um saco, cartinhas de crianças voando pela vila e nevasca.
Há também **12 enfeites escondidos** (labirinto, torre, loja, pátio do castelo, cantos do mapa), **14 conquistas** no menu
e conversas dos jovens perto do Danilo. No celular, o jogo só roda em tela cheia e com o aparelho deitado
(com o celular em pé, a página inteira, menu incluído, mostra "Deite o celular").

### Ruan, Henrique e o campinho (`static/krampus/amigos.js`)
Ruan e Henrique foram modelados a partir de fotos, no mesmo estilo do Danilo. Ficam no **campinho**, ao sul da praça:
o Henrique faz embaixadinhas e o Ruan fica no banco (depois da história, ele corre em volta do campo).
A bola é de verdade: corra nela olhando para o gol para chutar. Cada gol vale 50 pontos e 10 gols dão a conquista *Craque do campinho*.
A grafia do nome do Ruan fica em `NOME_RUAN`, no começo da seção do campinho em `aventuras.js`.

### Nicollas e Thabata
O Nicollas (programador do grupo) fica no notebook da mesa de luz, ao lado do palco; a Thabata enfeita a árvore da praça.
Na história **Programando o Natal**, a Thabata acha que o namorado gosta mais de programar do que dela, mas ele está
preparando uma surpresa: os 3 módulos de luz espalhados pela vila deixam o palco rosa, com "Feliz Natal, Thabata" no telão.
Depois disso, a árvore da praça pisca em rosa. (A Thabata gosta da Hello Kitty: a personagem só é citada nas falas, não aparece desenhada.)

### Maria e Manuela
A **Maria** vende balas numa barraquinha perto do campinho para juntar dinheiro para as cestas de Natal da paróquia.
Na história **A caixinha de balas**, um Krampus leva a caixinha do dinheiro e deixa uma trilha de balas pela vila (cada bala vale 10 pontos).
A **Manuela**, devota de Nossa Senhora de Fátima, cuida do cantinho de oração ao lado do palco. Em **As rosas de Fátima**, você acha
5 rosas brancas, convence o Danilo de que ela não é "pequena demais" e ela puxa a Ave-Maria com o grupo.

### Ritmo dos ataques e tutorial
- Na primeira partida há um **tutorial** em 6 passos: andar, olhar, lançar magia, magias especiais, seguir a missão e a zona segura. Ele pode ser pulado e revisto pelo menu.
- Os Krampus **só atacam depois do tutorial e da primeira conversa com o Danilo**. Eles vêm em **ataques anunciados** que saem da floresta, longe do jogador, com 40 a 60 s de calmaria entre um e outro (o primeiro vem 20 s depois).
- A **praça iluminada** (círculo dourado no chão), o campinho e o interior da capela e do ateliê são **zonas seguras**: os Krampus não entram e a contagem do próximo ataque para.
- No menu, o **modo tranquilo** desliga as ondas e as emboscadas (as lutas da história continuam).

### Novas construções e minigames
Os prédios novos procuram sozinhos um lugar livre no mapa (sem árvores nem outras construções) e entram na colisão e no minimapa.
Perto de cada um aparece um botão de ação (tecla G no PC).
- **Capela de São José**: igreja com torre, vitrais, bancos e imagem de São José. Tocar o sino devolve 40 de energia e deixa os Krampus por perto tontos (recarrega em 60 s).
- **Ringue do Ronaldo**: *Treino de reflexo* (acertar 10 alvos que acendem, em 25 s) e *Guerra de neve* contra o Ronaldo (5 acertos antes de levar 3 bolas).
- **Ateliê do Denis**: *Prova de figurinos*: escolher o look de três personagens da peça; vale até 3 estrelas.
- **Lago congelado**: no gelo o movimento escorrega; *Desafio do gelo*: pegar 8 flocos em 35 s.
Durante os minigames os Krampus ficam parados e não há eventos aleatórios. Os recordes ficam salvos no navegador.

### Ronaldo e Denis
- **A força de José** (Ronaldo): o lutador de cara brava que apanhava na escola, brigou para defender o irmão e tem medo de não merecer fazer o São José na peça. Treino, guerra de neve e conversa na capela.
- **Os figurinos do Denis** (Denis): desenhou todos os figurinos da peça, mas esconde por causa do pai. Prova de figurinos, caderno de desenhos perdido e a decisão de contar ou assinar.

### Histórias dos personagens
Personagens com algo para contar ganham um losango azul na cabeça; perto deles aparece o botão **Conversar com…** (tecla C no PC).
As cenas têm **escolhas** que mudam falas, o diário e o final. O progresso fica salvo neste navegador e aparece no menu em **Personagens**.
- **O figurino do Pedro**: o piadista esconde que o pai perdeu o emprego; a Estela ajuda (e conta a própria história). Você decide se conta ao Danilo.
- **A medalha da vó** (Bia): dúvidas de fé depois da morte da avó; achar a medalha perdida perto da gaiola dela.
- **O novato** (Lucas): chegou de Belém do Pará e se sente de fora; ensaio no palco com a fala do pastor.
- **A Maria da peça** (Júlia e Ana): ciúme, comparação com a irmã e o medo de palco da Ana; termina em pedido de desculpas.
- **As cartas que voaram** (Clara e Bento): a mensageira perdeu as cartinhas; uma delas reconcilia o Bento com o filho.
- **O peso de liderar** (Danilo): culpa e vontade de largar a liderança; o Lucas mostra o que ele significa para o grupo.
- **A pelada de Natal** (Ruan e Henrique): o Henrique ama futebol e organiza a pelada; o Ruan quer emagrecer para ter fôlego,
  mas fica no banco por causa das piadas (e do apelido do Pedro). Termina com o primeiro gol do Ruan.
- **Nevasco** (história principal): o Rei da Nevasca era um velho amigo da Lumi, excluído da festa. Depois da luta há uma cena de perdão
  com escolha, e ele passa a ficar perto do palco.
