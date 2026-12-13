# PRATICHAR search log — India / UK / Canada / Australia

Date: 2026-12-13. Worker scope: public espionage prosecutions, charges,
convictions, acquittals, expulsions/persona non grata, official exposures.
Public lawful sources only; no paywall/login/CAPTCHA bypass. Allegations
labelled by procedural status; denials/acquittals first-class; names only as
in public court/official records; no private personal data copied (court-text
addresses deliberately omitted). Unknown fields = `NOT ESTABLISHED`.

Output: `cases-india-uk-ca-au.json` — **108 cases** (India 36, UK 38,
Canada 19, Australia 15). Outcomes: convicted 50, charged 28, expelled 13,
other (defected/exposed, not convicted in jurisdiction) 8, acquitted 7,
dropped/stayed 2. Service status: proved 55, alleged 46, denied 7.
Source hashes: 134/150 fetched URLs hashed (sha256 of fetched bytes);
16 failed fetches recorded as `""` (see gaps).

One entry per named accused where the record names them (e.g. Bulgarian ring
×6, Gouzenko ×7+1 acquittal, Dolphin Nose / Visakhapatnam split); group
entries only for unnamed mass expulsions (Operation FOOT 105, Skripal 23,
Canada Russians 4, Australia Russians 2, ASIO "hive", Canada six Indian
diplomats 2024). Allied/own-service method cases labelled as such:
Rabinder Singh (CIA), Matthew Robar (reported Ukraine), Daniel Houghton,
Bernard Collaery/Witness K, David McBride; Cameron Ortis defence allied claim
noted, no adversary service proved.

## Queries run (browser.search, 2026-12-13, in order)

1. India espionage spy convicted ISI NIA court case
2. UK espionage convicted Official Secrets Act Russian spy court CPS
3. Canada espionage spy convicted CSIS foreign interference court
4. Australia espionage spy convicted ASIO foreign interference court
5. India spy arrested ISI honeytrap defence secrets convicted list
6. list British spies convicted espionage Cambridge Five Portland spy ring
7. Canada spy cases Jeffrey Delisle convicted espionage Russia
8. Australia spy cases Petrov affair convicted espionage history
9. India expelled Pakistani diplomat persona non grata spy 2025 2024
10. UK expelled Russian diplomats persona non grata espionage 2024 2018 Skripal
11. Madhuri Gupta convicted espionage ISI Delhi court sentence
12. Jyoti Malhotra arrested espionage Pakistan India 2025 chargesheet
13. Pradeep Kurulkar DRDO arrested espionage Pakistan ATS chargesheet
14. Arun Marwaha IAF Group Captain arrested espionage Pakistan Delhi Police
15. Nishant Agarwal BrahMos acquitted Bombay High Court espionage
16. UK National Security Act convicted Dylan Earl Jake Reeves Wagner arson Russian
17. UK charged espionage China Christopher Cash Christopher Berry acquitted dropped
18. UK Hong Kong espionage charged Chung Biu Yuen Peter Wai Matthew Trickett
19. Canada Cameron Ortis convicted RCMP intelligence sentenced
20. Australia Di Sanh Duong convicted foreign interference China sentenced
21. India Operation Dolphin Nose navy espionage convicted NIA names
22. India arrested spy Pakistan 2025 Haryana Punjab espionage names charged
23. UK Iranian espionage charged National Security Act 2025 surveillance
24. Canada expelled Indian diplomats 2024 Nijjar foreign interference
25. Australia Kira Korolev Igor Korolev charged espionage Russia court
26. Klaus Fuchs convicted espionage UK sentenced 14 years Official Secrets
27. George Blake convicted espionage UK sentenced 42 years
28. Canada Gouzenko affair convicted spies Fred Rose Sam Carr
29. Australia expelled Russian diplomats 2023 2018 espionage ASIO
30. India Rabinder Singh RAW defection espionage CIA alleged
31. India journalist Rajeev Sharma arrested espionage China Delhi Police
32. Satendra Siwal MEA arrested espionage ISI UP ATS
33. India Saurav Sharma ex Army signalman sentenced espionage Pakistan NIA
34. Canada William Majcher acquitted China foreign interference RCMP
35. Australia charged foreign interference Sunny Duong John Zhisen Zhang
    (results mostly Shen/Duong; Zhang not encoded — not verified enough)
