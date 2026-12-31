# Before you include a study

**A ten-minute systematic review exercise for research librarians and review teams.** Five publications from PREDIMED are on the shortlist. How many different studies do they represent? Which version should the team assess, and what needs another look before data extraction?

**[Download the workshop (ZIP)](https://raw.githubusercontent.com/founden-bot/zotero-fwci/main/docs/review-screen/review-workshop.zip)** to get the exercise, teaching key, Zotero file and both spreadsheets together. Unzip it before importing the RIS file.

[Preview the handout](before-inclusion.pdf) · [View the Zotero file](practice.ris) · [View the blank decision log](decision-log.csv)

## First pass

1. **Keep a copy of the export.** In Zotero, use File → Import → A file to bring `practice.ris` into a separate collection. Alternatively, work directly from the five identifiers below. Give each report a row in the log.
2. **Check the 2013 report.** [Open its live notice record](https://frontierresearch.co/check/retracted?q=10.1056%2FNEJMoa1200303&utm_source=github&utm_medium=tutorial&utm_campaign=review-screen&via=review-tutorial). Match the journal and year. Find the retraction notice, check its DOI at the journal, and find the replacement in PubMed. Record the original and replacement separately under the same study ID.
3. **Check the 2017 report.** [Open the heart failure report](https://frontierresearch.co/check/retracted?q=10.1002%2Fejhf.750&utm_source=github&utm_medium=tutorial&utm_campaign=review-screen&via=review-tutorial). Compare the identifier of its correction with the fourth item below. Would you count that item as another study? Read the notice and identify the methods or estimates to recheck.
4. **Try the fifth citation in PubMed.** Compare its “Erratum in” link with Crossref's “updated-by” list. Which source catches the change? Find the affected table at the journal.

| ID | DOI | PubMed ID |
| --- | --- | --- |
| A | 10.1056/NEJMoa1200303 | 23432189 |
| B | 10.1056/NEJMoa1800389 | 29897866 |
| C | 10.1002/ejhf.750 | 28133855 |
| D | 10.1002/ejhf.1346 | 30883998 |
| E | 10.1001/jama.2013.280618 | 24449321 |

<details>
<summary>Compare your decisions with the teaching key</summary>

**One parent trial.** A was retracted. Its notice is `10.1056/NEJMc1806491`. B is the [corrected republication](https://frontierresearch.co/check/retracted?q=10.1056%2FNEJMoa1800389&utm_source=github&utm_medium=tutorial&utm_campaign=review-screen&via=review-tutorial). Reassess B against the review protocol. Keep A in the audit trail without taking a second estimate for the same outcome, population and time point.

C has a correction. D is the erratum for C, even though its title repeats C's title. Attach it to C, check how the authors handled allocation and review the revised analysis. E is a separate outcome report from the same trial. On 30 December 2026 its PubMed record linked to `10.1001/jama.2018.16553` (PMID 30398615), while Crossref did not list that correction. Compare the revised table and methods against the extraction form. Records may change.

[View the worked example](teaching-key.csv). The reviewer, final extraction and recheck fields are intentionally open for the team.

</details>

## An extra case for the next search update

Outside the five trial records, [check this water scarcity paper](https://frontierresearch.co/check/retracted?q=10.1016%2Fj.scitotenv.2024.176944&utm_source=github&utm_medium=tutorial&utm_campaign=review-screen&via=review-tutorial). Is there a separate notice to import? Compare [PubMed 39414047](https://pubmed.ncbi.nlm.nih.gov/39414047/) with the [Crossref record](https://api.crossref.org/works/10.1016/j.scitotenv.2024.176944).

<details>
<summary>What to enter in the log</summary>

Record **withdrawn**, using the publisher’s wording. The update in Crossref uses the category “retraction” and points back to the same DOI. Keep one row for that version, record the withdrawal, and hold it out of extraction. Check for a replacement separately. The label alone tells you nothing about misconduct.

</details>

## Use it at each update

- In Zotero, select the candidate reports, right-click and choose **Export Items… → RIS**. Leave notes and attachments out. In PubMed, use **Send to → Citation Manager** for an NBIB file. Keep the unmodified export with the search date.
- Check every report by DOI or PubMed ID. The [free checker](https://frontierresearch.co/check/retracted?utm_source=github&utm_medium=tutorial&utm_campaign=review-screen&via=review-tutorial) reads Crossref, OpenAlex and PubMed via Europe PMC. For a single report, paste an identifier. Where **Review list** is available, import up to 100 rows and save the dated CSV. If your export is longer, divide it into sets and keep the original row numbers in your own log. For a manual check, start in PubMed, follow the linked corrections and retractions, and check the journal's current version. Include reports without identifiers in manual review.
- Record the date, sources, notice identifier, exact version, affected field, reviewer, decision, reason and next check. Hold withdrawn or retracted versions, compare corrected data with the original extraction, and refer concerns and conflicting or missing records to the review team. Check each notice at the publisher. A lookup alone cannot determine eligibility.
- Repeat on **previously included reports as well as new candidates** before finalizing the review and when updating the search. Keep a separate dated log for each pass. Compare by report ID and reopen affected decisions. A record without a flag today can acquire one later.

The Zotero plugin is optional. Its OpenAlex retraction indicator is one signal. The separate web check sends the identifiers you choose for lookup. Follow your institution’s policy on sharing search results. The worksheets can be used without Frontier, an installation or an account.

## Method and sources

The exercise uses public bibliographic metadata from the five PubMed records above. The teaching key compares linked citations from PubMed and Crossref with the journal notices. See the [Cochrane Handbook, chapter 4, section 4.4.6](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-04), [NLM's linked citation guide](https://www.nlm.nih.gov/bsd/policy/errata.html), the [retraction and republication](https://www.nejm.org/doi/full/10.1056/NEJMc1806491), the [heart failure erratum](https://academic.oup.com/eurjhf/article/21/3/389/8408168) and the [JAMA correction](https://jamanetwork.com/journals/jama/fullarticle/2713899).

Frontier maintains this exercise and the linked checker. You can adapt the teaching materials under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with credit to Frontier. The cited publications remain their authors’ and publishers’ work.
