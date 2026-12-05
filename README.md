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
- static/js/cannon.js: canhão, oito perguntas, chefões, bênçãos, loja e mensagem de Natal baseada nas respostas.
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
Também mostra o ranking do Canhão de Natal (50 primeiros), com um formulário para incluir à mão uma partida que o jogo
não conseguiu salvar e opção de remover pontuações. Pontuações do jogo vão até 100 milhões (`PONTOS_MAX` em `app.py`).

## Jogo (Canhão de Belém)
8 etapas com as perguntas do livro e, depois, modo infinito: power-ups (luz tripla, luz rápida, noite calma, anjo da guarda, cometa,
raio de luz, bolsa de moedas, pontos em dobro e luz gigante), combo de pontos, perguntas bônus a cada 3 etapas e um chefão a cada 2 (etapas 10, 12, 14...).

### Canhões (escolhidos antes de cada partida; o último fica guardado no aparelho)
- **Belém**: o clássico; a Estrela de Belém enche 50% mais rápido. **Pastores**: dispara bem mais rápido, com mais luzes no ar.
- **Magos**: 3 luzes em leque por disparo, recarga 30% mais lenta. **Anjo**: a luz faz curva sozinha e começa com um anjo da guarda.
- **Fogos**: cada luz explode e acerta as nuvens num raio em volta, recarga 35% mais lenta. **Ouro**: +50% de pontos e moedas.
Configuração em `CANHOES`, no começo de `static/js/cannon.js`. Na carroça, a **Oficina do Seu Bartô** (sempre à venda) troca o canhão no meio da partida.

### Pontos
Nuvens valem 15 a 80 pontos, multiplicados pelo combo (sobe a cada 5 nuvens, até x6; com o Coral dos anjos, a cada 3, até x8).
Perder uma vida só corta o combo pela metade. Cada etapa terminada dá um bônus (40 × etapa + 25 × vidas). Chefão: 10 por acerto e 800 ao vencer
(× combo). Canhão de ouro (×1,5), Ouro dos magos (×1,5 ou ×2) e Pontos em dobro (×2) multiplicam nuvens e chefões. Pergunta do livro +100, bônus +250.
No fim, a criança pode receber uma de 10 cartinhas de São Nicolau (`static/js/cartinha.js`).

### Chefões (um a cada 2 etapas da noite sem fim, nesta ordem, e depois recomeçam mais fortes)
- **Boneco de neve gigante**: joga bolas de neve no canhão. Acerte as bolas no ar; se uma chegar, o canhão congela por um instante. Com meia vida, a cartola cai e ele fica bravo.
- **Redemoinho de neve**: pula de repente para outro lado do céu; um círculo tracejado mostra o destino quando ele começa a tremer.
- **Coruja da nevasca**: bate as asas e faz ventar; as setas mostram para onde o vento leva a luz e a mira dos magos fica curva.
- **Cristal do inverno**: floco de gelo gigante protegido por 4 gelos que giram e seguram os disparos (cada gelo quebra com 2 luzes e volta depois de alguns segundos).
- **Krampus do trenó**: joga sacos de presentes roubados (acertar salva os presentes; se ninguém acertar, viram 3 nuvenzinhas). De tempos em tempos as correntes piscam e depois brilham vermelhas: enquanto brilham, seguram a luz.
- **Dragão de neblina**: serpenteia de um lado ao outro e desce a cada volta; acertar a cabeça dá dano dobrado.
- **Nuvem-mãe**: se divide quando apanha (1 grande, 2 médias, 4 pequenas). Cada pedaço que chega aos telhados tira uma vida.
- **Grande tempestade**: a nuvem de sempre, agora soltando nuvens de raio enquanto desce.
Todos ficam mais bravos (mais rápidos) com menos da metade da vida. A vida cresce a cada chefão e um pouco (3% por nível) com as bênçãos
escolhidas, para não ficarem fáceis demais. Configuração em `CHEFES` e `ORDEM_CHEFES`, no começo de `static/js/cannon.js`.

### Nuvens e noites especiais
- **Nuvem gêmea** (lilás, etapa 5 em diante): se divide em duas nuvenzinhas. **Nuvem de moedas**: foge para cima depois de alguns segundos e dá 10 moedas.
- **Nuvem fantasma** (etapa 11 em diante): some e aparece; só dá para acertar quando está visível. **Nuvem ventania** (noite sem fim): desce rápido em zigue-zague.
- **Noites especiais** (algumas etapas da noite sem fim): Chuva de estrelas, Ventania, Noite de neblina, Noite dos presentes e Noite das gêmeas (`NOITES`).

### Moedas, Estrela de Belém e carroça do Seu Bartô
- **Moedas**: cada nuvem rende moedas (as douradas e as de moedas rendem mais), os chefões rendem muitas, e a pergunta bônus dá +10.
- **Estrela de Belém**: o botão no canto de baixo enche com as nuvens iluminadas e com os acertos nos chefões. Cheia, é só tocar nela (ou apertar E):
  raios da estrela do céu limpam as nuvens, ferem o chefão (passando pelas correntes do Krampus) e o tempo para por 2,5 s.
