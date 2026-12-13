# PRATICHAR — USA case fetch: search log

Date of fetch: 13 December 2026. Worker scope: USA federal espionage / foreign-agent (18 U.S.C. § 951, FARA) / economic-espionage / export-control-espionage cases, Cold War to present, public lawful sources only. Output: `cases-usa.json` (160 records, JSON array, validated with `python3 -m json.tool`).

## Method and labelling

- Allegations are labelled by `outcome` (convicted / acquitted / charged / expelled / dropped / other) and `claim_status`; `service_status` is alleged / proved / denied. Acquittals, dismissals and denials are first-class records (8 exonerated/dropped China-researcher cases incl. Wen Ho Lee, Sherry Chen, Anming Hu, Gang Chen, Baimadajie Angwang, Xiaoxing Xi; partial acquittals noted for Ji Chaoqun, Xiaoqing Zheng, Dongfan Chung, Jinchao Wei).
- Unknown fields are `"NOT ESTABLISHED"`, never inferred silently. Dates are year-only where an exact date was not verified in a fetched source.
- Allied-service cases are labelled allied in title/notes (Pollard, Kadish, Nozette, Doxer, Franklin/AIPAC — Israel).
- Names only as in public records; no private personal data; no operational detail beyond public records.
- Deduplication by `id` slug and accused/title; related accused (Ames/Rosario Ames, Walker ring members, Xu/Ji, Fishenko co-defendants, the 10 Illegals) kept as distinct records with cross-notes. One duplicate heading (Chenguang Gong) collapsed.

## Sources searched / fetched

Official sources used as case sources in the JSON:

1. DOJ press releases (OPA + USAO district pages), justice.gov — individual releases fetched by curl where the egress allowed, otherwise verified via web-search snippets showing DOJ title/text and exact URL (see Access limits).
2. DOJ, "Information About the Department of Justice's China Initiative and a Compilation of China-Related Criminal Cases Since Jan. 2018" (updated 29 July 2020), PDF fetched: https://www.justice.gov/d9/pages/attachments/2021/01/20/information_about_the_department_of_justices_china_initiative_and_a_compilation_of_china_related_criminal_cases_since_jan._2018.pdf — 247,386 bytes, sha256 416e627055045434461a5dba41502dd4a79dbdbd726d9fb089a56388865f2b51. Backbone for 2018–2020 China cases (Yeo, Ye, Li/Dong, Hao Zhang, Peng, Jerry Lee, Xiang, Tao Li, Ron Hansen, Claiborne, Yi-Chi Shih, Mallory, Xu, Ji, Jinhua, Huawei, APT10, Equifax PLA, Anthem).
3. DOJ National Security Division, "Summary of Major U.S. Export Enforcement, Economic Espionage, Trade Secret and Embargo-Related Criminal Cases" Jan 2014–17 Feb 2017, PDF fetched: https://www.justice.gov/nsd/media/880951/dl?inline — 1,057,812 bytes, sha256 10bc503bf06cca55bf645e695964d0670c5afacfac542affe25ec492ac7091ef. Source for NSD export cases (Yu Long, Mo Hailong, Kuyumcu, Aydin/Kamyari F-14, Ashraf, Bilal Ahmed, Rana/PAEC, etc.). Only adversary/military-nexus cases selected; ordinary smuggling/FCPA/grant-fraud items in the summaries were excluded to avoid padding.
4. DOJ NSD Summary Jan 2016–Nov 2019, PDF fetched via https://www.justice.gov/nsd/resources : https://www.justice.gov/media/1046511/dl?inline= — 1,563,928 bytes, sha256 e15f2e0b9b49d9f0cde8d1d167d6112dd7885844d49b3b04a1cc462c2a978a94. Source for Griffith and later export cases.
5. FBI official pages (text fetched via browser): Major Cases https://www.fbi.gov/investigate/counterintelligence/major-cases (23 items); Year of the Spy 1985; Aldrich Ames; Robert Hanssen; Ana Montes; FBI intelligence timeline. Backbone for Cold War cases (Rosenbergs, Abel, Hiss, Duquesne, Walker, Pollard, Chin, Pelton, Ames, Hanssen, Montes, Regan, Nicholson, Pitts, Boone, Trofimoff, Lonetree, Hall).
6. DOJ USAO-DC National Security Section page, fetched by curl (131,688 bytes): https://www.justice.gov/usao-dc/national-security-section — leads for linguist/contractor/Witt-type cases.
7. White House archives: 2018 expulsion of 60 Russian intelligence officers (trumpwhitehouse.archives.gov background press call, fetched, hashed); 2016 expulsion of 35 Russian officials (obamawhitehouse.archives.gov fact sheet, 29 Dec 2016).
8. FARA fact sheet / DOJ FARA materials (Chaudhry/Pakistan; Fai).
9. Federal court opinion: United States v. Truong Dinh Hung / Ronald Humphrey, 629 F.2d 908 (4th Cir. 1980), via Justia text.
10. CRS report on Israel espionage-related cases via justice.gov file host (Franklin/AIPAC summary).

