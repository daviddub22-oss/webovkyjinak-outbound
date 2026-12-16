(function () {
  const MONTHS = [
    "leden",
    "únor",
    "březen",
    "duben",
    "květen",
    "červen",
    "červenec",
    "srpen",
    "září",
    "říjen",
    "listopad",
    "prosinec",
  ];
  const DOW = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function toISO(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function parseISO(value) {
    if (!value) return null;
    const parts = value.split("-").map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
    return new Date(parts[0], parts[1] - 1, parts[2], 12);
  }

  function formatCZ(value) {
    const d = parseISO(value);
    if (!d) return "Vyberte datum";
    return d.getDate() + ". " + (d.getMonth() + 1) + ". " + d.getFullYear();
  }

  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  }

  function calendarIcon() {
    return (
      '<svg class="date-shell__icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">' +
      '<rect x="3.5" y="5" width="17" height="15.5" rx="3"></rect>' +
      '<path d="M8 3.5v3M16 3.5v3M3.5 10h17"></path>' +
      "</svg>"
    );
  }

  function closeAllMenus(except) {
    document.querySelectorAll(".date-shell.is-open, .select-shell.is-open").forEach((shell) => {
      if (shell === except) return;
      if (typeof shell._close === "function") {
        shell._close();
        return;
      }
      shell.classList.remove("is-open", "is-flip");
      const pop = shell.querySelector(".datepicker, .select-menu");
      if (pop) pop.hidden = true;
      const btn = shell.querySelector(".select-shell__btn, .date-shell__btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }

  function placeInModal(shell, pop, btn, opts) {
    const modal = shell.closest(".book-modal");
    const dialog = modal && modal.querySelector(".book-modal__dialog");
    if (!modal || !dialog) return false;

    if (pop.parentElement !== modal) modal.appendChild(pop);
    const rect = btn.getBoundingClientRect();
    const dialogRect = dialog.getBoundingClientRect();
    const actions = modal.querySelector(".book-modal__actions");
    const actionsTop = actions ? actions.getBoundingClientRect().top : dialogRect.bottom;
    const gap = 6;
    const pad = 8;
    const spaceBelow = actionsTop - rect.bottom - gap - pad;
    const spaceAbove = rect.top - dialogRect.top - gap - pad;
    const flip = spaceBelow < Math.min(opts.prefer, 180) && spaceAbove > spaceBelow;
    shell.classList.toggle("is-flip", flip);

    let maxH = Math.min(opts.maxHeight, Math.max(opts.minRoom, flip ? spaceAbove : spaceBelow));
    if (flip) {
      const roomAbove = rect.top - gap - (dialogRect.top + pad);
      maxH = Math.min(opts.maxHeight, Math.max(opts.minRoom, roomAbove));
    } else {
      const roomBelow = actionsTop - pad - (rect.bottom + gap);
      maxH = Math.min(opts.maxHeight, Math.max(96, roomBelow));
    }

    const maxW = Math.max(160, Math.min(dialogRect.width - 16, window.innerWidth - 16));
    const width = Math.min(Math.max(rect.width, opts.minWidth), maxW);
    let left = rect.left;
    const rightLimit = Math.min(dialogRect.right - 8, window.innerWidth - 8);
    const leftLimit = Math.max(dialogRect.left + 8, 8);
    if (left + width > rightLimit) left = rightLimit - width;
    if (left < leftLimit) left = leftLimit;

    pop.style.position = "fixed";
    pop.style.left = Math.round(left) + "px";
    pop.style.width = Math.round(width) + "px";
    pop.style.minWidth = "0px";
    pop.style.maxWidth = Math.round(maxW) + "px";
    pop.style.right = "auto";
    pop.style.zIndex = "260";
    pop.style.maxHeight = Math.round(Math.max(96, maxH)) + "px";
    pop.style.overflow = "auto";
    if (flip) {
      pop.style.top = "auto";
      pop.style.bottom = Math.round(window.innerHeight - rect.top + gap) + "px";
    } else {
      const limit = actionsTop - pad;
      let top = rect.bottom + gap;
      if (top + maxH > limit) top = Math.max(dialogRect.top + pad, limit - maxH);
      if (top + maxH > limit) maxH = Math.max(72, limit - top);
      pop.style.maxHeight = Math.round(Math.max(72, maxH)) + "px";
      pop.style.top = Math.round(top) + "px";
      pop.style.bottom = "auto";
    }
    return true;
  }

  function repositionOpenMenus() {
    document.querySelectorAll(".select-shell.is-open, .date-shell.is-open").forEach((shell) => {
      if (typeof shell._place === "function") shell._place();
    });
  }

  function closeAllDatepickers(except) {
    closeAllMenus(except);
  }

  function chevronIcon() {
    return (
      '<svg class="select-shell__chevron" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">' +
      '<path d="M5 7.5 10 12.5 15 7.5" stroke-linecap="round" stroke-linejoin="round"></path>' +
      "</svg>"
    );
  }

  function enhanceSelect(select) {
    if (select.dataset.enhanced === "1" || select.closest(".select-shell.is-custom")) return;
    select.dataset.enhanced = "1";

    const shell = document.createElement("div");
    shell.className = "select-shell is-custom";
    select.parentNode.insertBefore(shell, select);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "select-shell__btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");

    const menu = document.createElement("div");
    menu.className = "select-menu";
    menu.hidden = true;
    menu.setAttribute("role", "listbox");

    function liveOptions() {
      return Array.from(select.options).map((opt) => ({
        value: opt.value,
        label: opt.textContent.trim(),
        disabled: opt.disabled,
      }));
    }

    function currentLabel() {
      const match = liveOptions().find((o) => o.value === select.value);
      return match ? match.label : "Vyberte";
    }

    function syncLabel() {
      btn.innerHTML =
        '<span class="select-shell__value">' + currentLabel() + "</span>" + chevronIcon();
      menu.querySelectorAll(".select-menu__option").forEach((optBtn) => {
        const selected = optBtn.dataset.value === select.value;
        optBtn.classList.toggle("is-selected", selected);
        optBtn.setAttribute("aria-selected", selected ? "true" : "false");
      });
    }

    function renderMenu() {
      menu.innerHTML = liveOptions()
        .map((opt) => {
          const selected = opt.value === select.value;
          return (
            '<button type="button" class="select-menu__option' +
            (selected ? " is-selected" : "") +
            '" role="option" data-value="' +
            opt.value.replace(/"/g, "&quot;") +
            '" aria-selected="' +
            (selected ? "true" : "false") +
            '"' +
            (opt.disabled ? " disabled" : "") +
            ">" +
            opt.label +
            "</button>"
          );
        })
        .join("");
    }

    function setValue(value) {
      select.value = value;
      syncLabel();
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function placeMenu() {
      shell.classList.remove("is-flip");
      menu.style.cssText = "";
      if (
        placeInModal(shell, menu, btn, {
          prefer: 220,
          maxHeight: 240,
          minWidth: Math.round(btn.getBoundingClientRect().width) || 180,
          minRoom: 112,
        })
      ) {
        return;
      }
      if (menu.parentElement !== shell) shell.appendChild(menu);
      const rect = btn.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const need = Math.min(menu.scrollHeight || 220, 240);
      const flip = spaceBelow < need + 12 && spaceAbove > spaceBelow;
      shell.classList.toggle("is-flip", flip);
      menu.style.maxHeight = Math.min(240, Math.max(120, (flip ? spaceAbove : spaceBelow) - 16)) + "px";
    }

    function open() {
      closeAllMenus(shell);
      renderMenu();
      menu.hidden = false;
      shell.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      placeMenu();
    }

    function close() {
      menu.hidden = true;
      shell.classList.remove("is-open", "is-flip");
      btn.setAttribute("aria-expanded", "false");
      menu.style.cssText = "";
      if (menu.parentElement !== shell) shell.appendChild(menu);
    }

    select.classList.add("select-shell__native");
    select.tabIndex = -1;
    shell.appendChild(btn);
    shell.appendChild(select);
    shell.appendChild(menu);
    syncLabel();

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (shell.classList.contains("is-open")) close();
      else open();
    });

    menu.addEventListener("click", (e) => {
      e.stopPropagation();
      const opt = e.target.closest(".select-menu__option");
      if (!opt || opt.disabled) return;
      setValue(opt.dataset.value);
      close();
    });

    shell._setValue = setValue;
    shell._close = close;
    shell._place = placeMenu;
  }

  function enhanceDateInput(input) {
    if (input.dataset.enhanced === "1") return;
    input.dataset.enhanced = "1";

    const allowPast = input.hasAttribute("data-allow-past");

    const shell = document.createElement("div");
    shell.className = "date-shell";
    input.parentNode.insertBefore(shell, input);

    const hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.name = input.name;
    hidden.value = input.value || "";
    if (input.required) hidden.required = true;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "date-shell__btn";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.innerHTML =
      '<span class="date-shell__value">' +
      formatCZ(hidden.value) +
      "</span>" +
      calendarIcon();

    const pop = document.createElement("div");
    pop.className = "datepicker";
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Výběr data");

    shell.appendChild(btn);
    shell.appendChild(hidden);
    shell.appendChild(pop);
    input.remove();

    let view = parseISO(hidden.value) || startOfDay(new Date());
    const minDate = allowPast ? null : startOfDay(new Date());

    function setValue(iso) {
      hidden.value = iso || "";
      btn.querySelector(".date-shell__value").textContent = formatCZ(hidden.value);
      hidden.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function render() {
      const year = view.getFullYear();
      const month = view.getMonth();
      const first = new Date(year, month, 1, 12);
      const startOffset = (first.getDay() + 6) % 7;
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const selected = hidden.value;

      let days = "";
      for (let i = 0; i < 42; i++) {
        const dayNum = i - startOffset + 1;
        const date = new Date(year, month, dayNum, 12);
        const iso = toISO(date);
        const inMonth = dayNum >= 1 && dayNum <= daysInMonth;
        const disabled = minDate ? date < minDate : false;
        const classes = ["datepicker__day"];
        if (!inMonth) classes.push("is-muted");
        if (iso === selected) classes.push("is-selected");
        if (iso === toISO(startOfDay(new Date()))) classes.push("is-today");
        days +=
          '<button type="button" class="' +
          classes.join(" ") +
          '" data-iso="' +
          iso +
          '"' +
          (disabled ? " disabled" : "") +
          ">" +
          date.getDate() +
          "</button>";
      }

      pop.innerHTML =
        '<div class="datepicker__head">' +
        '<button type="button" class="datepicker__nav" data-nav="-1" aria-label="Předchozí měsíc">‹</button>' +
        '<div class="datepicker__title">' +
        MONTHS[month] +
        " " +
        year +
        "</div>" +
        '<button type="button" class="datepicker__nav" data-nav="1" aria-label="Další měsíc">›</button>' +
        "</div>" +
        '<div class="datepicker__dow">' +
        DOW.map((d) => "<span>" + d + "</span>").join("") +
        "</div>" +
        '<div class="datepicker__grid">' +
        days +
        "</div>" +
        '<div class="datepicker__foot">' +
        '<button type="button" data-action="clear">Vymazat</button>' +
        '<button type="button" data-action="today">Dnes</button>' +
        "</div>";
    }

    function placePop() {
      shell.classList.remove("is-flip");
      pop.style.cssText = "";
      if (
        placeInModal(shell, pop, btn, {
          prefer: 300,
          maxHeight: 320,
          minWidth: 260,
          minRoom: 180,
        })
      ) {
        return;
      }
      if (pop.parentElement !== shell) shell.appendChild(pop);
    }

    function open() {
      closeAllDatepickers(shell);
      view = parseISO(hidden.value) || startOfDay(new Date());
      render();
      pop.hidden = false;
      shell.classList.add("is-open");
      placePop();
    }

    function close() {
      pop.hidden = true;
      shell.classList.remove("is-open", "is-flip");
      pop.style.cssText = "";
      if (pop.parentElement !== shell) shell.appendChild(pop);
    }

    btn.addEventListener("click", () => {
      if (shell.classList.contains("is-open")) close();
      else open();
    });

    pop.addEventListener("click", (e) => {
      e.stopPropagation();
      const nav = e.target.closest("[data-nav]");
      if (nav) {
        view = new Date(view.getFullYear(), view.getMonth() + Number(nav.dataset.nav), 1, 12);
        render();
        placePop();
        return;
      }
      const action = e.target.closest("[data-action]");
      if (action) {
        if (action.dataset.action === "clear") {
          setValue("");
          close();
        } else if (action.dataset.action === "today") {
          const today = toISO(startOfDay(new Date()));
          setValue(today);
          close();
        }
        return;
      }
      const day = e.target.closest(".datepicker__day");
      if (day && !day.disabled) {
        setValue(day.dataset.iso);
        close();
      }
    });

    shell._setDate = setValue;
    shell._getDate = () => hidden.value;
    shell._close = close;
    shell._place = placePop;
  }

  function enhanceForms(root) {
    const scope = root || document;
    scope
      .querySelectorAll(
        ".field select, .bookbar select, .book-modal select, [data-enhance-select]"
      )
      .forEach(enhanceSelect);
    scope
      .querySelectorAll(
        '.field input[type="date"], .bookbar input[type="date"], .book-modal input[type="date"], [data-enhance-date]'
      )
      .forEach(enhanceDateInput);
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".date-shell, .select-shell, .select-menu, .datepicker")) closeAllMenus();
  });

  window.addEventListener("resize", repositionOpenMenus);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", repositionOpenMenus);
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllMenus();
  });

  window.WJForms = { enhanceForms, formatCZ, toISO, parseISO };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => enhanceForms());
  } else {
    enhanceForms();
  }
})();