36. "Security of Information Act" Canada charged acquitted Wanping Zheng Dennis Lu
37. Australia foreign interference charged eight people list AFP convicted
38. UK Michael Bettaney convicted espionage KGB sentenced
39. UK Operation Foot expelled 105 Soviet diplomats 1971 espionage
40. India expelled Chinese journalists visa 2023 espionage foreign interference
    (not encoded — visa dispute, no espionage charge established)
41. Alexander Csergo convicted reckless foreign interference sentenced Australia
42. Australia expelled Iranian ambassador Ahmad Sadeghi IRGC 2025
43. Qing Quentin Huang Canada charges stayed espionage China
44. Wanping Zheng Canadian Space Agency acquitted China charges
45. UK expelled Russian defence attache Maxim Elovik 2024
46. Bulgarian spy ring London Wikipedia Orlin Roussev (source repair; CPS
    sentencing release used, individual sentences verified there)
47. Dylan Earl Jake Reeves sentenced Wagner arson BBC CPS (source repair;
    Counter Terrorism Policing release used)
48. Christopher Cash Christopher Berry case dropped CPS September 2025
    (source repair)
49. Chi Leung Wai Chung Biu Yuen sentenced Hong Kong espionage (source repair)
50. Satendra Siwal arrested ISI MEA Moscow ATS (source repair; correct
    Devdiscourse/PTI URL substituted for a wrong one)

Plus a curl/urllib probe: Hansard Official Secrets convicted-persons page
returned HTTP 403 (not used); Wikipedia Gouzenko Affair and Portland spy ring
pages fetched successfully.

## Sources fetched / hashed

Every `source_urls` entry was fetched with urllib (User-Agent
`Mozilla/5.0 PRATICHAR research`, 15–20s timeout, cached per URL) and
sha256-hashed into `source_hashes`; failures left as `""`, never invented.
Strong official sources used include: CPS (Howard Phillips; Bulgarian ring
sentencing), Counter Terrorism Policing (Phillips; Earl/Reeves), Met Police
(Siavash Rastinifard charge), UK Parliament questions (Cash/Berry — fetch
403, hash `""`, corroborated by press reporting of the Old Bailey hearing),
MI5 history page (Operation FOOT — fetch failed, hash `""`, Wikipedia mirror
hashed), AFP (Yixin Shen), CDPP/UTS summary (Di Sanh Duong; CDPP page timed
out, hash `""`), DFAT/Foreign Minister (Australia 2018 expulsions — timed
out, hashes `""`), RCMP (Wanping Zheng charge), Parliament of Australia
Library FlagPost (Ivanov/Aaref expulsions — 403, hashes `""`), Indian Kanoon
(Rajeev Sharma — 403, hash `""`, LiveLaw report hashed instead).
Historical UK/Canada/Australia cases rely substantially on Wikipedia pages
(fetched and hashed) cross-checked against search-result reporting; treat
those entries as secondary-source until court-record verification.

Failed fetches (16/150): Latestly (Marwaha, 502), Indian Kanoon ×1 unique URL
(403, used in 3 entries), MI5 (connection closed), Parliament publications
(Cash/Berry original, replaced), HS Today (403, replaced), ThreatCluster
(closed), RecordingLaw (429), Wikipedia `Expulsion_of_Russian_diplomats`
(404 — Canada 2018 entry, hash `""`), APH Library (403, 2 entries), Foreign
Minister + DFAT (timeouts), BusinessMirror hive story (403), CDPP (timeout),
Parliament questions (403). URLs retained for provenance where no better
public source was found in scope; hash `""` marks unverified fetch.

