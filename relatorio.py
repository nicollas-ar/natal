"""PDF da lista de presença da Peça de Natal (painel /admin)."""
from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Flowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

VERMELHO = colors.HexColor("#8e1f16")
VERDE = colors.HexColor("#1f6b45")
OURO = colors.HexColor("#f4c542")
CREME = colors.HexColor("#fdf6e3")
TINTA = colors.HexColor("#3b2a20")
LINHA = colors.HexColor("#e4d4b1")

ORDENS = {"nome": "ordem alfabética", "idade": "ordem de idade", "paroquia": "agrupado por paróquia",
          "data": "ordem de confirmação"}


class Quadrado(Flowable):
    """Quadradinho para marcar quem chegou, na entrada da peça."""

    def __init__(self, lado=4.4 * mm):
        super().__init__()
        self.width = self.height = lado

    def draw(self):
        self.canv.setStrokeColor(TINTA)
        self.canv.setLineWidth(0.8)
        self.canv.roundRect(0, 0, self.width, self.height, 0.8, stroke=1, fill=0)


def _estilos():
    base = getSampleStyleSheet()
    return {
        "titulo": ParagraphStyle("titulo", parent=base["Title"], fontName="Helvetica-Bold", fontSize=20,
                                 textColor=VERMELHO, spaceAfter=2, leading=24),
        "sub": ParagraphStyle("sub", parent=base["Normal"], fontSize=10, textColor=TINTA, alignment=TA_CENTER,
                              leading=14),
        "secao": ParagraphStyle("secao", parent=base["Heading2"], fontName="Helvetica-Bold", fontSize=12,
                                textColor=VERDE, spaceBefore=10, spaceAfter=6),
        "cel": ParagraphStyle("cel", parent=base["Normal"], fontSize=9, leading=11, textColor=TINTA),
        "num": ParagraphStyle("num", parent=base["Normal"], fontName="Helvetica-Bold", fontSize=18,
                              alignment=TA_CENTER, textColor=VERMELHO, leading=21),
        "rot": ParagraphStyle("rot", parent=base["Normal"], fontSize=7.5, alignment=TA_CENTER,
                              textColor=VERDE, leading=9),
    }


def _esc(texto):
    return str(texto).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _rodape(gerado_em):
    def desenhar(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(OURO)
        canvas.rect(0, A4[1] - 6 * mm, A4[0], 6 * mm, stroke=0, fill=1)
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#7a6a55"))
        canvas.drawString(15 * mm, 10 * mm, f"Gerado em {gerado_em:%d/%m/%Y às %H:%M}")
        canvas.drawRightString(A4[0] - 15 * mm, 10 * mm, f"Página {doc.page}")
        canvas.restoreState()
    return desenhar


def gerar_pdf(pessoas, ind, peca, ordem, gerado_em):
    est = _estilos()
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=16 * mm,
                            bottomMargin=18 * mm, title="Lista de presença · Peça de Natal",
                            author=peca["local"])
    h = []
    h.append(Paragraph(_esc(f"{peca['titulo']} · Lista de presença"), est["titulo"]))
    h.append(Paragraph(_esc(f"{peca['grupo']} · {peca['dia_extenso']}, às {peca['hora_texto']}"), est["sub"]))
    h.append(Paragraph(_esc(f"{peca['local']} · {peca['endereco']}"), est["sub"]))
    h.append(Spacer(1, 8 * mm))

    # indicadores
    cards = [
        (ind["total"], "CONFIRMADOS"),
        (ind["nossa"], "DA NOSSA PARÓQUIA"),
        (ind["outras"], "DE OUTRAS PARÓQUIAS"),
        (ind["criancas"], "CRIANÇAS (ATÉ 12)"),
        (str(ind["media_idade"]).replace(".", ","), "IDADE MÉDIA"),
    ]
    linha = [[Paragraph(str(v), est["num"]), Paragraph(r, est["rot"])] for v, r in cards]
    t = Table([linha], colWidths=[36 * mm] * 5)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CREME),
        ("BOX", (0, 0), (-1, -1), 0.8, LINHA),
        ("INNERGRID", (0, 0), (-1, -1), 0.8, colors.white),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    h.append(t)

    # faixas etárias e paróquias, lado a lado
    def tabela_resumo(titulo, linhas, largura):
        dados = [[titulo, "Pessoas"]] + [[Paragraph(_esc(a), est["cel"]), str(b)] for a, b in linhas]
        tb = Table(dados, colWidths=[largura - 20 * mm, 20 * mm])
        tb.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), VERDE),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("ALIGN", (1, 0), (1, -1), "CENTER"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, CREME]),
            ("LINEBELOW", (0, 0), (-1, -1), 0.4, LINHA),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        return tb

    faixas = tabela_resumo("Faixa etária", [(f["rotulo"], f["total"]) for f in ind["faixas"]], 80 * mm)
    top = ind["paroquias"][:8]
    resto = sum(p["total"] for p in ind["paroquias"][8:])
    linhas_par = [(p["nome"], p["total"]) for p in top] + ([("Outras", resto)] if resto else [])
    paroquias = tabela_resumo("Paróquia de origem", linhas_par or [("—", 0)], 95 * mm)
    lado = Table([[faixas, paroquias]], colWidths=[85 * mm, 95 * mm])
    lado.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    h.append(Paragraph("Resumo", est["secao"]))
    h.append(lado)

    # lista
    h.append(Paragraph(_esc(f"Pessoas confirmadas ({len(pessoas)}) · {ORDENS.get(ordem, ORDENS['nome'])}"),
                       est["secao"]))
    dados = [["#", "Nome", "Idade", "Paróquia de origem", "Vale-foto", "Confirmou", "Chegou"]]
    for n, p in enumerate(pessoas, 1):
        dados.append([str(n), Paragraph(_esc(p["nome"]), est["cel"]), str(p["idade"]),
                      Paragraph(_esc(p["paroquia"]), est["cel"]), p.get("codigo", "—"),
                      f"{p['quando']:%d/%m %H:%M}", Quadrado()])
    if not pessoas:
        dados.append(["", "Ninguém confirmou ainda.", "", "", "", "", ""])
    lista = Table(dados, colWidths=[8 * mm, 52 * mm, 12 * mm, 46 * mm, 20 * mm, 24 * mm, 18 * mm], repeatRows=1)
    estilo = [
        ("BACKGROUND", (0, 0), (-1, 0), VERMELHO),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (0, -1), "RIGHT"),
        ("ALIGN", (2, 0), (2, -1), "CENTER"),
        ("ALIGN", (6, 0), (6, -1), "CENTER"),
        ("FONTNAME", (4, 1), (4, -1), "Courier-Bold"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, CREME]),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, LINHA),
        ("TOPPADDING", (0, 1), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 4),
    ]
    lista.setStyle(TableStyle(estilo))
    h.append(lista)

    marcar = _rodape(gerado_em)
    doc.build(h, onFirstPage=marcar, onLaterPages=marcar)
    return buf.getvalue()



