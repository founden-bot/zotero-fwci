# FWCI for Zotero, by Frontier

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25647917.svg)](https://doi.org/10.5281/zenodo.25647917)


See the **field-weighted citation impact (FWCI)**, the **citation percentile** and the **citations** of every paper in your Zotero library, as columns you can sort. Free, open source, for Zotero 9, 10 and 11.

[Download](https://github.com/founden-bot/zotero-fwci/releases/latest/download/zotero-fwci.xpi) · [Plugin page](https://frontierresearch.co/tools/zotero-fwci) · [中文说明](#中文)

**Running a systematic review?** [Try the five-record exercise](docs/review-screen). Learn to tell a retracted article from its replacement and attach an erratum to the right report. Includes a Zotero RIS file, a printable teaching key and a reusable decision log.

![A Zotero library with FWCI, citation percentile and citations columns](docs/library.png)

## What it shows

- **FWCI.** Citations against those expected for papers of the same field, type and year. 1.00 is what is expected, 2.00 is twice that. A raw count cannot tell a well cited mathematics paper from an ordinary oncology one; this can.
- **Citation percentile.** Where the paper stands among those same papers, with "Top 1%" and "Top 10%" marked.
- **Citations**, as OpenAlex counts them.
- **Citation impact panel**, when you open a paper: how many of its citing papers share no author with it, a notice if it was retracted, and the published version of a preprint.
- **Save Impact Table (CSV)**, in the right-click menu: the figures of the papers you selected, for a review, a CV or a grant application.

<img src="docs/panel.png" width="320" alt="The Citation impact panel: a retraction notice, FWCI, percentile, citations and citations by others">

## When the papers are yours

**For a promotion or tenure review**, export the papers from your last dossier as BibTeX or RIS. [Open the citation comparison](https://frontierresearch.co/tenure-dossier?utm_source=zotero-fwci&utm_medium=repository&utm_campaign=promotion-review) and choose your author record. Check the DOI matches before changing the list. Use the same records for both periods, and count a source that cites two of them only once.

**Try it in Zotero.** [Save this pair of BibTeX records](docs/promotion-review/versions.bib) and import the file into a separate collection. Both are by Strickland and Mourou, with the same title and year. Compare the DOI, volume and pages. One is a corrected printing. Removing either record before checking the citing papers can hide citations. [See the worked comparison](https://github.com/founden-bot/cvcitations/blob/main/docs/promotion-review.md) and how to report a gain for one title when the overall count falls.

From the Citation impact panel, you can jump straight to Frontier's verification tools with no account required upfront:

- [Grant impact dossier](https://frontierresearch.co/grant-impact?utm_source=zotero-fwci&utm_medium=readme&utm_campaign=jan2027-partner-unlock): co-author-excluded independent citations, subfield percentiles, and Word (.docx) + CSV publication tables for NIH, NSF or ERC applications ($49 once).
- [BibTeX & retraction checker](https://frontierresearch.co/check/bibtex?utm_source=zotero-fwci&utm_medium=readme&utm_campaign=jan2027-partner-unlock): check an exported `.bib` file against Crossref, dblp, arXiv, OpenAlex, and Retraction Watch.
- [Lab & grant team plans](https://frontierresearch.co/subscriptions?utm_source=zotero-fwci&utm_medium=readme&utm_campaign=jan2027-partner-unlock): annual multi-seat plans ($590-$1,190/yr, 5 seats, 10 to 30 dossiers) with instant Stripe PDF tax invoices.
- Use `ZOTERO30` for 30% off [Frontier Pro Annual](https://frontierresearch.co/pro?promo=ZOTERO30&item=annual&via=zotero-fwci&utm_source=zotero-fwci&utm_medium=partner&utm_campaign=jan2027-partner-unlock#plans) ($133 for the first year, then $190/year), [Citation Evidence Report](https://frontierresearch.co/pro?promo=ZOTERO30&item=report&via=zotero-fwci&utm_source=zotero-fwci&utm_medium=partner&utm_campaign=jan2027-partner-unlock#plans) ($49 to $34.30), or [Complete USCIS & Tenure Bundle](https://frontierresearch.co/pro?promo=ZOTERO30&item=bundle&via=zotero-fwci&utm_source=zotero-fwci&utm_medium=partner&utm_campaign=jan2027-partner-unlock#plans) ($149 to $104.30). Report credits are valid for 12 months.

## Install

1. Download `zotero-fwci.xpi`. In Firefox, right-click the link and choose **Save Link As**.
2. In Zotero, open **Tools > Plugins**, and drag the file onto that window.
3. The FWCI column appears at once. For the other two, right-click the column headers and tick **Citation percentile** and **Citations**.

It updates itself through Zotero.

On Zotero 10, use 10.0.7 or later. Versions 10.0.0 to 10.0.6 had [a fault of their own](https://forums.zotero.org/discussion/134185/sync-stuck-at-waiting-for-other-operations-to-finish) that could keep sync waiting when any plugin adds a column. **Help > Check for Updates** in Zotero brings the newest.

## What it reads and what it sends

- A paper needs a DOI, an arXiv number or a PubMed ID, in its own field, its URL or Extra. arXiv papers and other preprints work.
- Your Zotero asks [OpenAlex](https://openalex.org), a nonprofit index of research, directly. What leaves your computer is those identifiers. Titles, notes, files and tags never do. Frontier gets nothing about your library: Zotero only asks frontierresearch.co for a newer version of the plugin, and a page there opens when you click its link.
- **Your items are never changed.** The figures live in one file in your Zotero data folder (`frontier-fwci.json`) and are read again after 30 days. Remove the plugin and your library is as it was.
- OpenAlex gives each network a free daily allowance, enough for about 80,000 papers. On a busy campus network, put a free OpenAlex key of your own in **Settings > FWCI** for ten times that.

These figures are OpenAlex's. Scopus and SciVal calculate an FWCI from their own index, so theirs differ.

## Build and test

```sh
sh build.sh              # packs addon/ into dist/zotero-fwci.xpi
node --test test/*.mjs   # identifiers, sorting, refusals and a spent allowance
```

No dependencies and no bundler: what is in `addon/` is what runs.

Found a paper with a wrong or missing figure? [Open an issue](https://github.com/founden-bot/zotero-fwci/issues) with its DOI, or write to hello@frontierresearch.co.

MIT licence. Made by [Frontier](https://frontierresearch.co). Not affiliated with Zotero or OpenAlex.

## 中文

**在做系统综述？** [用五条真实文献记录练习核对撤稿、更正和重新发表的版本](docs/review-screen)。英文练习附有可导入 Zotero 的 RIS 文件、参考答案和筛选记录表。

在 Zotero 文献列表中直接显示每篇论文的 **FWCI（领域加权引用影响力）**、**引用百分位** 和 **被引次数**，点击表头即可排序。免费开源，支持 Zotero 9、10、11，界面为中文。

![按 FWCI 排序的 Zotero 文献库](docs/library-zh.png)

- **FWCI**：论文被引次数与同领域、同类型、同年份论文预期被引的比值。1.00 为预期水平，2.00 为两倍。
- **引用百分位**：在上述同类论文中的位置，并标出前 1% 与前 10%。
- **引用影响力面板**：选中论文后，查看施引论文中有多少篇与本文没有共同作者（他引），以及撤稿提示和预印本的正式发表版本。
- **保存影响力表格（CSV）**：右键所选论文即可导出，用于评审、简历或基金申请。

**安装**：下载 `zotero-fwci.xpi`（Firefox 请右键“链接另存为”），在 Zotero 中打开 **工具 > 插件**，把文件拖入窗口。FWCI 列会立即出现；另外两列请右键表头勾选。使用 Zotero 10 时请更新到 10.0.7 或更高版本：10.0.0 至 10.0.6 存在 Zotero 自身的问题，任何添加列的插件都可能使同步一直等待。

**数据与隐私**：数据来自非营利科研索引 OpenAlex，由您的 Zotero 直接读取，发送的只有论文的 DOI、arXiv 编号或 PubMed ID。标题、笔记和文件不会离开您的电脑，插件也不会改动任何条目。Zotero 只向 frontierresearch.co 查询插件是否有新版本。

说明页：[frontierresearch.co/tools/zotero-fwci/zh](https://frontierresearch.co/tools/zotero-fwci/zh)
