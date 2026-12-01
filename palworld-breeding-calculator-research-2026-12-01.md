# Palworld Breeding Calculator — ToolPixi Research

**Date:** 2026-12-01 · **Research only — nothing built** · Prepared for Hamza's build / no-build decision

---

## 1. DEMAND — real, but peaked and decaying

**Hard numbers (third-party data, named sources):**

| Signal | Figure | Source |
|---|---|---|
| "palworld breeding calculator" monthly search volume | **110,000/mo** | Semrush website-overview pages for palworld.gg and palbreed.com (Oct 2026 data, crawled Nov 2026) — the keyword is palworld.gg's #3 keyword (14.55% of its traffic) and palbreed.com's #1 (38.76% of its traffic) |
| Same keyword, US only | **40,500/mo** | palbreedingcalculator.wiki, citing Semrush ("40.5K US monthly searches … in Semrush evidence") — a competitor's claim, not independently verified |
| "pal world breeding calculator" | 18,100/mo | Semrush via palbreed.com overview |
| "breeding calculator palworld" | 9,900/mo | Semrush via palbreed.com overview |
| Google Trends, worldwide, 90-day latest point | **82/100** | palbreedingcalculator.wiki, citing Google Trends ("after the July 2026 1.0 surge") |
| One competitor's actual traffic (palbreed.com) | **Aug 2026: 2.49M visits → Sep: 787K → Oct: 417K** | Semrush traffic analytics |
| Palworld Steam concurrent players | Jan 2024 avg **1,146,060** (all-time peak 2,101,535) → 1.0 launch Jul 2026 avg **404,614** → **Nov 2026 avg ~25,652, −36% month-on-month** | Steam Charts |
| Android app demand proxy | One "Palworld Breeding Calculator" Play Store app: 78K installs, still ~200 installs/day in Nov 2026 | AppBrain |

**Reading of the trend:** This keyword was enormous at the Jan 2024 launch and spiked again when Palworld 1.0 launched on **10 July 2026** (1.0 rewrote the whole breeding table, so every old calculator went stale and demand reset). Since that spike, demand is falling fast and consistently: player counts down every month since July (−40%, −68%, −48%, −36%), and the top dedicated site's traffic halved roughly every month (2.49M → 787K → 417K). The settled baseline is not zero — ~25K concurrent Steam players is still a mid-size game (about Steam's #57 most played) — but the direction is down, and every future spike depends on Pocketpair shipping another major update.

**No volume figure was found for "palworld breeding chart" / "palworld breeding combo" specifically**; those SERPs are served by the same calculator sites plus guide sites (Game8-type, KeenGamer, GenshinLab), so they ride on the same demand pool rather than being a separate one.

---

## 2. COMPETITION — the "low competition" premise is outdated

It was probably true in early 2024. It is **not true now**. The July 2026 1.0 launch triggered a land-grab, and the SERP today is saturated with dedicated, freshly updated, single-purpose sites. Ranking results observed for "palworld breeding calculator" (Dec 1, 2026):

| Site | Type | Strength signals |
|---|---|---|
| paltoolkit.com | Dedicated Palworld toolkit | 299 Pals, 44,850 pairings precomputed, per-Pal pages with combos in plain HTML, path finder, passive odds; data from 1.0.5 game files, updated Sep 2026 |
| palworld.gg | Big fan wiki/database | Holds **position 3** for the head term (Semrush); brand + backlinks no new page can match quickly |
| palbreed.com | Dedicated calculator domain | **Position 8** (Semrush) while pulling **417K visits in Oct 2026**; 1.53K backlinks |
| palworld-breedingcalculator.com | Exact-match domain | 287 Pals, 41,329 results, path planner, passive calculator |
| alventra.io | Small tool site | Full 1.0 calculator, updated 18 Nov 2026 |
| paldb.gg, palmods.gg, palpedia.net, palforge.app, paltools.app, palworldonline.net, palbreedcalc.site, timesaver.gg, bamboogaming.net, genshinlab.com, palworldmap.net, palgenetics.com, palweave.com, palworldbreed.net, measurelytools.com, easyonlinecalculator.com, smartkitly.store, toolsnova.net, multicalctool.com, survivalservers.com, survivalconfigs.com, physgun.com, aleforge.net, keepworlds.com, palbreedingcalculator.wiki, palworld.one, palworldgame.pages.dev | Dedicated / semi-dedicated | **25+ more calculator sites**, nearly all rebuilt for 1.0 data within days of launch, most with per-Pal programmatic pages (299 indexable pages each), path finders, and passive-skill tools |

**Is the #1 beatable by a fast, clean single page?** No realistic path. The leaders are not thin pages ranking by default — they are complete products (forward + reverse lookup, shortest-path planner, passive odds, per-Pal pages, save-file import in some cases) on topically dedicated domains with backlinks and brand searches. A lone page on toolpixi.com — a general utilities domain with **zero gaming topical authority and no related pages to link from** — would be competing against entire 299-page site clusters for every variant of the term. There is no weak/thin incumbent holding a top slot by accident; the thin generic-calculator sites (easyonlinecalculator, measurelytools, toolsnova) sit at the bottom of page 1 / page 2 despite being exactly the "fast clean tool page" format — that is the realistic ceiling for a ToolPixi entry.

---

## 3. WHAT THE TOOL DOES + DATA