- **Carroça do Seu Bartô** (depois das etapas 4 e 7 e, na noite sem fim, depois de cada chefão, quando há moedas para comprar algo):
  6 ofertas sorteadas entre chocolate quente (+1 vida), auréola de anjo, pacote de estrelinhas (luz tripla na próxima etapa),
  lua de prata (nuvens mais lentas na próxima etapa), biscoito de gengibre (combo x3), saco de fogos (enche a Estrela de Belém),
  lanterna dos pastores (+1 lanterna em toda etapa, até 2), pólvora de estrela (+1 de dano nos chefões, até 2), luneta dos magos
  (mira mais comprida desde a etapa 1), terço da vovó (volta com 2 vidas quando elas acabam, uma vez), pergaminho de bênção
  (escolher mais uma bênção na hora) e medalha dos magos (pontos em dobro no começo da próxima etapa), mais a oficina (trocar de canhão),
  que aparece sempre. Os preços ficam em `LOJA`; os consumíveis encarecem um pouco com as etapas.

### Ajudas que chegam com as etapas
- **Bênçãos do caminho** (depois das etapas 3, 6 e 8 e, na noite sem fim, depois das etapas sem chefão, a partir da 11): a criança escolhe 1 de 3 melhorias,
  que valem até o fim da partida e podem subir de nível. Estrela ajudante (voa ao lado do canhão e dispara sozinha),
  Luz dupla, Canhão reforçado, Luz que atravessa, Faíscas de estrela (acertam as nuvens vizinhas), Vento manso,
  Anjos nos telhados (um anjo da guarda a cada 30 s/20 s), Coração generoso (+1 vida máxima), Céu de presentes,
  Luz que procura (a luz faz curva até a nuvem), Luz que quica (volta das bordas do céu), Luz abençoada (chance de luz dourada com dano dobrado),
  Sino de Belém (empurra as nuvens para cima e derrete bolas de neve), Pomba da paz (cruza o céu espantando nuvens),
  Bolsa do mercador (mais moedas), Luz de Belém (a Estrela de Belém carrega mais depressa), Coral dos anjos (combo até x8) e Ouro dos magos (+50% ou o dobro de pontos).
  Quando tudo já está no máximo, aparece a Bênção de São Nicolau (+1 vida, +400 pontos e +20 moedas).
  Os ícones das bênçãos ficam no pé da tela, com o nível.
- **Mira dos magos** (etapa 4 em diante): linha pontilhada que mostra para onde a luz vai, com o vento e os ricochetes.
- **Lanternas dos pastores** (noite sem fim): seguram 1 nuvem por etapa antes do telhado; a partir da etapa 15, 2 por etapa (mais as compradas).
- **Esperança** (na última vida): as nuvens descem mais devagar e caem mais presentes do céu.
As regras ficam no começo de `static/js/cannon.js` (`BENCAOS`, `LOJA`, `NOITES`, `ganhaBencao`, `temLoja`, `MIRA_DESDE`, `lanternasMax`).

## Jogo bônus: Papai Noel vs. Krampus (3D) · RPG de mundo aberto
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
- Os módulos do jogo são importados com `?v=...` (hoje `20261203s`) em `jogos/krampus.html` e entre os próprios módulos: ao mudar um deles, troque a versão em todos os lugares (os arquivos estáticos ficam um ano em cache).

### RPG de mundo aberto: Terras do Limão
A vila original continua no centro, igualzinha (história, ondas, minigames). Em volta dela agora existe um mundo aberto
de cerca de 300 × 300 m, com relevo, cinco regiões e um sistema de RPG completo. O progresso do RPG fica salvo neste
navegador (`localStorage`, chave `natal3d-rpg-v1`) e continua de uma partida para a outra; o ranking não mudou.

**Arquivos novos** (em `static/krampus/`):
- `mundo.js`: terreno com relevo (`altura(x, z)` é usada pelo jogo inteiro), regiões, estradas com postes, florestas e rochas
  instanciadas em blocos (somem quando a neblina já as esconde), lago congelado, portais da vila e todas as construções novas,
  nós de coleta, baús, altares de luz, fogueiras e o Covil. Mapa do mundo desenhado a partir do próprio terreno.
- `criaturas.js`: modelos novos (lobo de gelo, Lobo Alfa, boneco de neve bravo, duende travesso, yeti, golem de gelo,
  Golem Ancestral e ovelha), com pernas, braços e cauda animados e desenho instanciado.
- `rpg-dados.js`: atributos, talentos, itens, equipamentos, receitas, inimigos, acampamentos, personagens, falas e missões.
- `rpg.js`: a lógica (nível, combate, IA, chefes, projéteis, saque, missões, viagem, salvar). `rpg-ui.js`: as telas.