Finding aids only (never cited as case sources in JSON): Wikipedia list pages (Chinese spy cases in the US, American spies, Illegals Program, Year of the Spy, FARA) fetched by curl; 171 justice.gov citation URLs extracted from references and then verified against official pages/search snippets before use.

## Search queries run (web search, mostly site:justice.gov)

Xu Yanjun / Chinese intelligence officer sentenced; espionage sentenced foreign agent 2024 2025; FBI espionage cases Ames Hanssen Chin Pollard; DOJ China Initiative cases; Russian intelligence SVR; Iran IRGC; Pakistan ISI Fai; North Korea export/sanctions; economic espionage convicted China; acting as agent foreign government; espionage Navy/Army/Air Force China/Russia; Cuba Ana Montes/Wasp; Russian illegals Chapman; State Department expulsions Russians; acquitted/dismissed China researcher; Monica Witt Iran; agent of Iran/export; Russian FSB/GRU export; China MSS dead drop Peng/Yeo/Ji; agent of Russian Butina/Buryakov/Fishenko; Israel Pollard/Nozette/Kadish; Cuba Myers/Rocha/Montes/Cuban Five; Pakistan FARA Chaudhry/Fai; NSD Summary of Major Export Enforcement; attempted espionage Russia/China/Iran; Nicholson/Pitts/Boone/Trofimoff/Debbins; dropped China researcher Hu/Gang Chen/Angwang; Wen Ho Lee/Sherry Chen/Xiaoxing Xi; Linda Sun/John Chen; White House expulsion 60 Russians 2018; foreign agent sentenced Turkey/Saudi Arabia/UAE FARA (found Abouammo); FBI espionage Vietnam/South Africa (found Truong, Squillacote); acting as an agent sentenced 951 (found Anyamba/South Africa, Lai/Chen, Pauken); White House archives 35 Russian diplomats 2016; USUN expulsion 12 Russian diplomats 2022.

## Cases found — tallies (160 records)

By outcome: convicted 112, charged 25, expelled 12, dropped 5, acquitted 1, other 5 (mixed/corporate/plea-to-lesser, e.g. Jinhua, Wen Ho Lee plea is in dropped/other set as recorded).

By adversary service (grouped as recorded): China 78 (+1 China/Iraq/Libya), Russia 25, USSR 10, USSR/Russia 5, East Germany/USSR 1, Iran 12, North Korea 6, Israel (allied) 5, Cuba 5, Pakistan 5, Nazi Germany 2 (+1 Nazi Germany/Japan), Ghana 1, Saudi Arabia 1, South Africa 1, Vietnam 1.

By decade (outcome_date year, else arrest year): 1940s 4, 1950s 4, 1970s 1, 1980s 8, 1990s 6, 2000s 17, 2010s 58, 2020s 62. The 2010s–2020s weight reflects DOJ press-release availability, not necessarily incidence; Cold War coverage is limited to FBI major-case summaries.

