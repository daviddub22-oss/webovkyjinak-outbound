# Lead scoring — „starý web“

Skóre **0–20**. Oslovení doporučeno od **12** při dostupném kontaktu.

---

## A. Technické signály (0–8)

| Kritérium | Body |
|-----------|------|
| Bez HTTPS nebo mixed content warning | +2 |
| Neindexovatelný / jen Flash / extrémně rozbitý layout | +3 |
| Viewport chybí / mobil nečitelný (horizontální scroll) | +2 |
| Copyright rok &lt; 2019 ve footeru | +1 |

Max technické: **8** (cap — nepřičítat všechno slepě, max 8 z tabulky).

---

## B. Vizuální & UX (0–6)

| Kritérium | Body |
|-----------|------|
| Zastaralá typografie / nízký kontrast | +2 |
| Stock z 2000 / nekvalitní fotky / přeplněný layout | +2 |
| Chybí jasná CTA (kontakt, rezervace) nad foldem na mobilu | +2 |

Max vizuální: **6**.

---

## C. Obchodní fit (0–6)

| Kritérium | Body |
|-----------|------|
| Segment odpovídá aktivní kampani | +2 |
| Veřejný e-mail nebo telefon nebo FB stránka s messaging | +2 |
| Aktivní provoz (recenze, posty &lt; 6 měsíců) | +1 |
| Konkurenční region (máte referenci / dojezd) | +1 |

Max fit: **6**.

---

## Priority label

| Skóre | Label | Akce |
|-------|-------|------|
| 16–20 | A | Mock + personalizované oslovení |
| 12–15 | B | Šablona + lehká personalizace |
| 8–11 | C | Držet v seznamu, druhá vlna |
| 0–7 | D | Reject nebo jiný segment |

---

## Checklist při průzkumu (5 min / lead)

1. Otevři web na **mobilu** (DevTools nebo telefon).
2. Najdi **kontakt** do 3 kliknutí?
3. Footer: **rok**, IČO, provozovatel?
4. Je tam **důvod věřit** (foto, recenze, ceník)?
5. Zapiš **1 větu** pro outreach (ne „starý web“, ale konkrétní gap).

Příklad poznámky: *„Na mobilu nejde kliknout na telefon, ceník chybí.“*

---

## Pole v datech

- `score`: číslo 0–20
- `score_notes`: krátký checklist výsledek
- `priority`: `A` | `B` | `C` | `D` (odvozeno skriptem nebo ručně)