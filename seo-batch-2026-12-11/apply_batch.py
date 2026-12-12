#!/usr/bin/env python3
"""Apply competitor-method SEO batch JSON files into build.py via .update() blocks."""
import json, pathlib, sys, re

ROOT = pathlib.Path.home() / "workspace/toolpixi"
BATCH_DIR = ROOT / "seo-batch-2026-12-11"

def main(files):
    data = {}
    for f in files:
        d = json.loads((BATCH_DIR / f).read_text(encoding="utf-8"))
        for slug, v in d.items():
            assert slug not in data, f"duplicate {slug}"
            data[slug] = v
    # validate
    for slug, v in data.items():
        for k in ("title", "meta", "quick_answer_html", "faqs"):
            assert v.get(k), f"{slug} missing {k}"
        assert len(v["title"]) <= 75, f"{slug} title long {len(v['title'])}"
        assert 80 <= len(v["meta"]) <= 175, f"{slug} meta len {len(v['meta'])}"
        assert v["quick_answer_html"].strip().startswith('<section class="section">'), slug
        assert len(v["faqs"]) >= 2, slug
        # internal links valid slugs
        for href in re.findall(r'href="/([a-z0-9-]+)/"', v["quick_answer_html"]):
            assert (ROOT / href / "index.html").exists(), f"{slug} bad link {href}"
    src = (ROOT / "build.py").read_text(encoding="utf-8")
    tag = "2026-12-11 competitor-method mega-batch (Hamza order: proper SEO har tool)"
    seo = {s: (v["title"], v["meta"]) for s, v in data.items()}
    qa = {s: v["quick_answer_html"] for s, v in data.items()}
    faq = {s: [tuple(x) for x in v["faqs"]] for s, v in data.items()}
    blocks = [
        ("FAQ_TOPUPS = {", f"# {tag}\nSEO_OVERRIDES.update({seo!r})\n\n"),
        ("# TOOL_UPDATED", f"# {tag}\nFAQ_TOPUPS.update({faq!r})\n\n"),
        ("def _seo_desc", f"# {tag}\nQUICK_ANSWER.update({qa!r})\n\n"),
    ]
    for marker, block in blocks:
        assert src.count(marker) >= 1, marker
        src = src.replace(marker, block + marker, 1)
    # TOOL_UPDATED dates -> 11 December 2026 for these slugs
    i = src.index("TOOL_UPDATED = {"); j = src.index("\n", i)
    line = src[i:j]
    for slug in data:
        line = re.sub(rf"('{re.escape(slug)}': ')[^']+(')", r"\g<1>11 December 2026\g<2>", line, count=1)
    src = src[:i] + line + src[j:]
    (ROOT / "build.py").write_text(src, encoding="utf-8")
    print(f"applied {len(data)} tools:", ", ".join(sorted(data)))

if __name__ == "__main__":
    main(sys.argv[1:])

# Hamza wazahat 2026-12-11: maqsad CTR + position + clicks + impressions
# har tool par. Title = searched phrase pehle + click ki wajah (free/no
# sign-up/no upload/exact number), meta = wada + keyword, quick answer =
# snippet jeetne ke liye exact sawal ka jawab upar, FAQ = long-tail
# impressions. Words barhana maqsad nahi.
