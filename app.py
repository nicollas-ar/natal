"""Livro interativo "O que é o Natal?" + jogo Canhão de Natal com ranking online.

Banco: PostgreSQL no Neon (variável DATABASE_URL). Sem DATABASE_URL, usa um
arquivo SQLite local (natal.db) para testar no seu computador.
"""
import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import threading
import time
import unicodedata
import uuid
from collections import defaultdict, deque
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from urllib.parse import quote_plus
from zoneinfo import ZoneInfo

from flask import (Flask, Response, abort, jsonify, redirect, render_template, request, send_from_directory,
                   session, url_for)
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
PONTOS_MAX = 100_000_000       # com a loja e os chefões novos, partidas longas passam de 1 milhão
PONTOS_POR_SEGUNDO_MAX = 5_000  # bem acima do que dá para fazer jogando de verdade (combos, canhão de ouro, pontos em dobro)
PONTOS_BASE_MAX = 20_000        # folga para partidas muito curtas
PARTIDA_MAX_SEGUNDOS = 6 * 60 * 60

assinador = URLSafeTimedSerializer(app.config["SECRET_KEY"], salt="partida-natal")

# Painel /admin: senha na variável de ambiente ADMIN_SENHA (sem ela, o painel fica fechado)
ADMIN_SENHA = os.environ.get("ADMIN_SENHA", "").strip()
FUSO = ZoneInfo("America/Sao_Paulo")
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=bool(os.environ.get("RENDER")),
    PERMANENT_SESSION_LIFETIME=timedelta(hours=12),
)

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
        # confirmações do botão "Eu vou" do convite
        if USA_POSTGRES:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS presencas (
                    id SERIAL PRIMARY KEY,
                    nome VARCHAR(80) NOT NULL,
                    idade SMALLINT NOT NULL CHECK (idade BETWEEN 0 AND 110),
                    paroquia VARCHAR(100) NOT NULL,
                    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
        else:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS presencas (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    nome TEXT NOT NULL,
                    idade INTEGER NOT NULL CHECK (idade BETWEEN 0 AND 110),
                    paroquia TEXT NOT NULL,
                    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
        # ranking do jogo 3D "Papai Noel vs. Krampus"
        if USA_POSTGRES:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS natal3d_ranking (
                    id SERIAL PRIMARY KEY,
                    partida VARCHAR(80) UNIQUE NOT NULL,
                    apelido VARCHAR(24) NOT NULL,
                    pontos INTEGER NOT NULL,
                    onda INTEGER NOT NULL,
                    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
        else:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS natal3d_ranking (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    partida TEXT UNIQUE NOT NULL,
                    apelido TEXT NOT NULL,
                    pontos INTEGER NOT NULL,
                    onda INTEGER NOT NULL,
                    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
        cur.execute("CREATE INDEX IF NOT EXISTS natal3d_pontos_idx ON natal3d_ranking (pontos DESC, onda DESC, id)")
        # código do vale-foto de cada presença
        if USA_POSTGRES:
            cur.execute("ALTER TABLE presencas ADD COLUMN IF NOT EXISTS codigo VARCHAR(12)")
        else:
            cur.execute("PRAGMA table_info(presencas)")
            if "codigo" not in [c[1] for c in cur.fetchall()]:
                cur.execute("ALTER TABLE presencas ADD COLUMN codigo TEXT")
        cur.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_presencas_codigo ON presencas (codigo)")
        cur.execute("SELECT id FROM presencas WHERE codigo IS NULL")
        for (pid,) in cur.fetchall():
            cur.execute(sql("UPDATE presencas SET codigo = %s WHERE id = %s"), (novo_codigo(), pid))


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




# ------------------------------------------------------- convite da peça (última página)
# Para mudar data, horário ou local do convite, altere só aqui.
PECA = {
    "titulo": "Peça de Natal",
    "grupo": "Grupo de Teatro Luz do Limão",
    "data": date(2026, 12, 5),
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
    texto = f"User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\n\nSitemap: {url_for('sitemap', _external=True)}\n"
    return Response(texto, mimetype="text/plain")


@app.route("/sitemap.xml")
def sitemap():
    urls = [url_for(r, _external=True) for r in ("index", "jogo", "ranking", "krampus")]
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


# ------------------------------------------------------------- "Eu vou" (presenças)
NOME_PESSOA_MAX = 80
PAROQUIA_MAX = 100
NOSSA_PAROQUIA = "Santo Antônio do Limão"
SEM_PAROQUIA = "Não frequenta paróquia"
FAIXAS = [  # (rótulo, idade mínima, idade máxima)
    ("0 a 5 anos", 0, 5),
    ("6 a 12 anos", 6, 12),
    ("13 a 17 anos", 13, 17),
    ("18 a 29 anos", 18, 29),
    ("30 a 59 anos", 30, 59),
    ("60 anos ou mais", 60, 200),
]


_ALFABETO_CODIGO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # sem 0/O, 1/I/L


def novo_codigo():
    """Código do vale-foto, fácil de ler em voz alta: ex. K7M-Q2P."""
    letras = "".join(secrets.choice(_ALFABETO_CODIGO) for _ in range(6))
    return f"{letras[:3]}-{letras[3:]}"


def limpar_texto(valor, maximo):
    texto = " ".join(str(valor or "").split())[:maximo]
    return "".join(c for c in texto if unicodedata.category(c)[0] != "C")


def sem_acentos(texto):
    return unicodedata.normalize("NFKD", texto.lower()).encode("ascii", "ignore").decode()


def palavra_impropria(texto):
    palavras = re.findall(r"[a-z]+", sem_acentos(texto).translate(_LEET))
    return any(p in _PALAVRAS_BLOQUEADAS for p in palavras)


_ABREVIACOES = {"sto": "santo", "sta": "santa", "s": "sao", "sra": "senhora", "nsa": "nossa", "n": "nossa", "pq": ""}


def chave_paroquia(nome):
    """Junta grafias diferentes da mesma paróquia ("Par. Sto Antonio do Limão" = "Santo Antônio do Limão")."""
    base = re.sub(r"[^a-z0-9 ]", " ", sem_acentos(nome))
    tirar = {"paroquia", "igreja", "matriz", "comunidade", "capela", "santuario", "par", "de", "do", "da", "dos", "das", "e"}
    palavras = [_ABREVIACOES.get(p, p) for p in base.split()]
    return " ".join(p for p in palavras if p and p not in tirar)


def eh_nossa_paroquia(nome):
    chave = chave_paroquia(nome)
    return "antonio" in chave and "limao" in chave


def para_local(momento):
    """Datas do banco (UTC) no horário de Brasília."""
    if isinstance(momento, str):
        momento = datetime.fromisoformat(momento.replace("Z", ""))
    if momento.tzinfo is None:
        momento = momento.replace(tzinfo=timezone.utc)
    return momento.astimezone(FUSO)


def listar_presencas():
    with conexao() as con:
        cur = con.cursor()
        cur.execute("SELECT id, nome, idade, paroquia, criado_em, codigo FROM presencas ORDER BY criado_em DESC, id DESC")
        return [
            {"id": i, "nome": n, "idade": int(a), "paroquia": p, "quando": para_local(c), "codigo": cod or "—"}
            for i, n, a, p, c, cod in cur.fetchall()
        ]


def indicadores(pessoas):
    total = len(pessoas)
    agora = datetime.now(FUSO)
    idades = [p["idade"] for p in pessoas]
    faixas = [{"rotulo": r, "total": sum(lo <= i <= hi for i in idades)} for r, lo, hi in FAIXAS]

    grupos = {}
    for p in pessoas:
        chave = chave_paroquia(p["paroquia"]) or "?"
        if eh_nossa_paroquia(p["paroquia"]):
            chave = "__nossa__"
        g = grupos.setdefault(chave, {"total": 0, "grafias": defaultdict(int)})
        g["total"] += 1
        g["grafias"][p["paroquia"]] += 1
    paroquias = []
    for chave, g in grupos.items():
        nome = NOSSA_PAROQUIA if chave == "__nossa__" else max(g["grafias"], key=g["grafias"].get)
        paroquias.append({"nome": nome, "total": g["total"], "nossa": chave == "__nossa__"})
    paroquias.sort(key=lambda x: (-x["total"], x["nome"]))

    por_dia = defaultdict(int)
    for p in pessoas:
        por_dia[p["quando"].date()] += 1
    dias = [{"dia": d, "total": por_dia[d]} for d in sorted(por_dia)][-14:]

    nossa = sum(1 for p in pessoas if eh_nossa_paroquia(p["paroquia"]))
    sem = sum(1 for p in pessoas if chave_paroquia(p["paroquia"]) == chave_paroquia(SEM_PAROQUIA))
    return {
        "total": total,
        "nossa": nossa,
        "outras": total - nossa - sem,
        "sem_paroquia": sem,
        "pct_nossa": round(100 * nossa / total) if total else 0,
        "n_paroquias": sum(1 for x in paroquias if chave_paroquia(x["nome"]) != chave_paroquia(SEM_PAROQUIA)),
        "media_idade": round(sum(idades) / total, 1) if total else 0,
        "criancas": sum(1 for i in idades if i <= 12),
        "adultos": sum(1 for i in idades if i >= 18),
        "ultimas_24h": sum(1 for p in pessoas if agora - p["quando"] <= timedelta(hours=24)),
        "faixas": faixas,
        "paroquias": paroquias,
        "dias": dias,
    }


@app.post("/api/presenca")
def api_presenca():
    if limite_excedido("presenca", 12, 10 * 60):
        return jsonify({"erro": "Muitas confirmações seguidas. Espere alguns minutos."}), 429
    dados = request.get_json(silent=True) or {}
    if dados.get("site"):  # campo escondido: só robôs preenchem
        return jsonify({"ok": True, "nome": "Obrigado"}), 201

    nome = limpar_texto(dados.get("nome"), NOME_PESSOA_MAX)
    paroquia = limpar_texto(dados.get("paroquia"), PAROQUIA_MAX)
    if len(re.findall(r"[^\W\d_]", nome)) < 2:
        return jsonify({"erro": "Digite o nome de quem vai.", "campo": "nome"}), 400
    if palavra_impropria(nome):
        return jsonify({"erro": "Confira o nome digitado, por favor.", "campo": "nome"}), 400
    try:
        idade = int(str(dados.get("idade", "")).strip())
    except ValueError:
        return jsonify({"erro": "Digite a idade em números.", "campo": "idade"}), 400
    if not 0 <= idade <= 110:
        return jsonify({"erro": "Digite uma idade entre 0 e 110.", "campo": "idade"}), 400
    if len(paroquia) < 2:
        return jsonify({"erro": "Conte de qual paróquia você vem.", "campo": "paroquia"}), 400
    if eh_nossa_paroquia(paroquia):
        paroquia = NOSSA_PAROQUIA

    codigo = None
    for _ in range(5):  # código único (repete no caso raríssimo de colisão)
        tentativa = novo_codigo()
        try:
            with conexao() as con:
                cur = con.cursor()
                cur.execute(sql("INSERT INTO presencas (nome, idade, paroquia, codigo) VALUES (%s, %s, %s, %s)"),
                            (nome, idade, paroquia, tentativa))
            codigo = tentativa
            break
        except Exception as erro:
            if "unique" in str(erro).lower() or "duplicate" in str(erro).lower():
                continue
            app.logger.exception("Erro ao salvar presença")
            return jsonify({"erro": "Não foi possível confirmar agora. Tente de novo."}), 500
    if not codigo:
        return jsonify({"erro": "Não foi possível confirmar agora. Tente de novo."}), 500
    return jsonify({"ok": True, "nome": nome.split(" ")[0], "codigo": codigo,
                    "vale": url_for("vale_foto", codigo=codigo)}), 201


@app.get("/vale-foto/<codigo>.pdf")
def vale_foto(codigo):
    """Vale-foto com o elenco, em PDF, para quem confirmou presença."""
    if limite_excedido("vale", 40, 10 * 60):
        return Response("Muitos pedidos. Espere alguns minutos.", status=429, mimetype="text/plain")
    codigo = codigo.strip().upper()
    if not re.fullmatch(r"[A-Z0-9]{3}-[A-Z0-9]{3}", codigo):
        abort(404)
    try:
        with conexao() as con:
            cur = con.cursor()
            cur.execute(sql("SELECT nome FROM presencas WHERE codigo = %s"), (codigo,))
            linha = cur.fetchone()
    except Exception:
        app.logger.exception("Erro ao buscar vale-foto")
        abort(500)
    if not linha:
        abort(404)
    from relatorio import gerar_vale_foto

    pdf = gerar_vale_foto(linha[0], codigo, dados_da_peca(), app.static_folder)
    resp = Response(pdf, mimetype="application/pdf")
    resp.headers["Content-Disposition"] = f'inline; filename="vale-foto-{codigo}.pdf"'
    resp.headers["Cache-Control"] = "private, max-age=3600"
    return resp


# ----------------------------------------------------------- painel /admin (só pela URL)
def _marca_admin():
    """Prova de login que depende da senha: muda a senha, todo mundo sai."""
    return hmac.new(ADMIN_SENHA.encode(), b"painel-natal-admin", hashlib.sha256).hexdigest()


def admin_logado():
    return bool(ADMIN_SENHA) and hmac.compare_digest(str(session.get("admin", "")), _marca_admin())


def exige_admin(func):
    @wraps(func)
    def interno(*args, **kwargs):
        if not admin_logado():
            return redirect(url_for("admin"))
        return func(*args, **kwargs)
    return interno


def _falhas_login(registrar=False, janela_s=5 * 60):
    """Conta só as senhas erradas deste IP nos últimos 5 minutos."""
    agora = time.time()
    with _trava:
        fila = _acessos[("admin-falha", ip_cliente())]
        while fila and fila[0] < agora - janela_s:
            fila.popleft()
        if registrar:
            fila.append(agora)
        return len(fila)


def token_csrf():
    if "csrf" not in session:
        session["csrf"] = secrets.token_urlsafe(24)
    return session["csrf"]


def confere_csrf():
    enviado = request.form.get("csrf", "")
    if not enviado or not hmac.compare_digest(enviado, session.get("csrf", "")):
        abort(400)


@app.after_request
def admin_sem_cache(resp):
    if request.path.startswith("/admin"):
        resp.headers["Cache-Control"] = "no-store"
        resp.headers["X-Robots-Tag"] = "noindex, nofollow"
    return resp


@app.route("/admin", methods=["GET", "POST"])
def admin():
    if not ADMIN_SENHA:
        return render_template("admin_login.html", sem_senha=True), 503
    erro = None
    if request.method == "POST":
        if _falhas_login() >= 6:
            erro = "Muitas tentativas erradas. Espere 5 minutos."
        elif hmac.compare_digest(request.form.get("senha", "").encode(), ADMIN_SENHA.encode()):
            session.clear()
            session.permanent = True
            session["admin"] = _marca_admin()
            return redirect(url_for("admin"))
        else:
            _falhas_login(registrar=True)
            erro = "Senha incorreta."
    if not admin_logado():
        return render_template("admin_login.html", erro=erro), (401 if erro else 200)

    try:
        pessoas = listar_presencas()
        falha = False
    except Exception:
        app.logger.exception("Erro ao carregar presenças")
        pessoas, falha = [], True
    try:
        ranking_canhao = _buscar_top(50)
    except Exception:
        app.logger.exception("Erro ao carregar o ranking no painel")
        ranking_canhao, falha = [], True
    return render_template("admin.html", pessoas=pessoas, ind=indicadores(pessoas), falha=falha,
                           csrf=token_csrf(), nossa=NOSSA_PAROQUIA, agora=datetime.now(FUSO),
                           ranking=ranking_canhao, rk_msg=_RK_MSGS.get(request.args.get("rk", "")),
                           pontos_max=PONTOS_MAX)


_RK_MSGS = {
    "ok": ("ok", "Pontuação incluída no ranking."),
    "removido": ("ok", "Pontuação removida do ranking."),
    "nome": ("erro", "Digite um apelido com 2 a 30 letras."),
    "pontos": ("erro", f"Pontuação inválida: use só números, de 0 a {PONTOS_MAX:,}.".replace(",", ".")),
    "falha": ("erro", "Não foi possível falar com o banco agora. Tente de novo em alguns segundos."),
}


@app.post("/admin/ranking/adicionar")
@exige_admin
def admin_ranking_adicionar():
    """Inclui à mão uma pontuação no ranking do Canhão de Natal (ex.: quando o jogo recusou ao salvar)."""
    confere_csrf()
    nome = limpar_texto(request.form.get("nome", ""), NOME_MAX)
    if len(nome) < 2:
        return redirect(url_for("admin", rk="nome") + "#ranking")
    texto = re.sub(r"[\s.,_]", "", request.form.get("pontos", ""))  # aceita "1.000.110" ou "1 000 110"
    if not texto.isdigit() or not 0 <= int(texto) <= PONTOS_MAX:
        return redirect(url_for("admin", rk="pontos") + "#ranking")
    try:
        with conexao() as con:
            con.cursor().execute(sql("INSERT INTO ranking (nome, pontos, partida) VALUES (%s, %s, %s)"),
                                 (nome, int(texto), "adm-" + uuid.uuid4().hex))
        limpar_cache_top()
    except Exception:
        app.logger.exception("Erro ao incluir pontuação pelo painel")
        return redirect(url_for("admin", rk="falha") + "#ranking")
    return redirect(url_for("admin", rk="ok") + "#ranking")


@app.post("/admin/ranking/excluir/<int:linha_id>")
@exige_admin
def admin_ranking_excluir(linha_id):
    confere_csrf()
    try:
        with conexao() as con:
            con.cursor().execute(sql("DELETE FROM ranking WHERE id = %s"), (linha_id,))
        limpar_cache_top()
    except Exception:
        app.logger.exception("Erro ao remover pontuação pelo painel")
        return redirect(url_for("admin", rk="falha") + "#ranking")
    return redirect(url_for("admin", rk="removido") + "#ranking")


@app.post("/admin/excluir/<int:pessoa_id>")
@exige_admin
def admin_excluir(pessoa_id):
    confere_csrf()
    with conexao() as con:
        con.cursor().execute(sql("DELETE FROM presencas WHERE id = %s"), (pessoa_id,))
    return redirect(url_for("admin") + "#lista")


@app.post("/admin/sair")
def admin_sair():
    session.clear()
    return redirect(url_for("admin"))


@app.get("/admin/pdf")
@exige_admin
def admin_pdf():
    from relatorio import gerar_pdf

    ordem = request.args.get("ordem", "nome")
    pessoas = listar_presencas()
    chaves = {
        "nome": lambda p: sem_acentos(p["nome"]),
        "idade": lambda p: (p["idade"], sem_acentos(p["nome"])),
        "paroquia": lambda p: (not eh_nossa_paroquia(p["paroquia"]), sem_acentos(p["paroquia"]), sem_acentos(p["nome"])),
        "data": lambda p: p["quando"],
    }
    pessoas.sort(key=chaves.get(ordem, chaves["nome"]))
    pdf = gerar_pdf(pessoas, indicadores(pessoas), dados_da_peca(), ordem, datetime.now(FUSO))
    nome = f"lista-peca-de-natal-{datetime.now(FUSO):%Y-%m-%d}.pdf"
    return Response(pdf, mimetype="application/pdf",
                    headers={"Content-Disposition": f'inline; filename="{nome}"'})


# ------------------------------------------- jogo 3D "Papai Noel vs. Krampus" (/krampus)
KRAMPUS_HTML = os.path.join(app.root_path, "jogos", "krampus.html")
KRAMPUS_ENGINE = "three-0.160.0.min.js"


@app.get("/krampus")
def krampus():
    resp = send_from_directory(os.path.dirname(KRAMPUS_HTML), os.path.basename(KRAMPUS_HTML), mimetype="text/html")
    resp.headers["Cache-Control"] = "no-cache"
    return resp


@app.route("/krampus.webmanifest")
def krampus_manifest():
    """Manifesto do jogo: no iPhone, "Adicionar à Tela de Início" abre o Krampus em tela cheia, sem a barra do Safari."""
    dados = {
        "name": "Papai Noel vs. Krampus · Paróquia Santo Antônio do Limão",
        "short_name": "Krampus",
        "lang": "pt-BR",
        "start_url": "/krampus",
        "scope": "/krampus",
        "display": "fullscreen",
        "orientation": "landscape",
        "background_color": "#081629",
        "theme_color": "#081629",
        "icons": [
            {"src": url_for("static", filename="img/icons/icon-192.png"), "sizes": "192x192", "type": "image/png"},
            {"src": url_for("static", filename="img/icons/icon-512.png"), "sizes": "512x512", "type": "image/png"},
            {"src": url_for("static", filename="img/icons/icon-512-maskable.png"), "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    resp = jsonify(dados)
    resp.mimetype = "application/manifest+json"
    return resp


@app.get("/api/peca")
def api_peca():
    """Data, hora e local da peça para o final da história do jogo."""
    p = dados_da_peca()
    return jsonify({k: p[k] for k in ("titulo", "grupo", "local", "dia_extenso", "hora_texto")})


@app.get(f"/static/krampus/vendor/{KRAMPUS_ENGINE}")
def krampus_engine():
    """Entrega o three.js comprimido (brotli) quando o navegador aceita: carrega bem mais rápido."""
    encoding = request.accept_encodings.best_match(("br", "identity"), default="identity")
    arquivo = KRAMPUS_ENGINE + ".br" if encoding == "br" else KRAMPUS_ENGINE
    resp = send_from_directory(os.path.join(app.static_folder, "krampus", "vendor"), arquivo,
                               mimetype="text/javascript", max_age=31536000)
    if encoding == "br":
        resp.headers["Content-Encoding"] = "br"
    resp.vary.add("Accept-Encoding")
    resp.cache_control.immutable = True
    return resp


@app.route("/api/natal3d/ranking", methods=["GET", "POST"])
def natal3d_ranking():
    if request.method == "GET":
        try:
            with conexao() as con:
                cur = con.cursor()
                cur.execute("SELECT apelido, pontos, onda FROM natal3d_ranking "
                            "ORDER BY pontos DESC, onda DESC, id ASC LIMIT 10")
                return jsonify([{"apelido": a, "pontos": p, "onda": o} for a, p, o in cur.fetchall()])
        except Exception:
            app.logger.exception("Erro ao carregar ranking do Krampus")
            return jsonify({"erro": "Ranking indisponível agora."}), 503

    if limite_excedido("krampus", 10, 60):
        return jsonify({"erro": "Muitas tentativas. Espere um minutinho."}), 429
    if request.content_length is not None and request.content_length > 2048:
        return jsonify({"erro": "Dados muito grandes"}), 413
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"erro": "Dados inválidos"}), 400
    apelido, pontos, onda, partida = data.get("apelido"), data.get("pontos"), data.get("onda"), data.get("partida")
    if not isinstance(apelido, str) or not 1 <= len(apelido.strip()) <= 24:
        return jsonify({"erro": "Informe um apelido de 1 a 24 caracteres"}), 400
    apelido = limpar_texto(apelido, 24)
    if not apelido:
        return jsonify({"erro": "Apelido inválido"}), 400
    if apelido_improprio(apelido):
        return jsonify({"erro": "Escolha um apelido mais gentil, por favor."}), 400
    if type(pontos) is not int or not 0 <= pontos <= 1_000_000_000:
        return jsonify({"erro": "Pontuação inválida"}), 400
    if type(onda) is not int or not 1 <= onda <= 100_000:
        return jsonify({"erro": "Onda inválida"}), 400
    if (not isinstance(partida, str) or not 16 <= len(partida) <= 80
            or not all(c.isascii() and (c.isalnum() or c in "-_") for c in partida)):
        return jsonify({"erro": "Identificador inválido"}), 400
    try:
        with conexao() as con:
            cur = con.cursor()
            if USA_POSTGRES:
                cur.execute("INSERT INTO natal3d_ranking (partida, apelido, pontos, onda) VALUES (%s, %s, %s, %s) "
                            "ON CONFLICT (partida) DO NOTHING", (partida, apelido, pontos, onda))
            else:
                cur.execute("INSERT OR IGNORE INTO natal3d_ranking (partida, apelido, pontos, onda) VALUES (?, ?, ?, ?)",
                            (partida, apelido, pontos, onda))
    except Exception:
        app.logger.exception("Erro ao salvar ranking do Krampus")
        return jsonify({"erro": "Não foi possível salvar agora."}), 500
    return jsonify({"salvo": True}), 201


# cria/atualiza as tabelas depois de tudo definido
try:
    criar_tabelas()
except Exception:  # o site continua no ar mesmo se o banco estiver fora
    app.logger.exception("Não foi possível criar/verificar as tabelas agora")


if __name__ == "__main__":
    app.run(debug=True, port=int(os.environ.get("PORT", 5000)))
