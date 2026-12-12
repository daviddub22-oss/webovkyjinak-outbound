# Šablona penzion — světlá + rezervace

Ukázkový web **Penzion U Lip**: teplá světlá prezentace, rychlá rezervace a jednoduchá administrace.

## Náhled

```bash
cd ~/Projects/webovkyjinak-outbound
python3 -m http.server 8780
```

- Veřejný web: http://127.0.0.1:8780/templates/penzion/
- Administrace: http://127.0.0.1:8780/templates/penzion/admin/
- Demo heslo: `penzion`

## Co umí demo

- Full-bleed hero, pokoje, vybavení, reference
- Formulář rezervace → uložení do `localStorage`
- Admin: přehled, filtry, potvrzení / zrušení, ruční rezervace, export CSV

## Produkční poznámka

Toto je **front-end demo** pro outbound. Ostrá verze napojí e-mail / databázi / platební bránu a reálnou autentizaci — ne localStorage.