**Function (two directions, both standard):**
1. **Forward:** pick two parent Pals → shows the child.
2. **Reverse:** pick a target Pal → lists every parent pair that produces it.
3. Leaders add: shortest breeding path from Pals you own, and passive-skill inheritance odds.

**How the game decides (simple, deterministic):** every Pal has a hidden **CombiRank / breeding power**. Child = the Pal whose rank is closest to `floor((rankA + rankB + 1) / 2)`, with a tie-break value — **except** ~134–164 fixed **special combos** (e.g. Relaxaurus + Sparkit → Relaxaurus Lux) which override the formula, same-species pairs which breed true, and one gender-dependent pair (Katress × Wixen). So the calculator does **not** need the full pair table — the formula + special-combo list computes everything.

**Dataset size & availability — small and free:**
- **299 Pals** (Palworld 1.0 roster) with CombiRank each — a JSON of ~144 KB.
- Full precomputed table = **44,850 pairs** (~3 MB CSV) if precomputing is preferred.
- **PalCalc** (open-source project, MIT) — the community datamine everyone uses; current database **v28**, extracted from game files.
- **PalBreed Calc** (palbreedcalc.site/data) — free CSV + JSON download of the full dataset, free to use with attribution.
- **palworldonline.net/data** — free JSON/CSV endpoints, CORS-open, "free to use, including commercially; attribution appreciated."
- A Hugging Face export of the same data (299 Pals, 44,486 combo rows) also exists.

**Accuracy trap:** any data from the Early Access era (pre-July 2026) is now **wrong** — 1.0 renumbered breeding powers across the board (e.g. Penking + Bushi made Anubis in 2024 data; it makes Sibelyx in 1.0). A build must pin the PalCalc v28 / 1.0 dataset.

---

## 4. FIT + EFFORT FOR TOOLPIXI

- **Technical fit: perfect.** Static, in-browser, no server — identical in shape to ToolPixi's existing tools, and the dataset is small enough to ship as a static JSON.
- **Build effort: SMALL–MEDIUM.** The calculator logic is a formula + lookup (a day of work). The cost is in the trimmings leaders already have: searchable Pal pickers for 299 Pals, reverse lookup, per-Pal SEO content, and doing it well enough to matter. A bare version is small; a *competitive* version is medium and still outgunned.
- **Audience mismatch: severe.** ToolPixi's audience and entire page inventory are PDF/image/text utilities. One gaming page gets no internal-link support, no topical authority, and brings an audience that uses nothing else on the site.
- **Upkeep:** every major game patch can renumber the table (1.0 invalidated two years of data overnight). Keeping it correct means re-pinning the PalCalc dataset after each big update — an open-ended maintenance commitment for a game Hamza doesn't otherwise cover.
- **IP/trademark:** manageable but real. Every incumbent carries an "unofficial fan tool — Palworld is a trademark of Pocketpair, Inc., not affiliated" disclaimer; Pal names in copy are nominative use and standard practice across dozens of live sites. Game **artwork must not** be used (the free datasets deliberately exclude it). Low practical risk if disclaimed and artwork-free, but it is still building on someone else's trademark as the page's entire identity.
- **Standing-rule conflict:** ToolPixi is under Hamza's no-new-tools freeze (Nov 24; the only exception so far was Word to PDF on his explicit order). This would be another exception.

---

## 5. VERDICT — DO NOT BUILD (on ToolPixi)

The tip Hamza heard is **half right**: demand is genuinely large (Semrush: ~110K/mo global for the head term; ~40.5K US per a competitor's Semrush citation). But the other half — **"competition is very low" — is wrong in December 2026.** It was low in early 2024; the July 2026 1.0 launch reset the race and 25+ dedicated sites, exact-match domains, a big wiki at position 3, and full-featured path/passive planners now hold the SERP, while demand itself is decaying ~35–50% per month off the 1.0 spike.

A single page on a utilities domain with no gaming authority would realistically land on page 3+ and capture near-zero traffic — the generic tool sites already occupying that format prove the ceiling. The build is cheap, but cheap × near-zero traffic is still zero, plus an open-ended data-upkeep duty and a freeze exception.

**If this niche is ever worth entering**, the vehicle would be a dedicated domain + per-Pal pages at the moment a future Palworld expansion spikes demand again (the pattern repeats every major update) — not a page on ToolPixi. Until then: **skip.**

---

### Sources
- Semrush website overviews (palworld.gg, palbreed.com) — keyword volumes, positions, palbreed.com monthly visits — via search results, Oct/Nov 2026 data
- palbreedingcalculator.wiki — "40.5K US monthly searches (Semrush evidence)", "Google Trends 82/100", dataset notes
- Steam Charts (steamcharts.com/app/1623730) — monthly average/peak concurrent players, Jan 2024–Nov 2026
- explosion.com / ragequit.gg player trackers — Nov 2026 current counts (20K concurrent, −36% 30-day)
- timesaver.gg, paltoolkit.com, alventra.io, palworld-breedingcalculator.com — 1.0 data scope (299 Pals, 44,850 pairs, PalCalc v28), formula, special combos
- palbreedcalc.site/data — free dataset download (CSV 44,849 pairs / JSON 299 Pals), attribution terms
- palworldonline.net/data — free JSON/CSV API, commercial-use terms
- Hugging Face (zhugetd/Palworld_Breeding_Reference) — dataset export stats
- AppBrain — Android breeding-calculator app installs (78K, ~200/day)
- earlyterms.com — 1.0 launch date (10 Jul 2026) and SERP/incumbent notes