# ---------------------------------------------------------------- vale-foto
def _estrela(c, x, y, r, cor):
    import math
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.42
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    path = c.beginPath()
    path.moveTo(*pts[0])
    for pt in pts[1:]:
        path.lineTo(*pt)
    path.close()
    c.setFillColor(cor)
    c.setStrokeColor(TINTA)
    c.setLineWidth(0.8)
    c.drawPath(path, stroke=1, fill=1)


def _camera(c, x, y, w):
    h = w * 0.62
    c.setLineWidth(1.2)
    c.setStrokeColor(TINTA)
    c.setFillColor(VERMELHO)
    c.roundRect(x, y, w, h, 2.5, stroke=1, fill=1)
    c.rect(x + w * 0.3, y + h, w * 0.3, h * 0.2, stroke=1, fill=1)
    c.setFillColor(CREME)
    c.circle(x + w / 2, y + h / 2, h * 0.32, stroke=1, fill=1)
    c.setFillColor(TINTA)
    c.circle(x + w / 2, y + h / 2, h * 0.16, stroke=0, fill=1)
    c.setFillColor(OURO)
    c.circle(x + w * 0.82, y + h * 0.78, h * 0.08, stroke=0, fill=1)


def _texto_cabendo(c, texto, fonte, tam, largura, minimo=11):
    from reportlab.pdfbase.pdfmetrics import stringWidth
    while tam > minimo and stringWidth(texto, fonte, tam) > largura:
        tam -= 0.5
    return tam


