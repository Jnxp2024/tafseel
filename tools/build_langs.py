#!/usr/bin/env python3
"""Builds /ar/ /fa/ /ru/ /ur/ /hi/ from index.html using the translation table that is already in the page.
Run after every change to index.html:  python3 tools/build_langs.py"""
import json, pathlib, re, datetime
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://tafseelinteriors.ae"
LANGS = ["en", "ar", "fa", "ru", "ur", "hi"]
RTL = {"ar", "fa", "ur"}
OG = {"ar": "ar_AE", "fa": "fa_IR", "ru": "ru_RU", "ur": "ur_PK", "hi": "hi_IN"}
META = {
 "ar": ("تفصيل | تصميم داخلي وأثاث حسب الطلب في الشارقة، الإمارات", "تفصيل تصمم وتنفذ الديكور الداخلي من مصنعها في الشارقة: منازل وفلل ويخوت وفنادق ومكاتب ومحلات. أفضل سعر، أفضل جودة، ضمان سنتين."),
 "fa": ("تفصیل | طراحی داخلی و مبلمان سفارشی در شارجه، امارات", "تفصیل از کارخانه خود در شارجه فضاهای داخلی را طراحی و اجرا می‌کند: خانه، ویلا، قایق تفریحی، هتل، دفتر و مغازه. بهترین قیمت، بهترین کیفیت، دو سال ضمانت."),
 "ru": ("Tafseel | Дизайн интерьера и мебель на заказ в Шардже, ОАЭ", "Tafseel проектирует и делает интерьеры на собственной фабрике в Шардже: дома, виллы, яхты, отели, офисы и магазины. Лучшая цена, лучшее качество, гарантия 2 года."),
 "ur": ("تفصیل | شارجہ، یو اے ای میں انٹیریئر ڈیزائن اور حسبِ فرمائش فرنیچر", "تفصیل شارجہ میں اپنی فیکٹری سے انٹیریئر ڈیزائن اور تیار کرتا ہے: گھر، ولا، یاٹ، ہوٹل، دفاتر اور دکانیں۔ بہترین قیمت، بہترین معیار، دو سال کی گارنٹی۔"),
 "hi": ("Tafseel | शारजाह, यूएई में इंटीरियर डिज़ाइन और कस्टम फ़र्नीचर", "Tafseel शारजाह की अपनी फ़ैक्टरी से इंटीरियर डिज़ाइन और तैयार करता है: घर, विला, यॉट, होटल, दफ़्तर और दुकानें। सबसे अच्छी कीमत, सबसे अच्छी क्वालिटी, 2 साल की गारंटी।"),
}
def url(l): return SITE + ("/" if l == "en" else f"/{l}/")
src = (ROOT / "index.html").read_text()
alts = "".join(f'<link rel="alternate" hreflang="{l}" href="{url(l)}">\n' for l in LANGS) + f'<link rel="alternate" hreflang="x-default" href="{url("en")}">\n'
src = re.sub(r"<!--hreflang-->.*?<!--/hreflang-->", "<!--hreflang-->\n" + alts + "<!--/hreflang-->", src, flags=re.S)
(ROOT / "index.html").write_text(src)
T = json.loads(re.search(r'<script id="tr">var T=(\{.*?\});\n', src, re.S).group(1))
title = re.search(r"<title>(.*?)</title>", src).group(1)
desc = re.search(r'name="description" content="([^"]+)"', src).group(1)
head_end = src.index("</head>"); tr_a = src.index('<script id="tr">'); tr_b = src.index("</script>", tr_a)
for l in LANGS[1:]:
    head, body, table, tail = src[:head_end], src[head_end:tr_a], src[tr_a:tr_b], src[tr_b:]
    d = T[l]; n = 0
    for k in sorted(d, key=len, reverse=True):
        if k.startswith("@"): continue
        for a, b in ((">" + k + "</", ">" + d[k] + "</"),):
            c = body.count(a)
            if c: body = body.replace(a, b); n += c
    if d.get("@designs"): body = re.sub(r">(\d+) designs</", lambda m: f">{m.group(1)} {d['@designs']}</", body)
    t, ds = META[l]
    head = head.replace(title, t).replace(desc, ds)
    head = head.replace('<html lang="en">', f'<html lang="{l}" dir="{"rtl" if l in RTL else "ltr"}">')
    head = head.replace(f'<link rel="canonical" href="{SITE}/">', f'<link rel="canonical" href="{url(l)}">')
    head = head.replace(f'<meta property="og:url" content="{SITE}/">', f'<meta property="og:url" content="{url(l)}">')
    head = head.replace('content="en_AE"', f'content="{OG[l]}"')
    out = ROOT / l; out.mkdir(exist_ok=True)
    (out / "index.html").write_text(head + body + table + tail)
    print(l, "texts translated in the markup:", n)
today = datetime.date.today().isoformat()
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
for l in LANGS:
    sm += f"  <url><loc>{url(l)}</loc><lastmod>{today}</lastmod>" + "".join(f'<xhtml:link rel="alternate" hreflang="{x}" href="{url(x)}"/>' for x in LANGS) + "</url>\n"
(ROOT / "sitemap.xml").write_text(sm + "</urlset>\n")
