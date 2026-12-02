"""Livro interativo "O que é o Natal?" + jogo Canhão de Natal com ranking online.

Banco: PostgreSQL no Neon (variável DATABASE_URL). Sem DATABASE_URL, usa um
arquivo SQLite local (natal.db) para testar no seu computador.
"""
import os
import re
import sqlite3
import threading
import time
import unicodedata
import uuid
from collections import defaultdict, deque
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from urllib.parse import quote_plus

from flask import Flask, Response, jsonify, render_template, request, send_from_directory, url_for
from itsdangerous import BadSignature, URLSafeTimedSerializer
from werkzeug.middleware.proxy_fix import ProxyFix

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "troque-esta-chave-em-producao")
if app.config["SECRET_KEY"] == "troque-esta-chave-em-producao" and os.environ.get("DATABASE_URL"):
    app.logger.warning("SECRET_KEY não configurada: defina uma no Render para proteger o ranking.")

# Arquivos estáticos ficam 1 ano no cache do navegador; o ?v=... muda sozinho quando o arquivo muda
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 60 * 60 * 24 * 365
app.json.ensure_ascii = False
# No Render o site fica atrás de um proxy: isso faz os links gerados usarem https e o domínio certo
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
USA_POSTGRES = DATABASE_URL.startswith(("postgres://", "postgresql://"))

# Regras simples contra pontuação forjada
NOME_MAX = 30
PONTOS_MAX = 1_000_000
PONTOS_POR_SEGUNDO_MAX = 200   # bem acima do que dá para fazer jogando de verdade
PONTOS_BASE_MAX = 2_000         # folga para partidas muito curtas
PARTIDA_MAX_SEGUNDOS = 6 * 60 * 60

assinador = URLSafeTimedSerializer(app.config["SECRET_KEY"], salt="partida-natal")

SITE_NOME = "O que é o Natal? | Paróquia Santo Antônio do Limão"
SITE_DESCRICAO = "Livro interativo de Natal para crianças e famílias: a história do nascimento de Jesus, símbolos, curiosidades e o jogo Canhão de Natal com ranking."


# ------------------------------------------------------------------ utilidades
_versoes = {}


@app.url_defaults
def versao_estatico(endpoint, valores):
    """Acrescenta ?v=<data do arquivo> aos estáticos, para o cache longo nunca servir versão velha."""
    if endpoint != "static" or "filename" not in valores:
        return
    nome = valores["filename"]
    if nome not in _versoes or app.debug:
        try:
            _versoes[nome] = int(os.path.getmtime(os.path.join(app.static_folder, nome)))
        except OSError:
            _versoes[nome] = 0
    valores["v"] = _versoes[nome]


@app.after_request
def cabecalhos(resp):
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    resp.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    resp.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


def ip_cliente():
    encaminhado = request.headers.get("X-Forwarded-For", "")
    return (encaminhado.split(",")[0].strip() or request.remote_addr or "?")[:64]


_acessos = defaultdict(deque)
_trava = threading.Lock()


def limite_excedido(chave, maximo, janela_s):
    """Limite simples por IP (em memória): evita robôs enchendo o ranking."""
    agora = time.time()
    with _trava:
        fila = _acessos[(chave, ip_cliente())]
        while fila and fila[0] < agora - janela_s:
            fila.popleft()
        if len(fila) >= maximo:
            return True
        fila.append(agora)
        if len(_acessos) > 5000:  # não deixa a memória crescer sem fim
            _acessos.clear()
    return False


# Apelidos impróprios (site para crianças). Comparação sem acentos e sem "leet" (4=a, 3=e, 0=o...)
_PALAVRAS_BLOQUEADAS = {
    "porra", "caralho", "merda", "bosta", "puta", "puto", "viado", "buceta", "cu", "foda", "fodase",
    "fdp", "pqp", "vsf", "vtnc", "krl", "crl", "piroca", "xota", "xoxota", "cacete",
    "arrombado", "otario", "idiota", "imbecil", "retardado", "corno", "vagabunda", "vagabundo", "safada",
    "safado", "putaria", "nazi", "hitler", "sexo", "porno", "penis", "vagina", "bct", "prr",
}
_LEET = str.maketrans({"4": "a", "@": "a", "3": "e", "1": "i", "!": "i", "0": "o", "5": "s", "$": "s", "7": "t"})