## Cases found, by jurisdiction

### India (36)
Convicted: Madhuri Gupta (2018, 3y; acquitted of graver OSA part);
Mohammad Rashid (6y), Rajakbhai Kumbhar (6y); Operation Dolphin Nose —
Ashok Kumar, Vikas Kumar (5y11m each); Visakhapatnam Navy — Lakdawala (5.5y),
Imran Yakub Gitel (6y), Kalavalapalli Konda Babu (5y10m), Aviansh Somal
(5y10m); Altafhusen Ghanchibhai alias Shakil (pleaded guilty, SIM/OTP);
Saurabh Sharma (5y; spelling Saurav/Saurabh varies in sources), Anas Yakub
Giteli (3–5y; Gitel/Giteli spelling varies). Acquitted of espionage: Nishant
Agarwal (Bombay HC 2025-12-01; only OSA 5(1)(d) 3y upheld). Charged/alleged:
Jyoti Malhotra, Pradeep Kurulkar (denied), Arun Marwaha (final outcome NOT
ESTABLISHED), Manorath Singh Sabharwal, Satendra Siwal, Rajeev Sharma +
Qing Shi + Sher Singh alias Raj Bohara (China; outcomes NOT ESTABLISHED),
Rabinder Singh (CIA, allied, defected), and 12 named 2025 Punjab/Haryana
arrests (Guzala, Yameen Mohamad, Falaksher Masih, Suraj Masih, Nauman Ilahi,
Devender Singh Dhillon, Armaan, Moti Ram Jat, Sukhpreet Singh, Karanbir
Singh, Shahzad, Mohammad Tarif — arrest/allegation only, no convictions
established). Expelled: Ehsan-ur-Rahim alias Danish (2025-05-13), unnamed
Pakistani official (2025-05-21).

### UK (38)
Historical convictions: Klaus Fuchs (14y), Alan Nunn May (10y), George Blake
(42y), Portland ring — Harry Houghton (15y), Ethel Gee (15y), Konon
Molody/Lonsdale (25y), Morris Cohen (20y), Lona Cohen (20y); John Vassall
(18y), Michael Bettaney (23y), Geoffrey Prime (38y total), David Bingham
(21y). Exposed/defected, not UK-convicted: Kim Philby, Guy Burgess, Donald
Maclean, Anthony Blunt (immunity), John Cairncross, Melita Norwood (not
prosecuted). Expulsions: Operation FOOT 105 (1971-09-24), 23 Russians
post-Skripal (2018-03-14), Maxim Elovik (2024-05-08). Modern convictions:
Bulgarian ring ×6 (Roussev 10y8m, Dzhambazov 10y2m — CPS spells "Bizer",
Ivanova 9y8m, Gaberova 6y8m, Ivanchev 8y, Stoyanov 5y3w; verified against
CPS sentencing release), David Smith (13y2m), Howard Phillips (7y, NSA 2023,
undercover officers, no real handler), Dylan Earl (17y + 6 licence), Jake
Reeves (12y + 1), Chi Leung Wai (10y total), Chung Biu Yuen (8y).
Acquitted/dropped: Christopher Cash + Christopher Berry (CPS discontinued
2025-09-15, denied; "enemy" designation issue). Charged: Matthew Trickett
(died 2024-05-19 before trial), Siavash Rastinifard (Iran, Dec 2026, denied,
active). Allied method: Daniel Houghton (theft, no proved foreign service).

