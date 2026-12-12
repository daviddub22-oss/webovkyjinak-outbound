# Segmenty — první vlna

Pravidlo: **jeden aktivní segment** na kampaň. Až když máš data (odpovědi, cena callu), přidej další.

---

## 1. Penziony & ubytování

**ICP**

- Penzion, apartmány, glamping 5–30 lůžek
- Region: dojezdová vzdálenost nebo okres, kde máš referenci
- Majitel / provozní rozhoduje (ne řetězec)

**Bolest**

- Starý web nebo jen Facebook / Booking bez vlastní prezentace
- Špatná mobilní verze → ztráta přímých rezervací
- Nejasné ceny, pokoje, pravidla check-in

**Hlavní CTA na webu**

- „Rezervovat“ / přímý rezervační formulář
- Administrace rezervací (demo v `templates/penzion/admin/`)
- Volitelně: e-mail notifikace / platební brána v produkci

**Outreach úhel**

- Více přímých poptávek mimo portály (provize)
- Profesionální první dojem pro rodiny a turisty z mobilu

**Cenový hint (orientačně)**

- Light one-page + kontakt: od 15–25 tis. Kč
- Více jazyků / galerie / kalendář: 30–50 tis. Kč
- Údržba: měsíční flat nebo hodiny

**Šablona:** `templates/penzion/`

---

## 2. Kadeřnictví & kosmetika

**ICP**

- Nezávislý salon 1–5 křesel
- Aktivní klientela, často Instagram, web zastaralý nebo chybí
- Město / čtvrť s pěší frekvencí

**Bolest**

- Termíny jen přes telefon / DM — chaos
- Ceník neaktuální nebo schovaný
- Web nevypadá jako salon (důvěra mladších klientů)

**Hlavní CTA**

- Rezervace (odkaz na systém nebo formulář)
- Ceník + mapa + otevírací doba

**Outreach úhel**

- „Klientka z Googlu ví za 10 sekund, co nabízíte a jak se objednat.“

**Cenový hint**

- One-page + ceník + kontakt: od 12–20 tis. Kč
- Rezervace + galerie: 22–35 tis. Kč

**Šablona:** `templates/kadernictvi/`

---

## 3. Autoservisy & pneuservisy

**ICP**

- Lokální servis, autorizace nebo nezávislý
- 2–10 mechaniků
- Web z roku 2010 nebo generická šablona bez služeb a cen

**Bolest**

- Zákazník nevidí služby (STK, pneu, diagnostika)
- Žádný formulář / jen obrázek telefonu
- Nedůvěra bez otevírací doby a adresy

**Hlavní CTA**

- „Nechat si zavolat“ / objednat termín
- Tlačítko navigace (Maps)

**Outreach úhel**

- Více zakázek z okolí bez závislosti jen na doporučení

**Cenový hint**

- One-page + služby + kontakt: od 15–25 tis. Kč
- Více poboček / fleet B2B: individuálně

**Šablona:** zatím odvozená z penzion layoutu — připravit `templates/autoservis/` ve fázi 2 (segment zatím outbound s vlastní úpravou šablony)

---

## Priorita startu

1. **Penziony** — nejvyšší hodnota zakázky, šablona hotová  
2. **Kadeřnictví** — rychlé cyklady, hodně leadů  
3. **Autoservisy** — silný lokální SEO argument, šablona dodělat po prvních odpovědích