# ToolPixi — Low-Competition + High-Traffic Tool Opportunity Research

**Date:** 2026-12-01 · **Research only** — nothing built, nobody contacted.
**Rule applied (Hamza's keyword rule, strictly):** a candidate counts only if it is BOTH (a) genuinely searched, with a sourced number, AND (b) winnable — the current top 10 is not walled by calculator.net / omnicalculator / rapidtables / smallpdf / ilovepdf / Canva / Adobe / big wikis. Trend direction checked for every candidate; dying spikes rejected (the Palworld lesson).

## Method & sources (honest notes)

- **Volumes** come from **kwstrends.com** keyword reports, which publish Google Keyword Planner data (reports dated 2026-11-10 to 2026-11-14), and from **Semrush public domain-overview pages** (October 2026 data). Every number below is labeled with its source.
- **Google Trends could not be queried directly from the sandbox** (pytrends returned HTTP 411; direct API calls returned 429 — datacenter IP). Trend direction is therefore taken from the kwstrends trend series (which is Keyword Planner monthly history) and from franchise/category evidence, and is labeled as such.
- **Duplicates check:** ToolPixi's live sitemap (~/workspace/toolpixi-repo/sitemap.xml, 176 URLs / 140 tools) was checked. None of the candidates below duplicate an existing tool (ToolPixi already has: age calculator, age difference, GPA calculator, grade calculator, salary converter, VAT, discount, percentage calculators, random name generator, barcode generator, zodiac sign calculator, pregnancy due date, sunrise/sunset, spin the wheel, unix timestamp converter, favicon generator, case converter, word/character counters, JSON formatter, and the full PDF/image/converter set).
- Where a reliable volume number could not be sourced, that is stated plainly instead of guessed.

---

## Ranked shortlist (summary)

| # | Tool | Head keyword volume (source) | Who ranks now | Trend | Build |
|---|------|------------------------------|---------------|-------|-------|
| 1 | CGPA to Percentage Calculator | Not reliably sourced — see §1 | A **vercel.app subdomain at #1**, small edu sites | Stable (recurring exam/admission cycles) | Small |
| 2 | Minecraft Circle Generator | ~110,000/mo worldwide; US ~40,000 avg, KP 49,500 (kwstrends, 2026-11-14) | Small dedicated sites only | Seasonal-stable, evergreen franchise | Medium |
| 3 | PayPal Fee Calculator | ~36,000/mo worldwide; US KP 18,100 (kwstrends, 2026-11-10) | Small tool sites only | **Softening: US −30% YoY (kwstrends)** — flagged | Small |
| 4 | Significant Figures Calculator | ~17,000/mo worldwide; US KP 14,800 (kwstrends, 2026-11-14) | Small sites + Pearson at #3 | School-year seasonal, recurring annually | Small–Medium |
| 5 | Syllable Counter | US 18,100/mo head term (Semrush, Oct 2026); long-tail cluster much larger | One dedicated site + small sites | School-year seasonal, stable | Medium |
| 6 | Time and a Half Calculator | Head term not directly sourced; adjacent cluster ~90,000/mo US (see §6) | 100% small sites, incl. an exact-match domain | Evergreen (US FLSA) + 2025–26 tax-season interest | Small |
| 7 | PX to REM Converter | Not reliably sourced — see §7 | Small dev-tool sites, personal blogs | Stable (evergreen CSS demand) | Small |
| 8 | Etsy Fee Calculator | ~4,400/mo worldwide; US KP 2,900 (kwstrends); + profit variant 1,600/mo, KD 21 | Small sites only, incl. a personal site | Stable-ish, small numbers | Small |

---

## 1. CGPA to Percentage Calculator — TOP RECOMMENDATION

- **Keywords:** "cgpa to percentage calculator" · variants: "percentage to cgpa calculator" (reverse), "cgpa to percentage vtu", "cgpa to percentage anna university", "10 point cgpa to percentage".
- **Volume:** ⚠️ **No reliable published volume number was found.** kwstrends has no India report for this term, and the "95,000+/month" style claims that appear on spam CGPA pages are self-published marketing numbers on junk domains — not citable. The demand evidence instead is structural and strong: the SERP is crowded with dozens of dedicated small sites and per-university variants (VTU, Anna, AKTU, GTU, JNTU, Mumbai, SRM, NIT, IIT…), which only exists because the searches exist. India + Pakistan student demand recurs every semester/result season. **Before building, one Keyword Planner / Ahrefs check on the head term is owed** — this is the single open verification in this report.
- **SERP composition (why it's beatable):** the weakest SERP found in the entire hunt. **#1 is a free-hosting subdomain — cgpa-calculator-umber-two.vercel.app** — followed by gyanpark.com, tools.ebhor.com, calculatemygrades.com, ranburg.com. No big edu brands, no calculator.net, no Omni. When a vercel.app page holds #1, Google has almost nothing to choose from; a real domain with internal links should be able to take top 5.
- **Trend:** Stable/recurring. Exam results and admissions repeat every semester in India and Pakistan; this is not a spike. Formulas differ per board/university, which is exactly why one generic page doesn't satisfy searchers — and why a preset-driven page wins.
- **What it does / build:** **Small.** Input CGPA + scale/board preset → percentage. Presets are all published formulas: CBSE ×9.5; VTU (CGPA−0.75)×10; Anna/AKTU ×10; GTU/JNTU (CGPA−0.5)×10; HEC Pakistan band formula; generic 4.0 / 5.0 / 10-point scales. Add the reverse direction (percentage → CGPA) on the same page. No data purchase, no API.
- **Fit:** Distinct intent from ToolPixi's existing GPA calculator (that one computes GPA from grades; this converts between grading systems). Internal-link support already exists from the GPA calculator, grade calculator and percentage calculator pages.

## 2. Minecraft Circle Generator

- **Keywords:** "minecraft circle generator" · variants: "circle generator minecraft", "minecraft sphere generator", "minecraft ellipse generator".
- **Volume:** **~110,000/mo worldwide; US average ~40,000/mo; Keyword Planner US 49,500/mo; SEO difficulty 36/100; KP competition "Low"** (kwstrends, updated 2026-11-14).
- **SERP composition:** small dedicated sites only — mcbuildkit.com, mcbuildtools.com, mcgic.com, blocklab.tools. **Caveat:** Omni Calculator has a page and is named in the AI Overview alongside Donat Studios, so the wall is partial, not absent. The incumbents are feature-rich (3D preview, builder mode, .schem/.litematic schematic export) — the risk here is the **feature bar**, not domain authority.
- **Trend:** Seasonal but evergreen — US peak Jan 2026 (~55K) vs autumn low (~30K), i.e. oscillation, not decay. Minecraft is a 15-year-old franchise with 300M+ copies sold; this passes the Palworld test (Palworld's concurrents fell ~94% post-launch; Minecraft demand has repeated for over a decade).
- **What it does / build:** **Medium.** Canvas grid rendering of circle/ellipse/sphere outlines at any diameter, row-by-row block counts, PNG export as the minimum viable version; schematic export (.schem/.litematic) is the differentiator for v2. Pure client-side math — the circle algorithm is public domain knowledge. No data needed.
- **Fit:** Gaming-adjacent, but ToolPixi already carries fun tools (spin the wheel, meme generator). Audience differs from the PDF/image core — acceptable as a traffic play, not a brand play.

## 3. PayPal Fee Calculator

- **Keywords:** "paypal fee calculator" · variants: "paypal service fee calculator" (~7,200/mo), "calculate fees paypal" (~5,400/mo), "paypal goods and services fee calculator" (~1,700/mo) — variant volumes from kwstrends.
- **Volume:** **~36,000/mo worldwide; US average 15,000/mo; Keyword Planner US 18,100/mo** (kwstrends, updated 2026-11-10).
- **SERP composition:** no big wall at all — toolfeather.com, sellerfeehq.com, effortlessmath.com, sagecalculator.com, revenuelab.fyi. All small tool sites.
- **Trend:** ⚠️ **Softening — US past-12-months total is −30% vs the previous 12 months (kwstrends).** This must be stated plainly: demand is large but shrinking. It still clears the bar (36K/mo with zero big-brand competition), but it is ranked #3, not #1, for this reason.
- **What it does / build:** **Small.** Fee calculation from PayPal's published merchant rates (US Checkout 3.49% + $0.49; Goods & Services 2.99%; international +1.5%) plus the reverse mode sellers actually want ("how much should I charge to receive $X?") and a multi-country rates table. All rate data is public on PayPal's own fee pages. **Bonus:** the same engine ships Stripe / eBay / Etsy fee pages at near-zero marginal cost (see §8).
- **Fit:** Clean fit with ToolPixi's finance micro-calculators (VAT, discount, salary converter).

## 4. Significant Figures Calculator

- **Keywords:** "significant figures calculator" · variants: "sig fig calculator", "significant figures rounding calculator".
- **Volume:** **~17,000/mo worldwide; US average 7,300/mo; Keyword Planner US 14,800/mo; SEO difficulty 37/100; KP competition "Low"; CPC $1.72** (kwstrends, updated 2026-11-14).
- **SERP composition:** calcist.com, galaxyoftools.com, ateamkit.com (all small) with Pearson at #3 and calculatorsoup lower down. One textbook publisher in the top 10 is not a wall.
- **Trend:** School-year seasonal and recurring — US peak Aug 2026 ~17K, ~5.2× the April low. This is the annual back-to-school cycle (chemistry/physics students), repeating every year, not a dying spike.
- **What it does / build:** **Small–Medium.** Count sig figs, round to N sig figs, and do arithmetic (+ − × ÷) applying sig-fig rules. The quality bar is digit-by-digit highlighting showing which digits are significant — that's what the small incumbents do and what a ToolPixi page must match. Pure client-side string/decimal logic; no data needed.
- **Fit:** Extends ToolPixi's thin study/science cluster; natural internal links with the percentage and rounding-adjacent calculators.

## 5. Syllable Counter

- **Keywords:** "syllable counter" · variants: "syllable by syllable" (27,100/mo), "how many syllables", "2 syllable words" / "3 syllable words" (8,100/mo each).
- **Volume:** head keyword **US 18,100/mo** (Semrush public overview of syllablecounter.net, October 2026 — the term holds position 1 there and drives 19.61% of that site's traffic). The dedicated incumbent receives **~130K–218K visits/mo**, which is the demand proof for the whole cluster; the long tail (per-count word lists, "how many syllables in X") is much larger than the head term.
- **SERP composition:** linguaholic.com, texttoolset.com, mega-calculator.com, wordcount.dev-inventory.com — small/mid sites; one entrenched dedicated incumbent at the very top.
- **Trend:** School-year seasonal, stable — writers, poets, ESL and reading-level use repeats annually.
- **What it does / build:** **Medium.** Count syllables in a word/sentence/passage, with per-word breakdown. Data: the **CMU Pronouncing Dictionary is free** (~134K words) — ship a compressed subset plus a vowel-group heuristic with an exceptions list for misses, which is what incumbents do. All client-side.
- **Fit:** Sits directly beside ToolPixi's word counter / character counter cluster — strong internal-link support from day one.

## 6. Time and a Half Calculator (overtime pay cluster)

- **Keywords:** "time and a half calculator" · variants: "overtime calculator", "double time calculator", "time and a half pay".
- **Volume:** ⚠️ Head-term volume was **not directly sourced**. Adjacent-cluster evidence: a competitor's published keyword research (bestaibackofficeforsmallbusinesses.com, Nov 2026) cites **"timesheet calculator" ~40,500/mo + "work hours calculator" ~49,500/mo ≈ 90,000/mo combined US** for the same work-hours/pay intent cluster. One page targeting time-and-a-half + overtime + double-time together addresses this cluster; the exact head-term number is owed from a Keyword Planner check before building.
- **SERP composition:** 100% small sites — timeandahalfcalculator.net (exact-match domain), buildaiops.com, digitalcalculators.net, pay.keephand.com, wagesums.com. Notably **no ADP / Gusto / Paychex / calculator.net in the top 5** despite this being payroll — a genuine opening.
- **Trend:** Evergreen (US FLSA overtime is permanent law), plus current extra interest from the 2025 federal overtime-premium tax deduction, which incumbents already cite — tax-season 2026–27 should lift the cluster.
- **What it does / build:** **Small.** Hourly rate × 1.5× / 2× multipliers, hours breakdown (regular / overtime / double-time), weekly gross total. No data beyond the multipliers; state-law notes are public information.
- **Fit:** Clean fit with the finance calculators cluster.

## 7. PX to REM Converter

- **Keywords:** "px to rem" · variants: "px to rem converter", "rem to px", "pixel to rem calculator".
- **Volume:** ⚠️ **Not reliably sourced.** kwstrends/Semrush public pages returned no citable number for this term. Demand evidence is indirect: multiple dedicated small sites and several VS Code extensions exist solely for this conversion, and CSS work is evergreen. Treat volume as *unverified* — a Keyword Planner check is owed before building; ranked #7 for exactly that reason.
- **SERP composition:** davemi.com (a personal site), devhunt.org, deftkit.com, freewebtools.com, galaxyoftools.com — all small.
- **Trend:** Stable. Responsive CSS is not going anywhere; rem-based design systems (Tailwind etc.) keep the demand permanent.
- **What it does / build:** **Small.** px ↔ rem at configurable root size, plus the differentiators incumbents offer: bulk stylesheet paste-and-convert, Tailwind class output, and clamp() generation. Trivial math, no data.
- **Fit:** Opens a developer-tools cluster ToolPixi barely has today (JSON formatter, markdown tools) — strategically useful beyond this one page.

## 8. Etsy Fee Calculator

- **Keywords:** "etsy fee calculator" · variants: "etsy profit calculator" (1,600/mo global, KD 21/100 — RankHero), "etsy fees calculator".
- **Volume:** **~4,400/mo worldwide; US average 2,600/mo; KP US 2,900/mo** (kwstrends); combined fee + profit cluster ≈ 6–8K/mo.
- **SERP composition:** getsumwise.com, pricetagmath.com, maazzindani.com (a personal site), blucalculator.com, grumeria.com — all small.
- **Trend:** Stable-ish at small numbers (kwstrends shows volatility — Oct 2025 US peak ~7K, Sep 2026 low) but Etsy seller demand is persistent.
- **What it does / build:** **Small.** Etsy's published fee schedule: $0.20 listing, 6.5% transaction on price + shipping, payment processing by country (US 3% + $0.25), Offsite Ads 12–15% toggle → net profit per sale. All public data. **Same engine as §3** — if the PayPal calculator is built, this page is nearly free.
- **Fit:** Finance/seller micro-tools; pairs with §3 as a "seller fee calculators" cluster.

---

## Also considered

- **Life Path Number Calculator (numerology)** — SERP is all small sites (bychris.io, sagecalculator.com, andacalculator.com, deckaura.com, datenumerology.com) and build is Small (birth-date digit reduction + meanings for 1–9, 11, 22, 33; fits beside ToolPixi's zodiac calculator). Demand per earlyterms.com analysis: "life path calculator" ~5,400/mo evergreen — but it **spiked +80% mid-July 2026 on a TikTok "universal year" cycle**, i.e. demand is partly social-cycle-driven and re-spikes unpredictably (next expected around New Year 2027). Borderline against the "stable or rising" bar: a legitimate #9 if Hamza wants a cheap extra page, not a headline pick.

## Rejected

- **IVF Due Date Calculator** — **omnicalculator.com holds #1** (a named wall site), plus health/YMYL caution and modest unsourced volume. Fails the winnability rule.
- Everything duplicating an existing ToolPixi tool (GPA calculator, due-date calculator, name generators, etc.) was excluded at the sitemap check.
- Gaming candidates other than Minecraft were excluded on the Palworld pattern (decaying post-launch trends + saturated dedicated-site SERPs).

---

## Top recommendation

**Build the CGPA to Percentage Calculator first** (§1) — *after* the one owed Keyword Planner/Ahrefs volume check on the head term.

Why: it has the weakest SERP found anywhere in this hunt (a free-hosting **vercel.app subdomain ranking #1**), the build is Small with all formulas public, demand recurs every semester across India and Pakistan, and ToolPixi's existing GPA/grade/percentage pages give it internal links from day one. It is the best risk-adjusted ranking win available. The **Minecraft Circle Generator** (§2) is the bigger prize — ~110K/mo with sourced numbers — and the right second build, but it needs a Medium build to clear the incumbents' feature bar.

**Honest expected outcome:** no tool page is a guaranteed ranking — ToolPixi's domain authority is modest, and even a weak SERP takes weeks to months to move. Realistically: a well-built CGPA page (presets per board/university, reverse conversion, worked examples, FAQ, internal links) has a genuine shot at top 5 within a few months because the current #1 is a throwaway subdomain; even a top-5 position on a term of this shape typically means hundreds to a few thousand visits a month, not tens of thousands. Minecraft is the opposite profile: slower and harder, but a top-10 entry there is worth more traffic than everything else on this list combined. The PayPal fee page is the safest *sourced-volume* pick (36K/mo, no big wall) with the honest caveat that its US demand fell ~30% year over year. None of these numbers promise revenue — they are search-demand figures from the labeled sources, and actual ToolPixi results should be judged at the GSC checkpoint the same way the Nov 26 sweep is being judged on Dec 2.

## Open verifications owed before any build

1. CGPA head-term volume (Keyword Planner / Ahrefs) — §1.
2. "Time and a half calculator" head-term volume — §6.
3. "PX to REM" volume — §7.
4. Google Trends direct check (blocked from this sandbox) for §2 seasonality confirmation from a residential connection.

---

## SHIPPED — 2026-12-01 (Hamza's direct order, same day)

The top 3 were built, tested, deployed and live-verified on 2026-12-01. Deploy commit **f02c7cb2** (toolpixi-repo). Tools 140 → **143**, sitemap 176 → **179**, ads.txt untouched (md5 9e5ab8a9e3daa0f2160b3444d2113bb3 before and after, local and live). All three submitted to IndexNow (HTTP 200) and placed at the TOP of the ToolPixi group in ~/workspace/gsc-indexing/pending.txt for the day's GSC queue, per Hamza's order.

Title rule applied exactly as ordered: each page's `<title>` AND `<h1>` are the bare searched keyword, nothing else (pinned in SEO_OVERRIDES).

1. **CGPA to Percentage Calculator** — https://toolpixi.com/cgpa-to-percentage-calculator/
   Presets: CBSE ×9.5; VTU (CGPA−0.75)×10; Anna ×10; AKTU ×10; GTU (CGPA−0.5)×10; JNTU (CGPA−0.5)×10; Mumbai University 7.1×CGPA+11; HEC Pakistan band table (returns the band + midpoint, honestly labelled); generic 4.0 linear; custom multiplier/subtract. Reverse mode (percentage → CGPA) for every preset. Deep section: per-board formula table (8.0/9.0 CGPA columns), worked examples, HEC band table. Node-tested: CBSE 8.5 → 80.75% ✓; VTU 8.5 → 77.5% ✓; Anna 7.8 → 78% ✓; GTU 9.1 → 86% ✓; MU 8.0 → 67.8% ✓; HEC 3.5 → 80–84% band ✓; reverse CBSE 80.75% → 8.5 ✓.
2. **Minecraft Circle Generator** — https://toolpixi.com/minecraft-circle-generator/
   Circle (diameter) + ellipse (width × height), outline/filled views on a plain canvas grid (no game artwork), total + per-row block counts, stacks of 64, PNG download. Node-tested against hand-computed grids: diameter 15 → outline 40 / filled 177, filled rows [5,9,11,13,13,15,15,15,15,15,13,13,11,9,5] ✓; diameter 5 → outline 12 / filled 21 ✓.
3. **PayPal Fee Calculator** — https://toolpixi.com/paypal-fee-calculator/
   Rates verified on PayPal's own US merchant fees page this run (2026-12-01): Checkout 3.49% + fixed; standard card 2.99% + fixed; Goods & Services 2.99% (no fixed fee); QR 2.29% + QR fixed fee; Pay Later 4.99% + fixed; international +1.50%. Fixed fees for 24 currencies from PayPal's published table (USD 0.49, EUR 0.39, GBP 0.39, JPY 49, …). Forward + reverse (gross-up) modes, custom-rate option. Node-tested: $100 Checkout → fee $3.98 / net $96.02 ✓; reverse $100 → charge $104.12, net reconciles to exactly $100.00 ✓; $100 G&S → $2.99 / $97.01 ✓; $100 international Checkout → $5.48 / $94.52 ✓; $100 QR → $2.38 / $97.62 ✓.

Internal linking: each new page carries in-body related links and prose anchors; RELATED_TOPUP feeds CGPA from GPA/Grade/Percentage calculators, PayPal from Currency/VAT/Tip/Discount/Salary/Invoice/Percentage pages, and Minecraft from Meme Generator/GIF Maker/Spin the Wheel; homepage count and the Calculators hub picked all three up automatically (verified in built + live HTML).

Not built (remain as researched candidates): Significant Figures (§4), Syllable Counter (§5), Time and a Half (§6, volume still owed), PX to REM (§7, volume still owed), Etsy Fee (§8 — near-free once the PayPal engine exists, which it now does).
