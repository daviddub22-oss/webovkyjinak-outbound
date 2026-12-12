# Webovky jinak — Outbound & demo

Interní projekt pro **cílený outbound**: najít firmy se zastaralým webem, nabídnout moderní řešení a ukázat hodnotu přes lehký mock nebo demo na subdoméně `*.webovkyjinak.cz`.

Nejde o hromadné kopírování cizích webů — jde o segment, šablonu, důkaz a slušné oslovení.

## Rychlý start

```bash
cd ~/Projects/webovkyjinak-outbound

# Náhled šablon (statické HTML)
python3 -m http.server 8780
# penzion → http://127.0.0.1:8780/templates/penzion/
# admin rezervací → http://127.0.0.1:8780/templates/penzion/admin/  (heslo: penzion)
# kadeřnictví → http://127.0.0.1:8780/templates/kadernictvi/

# Validace leadu z JSON
python3 scripts/normalize-lead.py data/leads.example.json

# Export leadů do CSV (z pole v JSON souboru)
python3 scripts/export-csv.py data/leads.example.json > /tmp/leads-export.csv
```

## Struktura

| Cesta | Účel |
|-------|------|
| `docs/PLAYBOOK.md` | Funnel od segmentu po follow-up |
| `docs/SEGMENTS.md` | ICP pro první 3 segmenty |
| `docs/LEAD-SCORING.md` | Kritéria „starý web“ + skóre |
| `docs/OUTREACH.md` | Šablony zpráv (CZ) |
| `docs/DEMO-HOSTING.md` | Subdomény, deploy, noindex |
| `docs/LEGAL-ETHICS.md` | Pravidla mocků a kontaktu |
| `data/` | Schéma leadů, příklad, CSV hlavička |
| `templates/` | Segmentové one-page dema (placeholder) |
| `scripts/` | Normalizace a export leadů |

## Workflow (zkráceně)

1. Vyber **jeden segment** na 2–4 týdny (viz `docs/SEGMENTS.md`).
2. Nasbírej 20–40 leadů, **ohodnoť** (`docs/LEAD-SCORING.md`), zapiš do JSON/CSV.
3. U top leadů: **light mock** (barvy, název, hero) nebo šablona + jejich veřejný kontakt.
4. Po zájmu: **plné demo** na `slug.webovkyjinak.cz` (`docs/DEMO-HOSTING.md`).
5. **Outreach** podle `docs/OUTREACH.md` — hodnota, ne výsměch ke starému webu.

## Brand (šablony)

Tmavá báze `#0a1612` · zelená `#176b4d` · accent `#b8f06a`. Reference: `~/Projects/webovkyjinak-2026`.

## Soukromá data

Skutečné kontakty a poznámky drž v `data/leads.private.json` (v `.gitignore`) nebo v tabulce mimo repo. Do gitu jen schéma, příklad a hlavička CSV.