def apelido_improprio(nome):
    base = unicodedata.normalize("NFKD", nome.lower()).encode("ascii", "ignore").decode()
    base = base.translate(_LEET)
    palavras = re.findall(r"[a-z]+", base)
    junto = "".join(palavras)
    if any(p in _PALAVRAS_BLOQUEADAS for p in palavras):
        return True
    # palavras longas também são pegas "grudadas" (ex.: m e r d a); curtas só sozinhas, para não barrar "Computador"
    return any(len(p) >= 5 and p in junto for p in _PALAVRAS_BLOQUEADAS)


# ---------------------------------------------------------------- banco de dados
@contextmanager
def conexao():
    if USA_POSTGRES:
        import psycopg2

        con = psycopg2.connect(DATABASE_URL, sslmode="require")
    else:
        con = sqlite3.connect(os.path.join(app.root_path, "natal.db"))
    try:
        yield con
        con.commit()
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()


def sql(texto):
    """Escreve as consultas com %s; no SQLite troca por ?."""
    return texto if USA_POSTGRES else texto.replace("%s", "?")


def criar_tabelas():
    with conexao() as con:
        cur = con.cursor()
        if USA_POSTGRES:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS ranking (
                    id SERIAL PRIMARY KEY,
                    nome VARCHAR(30) NOT NULL,
                    pontos INTEGER NOT NULL CHECK (pontos >= 0),
                    partida VARCHAR(36) UNIQUE NOT NULL,
                    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
        else:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS ranking (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    nome TEXT NOT NULL,
                    pontos INTEGER NOT NULL CHECK (pontos >= 0),
                    partida TEXT UNIQUE NOT NULL,
                    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
        cur.execute("CREATE INDEX IF NOT EXISTS idx_ranking_pontos ON ranking (pontos DESC)")


_cache_top = {"quando": 0.0, "linhas": []}


def top(limite=10):
    """Top do ranking, com cache curto (o Neon grátis "dorme" e acordar é lento)."""
    if time.time() - _cache_top["quando"] < 15 and len(_cache_top["linhas"]) >= limite:
        return _cache_top["linhas"][:limite]
    linhas = _buscar_top(max(limite, 50))
    _cache_top.update(quando=time.time(), linhas=linhas)
    return linhas[:limite]


def limpar_cache_top():
    _cache_top["quando"] = 0.0


def _buscar_top(limite):
    with conexao() as con:
        cur = con.cursor()
        cur.execute(
            sql("SELECT id, nome, pontos FROM ranking ORDER BY pontos DESC, id ASC LIMIT %s"),
            (limite,),
        )
        return [{"id": i, "nome": n, "pontos": p} for i, n, p in cur.fetchall()]


try:
    criar_tabelas()
except Exception:  # o site continua no ar mesmo se o banco estiver fora
    app.logger.exception("Não foi possível criar/verificar as tabelas agora")


# ------------------------------------------------------- convite da peça (última página)
# Para mudar data, horário ou local do convite, altere só aqui.
PECA = {
    "titulo": "Peça de Natal",
    "grupo": "Grupo de Teatro Luz do Limão",
    "data": date(2026, 12, 6),
    "hora": (18, 30),
    "duracao_min": 90,
    "local": "Paróquia Santo Antônio do Limão",
    "endereco": "Av. Prof. Celestino Bourroul, 715 – Limão, São Paulo – SP",
}
_DIAS = ["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"]
_MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto",
          "setembro", "outubro", "novembro", "dezembro"]


def dados_da_peca():
    d, (h, m) = PECA["data"], PECA["hora"]
    hora = f"{h}h{m:02d}" if m else f"{h}h"
    dia = f"{_DIAS[d.weekday()].capitalize()}, {d.day} de {_MESES[d.month - 1]}"
    mapa = "https://www.google.com/maps/search/?api=1&query=" + quote_plus(f"{PECA['local']}, {PECA['endereco']}")
    texto = (f"Você está convidado(a) para a {PECA['titulo']} da {PECA['local']}! "
             f"{dia}, às {hora}. {PECA['endereco']}.")
    return {**PECA, "dia_extenso": dia, "hora_texto": hora, "mapa": mapa, "texto_convite": texto}


# ---------------------------------------------------------------------- páginas
@app.context_processor
def dados_do_site():
    return {"site_nome": SITE_NOME, "site_descricao": SITE_DESCRICAO, "ano": date.today().year,
            "peca": dados_da_peca()}


@app.route("/convite.ics")
def convite_ics():
    """Arquivo de agenda (Google Agenda, iPhone, Outlook) com a data da peça."""
    d, (h, m) = PECA["data"], PECA["hora"]
    inicio = datetime(d.year, d.month, d.day, h, m, tzinfo=timezone(timedelta(hours=-3))).astimezone(timezone.utc)
    fim = inicio + timedelta(minutes=PECA["duracao_min"])
    fmt = "%Y%m%dT%H%M%SZ"

    def esc(t):
        return t.replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;")

    linhas = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Paroquia Santo Antonio do Limao//Natal//PT-BR",
        "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
        f"UID:peca-natal-{d.isoformat()}@santo-antonio-do-limao",
        f"DTSTAMP:{datetime.now(timezone.utc).strftime(fmt)}",
        f"DTSTART:{inicio.strftime(fmt)}", f"DTEND:{fim.strftime(fmt)}",
        f"SUMMARY:{esc(PECA['titulo'] + ' – ' + PECA['grupo'])}",
        f"LOCATION:{esc(PECA['local'] + ', ' + PECA['endereco'])}",
        f"DESCRIPTION:{esc('Convite do livro O que é o Natal? da ' + PECA['local'] + '.')}",
        "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Peça de Natal hoje!", "END:VALARM",
        "END:VEVENT", "END:VCALENDAR",
    ]
    resp = Response("\r\n".join(linhas) + "\r\n", mimetype="text/calendar")
    resp.headers["Content-Disposition"] = 'attachment; filename="peca-de-natal.ics"'
    return resp


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/jogo")
def jogo():
    return render_template("jogo.html")


