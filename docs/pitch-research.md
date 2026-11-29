# Pitch deck market research (sourced, for deck-writing only — not shipped UI copy)

Gathered via web research for the HISAARA pitch deck. Every number is
labeled (a) broad workforce, (b) addressable segment, or (c) contextual/
adjacent, per instruction not to blur these. Flags note where sources
conflict or are weak — use the flagged choice, don't silently average.

## (a) Broad informal workforce
- ~90% of India's workforce is informally employed. PLFS/ILO, 2024.
  https://www.ilo.org/sites/default/files/2024-04/Women_men_informal_economy_statistical_picture.pdf
- PLFS 2023-24: ~550M of 634M employed (87%) informally employed; 87.8% of
  employed women are informal. MoSPI PLFS Annual Report, 2024.
  https://ruralindiaonline.org/library/resource/periodic-labour-force-survey-plfs-annual-report-july-2023-june-2024

## (b) Home-based workers — addressable segment
- **74 million home-based workers in India (44M women, 30M men) = 14% of
  total employment, 29% of women's employment.** WIEGO, current page (no
  underlying-data year stated).
  https://www.wiego.org/home-based-workers-1
  — USE THIS AS THE HEADLINE NUMBER. A conflicting older figure (37.4M,
  NSSO 2011-12 via Raveendran/WIEGO SB10) exists; don't average the two,
  cite the 74M figure precisely with its source.
- ~45% of India's home-based workers are in garment/textile; ~45% of
  garment/textile workers nationally are sub-contracted piece-rate
  homeworkers (the "putting-out" system HISAARA targets). Chen & Sinha,
  WIEGO, 2016. https://www.wiego.org/wp-content/uploads/2019/09/Chen-Sinha-HBW-cities-2016.pdf
- No hard Ahmedabad/Gujarat headcount exists in public sources. SEWA/WIEGO
  published a qualitative Ahmedabad IEMS city study (cite as evidence SEWA
  works this exact population, not as a market-size number):
  https://www.wiego.org/sites/default/files/publications/files/IEMS-Ahmedabad-Home-Based-Workers-City-Report.pdf
- Wage context: ~₹6,000/month over 21–29 working days; Ahmedabad garment
  piece rates ~₹10/piece or ₹80–100/day. Quartz (2017) citing WIEGO;
  SEWA campaign brief (2022, undated underlying survey — treat as
  qualitative, not a precise current figure).
  https://qz.com/india/1112433/half-a-rupee-to-wash-a-shirt-how-over-37-million-indian-home-based-workers-survive
  https://www.sewa.org/wp-content/uploads/2022/10/Home-based-Campaigns.pdf

## (c) Why voice, why now
- Women's smartphone ownership in India ~35–44% vs higher male ownership;
  rural women only ~26%. 33-point gender gap, among the widest globally.
  GSMA Mobile Gender Gap Report, 2024/2025.
  https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/blog/the-mobile-gender-gap-report-2024/
- Controlled usability study: 0% of low-literacy users completed a mobile
  banking task via text UI; 72% via spoken-dialog UI; 100% via icon/
  multimedia UI. Medhi et al., Microsoft Research India, ACM ToCHI
  (~2011). General literacy-barrier evidence, NOT specific to this
  demographic — cite as supporting evidence for voice-first, not as a
  direct measurement of HISAARA's users.
  https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf

## (c) Competitive landscape
- No direct competitor identified targeting home-based piece-rate workers
  with a voice-first work+financial app. This is an absence-of-finding
  from search, not a verified claim of zero competition — phrase as "no
  direct competitor identified," not "no competitors exist." Adjacent gig
  platforms (Urban Company, Gigin, Taskmo) serve different
  work models (on-demand gig, not home-based piece-rate).

## (c) Payment-rail / channel risk (for dependency-risk slide)
- UPI: 131.14B transactions, ₹260.56T, FY2024–25, +42% YoY. BCG, 2025.
  https://web-assets.bcg.com/73/e5/e11f0db54da18a31a7cb55c1bef2/upi-the-global-benchmark-for-digital-payments.pdf
- UPI failure rate reported as low as ~0.6% generally; recurring
  backend-bank-server outages documented through 2025 (not NPCI-caused).
  Business Standard / ORF, 2025. Use for "reliable but not infallible —
  app must never treat a UPI click as proof of payment" framing (already
  true of HISAARA's design).
- WhatsApp: ~853.8M users in India, 89% of smartphone users. Secondary
  aggregator (World Population Review), not Meta's own disclosure — label
  as directionally reliable, not primary-sourced. No source found specific
  to this demographic's WhatsApp usage — national figure only.
  https://worldpopulationreview.com/country-rankings/whatsapp-users-by-country