def gerar_vale_foto(nome, codigo, peca, pasta_static):
    """Vale-foto (A5 deitado) com nome, código e QR para conferir na saída da peça."""
    import os
    from reportlab.graphics import renderPDF
    from reportlab.graphics.barcode.qr import QrCodeWidget
    from reportlab.graphics.shapes import Drawing
    from reportlab.lib.pagesizes import A5, landscape
    from reportlab.pdfgen.canvas import Canvas

    W, H = landscape(A5)
    buf = BytesIO()
    c = Canvas(buf, pagesize=(W, H))
    c.setTitle(f"Vale-foto · {peca['titulo']} · {nome}")
    c.setAuthor(peca["local"])

    # papel e moldura
    c.setFillColor(CREME)
    c.rect(0, 0, W, H, stroke=0, fill=1)
    m = 7 * mm
    c.setStrokeColor(VERMELHO)
    c.setLineWidth(3)
    c.roundRect(m, m, W - 2 * m, H - 2 * m, 6 * mm, stroke=1, fill=0)
    c.setStrokeColor(OURO)
    c.setLineWidth(1.2)
    c.setDash(2, 3)
    c.roundRect(m + 3 * mm, m + 3 * mm, W - 2 * m - 6 * mm, H - 2 * m - 6 * mm, 4 * mm, stroke=1, fill=0)
    c.setDash()

    # canhoto (lado direito) com picote
    xs = W - 62 * mm
    c.setStrokeColor(colors.HexColor("#b9a27a"))
    c.setLineWidth(1)
    c.setDash(3, 3)
    c.line(xs, m + 5 * mm, xs, H - m - 5 * mm)
    c.setDash()
    c.setFillColor(CREME)
    for yy in (m, H - m):
        c.circle(xs, yy, 4 * mm, stroke=0, fill=1)

    # cabeçalho com logo
    x0 = m + 10 * mm
    topo = H - m - 12 * mm
    logo = os.path.join(pasta_static, "img", "logo-paroquia-320.png")
    if os.path.exists(logo):
        c.saveState()
        p = c.beginPath()
        p.circle(x0 + 9 * mm, topo - 6 * mm, 9 * mm)
        c.setFillColor(colors.white)
        c.drawPath(p, stroke=0, fill=1)
        c.drawImage(logo, x0, topo - 15 * mm, 18 * mm, 18 * mm, mask="auto")
        c.restoreState()
    c.setFillColor(VERDE)
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(x0 + 22 * mm, topo - 3 * mm, peca["local"].upper())
    c.setFillColor(TINTA)
    c.setFont("Helvetica", 9.5)
    c.drawString(x0 + 22 * mm, topo - 8.5 * mm, f"{peca['titulo']} · {peca['grupo']}")

    # título
    _camera(c, x0, topo - 36 * mm, 15 * mm)
    c.setFillColor(VERMELHO)
    c.setFont("Helvetica-Bold", 38)
    c.drawString(x0 + 19 * mm, topo - 33 * mm, "Vale-foto")
    _estrela(c, x0 + 86 * mm, topo - 20 * mm, 5 * mm, OURO)
    c.setFillColor(TINTA)
    c.setFont("Helvetica", 12)
    c.drawString(x0, topo - 44 * mm, "Este vale dá direito a uma foto com o pessoal da peça.")

    # para
    c.setFillColor(VERDE)
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(x0, topo - 55 * mm, "PARA")
    largura = xs - x0 - 8 * mm
    tam = _texto_cabendo(c, nome, "Helvetica-Bold", 22, largura)
    c.setFillColor(TINTA)
    c.setFont("Helvetica-Bold", tam)
    c.drawString(x0, topo - 63 * mm, nome)
    c.setStrokeColor(OURO)
    c.setLineWidth(1.5)
    c.line(x0, topo - 66 * mm, xs - 8 * mm, topo - 66 * mm)

    # quando e onde
    c.setFillColor(VERDE)
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(x0, topo - 75 * mm, "QUANDO E ONDE")
    c.setFillColor(TINTA)
    c.setFont("Helvetica-Bold", 11.5)
    c.drawString(x0, topo - 81 * mm, f"{peca['dia_extenso']}, às {peca['hora_texto']}")
    c.setFont("Helvetica", 10)
    c.drawString(x0, topo - 86.5 * mm, peca["local"])
    c.setFont("Helvetica", 8.5)
    c.setFillColor(colors.HexColor("#6d512a"))
    c.drawString(x0, topo - 91.5 * mm, peca["endereco"])

    # canhoto: código + QR
    cx = xs + (W - m - xs) / 2
    c.setFillColor(VERDE)
    c.setFont("Helvetica-Bold", 8.5)
    c.drawCentredString(cx, topo - 3 * mm, "CÓDIGO DO VALE")
    c.setFillColor(VERMELHO)
    c.setFont("Courier-Bold", 21)
    c.drawCentredString(cx, topo - 12 * mm, codigo)
    lado = 36 * mm
    qr = QrCodeWidget(f"VALE-FOTO {codigo}")
    x1, y1, x2, y2 = qr.getBounds()
    d = Drawing(lado, lado, transform=[lado / (x2 - x1), 0, 0, lado / (y2 - y1), 0, 0])
    d.add(qr)
    c.setFillColor(colors.white)
    c.roundRect(cx - lado / 2 - 2 * mm, topo - 54 * mm, lado + 4 * mm, lado + 4 * mm, 2 * mm, stroke=0, fill=1)
    renderPDF.draw(d, c, cx - lado / 2, topo - 52 * mm)
    c.setFillColor(TINTA)
    c.setFont("Helvetica-Bold", 10)
    c.drawCentredString(cx, topo - 61 * mm, "1 foto com o elenco")
    c.setFont("Helvetica", 8.5)
    c.drawCentredString(cx, topo - 66 * mm, f"Válido em {peca['data']:%d/%m/%Y}")
    _estrela(c, cx, topo - 78 * mm, 4 * mm, OURO)

    # rodapé
    c.setFillColor(colors.HexColor("#6d512a"))
    c.setFont("Helvetica-Oblique", 8.5)
    c.drawString(x0, m + 8 * mm, "Mostre este vale, no celular ou impresso, ao final da apresentação.")

    c.showPage()
    c.save()
    return buf.getvalue()
