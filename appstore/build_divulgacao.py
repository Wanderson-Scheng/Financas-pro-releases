#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Arte de divulgacao da GuiaFin: maqueta do aparelho + legenda por cima.

A mesma composicao sai em varias medidas. Alem dos formatos de redes sociais,
sai nas medidas que a App Store exige para a pagina de produto personalizada
(iPhone 6,5" e iPad 13") — cada tamanho e composto de raiz, nada e esticado.
"""

import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC = "/Users/wandersonscheng/Pictures/Prints"
ROOT = "/Users/wandersonscheng/Codigos.py/guiafin/appstore"
SF = "/System/Library/Fonts/SFNS.ttf"

BLUE = (37, 99, 235)
BLUE_ON_DARK = (110, 154, 250)

THEME = {
    "light": dict(bg=(245, 247, 250), title=(11, 18, 32), sub=(86, 99, 122),
                  eyebrow=BLUE, glow=(37, 99, 235, 26)),
    "dark": dict(bg=(11, 18, 32), title=(255, 255, 255), sub=(157, 172, 197),
                 eyebrow=BLUE_ON_DARK, glow=(90, 140, 255, 46)),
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


_CACHE = {}


# Caixa do aparelho dentro de cada maqueta. E fixa de proposito: detetar os
# extremos escuros apanhava tambem marcas ao lado do telemovel, e o
# preenchimento por linha ligava-as ao aparelho, desenhando riscas.
BOX_A = (667, 28, 1587, 1905)      # maquetas de iPhone 01..03
BOX_B = (462, 180, 1232, 1753)     # maquetas de iPhone 04..08
BOX_IPAD = (400, 12, 1866, 1908)


def device(path, box):
    """Recorta o aparelho da maqueta; devolve (RGB recortado, mascara).

    A moldura e preta, por isso a silhueta vem de preencher cada linha entre o
    primeiro e o ultimo pixel escuro — recortar por cor abriria buracos nos
    ecras claros.
    """
    key = (path, box)
    if key in _CACHE:
        return _CACHE[key]
    im = Image.open(path).convert("RGB").crop(box)
    w, h = im.size
    dark = (np.array(im).astype(int).sum(2)) < 330
    sil = np.zeros((h, w), dtype=bool)
    idx = np.arange(w)
    for r in range(h):
        row = dark[r]
        if row.sum() < 4:
            continue
        sil[r, idx[row][0]:idx[row][-1] + 1] = True
    sil[sil.sum(1) <= 8] = False
    m = Image.fromarray((sil * 255).astype("uint8")).convert("L")
    m = m.filter(ImageFilter.GaussianBlur(2.0)).point(lambda v: 255 if v > 128 else 0)
    _CACHE[key] = (im, m)
    return im, m


def compose(src, box, out, W, H, theme, title, sub):
    th = THEME[theme]
    img = Image.new("RGB", (W, H), th["bg"])
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    r = int(W * 0.78)
    ImageDraw.Draw(glow).ellipse(
        (W // 2 - r, int(H * 0.34) - r, W // 2 + r, int(H * 0.34) + r), fill=th["glow"])
    img = Image.alpha_composite(img.convert("RGBA"),
                                glow.filter(ImageFilter.GaussianBlur(160)))
    d = ImageDraw.Draw(img)

    # escala pelo lado menor: nao fica gigante nas medidas largas do iPad
    # nem minuscula nas estreitas do iPhone
    U = min(W, H * 0.62)
    M = round(U * 0.085)
    f_eye = font(round(U * 0.026), "Semibold")
    f_tit = font(round(U * 0.062), "Bold")
    f_sub = font(round(U * 0.031), "Regular")

    y = round(H * 0.060)
    d.text((M, y), "GUIAFIN", font=f_eye, fill=th["eyebrow"])
    y += round(U * 0.026 * 1.75)
    for ln in wrap(d, title, f_tit, W - 2 * M):
        d.text((M, y), ln, font=f_tit, fill=th["title"])
        y += round(U * 0.062 * 1.16)
    y += round(U * 0.012)
    for ln in wrap(d, sub, f_sub, W - 2 * M):
        d.text((M, y), ln, font=f_sub, fill=th["sub"])
        y += round(U * 0.031 * 1.42)

    # bloco de texto de altura fixa: o aparelho sai do mesmo tamanho em todas,
    # mesmo quando o titulo da duas linhas
    y0 = round(H * 0.060) + round(H * 0.215)
    assert y <= y0, "o texto transborda o bloco: " + title

    avail_h = H - y0 - round(H * 0.050)
    avail_w = W - 2 * round(W * 0.075)

    dev, mask = device(src, box)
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

    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.convert("RGB").save(out)
    return out


IPHONE = [
    ("01-bem-vindo", "01-bem-vindo.png", BOX_A, "light", "Bem-vindo à GuiaFin",
     "App de finanças pessoais para iPhone."),
    ("02-criar-pin", "02-criar-pin.png", BOX_A, "light", "Um PIN de 4 dígitos",
     "Bloqueio por PIN e Face ID. Os dados ficam no telemóvel."),
    ("03-menu-lateral", "03-menu-lateral.png", BOX_A, "light", "Tudo num só menu",
     "Contas, cartões, salário, empréstimos, prestações e idioma."),
    ("04-salario", "04-salario.png", BOX_B, "dark", "O salário, ao detalhe",
     "Líquido, quilómetros rodados e subsídios no mesmo cálculo."),
    ("05-movimentos", "05-movimentos-escuro.png", BOX_B, "dark", "Busca e filtros",
     "Despesas, receitas e parcelas, mês a mês."),
    ("06-nova-conta", "06-nova-conta.png", BOX_B, "dark", "Cria as tuas contas",
     "Corrente, poupança, investimento ou cartão de crédito."),
    ("07-cores-cartao", "07-cores-cartao.png", BOX_B, "dark", "Escolhe a cor do cartão",
     "Uma cor para cada conta, fácil de reconhecer."),
    ("08-inicio-cheio", "08-inicio-cheio.png", BOX_B, "light", "Saldo e saúde financeira",
     "Gratuito · sem anúncios · sem rastreio"),
]

# maquetas de iPad, identificadas pela hora da captura
T = "Captura de ecrã 2026-09-29, às %s.png"
IPAD = [
    ("01-bem-vindo", T % "14.33.50", BOX_IPAD, "light", "Bem-vindo à GuiaFin",
     "A mesma app, agora também no iPad."),
    ("02-proteger", T % "14.34.07", BOX_IPAD, "light", "Protege os teus dados",
     "Bloqueio por PIN e Face ID. Os dados ficam no aparelho."),
    ("03-menu-lateral", T % "14.35.36", BOX_IPAD, "light", "Tudo num só menu",
     "Contas, cartões, salário, empréstimos, prestações e idioma."),
    ("04-prestacoes", T % "14.38.40", BOX_IPAD, "light", "As prestações sob controlo",
     "Cada parcela, o que falta pagar e liquidar antes do tempo."),
    ("05-nova-prestacao", T % "14.38.35", BOX_IPAD, "light", "Uma compra em prestações",
     "Diz em quantas vezes ficou e a app trata do resto."),
    ("06-analises", T % "14.36.17", BOX_IPAD, "light", "Para onde foi o dinheiro",
     "Entradas e saídas do ano, e o gasto por categoria."),
    ("07-cor-da-app", T % "14.35.39", BOX_IPAD, "light", "Escolhe a cor da app",
     "Uma cor para cada conta, e o tema à tua maneira."),
    ("08-inicio-cheio", T % "14.40.11", BOX_IPAD, "light", "Saldo e saúde financeira",
     "Gratuito · sem anúncios · sem rastreio"),
]

SETS = [
    ("divulgacao", 1080, 1080, IPHONE, True),
    ("divulgacao", 1080, 1350, IPHONE, True),
    ("divulgacao/ipad", 1080, 1350, IPAD, True),
    ("pagina-personalizada-arte/iphone-6.5", 1284, 2778, IPHONE, False),
    ("pagina-personalizada-arte/ipad-13", 2064, 2752, IPAD, False),
]

if __name__ == "__main__":
    for folder, W, H, items, tag in SETS:
        for name, fn, box, theme, title, sub in items:
            suffix = "-%dx%d" % (W, H) if tag else ""
            out = os.path.join(ROOT, folder, name + suffix + ".png")
            compose(os.path.join(SRC, fn), box, out, W, H, theme, title, sub)
            print(Image.open(out).size, out)
