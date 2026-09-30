#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Divulgacao a partir das maquetas de 30/09: modo claro, euros, dados do Joao.

Sao ecras que nem o site nem a App Store mostram — a escolha de pais e moeda,
o perfil profissional, a calculadora dentro do campo, um parcelamento a 120
prestacoes. Cada um responde a uma duvida concreta de quem ainda nao instalou.
"""

import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC = os.path.expanduser("~/Pictures/Prints")
OUT = "/Users/wandersonscheng/Codigos.py/guiafin/appstore/divulgacao/hoje"
SF = "/System/Library/Fonts/SFNS.ttf"

BLUE = (37, 99, 235)
THEME = dict(bg=(245, 247, 250), title=(11, 18, 32), sub=(86, 99, 122),
             eyebrow=BLUE, glow=(37, 99, 235, 26))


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


_CACHE = {}


def aparelho(hora):
    """Recorta o telemovel da maqueta da hora indicada.

    Estas maquetas nao tem nada escuro fora do aparelho, por isso os extremos
    dos pixeis escuros dao a caixa certa — ao contrario das de ontem, onde havia
    marcas ao lado que ligavam riscas ao telemovel.
    """
    if hora in _CACHE:
        return _CACHE[hora]
    nome = [f for f in os.listdir(SRC) if hora in f and f.endswith(".png")][0]
    im = Image.open(os.path.join(SRC, nome)).convert("RGB")
    a = np.array(im).astype(int).sum(2)
    ys, xs = np.where(a < 330)
    im = im.crop((max(int(xs.min()) - 4, 0), max(int(ys.min()) - 4, 0),
                  min(int(xs.max()) + 5, im.size[0]),
                  min(int(ys.max()) + 5, im.size[1])))

    w, h = im.size
    dark = (np.array(im).astype(int).sum(2)) < 330
    sil = np.zeros((h, w), bool)
    idx = np.arange(w)
    for r in range(h):
        row = dark[r]
        if row.sum() < 4:
            continue
        sil[r, idx[row][0]:idx[row][-1] + 1] = True
    sil[sil.sum(1) <= 8] = False
    m = Image.fromarray((sil * 255).astype("uint8")).convert("L")
    m = m.filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: 255 if v > 128 else 0)
    _CACHE[hora] = (im, m)
    return im, m


def compor(hora, nome, titulo, apoio, W, H):
    th = THEME
    img = Image.new("RGB", (W, H), th["bg"])
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    r = int(W * 0.78)
    ImageDraw.Draw(glow).ellipse(
        (W // 2 - r, int(H * 0.34) - r, W // 2 + r, int(H * 0.34) + r), fill=th["glow"])
    img = Image.alpha_composite(img.convert("RGBA"),
                                glow.filter(ImageFilter.GaussianBlur(160)))
    d = ImageDraw.Draw(img)

    U = min(W, H * 0.62)
    M = round(U * 0.085)
    y = round(H * 0.060)
    d.text((M, y), "GUIAFIN", font=font(round(U * 0.026), "Semibold"), fill=th["eyebrow"])
    y += round(U * 0.026 * 1.75)
    for ln in wrap(d, titulo, font(round(U * 0.062), "Bold"), W - 2 * M):
        d.text((M, y), ln, font=font(round(U * 0.062), "Bold"), fill=th["title"])
        y += round(U * 0.062 * 1.16)
    y += round(U * 0.012)
    for ln in wrap(d, apoio, font(round(U * 0.031)), W - 2 * M):
        d.text((M, y), ln, font=font(round(U * 0.031)), fill=th["sub"])
        y += round(U * 0.031 * 1.42)

    y0 = round(H * 0.060) + round(H * 0.215)
    assert y <= y0, "texto transborda: " + titulo

    avail_h = H - y0 - round(H * 0.050)
    avail_w = W - 2 * round(W * 0.075)

    dev, mask = aparelho(hora)
    dw, dh = dev.size
    nh = min(avail_h, round(avail_w * dh / dw))
    nw = round(dw * nh / dh)
    dev = dev.resize((nw, nh), Image.LANCZOS).convert("RGBA")
    mk = mask.resize((nw, nh), Image.LANCZOS)
    dev.putalpha(mk)

    pad = round(nw * 0.12)
    sh = Image.new("RGBA", (nw + pad * 2, nh + pad * 2), (0, 0, 0, 0))
    sh.paste((0, 0, 0, 115), (pad, pad), mk)
    sh = sh.filter(ImageFilter.GaussianBlur(round(pad * 0.40)))

    px = (W - nw) // 2
    py = y0 + (avail_h - nh) // 2
    img.alpha_composite(sh, (px - pad, py - pad + round(pad * 0.22)))
    img.alpha_composite(dev, (px, py))

    os.makedirs(OUT, exist_ok=True)
    caminho = os.path.join(OUT, "%s-%dx%d.png" % (nome, W, H))
    img.convert("RGB").save(caminho)
    return caminho


ITENS = [
    ("11.51.21", "01-pais-moeda", "O teu país, a tua moeda",
     "Euro, dólar, real e outras. O idioma acompanha."),
    ("11.51.38", "02-situacao", "A app adapta-se a ti",
     "Assalariado, motorista, estafeta ou estudante — os campos mudam."),
    ("11.51.25", "03-pin", "Protege os teus dados",
     "Um PIN de 4 dígitos, ou o Face ID. Só tu abres a app."),
    ("11.56.09", "04-calculadora", "Calculadora onde escreves",
     "Não precisas de sair da app para fazer uma conta."),
    ("11.56.06", "05-salario", "O salário, ao detalhe",
     "Líquido, quilómetros rodados e subsídios no mesmo cálculo."),
    ("11.56.45", "06-parcelamento", "Do telemóvel ao carro",
     "12 vezes ou 120: diz em quantas ficou e a app trata do resto."),
    ("11.57.28", "07-prestacoes", "Cada prestação, uma a uma",
     "Marca a que pagaste e o saldo da conta acerta-se sozinho."),
    ("11.56.23", "08-inicio", "Saldo e saúde financeira",
     "Gratuito · sem anúncios · sem rastreio"),
]

if __name__ == "__main__":
    for hora, nome, t, s in ITENS:
        for W, H in [(1080, 1080), (1080, 1350)]:
            p = compor(hora, nome, t, s, W, H)
            if H == 1350:
                print(nome, Image.open(p).size)