@app.route("/ranking")
def ranking():
    try:
        linhas = top(50)
        erro = False
    except Exception:
        app.logger.exception("Erro ao carregar o ranking")
        linhas, erro = [], True
    return render_template("ranking.html", linhas=linhas, erro=erro)


@app.route("/saude")
def saude():
    return {"ok": True}


@app.route("/favicon.ico")
def favicon():
    return send_from_directory(os.path.join(app.static_folder, "img", "icons"), "favicon.ico", max_age=60 * 60 * 24 * 30)


@app.route("/manifest.webmanifest")
def manifest():
    dados = {
        "name": "O que é o Natal? — Paróquia Santo Antônio do Limão",
        "short_name": "Natal Limão",
        "description": SITE_DESCRICAO,
        "lang": "pt-BR",
        "start_url": "/",
        "scope": "/",
        "display": "standalone",
        "orientation": "any",
        "background_color": "#0d4029",
        "theme_color": "#8e1f16",
        "icons": [
            {"src": url_for("static", filename="img/icons/icon-192.png"), "sizes": "192x192", "type": "image/png"},
            {"src": url_for("static", filename="img/icons/icon-512.png"), "sizes": "512x512", "type": "image/png"},
            {"src": url_for("static", filename="img/icons/icon-512-maskable.png"), "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    resp = jsonify(dados)
    resp.mimetype = "application/manifest+json"
    return resp


@app.route("/robots.txt")
def robots():
    texto = f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {url_for('sitemap', _external=True)}\n"
    return Response(texto, mimetype="text/plain")


@app.route("/sitemap.xml")
def sitemap():
    urls = [url_for(r, _external=True) for r in ("index", "jogo", "ranking")]
    corpo = "".join(f"<url><loc>{u}</loc></url>" for u in urls)
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{corpo}</urlset>'
    return Response(xml, mimetype="application/xml")


@app.errorhandler(404)
def nao_encontrado(_erro):
    if request.path.startswith("/api/"):
        return jsonify({"erro": "Não encontrado."}), 404
    return render_template("erro.html", codigo=404, titulo="Página não encontrada",
                           mensagem="Parece que essa página se perdeu no caminho para Belém."), 404


@app.errorhandler(500)
def erro_interno(_erro):
    if request.path.startswith("/api/"):
        return jsonify({"erro": "Erro no servidor. Tente de novo."}), 500
    return render_template("erro.html", codigo=500, titulo="Algo deu errado",
                           mensagem="Tivemos um probleminha aqui. Tente de novo daqui a pouco."), 500


# -------------------------------------------------------------------------- API
@app.get("/api/ranking")
def api_ranking():
    limite = min(max(request.args.get("limite", 10, type=int), 1), 50)
    try:
        return jsonify(top(limite))
    except Exception:
        app.logger.exception("Erro ao carregar o ranking")
        return jsonify({"erro": "Ranking indisponível agora."}), 503


@app.post("/api/partida")
def api_nova_partida():
    """Entrega um bilhete assinado no início de cada partida."""
    if limite_excedido("partida", 40, 60):
        return jsonify({"erro": "Muitas partidas seguidas. Espere um pouquinho."}), 429
    bilhete = assinador.dumps({"id": str(uuid.uuid4()), "inicio": time.time()})
    return jsonify({"bilhete": bilhete})


@app.post("/api/ranking")
def api_salvar():
    if limite_excedido("salvar", 8, 60):
        return jsonify({"erro": "Muitas tentativas. Espere um minutinho."}), 429

    dados = request.get_json(silent=True) or {}
    nome = " ".join(str(dados.get("nome", "")).split())[:NOME_MAX]
    nome = "".join(c for c in nome if unicodedata.category(c)[0] != "C")  # sem caracteres invisíveis
    if len(nome) < 2:
        return jsonify({"erro": "Digite um apelido com pelo menos 2 letras."}), 400
    if apelido_improprio(nome):
        return jsonify({"erro": "Escolha um apelido mais gentil, por favor. 😊"}), 400

    try:
        pontos = int(dados.get("pontos"))
    except (TypeError, ValueError):
        return jsonify({"erro": "Pontuação inválida."}), 400
    if not 0 <= pontos <= PONTOS_MAX:
        return jsonify({"erro": "Pontuação inválida."}), 400

    try:
        partida = assinador.loads(str(dados.get("bilhete", "")), max_age=PARTIDA_MAX_SEGUNDOS)
    except BadSignature:
        return jsonify({"erro": "Partida inválida ou expirada. Jogue de novo."}), 400

    duracao = max(0.0, time.time() - float(partida["inicio"]))
    if pontos > PONTOS_BASE_MAX + duracao * PONTOS_POR_SEGUNDO_MAX:
        return jsonify({"erro": "Pontuação não confere com o tempo de jogo."}), 400

    try:
        with conexao() as con:
            cur = con.cursor()
            if USA_POSTGRES:
                cur.execute(
                    "INSERT INTO ranking (nome, pontos, partida) VALUES (%s, %s, %s) RETURNING id",
                    (nome, pontos, partida["id"]),
                )
                novo_id = cur.fetchone()[0]
            else:
                cur.execute(
                    "INSERT INTO ranking (nome, pontos, partida) VALUES (?, ?, ?)",
                    (nome, pontos, partida["id"]),
                )
                novo_id = cur.lastrowid
            cur.execute(sql("SELECT COUNT(*) FROM ranking WHERE pontos > %s"), (pontos,))
            posicao = cur.fetchone()[0] + 1
        limpar_cache_top()
    except Exception as erro:  # partida já salva (UNIQUE) ou banco fora do ar
        if "unique" in str(erro).lower() or "duplicate" in str(erro).lower():
            return jsonify({"erro": "Essa partida já foi salva."}), 409
        app.logger.exception("Erro ao salvar pontuação")
        return jsonify({"erro": "Não foi possível salvar agora."}), 500

    return jsonify({"ok": True, "id": novo_id, "posicao": posicao, "ranking": top(10)}), 201


if __name__ == "__main__":
    app.run(debug=True, port=int(os.environ.get("PORT", 5000)))
