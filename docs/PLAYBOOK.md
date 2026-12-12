# Playbook — outbound funnel

Cíl: **předvídatelný proces** od výběru segmentu po uzavření zakázky nebo čisté ukončení kontaktu. Jedna šablona, jeden segment, deset ostrých leadů > třicet náhodných dem.

---

## Fáze 0 — Příprava (1 den)

- [ ] Vybrat segment (penziony / kadeřnictví / autoservis).
- [ ] Mít hotovou segmentovou šablonu v `templates/<segment>/`.
- [ ] Nastavit tracking: kopie `data/leads.example.json` → `data/leads.private.json` (mimo git).
- [ ] Zkontrolovat `docs/LEGAL-ETHICS.md` a `docs/DEMO-HOSTING.md`.

**Výstup:** segment + šablona + prázdný seznam leadů.

---

## Fáze 1 — Lov leadů (2–3 dny)

**Kde hledat**

| Segment | Zdroje |
|---------|--------|
| Penziony | Google Maps, Booking/katalogy, krajské CK, Facebook |
| Kadeřnictví | Maps, firmy.cz, Instagram bez odkazu na web |
| Autoservisy | Maps, lokální seznamy, značkové servisy mimo síť |

**Co zapsat ke každému leadu**

- Název, URL webu (nebo „bez webu“), město, segment
- Kontakt: e-mail / telefon / FB (co je veřejné)
- Poznámka: proč je v seznamu (1 věta)

**Kapacita:** 30–50 raw leadů → po skóre zůstane 15–25.

---

## Fáze 2 — Skórování (0,5 dne)

Použij `docs/LEAD-SCORING.md`. Minimální práh pro oslovení: **skóre ≥ 12** (z 20) a existuje **kontaktní kanál**.

Status v datech: `new` → `qualified` nebo `rejected`.

---

## Fáze 3 — Light mock (u qualified)

**Ne celý klon.** Max 30–60 min na lead:

1. Veřejný název firmy + město v hero.
2. Barvy odvozené z jejich loga jen pokud je **veřejné a nízké riziko** — jinak neutrální paleta šablony.
3. Placeholder fotky (Unsplash / vlastní stock), žádné jejich fotky bez souhlasu.
4. URL typu `ukazka-penzion-xyz.webovkyjinak.cz` nebo lokální preview.

**Kdy přeskočit mock:** web chybí úplně → rovnou šablona + „ukázka pro váš segment“.

Status: `mock_ready`.

---

## Fáze 4 — Outreach (průběžně)

- Max **10–15 oslovení / den** (deliverability + čas na odpovědi).
- Jedna hlavní zpráva + jeden follow-up po 5–7 dnech (`docs/OUTREACH.md`).
- Vždy **opt-out** a žádné tlačení na starý design.

Status: `contacted` → `replied` | `no_reply` | `opt_out`.

---

## Fáze 5 — Plné demo (po zájmu)

- Domluva: co smíme použít (texty, fotky, logo).
- Deploy podle `docs/DEMO-HOSTING.md`: HTTPS, `noindex`, banner „ukázka“.
- Formulář: ideálně na váš Brevo / test inbox, ne falešné odeslání.

Status: `demo_live` → `call_booked` → `won` | `lost`.

---

## Fáze 6 — Follow-up a uzavření

| Stav | Akce |
|------|------|
| `replied` zájem | Krátký call (15 min), cena z `docs/SEGMENTS.md` |
| `no_reply` po 2 touchích | `closed_no_reply`, ne spamovat |
| `opt_out` | `do_not_contact`, nikdy znovu |
| `won` | Produktová domluva, migrace z demo subdomény |
| `lost` | Poznámka proč, případně follow-up za 6–12 měsíců jen s opt-in |

---

## Metriky (týdenní)

- Qualified leadů / oslovení / odpovědi % / call / won
- Čas na light mock (medián)
- Segment s nejlepší odpovědí → zdvojit tam úsilí

---

## Anti-patterns

- Dělat 20 plných dem před první odpovědí
- Kopírovat jejich obsah „pro efekt“
- Útok na starý web místo benefitů (mobil, důvěra, rezervace)
- Míchat segmenty v jedné kampani