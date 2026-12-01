"""Livro interativo "O que é o Natal?" + jogo Canhão de Natal com ranking online.

Banco: PostgreSQL no Neon (variável DATABASE_URL). Sem DATABASE_URL, usa um
arquivo SQLite local (natal.db) para testar no seu computador.
"""
import os
import sqlite3
import time
import uuid
from contextlib import contextmanager

from flask import Flask, jsonify, render_template, request
from itsdangerous import BadSignature, URLSafeTimedSerializer

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "troque-esta-chave-em-producao")

DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
USA_POSTGRES = DATABASE_URL.startswith(("postgres://", "postgresql://"))

# Regras simples contra pontuação forjada
NOME_MAX = 30
PONTOS_MAX = 1_000_000
PONTOS_POR_SEGUNDO_MAX = 200   # bem acima do que dá para fazer jogando de verdade
PONTOS_BASE_MAX = 2_000         # folga para partidas muito curtas
PARTIDA_MAX_SEGUNDOS = 6 * 60 * 60

assinador = URLSafeTimedSerializer(app.config["SECRET_KEY"], salt="partida-natal")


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


def top(limite=10):
    with conexao() as con:
        cur = con.cursor()
        cur.execute(
            sql("SELECT id, nome, pontos FROM ranking ORDER BY pontos DESC, id ASC LIMIT %s"),
            (limite,),
        )
        return [{"id": i, "nome": n, "pontos": p} for i, n, p in cur.fetchall()]


criar_tabelas()


# ---------------------------------------------------------------------- páginas
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/jogo")
def jogo():
    return render_template("jogo.html")


@app.route("/saude")
def saude():
    return {"ok": True}


# -------------------------------------------------------------------------- API
@app.get("/api/ranking")
def api_ranking():
    limite = min(max(request.args.get("limite", 10, type=int), 1), 50)
    return jsonify(top(limite))


@app.post("/api/partida")
def api_nova_partida():
    """Entrega um bilhete assinado no início de cada partida."""
    bilhete = assinador.dumps({"id": str(uuid.uuid4()), "inicio": time.time()})
    return jsonify({"bilhete": bilhete})


@app.post("/api/ranking")
def api_salvar():
    dados = request.get_json(silent=True) or {}
    nome = " ".join(str(dados.get("nome", "")).split())[:NOME_MAX]
    if not nome:
        return jsonify({"erro": "Digite um apelido."}), 400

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
    except Exception as erro:  # partida já salva (UNIQUE) ou banco fora do ar
        if "unique" in str(erro).lower() or "duplicate" in str(erro).lower():
            return jsonify({"erro": "Essa partida já foi salva."}), 409
        app.logger.exception("Erro ao salvar pontuação")
        return jsonify({"erro": "Não foi possível salvar agora."}), 500

    return jsonify({"ok": True, "id": novo_id, "posicao": posicao, "ranking": top(10)}), 201


if __name__ == "__main__":
    app.run(debug=True, port=int(os.environ.get("PORT", 5000)))
