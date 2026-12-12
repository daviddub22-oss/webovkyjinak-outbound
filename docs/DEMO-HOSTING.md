# Demo hosting — `*.webovkyjinak.cz`

Interní checklist. **Žádné hesla do gitu** — jen postup a konvence.

---

## Konvence subdomén

| Typ | Pattern | Příklad |
|-----|---------|---------|
| Segmentová šablona | `demo-<segment>.webovkyjinak.cz` | `demo-penzion.webovkyjinak.cz` |
| Konkrétní lead | `<slug>.webovkyjinak.cz` | `penzion-podbrdsko.webovkyjinak.cz` |
| Dočasný mock | `ukazka-<krátký-hash>.webovkyjinak.cz` | `ukazka-a3f2.webovkyjinak.cz` |

**Slug pravidla:** lowercase, ASCII, pomlčky, bez diakritiky, max 40 znaků.  
Generuj ze jména firmy + město zkráceně (`normalize-lead.py` → slug).

---

## DNS (Cloudflare)

1. Záznam typu **CNAME** nebo **A** na produkční host (Hetzner / VPS).
2. Proxy dle potřeby (oranžový mráček) — HTTPS na edge.
3. Wildcard `*.webovkyjinak.cz` jen pokud reverse proxy umí routovat podle `Host`.

---

## Reverse proxy (Hetzner / Nginx)

- Jedna `server_name` per demo **nebo** jeden server block s mapováním `Host` → root složka.
- Static files: ` /var/www/demos/<slug>/` (chmod, vlastník deploy uživatele).
- TLS: Let's Encrypt (certbot) nebo Cloudflare Full (Strict).

**Hlavičky**

```
X-Robots-Tag: noindex, nofollow
```

---

## Obsah demo stránky

- Viditelný **banner** nahoře nebo dole: *Ukázkový návrh · Webovky jinak · ne smluvní web provozovatele*
- `meta name="robots" content="noindex, nofollow"`
- Formulář: testovací endpoint nebo `action` s jasným „odeslání jde tobě“, ne falešný úspěch klientovi
- Po nasazení: smoke test mobil + Lighthouse rychlost základ

---

## Deploy checklist

- [ ] Slug schválený (ne kolize s produkcí)
- [ ] `noindex` + robots header
- [ ] HTTPS funguje
- [ ] Odkazy v outreach sedí
- [ ] Lead záznam: `demo_url`, `status: demo_live`
- [ ] Po `won` / `lost`: archivovat nebo smazat demo do 90 dní (GDPR / dojem)

---

## Šablony lokálně

```bash
cd ~/Projects/webovkyjinak-outbound
python3 -m http.server 8780
```

Produkční kopie: `rsync -av templates/penzion/ user@server:/var/www/demos/demo-penzion/`

---

## Co necommitovat

SSL klíče, `.env` s API tokeny, privátní seznam leadů.