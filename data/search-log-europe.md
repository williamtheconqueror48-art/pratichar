# PRATICHAR — Europe & Expulsions search log
Date: 2026-12-13 (commission). Worker scope: Germany, France, Netherlands, other EU/Europe, expulsion waves globally.
Output: cases-europe-expulsions.json — 133 entries, unique IDs verified, JSON validated with python -m json.tool.

## Tallies
- Total: 133
- claim_status: expelled 81, convicted 35, charged 10, alleged 5, acquitted 1, denied 1
- Note: expelled entries are mostly aggregate wave entries (one entry per expelling country/wave, count in title/notes), not one per diplomat. Named individuals distinguished in notes where public record named them (e.g. OPCW 4, Italy 2026 attaches, Estonia charge d'affaires in table).
- Jurisdictions top: Germany 16, Estonia 9, France 9, Lithuania 7, Netherlands 7, Italy 6, Poland 6, Belgium 5, Norway 5, Sweden 5, Austria 4, Bulgaria 4, Denmark 4, Latvia 4.

## Method / sources
Public lawful only; web search + fetched page text. No paywall/login/CAPTCHA bypass.
Preference: prosecutors/courts/government/security-service releases as reported; where only secondary reporting was accessible in search results (Reuters/AP/AFP/DW via syndication, intelNews, Baltic Times, Warsaw Institute, RFE/RL via GlobalSecurity), that URL is cited and claim_status kept at charged/alleged unless a court verdict was reported.
Aggregate expulsion tables: Wikipedia "Diplomatic expulsions during the Russo-Ukrainian War" (fetched full table Feb-May 2022 + post-June 2022) and Salisbury lists (Verdict/RFE-RL) — used as index/aggregate count source; individual official releases per country were not all fetched, flagged as gap. Counts cross-checked against Warsaw Institute / Guardian-count summaries in search results (206 in first April 2022 week, >400 by late April, ~600 within a year; Salisbury >150 by 28 countries + NATO).
source_hashes: SHA-256 of the source URL string (deduplication fingerprint), NOT content hash — content fetching of every URL was not done; do not treat as archival fixity.

## Queries run (browser.search)
Germany espionage conviction Russian spy BND; France espionage conviction Russian Chinese; Netherlands expelled Russian diplomats GRU AIVD; Europe expelled Russian diplomats 2022 count by country; Poland espionage arrest Russian spy convicted; Germany Carsten L BND; Germany Jian G AfD Krah China; Estonia Metsavas Herman Simm; Sweden Peyman Kia; Austria Egisto Ott; Salisbury Skripal expelled 2018 list; Czech Vrbětice 2021; Norway Frode Berg; Latvia Lithuania espionage conviction; Germany Iran MOIS; France DGSI six officers 2022; Netherlands Chinese MSS ASML; Belgium espionage convicted; Spain Italy espionage Russian; Germany Krasikov Tiergarten; Poland Pablo Gonzalez; Denmark Iran ASMLA; Netherlands Iran expelled 2018; Germany Chinese spies Thomas R 2024; Belgium Assadi; Italy Walter Biot; Bulgaria 70 expelled 2022; Estonia convicted list 20; France Farewell 47 1983; Netherlands GRU OPCW; Poland spy ring 2023; ISI Pakistan spy expelled Europe Germany France; Germany expelled Russian 2020/2021; France Chinese spy MSS Paris.
Plus browser.open of Wikipedia expulsions page (full table lines).

## Coverage notes by adversary
- Russia (FSB/SVR/GRU/KGB): dominant; individual convictions Germany/Poland/Estonia/Latvia/Lithuania/Sweden/Italy/Austria + all waves.
- China (MSS/Chinese intelligence): Jian G/Yaqi X, Thomas R trio, DGSE-China, Boursicot/Shi, Xu Yanjun (Belgium arrest), Bordeaux professor, Gironde satellite, Belgium NATO intern (alleged), Creyelman (no charge).
- Iran (MOIS/IRGC-Quds): Assadi, Hamburg Quds 2026, Denmark Loloei, Netherlands 2018 expulsion, Germany 2017 Pakistani agent (secondary only).
- ISI: NO verifiable European prosecution/expulsion established in searches. Only alleged ISI spying on German police in Afghanistan (2010, Pakistan denied: "ridiculous") coded as denied/alleged, and India-Pakistan PNG (out of scope, not coded). Gap is real, not padded.
- CIA/US, Saudi: Markus R. (CIA+Russia), ASMLA-Saudi Denmark (secondary).
- Acquittals/no-charge first-class: Malinov acquitted first instance (appeal), Creyelman no-charge, plus denials noted per case (Russia Salisbury/Vrbětice/Tiergarten, Iran Assadi/Netherlands, defendants Kia/Dieter S./Gonzalez/Biot lawyer etc).

## Gaps / limits
- Spain: only 2022 (25) + Salisbury (2) aggregate entries; no individual Spanish prosecution fetched — targeted Spain search returned Italy material. Needs Spanish-language CNI/audiencia search.
- Czechia individual convictions, Slovakia/Romania/Croatia/Greece/Portugal individual cases: only wave aggregates fetched.
- France pre-2020 DGSE/DGSI cases beyond Boursicot/DGSE-China thin; French-language sources not searched.
- Germany Carsten L. verdict, Hanning outcome, several 2026 cases: charged/alleged only in fetched sources; verify before upgrading.
- Estonia ICDS table lists 20 convictions since 2009; only 7 named Estonian cases coded individually — remaining names in ICDS PDF table not extracted.
- Cold War depth: Farewell 1983, Treholt, Wennerström/Bergling comparators only; Operation Foot (UK 1971, 105) mentioned in sources but not coded (UK out of primary scope, could add as global wave).
- Aggregate wave counts vary by source/date (e.g. Slovakia 35 table vs 38 March reports; France 35+6). Notes preserve variance; do not sum waves naively (overlaps: France DGSI 6 is the +6; Bulgaria 70 is post-June separate from Feb-May 14).
- Names: only as in public records; German/Polish privacy initials preserved. No private personal data.
- Several 2025-2026 entries rest on syndicated/secondary reporting of official statements; primary court/prosecutor URLs should replace them in a verification pass.

## Deduplication
Unique IDs 133/133. France 35+6 aggregate + separate DGSI-6 entry intentionally both kept with cross-note (aggregate vs operational case). Italy Biot conviction + 2021 expulsion separate. Krasikov conviction + 2019/2021 expulsions separate.