Major cases included with fetched/verified sources: Hanssen (task brief's "Hansen" corrected — Robert Hanssen, FBI; Ron Rockwell Hansen, DIA/China, is a separate record), Ames + Rosario Ames, Larry Wu-tai Chin, Dongfan Chung, Ji Chaoqun, Xu Yanjun, Pollard (allied), Montes, Walker ring, Rosenbergs, Abel, Hiss (perjury conviction; espionage alleged/denied), Chapman + 9 Illegals individually, Butina, Buryakov, Fishenko, Fai, Witt (charged), Rocha, Linda Sun (charged), Jinchao Wei, Korbein Schultz.

## Source hashes

Every unique source URL (109) was fetched by curl with a browser user-agent; sha256 recorded only where real content returned (HTTP 200, >5 KB, not an Akamai/Cloudflare interstitial or not-found page). Result: 83 of 201 URL slots hashed; the rest are `""`. The three DOJ compilation PDFs, current OPA releases (e.g. Lai/Chen, Wei, Schultz, Merchant, Wen, Micev, Pauken-adjacent), White House archives and old archive HTML releases hashed successfully. FBI pages and most DOJ archive/USAO releases returned bot interstitials to curl (see below), so their hashes are blank even though page text was verified via browser fetch/search snippets.

## Access limits and gaps

- DOJ search and listing pages are Akamai-blocked from this egress (Access Denied / ~2.3 KB interstitial): justice.gov/search, /news/press-releases, /opa/pr, /usao-dc/pr. Individual current press releases often fetch fine; older archive releases usually return a ~2.5 KB interstitial to curl even with the correct slug. Verification for those rests on search snippets showing the DOJ title/text at the exact URL; hashes left blank.
- FBI via curl returns Cloudflare challenge (403); FBI page text was fetched through the browser text fetcher instead, so no raw bytes to hash.
- DOJ sitemap index fetched (172 pages listed); sitemap pagination returned 403 and was not retried.
- CourtListener API requires authentication (401); Justia returns a Cloudflare challenge for most pages (Truong opinion text obtained via search snippet). PACER not used (paywall/login). No CAPTCHA/login/paywall bypass attempted anywhere.
- Cold War records: sentences/dates for some FBI-major-case entries (Boone, Trofimoff, Lonetree, Hall, Nicholson/Pitts) rest on FBI summaries and public-record summaries rather than a fetched DOJ release; fields that could not be verified are NOT ESTABLISHED and the limit is noted per record.
- Group expulsions: official statements do not name the expelled officers (2016: 35; 2018: 60), so those are single group records. The Feb 2022 expulsion of 12 Russian UN diplomats was found only via USUN spokesperson statements quoted in news reports, with no official URL fetched, so it was dropped rather than sourced to news.
- Charged cases (25) reflect the fetched release; later outcomes after that release (pleas, dismissals, trials) may exist and are flagged in notes where known. Several 2025–2026-dated DOJ releases were in the public record as fetched on 13 Dec 2026 and are included as such (e.g. Lai/Chen sentenced, Duan/Zhao, Merchant sentenced 17 Nov 2026, Di Jin indicted).
- Boundary inclusions, flagged in notes: Charles Lieber (research-integrity/tax, espionage not charged), Zaosong Zheng, Li Chen/Yu Zhou, Duan/Zhao/Tian, Huawei/T-Mobile and Jinhua (corporate; state direction alleged/not established in source), DPRK IT-worker facilitators (attribution qualified in DOJ releases), Arbabsiar/Merchant/Bazghandi (IRGC covert-action plots, included for handling method).
- Known thin spots for a follow-up pass: pre-1980 cases beyond FBI major cases (e.g. Coplon, Fuchs, Soblen, Squillacote/Stand/Clark — US brief located but not used as official source), Rafiekian/Turkey (conviction later vacated — needs careful outcome research before inclusion), state-level and military court-martial espionage cases, and full PACER docket verification for charged cases.
