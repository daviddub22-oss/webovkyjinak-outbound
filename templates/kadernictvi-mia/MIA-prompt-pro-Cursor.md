# MIA — prompt pro Cursor

**Úkol:** Zklidni web Kadeřnictví MIA a přepracuj rezervační dialog. Pracuj lokálně, bez nasazení. Změny rovnou implementuj a ověř v běžícím webu.

**Cíl:** klidný, plynulý web; každé kliknutí = jedna jasná, okamžitá odezva; pohyb jako pomalá vlna. Identita: vínová, krémová, pudrově růžová. Zachovej logo, fotky, sekce, texty, ceny, délky služeb, pravidla dostupnosti, způsob odeslání. Ukázkové rezervace zůstávají ukázkové.

Preview: `python3 -m http.server 8780` v kořeni repa → `http://127.0.0.1:8780/templates/kadernictvi-mia/`

## 1. Načítání, navigace, pohyb

- Nejdřív reprodukuj scénář: úvod → Ceník → Rezervovat u Dětského střihu → kadeřnice → datum → čas → zavření. Změř před úpravou (posuny layoutu, dlouhé úlohy, opakované renderování, scroll, fokus). Oprav skutečné příčiny.
- Nadpis, hlavička, hlavní tlačítko použitelné hned po vykreslení. Rezervuj rozměry fotek a loga. Hero fotka s prioritou, ostatní obrázky mimo první obrazovku. Žádné vynucené čekání na úvodní animaci.
- Hlavička: jedno „Rezervovat termín“. Tlačítka v hero a u služeb otevírají stejný dialog.
- Přirozený scroll (myš, trackpad, dotyk). Odkazy menu: plynulý přesun, správný odstup cíle od fixní hlavičky a demo banneru.
- Jedna jemná křivka zpomalení. Tlačítka 120–180 ms, dialog 180–240 ms, sekce 250–350 ms. Jen opacity/transform, posun ≤ 8 px. Sekce při prvním vstupu do záběru. Bez parallaxu, animace výšky a trvalé dekorace. `prefers-reduced-motion`: vypnout dekorativní pohyb i smooth scroll.

## 2. Dialog „Objednejte se“

- Tři kroky: **Služby → Termín → Kontakt**. Klik na službu ji předvybere; lze přidat další; při návratu zůstane výběr i údaje.
- Krémový dialog, jemný stín, vínové hlavní tlačítko. Desktop: dost místa. Mobil: jeden sloupec, počítej s klávesnicí. V každém kroku dostupné zavření i hlavní tlačítko. Scrolluje jen tělo; hlavička a spodní akce zůstávají.
- Služby: název primárně, cena a délka jako čitelné doplňky. Termín: celé jméno kadeřnice nebo „Kdokoli podle termínu“ bez useknutí.
- Nabídky kadeřnice/data/času: vejdou se do viditelné plochy, vždy jen jedna otevřená, při nedostatku místa nad polem. Nerozšiřují dialog, nevytvářejí vodorovný scroll, nezakrývají hlavní akci.
- Fokus do dialogu při otevření, Tab uvnitř, Escape nejdřív zavře nabídku, pak dialog. Po zavření fokus na otevírající tlačítko a přesná pozice stránky. Chyby u polí.
- Custom selecty/date přes `WJForms.enhanceForms` (viz `.cursor/rules/custom-selects.mdc`), nikdy nativní.

## 3. Ověření

Playwright (nebo jiný reálný prohlížeč): studené načtení na zpomalené síti, všechny odkazy menu, rezervace z hlavičky i z karty služby, předvýběr Dětského střihu, více služeb, změna kadeřnice/data/času, návrat mezi kroky, validace, dvojklik na odeslání, zavření a znovuotevření, klávesnice, omezený pohyb. Šířky 360, 390, 768, 1440. Chromium + WebKit; reálné Safari jen pokud je dostupné — uveď, co jsi skutečně použil.

Dodej snímky/video desktop + mobil, popis příčin, výsledky testů.

**GO pro staging pouze když:** dialog bez vodorovného scrollu, kliknutí bez viditelného zadrhnutí, stránka při zavření neposkočí, rezervace projde celým scénářem. Jinak **NO-GO** + konkrétní blokér.

## Stav implementace

- `index.html`, `styles.css`, `book.js` (wizard + chrome), `salon.js`, `../penzion/forms.js` (portál nabídek v modalu)
- QA: `qa/mia-book.spec.mjs` → `qa/out/` (poslední běh: GO, Chromium + WebKit; Safari.app neověřeno)