### Canada (19)
Gouzenko convictions: Fred Rose (6y), Sam Carr (6y), Raymond Boyer (2y),
Gordon Lunan (5y), Edward Mazerall, Kathleen Willsher, Emma Woikin (last
three sentences NOT ESTABLISHED); Agatha Chapman acquitted. Jeffrey Delisle
(GRU, 20y, CAD 111,817). Cameron Ortis (14y; no proved adversary service;
appealing). Acquittals: Yuesheng Wang (first economic-espionage charge;
outcome dated 2026-12-07 in court reporting used — some summaries say Dec
2025, flagged in entry notes), William Majcher (2026-05-13; Crown appealed
per reporting), Wanping Zheng (2024-04-12). Charged: Dennis Lu (breach of
trust/computer, not a foreign-interference offence; RCMP disclosure failures
Dec 2026). Matthew Robar (pleaded guilty lesser charges Dec 2026; espionage
counts dropped; "Country X" reported Ukraine — allied, labelled). Qing
Quentin Huang (charges stayed 2021-12-15 for delay). Expulsions: Pavan Kumar
Rai (2023-09-18), six Indian diplomats incl. Sanjay Kumar Verma
(2024-10-14; India denied), four Russian diplomats 2018 (group, names NOT
ESTABLISHED). Excluded after review: Sebastien Vachon-Desjardins
(ransomware insider, not proved espionage — padding risk, removed).

### Australia (15)
Petrov affair: Vladimir Petrov + Evdokia Petrova (defected/exposure; Royal
Commission recommended no prosecutions — no peacetime espionage law then).
Expulsions: Valeriy Ivanov (1983), Helal Ibrahim Aaref (2003, Iraqi
intelligence alleged), two Russians (2018), ASIO "hive" ring disrupted 2023
(ASIO did not name Russia publicly; attribution via media, noted), Ahmad
Sadeghi + Iranian officials (2025-08-26; IRGC alleged, ASIO said diplomats
not personally involved, Iran rejected). Convicted: Di Sanh Duong (2y9m,
first under 2018 foreign-interference laws), Alexander Csergo (3y6m,
reckless foreign interference). Charged: Kira + Igor Korolev (conspiracy
upgrade Jun 2026), Yixin Shen (MSS alleged, charged 2026-12-08; AFP release
unnamed, court reporting named him; no plea), unnamed 27-year-old
Russian-Australian (2026). Allied/own-service: Bernard Collaery/Witness K
(charges dropped), David McBride (leak conviction, no foreign service).

## Gaps / honest nulls

- **North Korea:** no cases found in these four jurisdictions in any search.
  Recorded as a gap; not padded.
- **MOIS specifically:** Iran-linked cases found are IRGC (Sadeghi expulsion)
  or unnamed Iranian intelligence (Rastinifard). No MOIS-named case.
- **Canada pre-1945** sparse in sources reached; Gouzenko is the deep anchor.
  Several Gouzenko sentences NOT ESTABLISHED.
- **Australia pre-2018 prosecutions** are few: Petrov-era conduct produced a
  Royal Commission and no prosecutions; AFP reporting (Dec 2026) puts
  foreign-interference charges since 2018 at eight people / two convicted,
  so the charged pool is genuinely small. John Zhisen Zhang / Sunny Duong
  not encoded (insufficient verification in results).
- **India final outcomes** for charged cases (Marwaha, Kurulkar, Siwal,
  Rajeev Sharma network, 2025 arrests) are mostly NOT ESTABLISHED in public
  sources fetched; charged ≠ proved throughout.
- **Unnamed expellees** (India 2025 second official; UK Skripal 23; Canada
  Russians 2018; Australia Russians 2018/hive) kept as group entries with
  names NOT ESTABLISHED.
- **Spelling variants** in sources preserved/noted: Saurav/Saurabh Sharma,
  Gitel/Giteli, Biser/Bizer Dzhambazov.
- **Wang acquittal year** discrepancy (2025 vs 2026) flagged in entry; the
  Dec 2026 court-reporting date was used.
- Historical entries lean on Wikipedia (hashed) where court records are not
  freely online; flagged above for later primary-source upgrade.
- Possible additions not encoded (need fresh verification first): further
  Gouzenko convicted, UK 1985 Soviet expulsions post-Gordievsky, named
  Canada 2018 expellees, Australia Zhang/Duong dropped charges.
