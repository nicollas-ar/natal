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
    dados = [["#", "Nome", "Idade", "Paróquia de origem", "Confirmou em", "Chegou"]]
    for n, p in enumerate(pessoas, 1):
        dados.append([str(n), Paragraph(_esc(p["nome"]), est["cel"]), str(p["idade"]),
                      Paragraph(_esc(p["paroquia"]), est["cel"]), f"{p['quando']:%d/%m %H:%M}", Quadrado()])
    if not pessoas:
        dados.append(["", "Ninguém confirmou ainda.", "", "", "", ""])
    lista = Table(dados, colWidths=[9 * mm, 58 * mm, 13 * mm, 54 * mm, 26 * mm, 20 * mm], repeatRows=1)
    estilo = [
        ("BACKGROUND", (0, 0), (-1, 0), VERMELHO),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (0, -1), "RIGHT"),
        ("ALIGN", (2, 0), (2, -1), "CENTER"),
        ("ALIGN", (5, 0), (5, -1), "CENTER"),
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
