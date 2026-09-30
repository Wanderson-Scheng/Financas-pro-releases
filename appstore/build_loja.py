#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Capturas da App Store: ecra real, dentro da moldura, com legenda por cima.

Junta as duas metades que andavam separadas. A pagina principal tinha os ecras
fortes (prestacoes, analises, metas) sem legenda nenhuma; a pagina de produto
personalizada tinha legendas, mas por cima do bem-vindo e do PIN, que nao
vendem nada. Aqui sai um conjunto so, para usar nas duas.

A moldura nao e desenhada: e recortada de uma maqueta real e o ecra dentro dela
e substituido pela captura da loja.

Correr a partir de guiafin/appstore:  python3 build_loja.py
"""

import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

PRINTS = os.path.expanduser("~/Pictures/Prints")
SHOTS = "screenshots"
OUT = "loja-com-legenda"
SF = "/System/Library/Fonts/SFNS.ttf"

BG = (11, 18, 32)
TITULO = (255, 255, 255)
APOIO = (157, 172, 197)
AZUL = (110, 154, 250)

# Maqueta de onde sai a moldura, caixa do aparelho e caixa do ecra la dentro.
# As duas foram medidas nestas maquetas em concreto.
MOLDURAS = {
    "iphone": dict(ficheiro="01-bem-vindo.png", caixa=(667, 28, 1587, 1905),
                   ecra=(44, 33, 875, 1842)),
    "ipad": dict(hora="14.34.07", caixa=(400, 12, 1866, 1908),
                 ecra=(67, 73, 1386, 1833)),
}


def font(size, weight="Regular"):
    f = ImageFont.truetype(SF, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


def wrap(draw, text, fnt, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def preencher(m):
    """Preenche cada linha entre o primeiro e o ultimo pixel ligado.

    A ilha dinamica e preta e a moldura tambem; sem isto a ilha abria um buraco
    no meio da mascara do ecra.
    """
    h, w = m.shape
    out = np.zeros((h, w), bool)
    idx = np.arange(w)
    for r in range(h):
        row = m[r]
        if row.sum() < 4:
            continue
        out[r, idx[row][0]:idx[row][-1] + 1] = True
    return out


_MOLD = {}


def moldura(tipo):
    if tipo in _MOLD:
        return _MOLD[tipo]
    cfg = MOLDURAS[tipo]
    if "hora" in cfg:
        nome = [f for f in os.listdir(PRINTS) if cfg["hora"] in f and f.endswith(".png")][0]
    else:
        nome = cfg["ficheiro"]
    im = Image.open(os.path.join(PRINTS, nome)).convert("RGB").crop(cfg["caixa"])
    a = np.array(im).astype(int)
    sil = preencher(a.sum(2) < 330)
    ecra = preencher((a.sum(2) > 690) & sil)

    def suave(m):
        img = Image.fromarray((m * 255).astype("uint8"))
        return img.filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: 255 if v > 128 else 0)

    _MOLD[tipo] = (im, suave(sil), suave(ecra), cfg["ecra"])
    return _MOLD[tipo]


def aparelho(tipo, captura):
    """Devolve o aparelho com a captura la dentro, ja com canal alfa."""
    dev, m_dev, m_ecra, (x0, y0, x1, y1) = moldura(tipo)
    cap = Image.open(captura).convert("RGB").resize((x1 - x0, y1 - y0), Image.LANCZOS)
    out = dev.copy()
    out.paste(cap, (x0, y0), m_ecra.crop((x0, y0, x1, y1)))
    out = out.convert("RGBA")
    out.putalpha(m_dev)
    return out


def compor(tipo, captura, destino, W, H, titulo, apoio):
    img = Image.new("RGB", (W, H), BG)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    r = int(W * 0.72)
    ImageDraw.Draw(glow).ellipse(
        (W // 2 - r, int(H * 0.62) - r, W // 2 + r, int(H * 0.62) + r), fill=AZUL + (30,))
    img = Image.alpha_composite(img.convert("RGBA"),
                                glow.filter(ImageFilter.GaussianBlur(220)))
    d = ImageDraw.Draw(img)

    U = H                       # a altura e quase igual nos dois formatos
    M = round(U * 0.040)
    textw = min(W - 2 * M, round(W * 0.86))

    y = round(H * 0.055)
    d.text((M, y), "GUIAFIN", font=font(round(U * 0.0120), "Semibold"), fill=AZUL)
    y += round(U * 0.0120 * 1.9)
    ft = font(round(U * 0.0290), "Bold")
    for ln in wrap(d, titulo, ft, textw):
        d.text((M, y), ln, font=ft, fill=TITULO)
        y += round(U * 0.0290 * 1.18)
    y += round(U * 0.006)
    fs = font(round(U * 0.0145))
    for ln in wrap(d, apoio, fs, textw):
        d.text((M, y), ln, font=fs, fill=APOIO)
        y += round(U * 0.0145 * 1.45)

    # bloco de texto de altura fixa: o aparelho sai do mesmo tamanho em todas
    y0 = round(H * 0.055) + round(H * 0.185)
    assert y <= y0, "o texto transborda: " + titulo

    avail_h = H - y0 - round(H * 0.040)
    avail_w = W - 2 * round(W * 0.075)

    dev = aparelho(tipo, captura)
    dw, dh = dev.size
    nh = min(avail_h, round(avail_w * dh / dw))
    nw = round(dw * nh / dh)
    dev = dev.resize((nw, nh), Image.LANCZOS)

    pad = round(nw * 0.11)
    sh = Image.new("RGBA", (nw + pad * 2, nh + pad * 2), (0, 0, 0, 0))
    sh.paste((0, 0, 0, 150), (pad, pad), dev.split()[3])
    sh = sh.filter(ImageFilter.GaussianBlur(round(pad * 0.42)))

    px = (W - nw) // 2
    py = y0 + (avail_h - nh) // 2
    img.alpha_composite(sh, (px - pad, py - pad + round(pad * 0.26)))
    img.alpha_composite(dev, (px, py))

    os.makedirs(os.path.dirname(destino), exist_ok=True)
    img.convert("RGB").save(destino)
    return destino


IPHONE = [
    ("01_inicio.png", "01-inicio", "Tudo o mês num ecrã",
     "Saldo, contas e saúde financeira, assim que abres."),
    ("04_prestacoes.png", "02-prestacoes", "As prestações sob controlo",
     "Quantas já pagaste, quanto falta e quando acaba."),
    ("02_movimentos.png", "03-movimentos", "Movimentos, mês a mês",
     "Despesas, receitas e parcelas, com busca e filtros."),
    ("03_analises.png", "04-analises", "Para onde foi o dinheiro",
     "Entradas e saídas do ano, e o gasto por categoria."),
    ("05_cartao.png", "05-cartao", "Cartões de crédito",
     "Limite, usado e disponível, sempre à vista."),
    ("06_metas.png", "06-metas", "Define uma meta",
     "Gratuito · sem anúncios · sem rastreio"),
]

IPAD = [
    ("01-inicio.png", "01-inicio", "Tudo o mês num ecrã",
     "Saldo, contas, cartões e saúde financeira."),
    ("02-prestacoes.png", "02-prestacoes", "As prestações sob controlo",
     "Cada parcela, o que falta pagar e liquidar antes do tempo."),
    ("03-analises.png", "03-analises", "Para onde foi o dinheiro",
     "Entradas e saídas do ano, e o gasto por categoria."),
    ("04-salario.png", "04-salario", "O salário, ao detalhe",
     "Líquido, quilómetros rodados e subsídios no mesmo cálculo."),
    ("05-metas.png", "05-metas", "Define uma meta",
     "Onde está guardado, quanto já lá está, quanto falta."),
    ("06-cor-do-tema.png", "06-cor-do-tema", "Escolhe a cor da app",
     "Gratuito · sem anúncios · sem rastreio"),
]

if __name__ == "__main__":
    for src, nome, t, s in IPHONE:
        p = compor("iphone", os.path.join(SHOTS, "iphone-6.9", src),
                   os.path.join(OUT, "iphone-6.9", nome + ".png"), 1320, 2868, t, s)
        print(Image.open(p).size, p)
        p = compor("iphone", os.path.join(SHOTS, "iphone-6.5", src.replace("_", "_")),
                   os.path.join(OUT, "iphone-6.5", nome + ".png"), 1284, 2778, t, s)
        print(Image.open(p).size, p)
    for src, nome, t, s in IPAD:
        p = compor("ipad", os.path.join(SHOTS, "ipad-13", src),
                   os.path.join(OUT, "ipad-13", nome + ".png"), 2064, 2752, t, s)
        print(Image.open(p).size, p)
