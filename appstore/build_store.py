#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Capturas com legenda, nas medidas da App Store, para a pagina de produto
personalizada. Parte das capturas puras de appstore/screenshots/."""

import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = "/Users/wandersonscheng/Codigos.py/guiafin/appstore"
SHOTS = os.path.join(ROOT, "screenshots")
OUT = os.path.join(ROOT, "pagina-personalizada")

SF = "/System/Library/Fonts/SFNS.ttf"

BG = (11, 18, 32)
TITLE = (255, 255, 255)
SUB = (157, 172, 197)
BLUE = (110, 154, 250)
GREEN = (74, 222, 128)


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


def rounded(im, radius):
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1),
                                        radius=radius, fill=255)
    out = im.convert("RGBA")
    out.putalpha(m)
    return out, m


def compose(src, dst, W, H, accent, title, sub):
    img = Image.new("RGB", (W, H), BG)

    # halo suave atras da captura, para a separar do fundo
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    r = int(W * 0.72)
    ImageDraw.Draw(glow).ellipse(
        (W // 2 - r, int(H * 0.62) - r, W // 2 + r, int(H * 0.62) + r),
        fill=accent + (30,))
    img = Image.alpha_composite(img.convert("RGBA"),
                                glow.filter(ImageFilter.GaussianBlur(220)))
    d = ImageDraw.Draw(img)

    U = H                                  # unidade de tipografia: a altura
    M = round(U * 0.040)
    f_eye = font(round(U * 0.0120), "Semibold")
    f_tit = font(round(U * 0.0290), "Bold")
    f_sub = font(round(U * 0.0145), "Regular")
    textw = min(W - 2 * M, round(W * 0.86))

    y = round(H * 0.055)
    d.text((M, y), "GUIAFIN", font=f_eye, fill=accent)
    y += round(U * 0.0120 * 1.9)

    for ln in wrap(d, title, f_tit, textw):
        d.text((M, y), ln, font=f_tit, fill=TITLE)
        y += round(U * 0.0290 * 1.18)
    y += round(U * 0.006)

    for ln in wrap(d, sub, f_sub, textw):
        d.text((M, y), ln, font=f_sub, fill=SUB)
        y += round(U * 0.0145 * 1.45)

    # altura do bloco de texto fixa: garante que todas as capturas da galeria
    # saem do mesmo tamanho, independentemente de o titulo dar uma ou duas linhas
    y0 = round(H * 0.055) + round(H * 0.185)
    assert y <= y0, "texto transborda o bloco: " + title
    bottom = round(H * 0.040)
    avail_h = H - y0 - bottom
    avail_w = W - 2 * round(W * 0.075)

    sh_im = Image.open(src).convert("RGB")
    sw, shh = sh_im.size
    nh = min(avail_h, round(avail_w * shh / sw))
    nw = round(sw * nh / shh)
    sh_im = sh_im.resize((nw, nh), Image.LANCZOS)

    rad = round(nw * 0.055)
    ph, mask = rounded(sh_im, rad)

    pad = round(nw * 0.10)
    shadow = Image.new("RGBA", (nw + pad * 2, nh + pad * 2), (0, 0, 0, 0))
    shadow.paste((0, 0, 0, 150), (pad, pad), mask)
    shadow = shadow.filter(ImageFilter.GaussianBlur(round(pad * 0.42)))

    px = (W - nw) // 2
    py = y0 + (avail_h - nh) // 2

    img.alpha_composite(shadow, (px - pad, py - pad + round(pad * 0.30)))
    img.alpha_composite(ph, (px, py))

    os.makedirs(os.path.dirname(dst), exist_ok=True)
    img.convert("RGB").save(dst)
    return dst


IPHONE = [
    ("01_inicio.png", "01-inicio.png",
     "Tudo o mês num ecrã",
     "Saldo, contas e saúde financeira, assim que abres."),
    ("04_prestacoes.png", "02-prestacoes.png",
     "As prestações sob controlo",
     "Quantas já pagaste, quanto falta e quando acaba."),
    ("02_movimentos.png", "03-movimentos.png",
     "Movimentos, mês a mês",
     "Despesas, receitas e parcelas, com busca e filtros."),
    ("03_analises.png", "04-analises.png",
     "Para onde foi o dinheiro",
     "Entradas e saídas do ano, e o gasto por categoria."),
    ("05_cartao.png", "05-cartao.png",
     "Cartões de crédito",
     "Limite, usado e disponível, sempre à vista."),
    ("06_metas.png", "06-metas.png",
     "Define uma meta",
     "Gratuito · sem anúncios · sem rastreio"),
]

IPAD = [
    ("01-inicio.png", "01-inicio.png",
     "Tudo o mês num ecrã",
     "Saldo, contas, cartões e saúde financeira."),
    ("02-prestacoes.png", "02-prestacoes.png",
     "As prestações sob controlo",
     "Cada parcela, o que falta pagar e liquidar antes do tempo."),
    ("03-analises.png", "03-analises.png",
     "Para onde foi o dinheiro",
     "Entradas e saídas do ano, e o gasto por categoria."),
    ("04-salario.png", "04-salario.png",
     "O salário, ao detalhe",
     "Líquido, quilómetros rodados e subsídios no mesmo cálculo."),
    ("05-metas.png", "05-metas.png",
     "Define uma meta",
     "Onde está guardado, quanto já lá está, quanto falta."),
    ("06-cor-do-tema.png", "06-cor-do-tema.png",
     "Escolhe a cor da app",
     "Gratuito · sem anúncios · sem rastreio"),
]

if __name__ == "__main__":
    made = []
    for src, dst, t, s in IPHONE:
        made.append(compose(os.path.join(SHOTS, "iphone-6.5", src),
                            os.path.join(OUT, "iphone-6.5", dst),
                            1284, 2778, BLUE, t, s))
    for src, dst, t, s in IPAD:
        made.append(compose(os.path.join(SHOTS, "ipad-13", src),
                            os.path.join(OUT, "ipad-13", dst),
                            2064, 2752, GREEN, t, s))
    for m in made:
        print(Image.open(m).size, m)
