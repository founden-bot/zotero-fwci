# Auditing a Shared Zotero Group Library Without Double Counting

When multiple researchers collaborate in a shared Zotero group library and submit a **joint contribution record** (multi-PI grant proposal, center evaluation, or team prize nomination), summing each member's individual citation figures inflates the record three ways:

1. **Shared publications** co-authored by two or more members get counted multiple times.
2. **Multi-paper citing studies** that cite two or more papers in the team's portfolio get counted once per paper in raw `cited_by_count` sums.
3. **Internal team and co-author citations** (including Member B citing Member A's solo paper) slip through single-author checks.

## Two-Minute Workflow

1. Collect the 2 to 10 team members' ORCID iDs (recommended) or names.
2. Open [Frontier Joint Team Impact](https://frontierresearch.co/check/joint-impact), paste one member per line, and optionally pick a publication start year (such as `2020`).
3. Inspect the **Audit Waterfall**, **Shared Publications**, **Traceable Citing Works (`JB-*` / `JC-*`)**, and **Member Overlap** tabs for free.
4. Copy the verified plain-text or LaTeX statement into your grant or award narrative, or unlock the **$49 Joint Contribution Impact Report** to export all three complete audit CSV spreadsheets (every citing work, every unique publication, and the line-by-line reconciliation ledger) plus printable Exhibits A through H and a verifiable QR-code dated copy link.

Worked example (Demis Hassabis & John Jumper, AlphaFold team): [Open live deduplicated audit](https://frontierresearch.co/check/joint-impact?q=team%3A0000-0001-6169-6580%2B0000-0003-2812-9917).