**Regiões** (saída pelos 4 portões da vila):
- Norte, **Bosque dos Pinheiros Sussurrantes** (nível 2–7): Cabana do Lenhador, Árvore Ancestral, Clareira do Uivo.
- Sul, **Campos de Belém** (3–7): Largo do Viajante (logo depois do portão sul), Acampamento dos Pastores, curral, moinho e Gruta de Belém.
- Leste, **Lago Espelhado** (6–11): Vila dos Pescadores, píer, buracos de pesca no gelo (que escorrega) e Toca do Yeti.
- Oeste, **Montes Gelados** (9–15): Observatório do Pico, Mina de Cristal, Circo de Pedra e três faróis de cristal.
- Noroeste, **Covil do Krampus** (18–20): muralha de rochas e um portão que só abre com os 3 selos.
Cada região tem neblina e cor própria. O nível dos inimigos cresce do portão da vila até a borda do mapa.

**Personagem**: experiência e nível (até 25), 3 pontos de atributo por nível (Magia, Vigor, Agilidade e Fé) e 1 ponto de talento.
Três ramos de talentos (Gelo, Luz e Fé), cada um terminando num **Especial** (Nevasca, Chuva de estrelas ou Coro de anjos).
**Esquiva** com invencibilidade curta. Energia máxima, dano, crítico, defesa, velocidade e regeneração vêm dos atributos e do equipamento.

**Equipamento e mochila**: 5 espaços (cabeça, pescoço, mãos, pés e amuleto), raridades de Comum a Lendário, 6 lendários únicos.
Os inimigos soltam moedas, materiais e equipamentos (os itens voam até você). 30 espaços na mochila.
Comidas e itens: chocolate quente, biscoito de gengibre, peixe assado, panetone da Vó, chá de erva-doce e vela abençoada.

**Largo do Viajante** (zona segura): **Vó Neve** (cozinha), **Seu Bartô** (carroça: compra, vende e equipamentos que mudam a cada
10 min), **Íris** (mural de caçadas, sempre com 3 caçadas novas), oficina (equipamentos, chave de gelo, vela) e o altar da vila.

**Coleta e baús**: troncos (madeira), arbustos (frutinhas), erva-doce, cristais, pedra estelar e farinha do moinho, que voltam a
crescer depois de alguns minutos. 20 baús (os congelados pedem uma Chave de gelo). Pescaria no gelo (minigame) com 3 tipos de peixe.

**Altares de luz**: acenda para viajar entre eles pelo mapa (com inimigos atrás de você não dá). Ao desmaiar, você renasce no
último altar aceso e deixa 10% das moedas (ou encerra a partida e vai para o ranking, como antes). Fogueiras curam e são seguras.

**Missões novas (17)**, com falas e escolhas, das quais 4 levam a chefes com padrões de ataque, sinais no chão e reforços:
- Íris: *Além da vila* (acender os altares). Vó Neve: *A receita da Vó* e *Chocolate para o grupo*.
- Seu Joaquim: *Lenha para a Missa do Galo*, *Uivos na mata*, *O Lobo Alfa Prateado*.
- Dona Cida: *Pescaria de Natal*, *Bonecos bagunceiros*, *O Yeti do Lago*.
- Pastor Davi: *As ovelhas perdidas* (as ovelhas seguem você até o curral), *Os duendes ladrões*, *A luz da gruta*.
- Frei Tomás: *Os Selos do Inverno*, *Cristais para o telescópio*, *Seguindo a estrela* (3 faróis em 3 minutos), *O Golem Ancestral* e
  *O Krampus Ancião*, a luta final no Covil, que termina com o convite da peça (data e hora de `PECA`, no `app.py`).
Os três guardiões (Alfa, Yeti e Golem) dão os selos que abrem o Covil. Também há bênçãos, títulos e um bestiário.

**Controles novos**: PC: Shift esquiva, R Especial, 1–4 comidas, F interage, Tab/I diário, M mapa, J missões, K talentos.
Celular: ★ Especial, » esquiva, ☕ comer, 🎒 diário e o botão verde de interação.
O **diário do aventureiro** tem as abas Personagem, Talentos, Mochila, Missões, Mapa (com névoa do que ainda não foi visitado)
e Bestiário. Para testar, `/krampus?dev=1` expõe `__k` no console (teleporte, RPG etc.).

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

### Padre Aldo
O **Padre Aldo**, pároco da Paróquia Santo Antônio do Limão, foi modelado a partir de uma foto (`criarPadreAldo`, em `static/krampus/amigos.js`):
alva branca de gola alta, mangas largas com galão prateado, cíngulo dourado, cabelo escuro curto com entradas e as mãos juntas.
Ele fica na **Capela de São José**, diante do altar, ao lado de uma coroa do Advento (se a capela não couber no mapa, fica perto da praça).
Na história **As velas do Advento**, os Krampus levam as 4 velas da coroa (3 roxas e 1 rosa); você as encontra pela vila, aprende por que
a terceira é rosa (domingo Gaudete) e depois ele abençoa a peça e o grupo de jovens no palco. Daí em diante, perto dele aparece
**🙏 Pedir a bênção** (energia cheia, a cada 90 s) e a conquista *Abençoado*.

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
- **As velas do Advento** (Padre Aldo): achar as 4 velas da coroa do Advento, a pergunta da vela rosa e a bênção da peça no palco.
- **Nevasco** (história principal): o Rei da Nevasca era um velho amigo da Lumi, excluído da festa. Depois da luta há uma cena de perdão
  com escolha, e ele passa a ficar perto do palco.
