// Photos: Wikimedia Commons (credits per entry). Brands checked against the SUKL register, release 2026-12-23.
const MEDS = [
 {
  "name": "Abilify",
  "ingredient": "aripiprazole",
  "type": "antipsychotic",
  "czechBox": false,
  "cover": "covers/01.webp",
  "author": "Lemon tart",
  "license": "CC0",
  "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en",
  "source": "https://commons.wikimedia.org/wiki/File:Abilify_10mg.jpg"
 },
 {
  "name": "Apaurin",
  "ingredient": "diazepam",
  "type": "anxiolytic",
  "czechBox": true,
  "cover": "covers/02.webp",
  "author": "Tomino de WS",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Apaurin_10_mg-2_ml_amp.jpg"
 },
 {
  "name": "Asentra",
  "ingredient": "sertraline",
  "type": "antidepressant",
  "czechBox": false,
  "cover": "covers/03.webp",
  "author": "Krzysztof Blachnicki",
  "license": "Public domain",
  "licenseUrl": "",
  "source": "https://commons.wikimedia.org/wiki/File:Asentra_PL_photo.jpg"
 },
 {
  "name": "Atarax",
  "ingredient": "hydroxyzine",
  "type": "anxiolytic",
  "czechBox": false,
  "cover": "covers/04.webp",
  "author": "ZngZng",
  "license": "Public domain",
  "licenseUrl": "",
  "source": "https://commons.wikimedia.org/wiki/File:Atarax.JPG"
 },
 {
  "name": "Solian",
  "ingredient": "amisulpride",
  "type": "antipsychotic",
  "czechBox": false,
  "cover": "covers/05.webp",
  "author": "Lucasp24",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Bo%C3%AEte_de_30_comprim%C3%A9s_s%C3%A9cables_de_Solian_100mg_(amisulpride).jpg"
 },
 {
  "name": "Brintellix",
  "ingredient": "vortioxetine",
  "type": "antidepressant",
  "czechBox": false,
  "cover": "covers/06.webp",
  "author": "Syd Storm",
  "license": "CC0",
  "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en",
  "source": "https://commons.wikimedia.org/wiki/File:Brintellix_5mg_(Italian_packaging).jpg"
 },
 {
  "name": "Cipralex",
  "ingredient": "escitalopram",
  "type": "antidepressant",
  "czechBox": false,
  "cover": "covers/07.webp",
  "author": "Oghmoir",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "http://creativecommons.org/licenses/by-sa/3.0/",
  "source": "https://commons.wikimedia.org/wiki/File:Cipralex.jpg"
 },
 {
  "name": "Citalec",
  "ingredient": "citalopram",
  "type": "antidepressant",
  "czechBox": true,
  "cover": "covers/08.webp",
  "author": "Pavel Dušek",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Citalec_20_mg_tbl.jpg"
 },
 {
  "name": "Coaxil",
  "ingredient": "tianeptine",
  "type": "antidepressant",
  "czechBox": true,
  "cover": "covers/09.webp",
  "author": "Tomino de WS",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Coaxil_12,5_mg_tbl.jpg"
 },
 {
  "name": "Convulex",
  "ingredient": "valproic acid",
  "type": "mood stabiliser / anti-epileptic",
  "czechBox": false,
  "cover": "covers/10.webp",
  "author": "Ysiulec",
  "license": "Public domain",
  "licenseUrl": "",
  "source": "https://commons.wikimedia.org/wiki/File:Convulex_-_300mg.JPG"
 },
 {
  "name": "Donepezil Sandoz",
  "ingredient": "donepezil",
  "type": "dementia medicine",
  "czechBox": true,
  "cover": "covers/11.webp",
  "author": "Pavel Dušek",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Donepezil_10_mg_tbl.jpg"
 },
 {
  "name": "Ebixa",
  "ingredient": "memantine",
  "type": "dementia medicine",
  "czechBox": true,
  "cover": "covers/12.webp",
  "author": "Tomino de WS",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Ebixa_20_mg_tbl.jpg"
 },
 {
  "name": "Invega",
  "ingredient": "paliperidone",
  "type": "antipsychotic",
  "czechBox": false,
  "cover": "covers/13.webp",
  "author": "V1ND3M14TR1X",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "http://creativecommons.org/licenses/by-sa/3.0/",
  "source": "https://commons.wikimedia.org/wiki/File:Invega_retard_tablets.jpg"
 },
 {
  "name": "Ketilept",
  "ingredient": "quetiapine",
  "type": "antipsychotic",
  "czechBox": true,
  "cover": "covers/14.webp",
  "author": "Pavel Dušek",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Ketilept_25_mg_tbl.jpg"
 },
 {
  "name": "Lamictal",
  "ingredient": "lamotrigine",
  "type": "mood stabiliser / anti-epileptic",
  "czechBox": false,
  "cover": "covers/15.webp",
  "author": "ZngZng",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
  "source": "https://commons.wikimedia.org/wiki/File:Lamictal_25mg.JPG"
 },
 {
  "name": "Leponex",
  "ingredient": "clozapine",
  "type": "antipsychotic",
  "czechBox": false,
  "cover": "covers/16.webp",
  "author": "Elia5",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Leponex_100_mg.jpg"
 },
 {
  "name": "Lyrica",
  "ingredient": "pregabalin",
  "type": "anxiolytic / anti-epileptic",
  "czechBox": false,
  "cover": "covers/17.webp",
  "author": "Acdx",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
  "source": "https://commons.wikimedia.org/wiki/File:Lyrica_150mg_box_in_Finland_20110618.jpg"
 },
 {
  "name": "Neurol",
  "ingredient": "alprazolam",
  "type": "anxiolytic",
  "czechBox": true,
  "cover": "covers/18.webp",
  "author": "Pavel Dušek",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Neurol_0,25_mg_tbl.jpg"
 },
 {
  "name": "Xanax SR",
  "ingredient": "alprazolam",
  "type": "anxiolytic",
  "czechBox": false,
  "cover": "covers/19.webp",
  "author": "Ysiulec",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
  "source": "https://commons.wikimedia.org/wiki/File:Opakowanie_oraz_tabletka_Xanax_SR_0,5.jpg"
 },
 {
  "name": "Risperdal",
  "ingredient": "risperidone",
  "type": "antipsychotic",
  "czechBox": false,
  "cover": "covers/20.webp",
  "author": "Housed",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
  "source": "https://commons.wikimedia.org/wiki/File:Risperdal_tablets.jpg"
 },
 {
  "name": "Ritalin",
  "ingredient": "methylphenidate",
  "type": "ADHD stimulant",
  "czechBox": true,
  "cover": "covers/21.webp",
  "author": "Tomino de WS",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Ritalin_10_mg_tbl.jpg"
 },
 {
  "name": "Rivotril",
  "ingredient": "clonazepam",
  "type": "benzodiazepine / anti-epileptic",
  "czechBox": true,
  "cover": "covers/22.webp",
  "author": "Tomino de WS",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "source": "https://commons.wikimedia.org/wiki/File:Rivotril_0,5_mg_tbl.jpg"
 },
 {
  "name": "Zoloft",
  "ingredient": "sertraline",
  "type": "antidepressant",
  "czechBox": false,
  "cover": "covers/23.webp",
  "author": "Editor182",
  "license": "Public domain",
  "licenseUrl": "",
  "source": "https://commons.wikimedia.org/wiki/File:Zoloft_100_mg.jpg"
 },
 {
  "name": "Zyprexa",
  "ingredient": "olanzapine",
  "type": "antipsychotic",
  "czechBox": false,
  "cover": "covers/24.webp",
  "author": "Zozza",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "http://creativecommons.org/licenses/by-sa/3.0/",
  "source": "https://commons.wikimedia.org/wiki/File:Zyprexa.JPG"
 }
];

// Czech brands without a freely licensed box photo: used only as wrong options in easy mode.
const DECOYS = ["Elontril", "Welard", "Atominex", "Atofab", "Bitinex", "Trittico AC", "Lexaurin", "Stilnox", "Hypnogen", "Tiapridal", "Concerta", "Mirzaten", "Seroxat", "Efectin ER", "Valdoxan"];
