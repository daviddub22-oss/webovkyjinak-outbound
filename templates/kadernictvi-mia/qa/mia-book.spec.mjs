import { chromium, webkit, devices } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "out");
const BASE = process.env.MIA_URL || "http://127.0.0.1:8780/templates/kadernictvi-mia/";
const WIDTHS = [360, 390, 768, 1440];

fs.mkdirSync(OUT, { recursive: true });

function log(line) {
  const row = typeof line === "string" ? line : JSON.stringify(line);
  console.log(row);
  fs.appendFileSync(path.join(OUT, "report.txt"), row + "\n");
}

async function shot(page, name) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, fullPage: false });
  return file;
}

async function runFlow(browserType, label) {
  const browser = await browserType.launch({ headless: true });
  const results = { browser: label, ok: true, notes: [] };

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: "cs-CZ",
    });
    const page = await context.newPage();

    // Cold-ish load with slow network
    await page.route("**/*", async (route) => {
      await new Promise((r) => setTimeout(r, 40));
      return route.continue();
    });

    const t0 = Date.now();
    await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60000 });
    const interactiveMs = Date.now() - t0;
    results.notes.push(`domcontentloaded ${interactiveMs}ms`);

    // Header CTA immediate (desktop: .top__cta; mobile: .nav__cta in menu)
    const headerCta = page.locator(".top__cta");
    await headerCta.waitFor({ state: "visible", timeout: 5000 });
    await shot(page, `${label}-desktop-hero.png`);

    const looksDeferred = await page.evaluate(() =>
      Array.from(document.querySelectorAll(".look")).every((node) => !node.classList.contains("is-ready"))
    );
    results.notes.push(looksDeferred ? "lookbook deferred" : "lookbook already in view");

    // Menu anchors — heading clears banner + fixed header
    for (const href of ["#sluzby", "#lookbook", "#cenik", "#tym", "#rezervace"]) {
      await page.locator(`.nav a[href="${href}"]`).click();
      await page.waitForFunction(
        (id) => {
          const heading =
            document.querySelector(id + " .eyebrow") ||
            document.querySelector(id + " h2") ||
            document.querySelector(id);
          const header = document.querySelector(".top");
          if (!heading || !header) return false;
          const top = heading.getBoundingClientRect().top;
          const limit = header.getBoundingClientRect().bottom;
          const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          const stuckAtEnd = window.scrollY >= maxScroll - 2 && top > limit;
          return (top >= limit - 2 && top <= limit + 36) || stuckAtEnd;
        },
        href,
        { timeout: 4000 }
      ).catch(() => null);
      const top = await page.evaluate((id) => {
        const heading =
          document.querySelector(id + " .eyebrow") ||
          document.querySelector(id + " h2") ||
          document.querySelector(id);
        const header = document.querySelector(".top");
        return {
          id,
          top: Math.round(heading.getBoundingClientRect().top),
          headerBottom: Math.round(header.getBoundingClientRect().bottom),
        };
      }, href);
      if (top.top < top.headerBottom - 4) {
        results.ok = false;
        results.notes.push(`anchor ${href} top=${top.top} under header ${top.headerBottom}`);
      } else {
        results.notes.push(`anchor ${href} top=${top.top} header=${top.headerBottom}`);
      }
    }

    // Price → Dětský střih
    await page.locator('.nav a[href="#cenik"]').click();
    await page.waitForTimeout(400);
    const childBtn = page.locator('[data-book-service="detske"]').first();
    await childBtn.scrollIntoViewIfNeeded();
    await childBtn.click();
    await page.waitForSelector("#book-modal.is-open", { timeout: 4000 });
    await page.waitForTimeout(250);

    const prechecked = await page.locator('.service-board__row.is-checked input[value="detske"]').count();
    if (!prechecked) {
      results.ok = false;
      results.notes.push("Dětský střih nebyl předvybraný");
    }

    // Add another service
    await page.locator('.service-board__row input[value="foukana"]').check();
    await page.locator("#book-next").click();
    await page.waitForTimeout(200);

    // Step 2: stylist, date, time (set via shell APIs — stable across Chromium/WebKit)
    await page.evaluate(() => {
      const stylist = document.querySelector("#book-stylist");
      const sShell = stylist.closest(".select-shell");
      const sOpt = Array.from(stylist.options).find((o) => o.value);
      if (sShell && sOpt) sShell._setValue(sOpt.value);
      const dateShell = document.querySelector(".book-modal .date-shell");
      const d = new Date();
      d.setDate(d.getDate() + 2);
      const iso =
        d.getFullYear() +
        "-" +
        String(d.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(d.getDate()).padStart(2, "0");
      dateShell._setDate(iso);
      const time = document.querySelector('.book-modal [name="time"]');
      const tShell = time.closest(".select-shell");
      const tOpt = Array.from(time.options).find((o) => o.value);
      if (tShell && tOpt) tShell._setValue(tOpt.value);
    });

    // Full name visible in trigger
    const stylistLabel = await page.locator("#book-stylist").evaluate((sel) => {
      const btn = sel.closest(".select-shell")?.querySelector(".select-shell__value");
      return btn ? btn.textContent.trim() : "";
    });
    if (!stylistLabel || stylistLabel.includes("…") || stylistLabel.endsWith(".")) {
      results.notes.push("stylist label: " + stylistLabel);
    }
    if (stylistLabel.length < 4) {
      results.ok = false;
      results.notes.push("stylist label truncated/empty");
    }

    await shot(page, `${label}-desktop-step2.png`);

    const yBeforeOpen = await page.evaluate(() => {
      const bodyTop = document.body.style.top;
      return bodyTop ? Math.abs(parseInt(bodyTop, 10)) : window.scrollY;
    });

    async function readMenu(page) {
      return page.evaluate(() => {
        const menu = document.querySelector(
          ".book-modal > .select-menu:not([hidden]), .book-modal > .datepicker:not([hidden])"
        );
        const actions = document.querySelector(".book-modal__actions");
        const dialog = document.querySelector(".book-modal__dialog");
        if (!menu || !actions || !dialog) return { missing: true };
        const m = menu.getBoundingClientRect();
        const a = actions.getBoundingClientRect();
        const d = dialog.getBoundingClientRect();
        const doc = document.documentElement;
        return {
          width: Math.round(m.width),
          left: Math.round(m.left),
          right: Math.round(m.right),
          bottom: Math.round(m.bottom),
          top: Math.round(m.top),
          actionsTop: Math.round(a.top),
          dialogLeft: Math.round(d.left),
          dialogRight: Math.round(d.right),
          overlaps: m.bottom > a.top + 1 && m.top < a.bottom - 1,
          outside: m.left < d.left - 2 || m.right > d.right + 2,
          pageOverflow: doc.scrollWidth > window.innerWidth + 2,
        };
      });
    }

    await page.locator(".book-modal .select-shell__btn").first().click();
    await page.waitForTimeout(180);
    const stylistMenu = await readMenu(page);
    await shot(page, `${label}-desktop-menu.png`);
    if (stylistMenu.missing || stylistMenu.overlaps || stylistMenu.outside || stylistMenu.pageOverflow) {
      results.ok = false;
      results.notes.push("stylist menu: " + JSON.stringify(stylistMenu));
    } else if (stylistMenu.width > 900) {
      results.ok = false;
      results.notes.push("stylist menu too wide: " + stylistMenu.width);
    } else {
      results.notes.push(`stylist menu ${stylistMenu.width}px`);
    }
    await page.keyboard.press("Escape");
    if (!(await page.locator("#book-modal.is-open").count())) {
      results.ok = false;
      results.notes.push("Escape closed dialog instead of menu");
    }
    if (await page.locator(".book-modal > .select-menu:not([hidden])").count()) {
      results.ok = false;
      results.notes.push("Escape left stylist menu open");
    }

    await page.locator(".book-modal .date-shell__btn").click();
    await page.locator(".datepicker__nav[data-nav='1']").click();
    if (!(await page.locator(".book-modal > .datepicker:not([hidden])").count())) {
      results.ok = false;
      results.notes.push("month nav closed the datepicker");
    }
    const dateMenu = await readMenu(page);
    if (dateMenu.missing || dateMenu.overlaps || dateMenu.outside || dateMenu.pageOverflow) {
      results.ok = false;
      results.notes.push("date menu: " + JSON.stringify(dateMenu));
    }
    await page.keyboard.press("Escape");

    // Overflow check
    const overflow = await page.evaluate(() => {
      const dialog = document.querySelector(".book-modal__dialog");
      const body = document.body;
      return {
        dialogScrollWidth: dialog.scrollWidth,
        dialogClientWidth: dialog.clientWidth,
        bodyScrollWidth: body.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    if (overflow.dialogScrollWidth > overflow.dialogClientWidth + 2) {
      results.ok = false;
      results.notes.push("dialog horizontal overflow: " + JSON.stringify(overflow));
    }
    if (overflow.bodyScrollWidth > overflow.innerWidth + 2) {
      results.ok = false;
      results.notes.push("page horizontal overflow with modal");
    }

    // Back / forward preserves
    await page.locator("#book-back").click();
    await page.waitForTimeout(150);
    const stillChecked = await page.locator('.service-board__row.is-checked input[value="detske"]').count();
    if (!stillChecked) {
      results.ok = false;
      results.notes.push("selection lost on back");
    }
    await page.locator("#book-next").click();
    await page.locator("#book-next").click();

    // Validation sits on the name field
    await page.locator("#book-submit").click({ timeout: 3000 });
    const errBox = await page.evaluate(() => {
      const err = document.getElementById("booking-error");
      const name = document.querySelector('[name="name"]');
      if (!err || err.hidden || !name) return null;
      const host = name.closest(".book-modal__field");
      return {
        text: err.textContent.trim(),
        nextToField: !!(host && host.nextElementSibling === err),
      };
    });
    if (!errBox || !errBox.text || !errBox.nextToField) {
      results.ok = false;
      results.notes.push("contact error: " + JSON.stringify(errBox));
    }

    await page.fill('[name="name"]', "Anna Testová");
    await page.fill('[name="email"]', "anna@example.com");
    await page.fill('[name="phone"]', "+420777111222");

    const beforeCount = await page.evaluate(
      () => JSON.parse(localStorage.getItem("wj-mia-bookings") || "[]").length
    );
    await page.evaluate(() => {
      const form = document.getElementById("book-form");
      form.requestSubmit();
      form.requestSubmit();
    });
    await page.waitForSelector("#booking-done:not([hidden])", { timeout: 4000 });
    const done = await page.locator("#booking-done").innerText();
    if (!/ukázka/i.test(done)) {
      results.ok = false;
      results.notes.push("done text missing demo mark: " + done);
    }
    const afterCount = await page.evaluate(
      () => JSON.parse(localStorage.getItem("wj-mia-bookings") || "[]").length
    );
    if (afterCount - beforeCount !== 1) {
      results.ok = false;
      results.notes.push(`double submit stored ${afterCount - beforeCount}`);
    }

    await page.locator('#book-modal [data-close-book].btn, .book-modal__close').first().click({ force: true });
    await page.waitForTimeout(200);
    const open = await page.locator("#book-modal.is-open").count();
    if (open) {
      results.ok = false;
      results.notes.push("modal still open after close");
    }
    const yAfter = await page.evaluate(() => window.scrollY);
    if (Math.abs(yAfter - yBeforeOpen) > 4) {
      results.ok = false;
      results.notes.push(`scroll jumped ${yBeforeOpen} -> ${yAfter}`);
    }

    // Reopen from header, keyboard stays in the dialog, focus returns
    await page.locator(".top__cta").click();
    await page.waitForSelector("#book-modal.is-open");
    await page.waitForFunction(() =>
      document.querySelector(".book-modal__dialog").contains(document.activeElement)
    );
    for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
    const tabInside = await page.evaluate(() =>
      document.querySelector(".book-modal__dialog").contains(document.activeElement)
    );
    if (!tabInside) {
      results.ok = false;
      const who = await page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.className));
      results.notes.push("Tab left the dialog -> " + who);
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(180);
    if (await page.locator("#book-modal.is-open").count()) {
      results.ok = false;
      results.notes.push("Escape did not close modal");
    }
    const focusBack = await page.evaluate(() => document.activeElement === document.querySelector(".top__cta"));
    if (!focusBack) {
      results.ok = false;
      results.notes.push("focus did not return to header button");
    }
    const yReopen = await page.evaluate(() => window.scrollY);
    if (Math.abs(yReopen - yAfter) > 4) {
      results.ok = false;
      results.notes.push(`scroll jumped on second close ${yAfter} -> ${yReopen}`);
    }

    // Reduced motion
    await context.close();
    const rm = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const mobile = await rm.newPage();
    await mobile.goto(BASE, { waitUntil: "domcontentloaded" });
    await mobile.locator(".nav-toggle").click();
    await mobile.locator(".nav__cta").click();
    await mobile.waitForSelector("#book-modal.is-open");
    await shot(mobile, `${label}-mobile-modal.png`);
    const mobOverflow = await mobile.evaluate(() => ({
      sw: document.body.scrollWidth,
      iw: window.innerWidth,
      dsw: document.querySelector(".book-modal__dialog").scrollWidth,
      dcw: document.querySelector(".book-modal__dialog").clientWidth,
    }));
    if (mobOverflow.sw > mobOverflow.iw + 2 || mobOverflow.dsw > mobOverflow.dcw + 2) {
      results.ok = false;
      results.notes.push("mobile overflow " + JSON.stringify(mobOverflow));
    }
    await rm.close();

    // Width sweep screenshots
    for (const w of WIDTHS) {
      const c = await browser.newContext({ viewport: { width: w, height: w < 800 ? 844 : 900 } });
      const p = await c.newPage();
      await p.goto(BASE, { waitUntil: "domcontentloaded" });
      await shot(p, `${label}-w${w}-home.png`);
      if (w >= 860) await p.locator(".top__cta").click();
      else {
        await p.locator(".nav-toggle").click();
        await p.locator(".nav__cta").click();
      }
      await p.waitForSelector("#book-modal.is-open");
      await p.locator('.service-board__row input[value="detske"]').check();
      await p.locator("#book-next").click();
      await p.locator(".book-modal .select-shell__btn").first().click();
      await p.waitForTimeout(160);
      const menu = await p.evaluate(() => {
        const pop = document.querySelector(".book-modal > .select-menu:not([hidden])");
        const actions = document.querySelector(".book-modal__actions");
        const dialog = document.querySelector(".book-modal__dialog");
        if (!pop || !actions || !dialog) return { missing: true };
        const m = pop.getBoundingClientRect();
        const a = actions.getBoundingClientRect();
        const d = dialog.getBoundingClientRect();
        return {
          overlaps: m.bottom > a.top + 1 && m.top < a.bottom - 1,
          outside: m.left < d.left - 2 || m.right > d.right + 2,
          pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 2,
          dialogOverflow: dialog.scrollWidth > dialog.clientWidth + 2,
          width: Math.round(m.width),
        };
      });
      await shot(p, `${label}-w${w}-menu.png`);
      if (menu.missing || menu.overlaps || menu.outside || menu.pageOverflow || menu.dialogOverflow) {
        results.ok = false;
        results.notes.push(`menu @${w}: ` + JSON.stringify(menu));
      }
      await p.keyboard.press("Escape");
      await shot(p, `${label}-w${w}-modal.png`);
      const ov = await p.evaluate(() => ({
        sw: document.body.scrollWidth,
        iw: window.innerWidth,
        dsw: document.querySelector(".book-modal__dialog").scrollWidth,
        dcw: document.querySelector(".book-modal__dialog").clientWidth,
      }));
      if (ov.sw > ov.iw + 2 || ov.dsw > ov.dcw + 2) {
        results.ok = false;
        results.notes.push(`overflow @${w}: ` + JSON.stringify(ov));
      }
      await c.close();
    }
  } catch (err) {
    results.ok = false;
    results.notes.push(String(err && err.stack ? err.stack : err));
  } finally {
    await browser.close();
  }

  return results;
}

fs.writeFileSync(path.join(OUT, "report.txt"), "");
const all = [];
const only = process.env.MIA_BROWSER || "";
if (!only || only === "chromium") all.push(await runFlow(chromium, "chromium"));
if (!only || only === "webkit") {
  try {
    all.push(await runFlow(webkit, "webkit"));
  } catch (err) {
    all.push({ browser: "webkit", ok: false, notes: ["webkit unavailable: " + err] });
  }
}

const go = all.every((r) => r.ok);
log({ verdict: go ? "GO" : "NO-GO", results: all });
process.exit(go ? 0 : 1);
