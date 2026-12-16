/* Studio MIA — 3kroková rezervace (Služby → Termín → Kontakt) */
(function () {
  var form = document.getElementById("book-form");
  var msg = document.getElementById("book-msg");
  var modal = document.getElementById("book-modal");
  var dialog = modal && modal.querySelector(".book-modal__dialog");
  if (!form || !msg || !modal || !dialog) return;

  var formError = document.getElementById("booking-error");
  var formDone = document.getElementById("booking-done");
  var bookSubmit = document.getElementById("book-submit");
  var bookNext = document.getElementById("book-next");
  var bookBack = document.getElementById("book-back");
  var serviceBoard = document.getElementById("service-board");
  var pickEstimate = document.getElementById("service-estimate");
  var stepLabel = document.getElementById("book-step-label");
  var steps = Array.prototype.slice.call(form.querySelectorAll("[data-book-step]"));
  var stepDots = Array.prototype.slice.call(modal.querySelectorAll("[data-step-dot]"));

  var currentStep = 1;
  var lastTrigger = null;
  var lockedScrollY = 0;
  var submitting = false;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(name) {
    return form.querySelector('[name="' + name + '"]');
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function isoFromDate(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function todayISO() {
    return isoFromDate(new Date());
  }

  function soonISO() {
    var closed = (window.SALON && SALON.closedDays) || [];
    var d = new Date();
    var i;
    for (i = 0; i < 14; i += 1) {
      d.setDate(d.getDate() + 1);
      if (closed.indexOf(d.getDay()) === -1) return isoFromDate(d);
    }
    return isoFromDate(d);
  }

  function slotsFor(iso) {
    var salon = window.SALON || {};
    var source = salon.demo === false && salon.availability ? salon.availability : salon.slots || [];
    if (!iso) return [];
    var parts = iso.split("-").map(Number);
    var day = new Date(parts[0], parts[1] - 1, parts[2], 12).getDay();
    if ((salon.closedDays || []).indexOf(day) !== -1) return [];
    var list = source.slice();
    if (iso === todayISO()) {
      var now = new Date();
      var cur = pad(now.getHours()) + ":" + pad(now.getMinutes());
      list = list.filter(function (slot) {
        return slot > cur;
      });
    }
    return list;
  }

  function formatCZ(iso) {
    if (window.WJForms && WJForms.formatCZ) return WJForms.formatCZ(iso);
    return iso ? iso.split("-").reverse().join(".") : "";
  }

  function labelOf(field) {
    if (!field || field.tagName !== "SELECT") return field ? field.value : "";
    var opt = field.options[field.selectedIndex];
    return opt ? opt.text : "";
  }

  function selectedServiceIds() {
    return Array.prototype.slice
      .call(form.querySelectorAll('input[name="services"]:checked'))
      .map(function (box) {
        return box.value;
      });
  }

  function syncServicePick() {
    var ids = selectedServiceIds();
    var info = window.SalonCatalog ? SalonCatalog.estimate(ids) : { count: 0, names: [], total: 0, minutes: 0 };
    form.querySelectorAll(".service-board__row").forEach(function (row) {
      var box = row.querySelector('input[name="services"]');
      row.classList.toggle("is-checked", Boolean(box && box.checked));
    });
    if (pickEstimate) {
      if (!info.count) {
        pickEstimate.hidden = true;
        pickEstimate.textContent = "";
      } else {
        pickEstimate.hidden = false;
        pickEstimate.textContent =
          (info.count === 1 ? info.names[0] : info.count + " služeb") +
          " · " +
          (window.SalonCatalog ? SalonCatalog.moneySum(info.total) : "") +
          " · " +
          (window.SalonCatalog ? SalonCatalog.durationLabel(info.minutes) : "");
      }
    }
    if (serviceBoard) serviceBoard.classList.toggle("has-selection", info.count > 0);
  }

  function setServices(ids, mode) {
    var wanted = {};
    (ids || []).forEach(function (id) {
      wanted[id] = true;
    });
    form.querySelectorAll('input[name="services"]').forEach(function (box) {
      if (mode === "add") {
        if (wanted[box.value]) box.checked = true;
      } else {
        box.checked = Boolean(wanted[box.value]);
      }
    });
    syncServicePick();
  }

  function setSelect(name, value) {
    var field = name === "stylist" ? document.getElementById("book-stylist") : el(name);
    if (!field) return;
    var shell = field.closest(".select-shell");
    if (shell && typeof shell._setValue === "function") {
      shell._setValue(value);
      return;
    }
    field.value = value;
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function initDateDefault() {
    var date = el("date");
    if (!date) return;
    var shell = date.closest(".date-shell");
    if (shell && typeof shell._setDate === "function") {
      if (!date.value) shell._setDate(soonISO());
      return;
    }
    if (!date.value) date.value = soonISO();
    if ("min" in date) date.min = todayISO();
  }

  function clearFieldErrors() {
    form.querySelectorAll(".is-invalid").forEach(function (node) {
      node.classList.remove("is-invalid");
    });
    if (serviceBoard) serviceBoard.classList.remove("is-invalid");
  }

  function parkMessage(node) {
    var body = form.querySelector(".book-modal__body");
    if (body && node && node.parentElement !== body) body.appendChild(node);
  }

  function placeMessage(node, field) {
    if (!node) return;
    var host = null;
    if (field === serviceBoard) host = serviceBoard;
    else if (field) host = field.closest(".book-modal__field") || field;
    if (host) host.insertAdjacentElement("afterend", node);
    else parkMessage(node);
  }

  function showMsg(text, field) {
    clearFieldErrors();
    msg.hidden = !text;
    msg.textContent = text || "";
    form.classList.toggle("has-error", Boolean(text));
    if (!text) {
      parkMessage(msg);
      return;
    }
    placeMessage(msg, field);
    if (!field) return;
    if (field === serviceBoard) {
      serviceBoard.classList.add("is-invalid");
      return;
    }
    field.classList.add("is-invalid");
    var shell = field.closest(".select-shell, .date-shell");
    var trigger = shell && shell.querySelector("button");
    if (trigger) {
      trigger.classList.add("is-invalid");
      trigger.focus();
    } else if (typeof field.focus === "function") {
      field.focus();
    }
  }

  function showFieldError(text, field) {
    clearFieldErrors();
    if (formError) {
      formError.hidden = !text;
      formError.textContent = text || "";
      if (!text) parkMessage(formError);
      else placeMessage(formError, field);
    }
    if (!field) return;
    field.classList.add("is-invalid");
    if (typeof field.focus === "function") field.focus();
  }

  function focusableIn(root) {
    return Array.prototype.slice
      .call(
        root.querySelectorAll(
          'a[href], button:not([disabled]):not([hidden]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      .filter(function (node) {
        if (node.closest("[hidden]")) return false;
        if (node.tabIndex < 0) return false;
        if (node.classList.contains("select-shell__native")) return false;
        if (node.getAttribute("aria-hidden") === "true") return false;
        var style = window.getComputedStyle(node);
        return style.display !== "none" && style.visibility !== "hidden";
      });
  }

  function closeOpenMenus() {
    var open = modal.querySelector(".select-shell.is-open, .date-shell.is-open");
    if (!open) return false;
    if (typeof open._close === "function") open._close();
    else {
      open.classList.remove("is-open");
      var pop = open.querySelector(".select-menu, .datepicker");
      if (pop) pop.hidden = true;
      var btn = open.querySelector("button");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }
    return true;
  }

  function fitDialogViewport() {
    var vv = window.visualViewport;
    if (!vv || !modal.classList.contains("is-open")) {
      modal.style.top = "";
      modal.style.height = "";
      modal.style.bottom = "";
      dialog.style.maxHeight = "";
      return;
    }
    var keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    if (keyboard > 80) {
      modal.style.top = vv.offsetTop + "px";
      modal.style.height = vv.height + "px";
      modal.style.bottom = "auto";
      dialog.style.maxHeight = Math.max(240, Math.round(vv.height - 12)) + "px";
    } else {
      modal.style.top = "";
      modal.style.height = "";
      modal.style.bottom = "";
      dialog.style.maxHeight = "";
    }
  }

  function setStep(step, opts) {
    opts = opts || {};
    closeOpenMenus();
    currentStep = step;
    steps.forEach(function (panel) {
      var n = Number(panel.getAttribute("data-book-step"));
      var active = n === step;
      panel.hidden = !active;
      panel.classList.toggle("is-active", active);
    });
    stepDots.forEach(function (dot) {
      var n = Number(dot.getAttribute("data-step-dot"));
      dot.classList.toggle("is-active", n === step);
      dot.classList.toggle("is-done", n < step);
      dot.setAttribute("aria-current", n === step ? "step" : "false");
    });
    if (stepLabel) {
      stepLabel.textContent =
        step === 1 ? "Krok 1 · Služby" : step === 2 ? "Krok 2 · Termín" : "Krok 3 · Kontakt";
    }
    if (bookBack) bookBack.hidden = step === 1 || form.classList.contains("is-done");
    if (bookNext) {
      bookNext.hidden = step === 3 || form.classList.contains("is-done");
      bookNext.textContent = "Pokračovat";
    }
    if (bookSubmit) bookSubmit.hidden = step !== 3 || form.classList.contains("is-done");

    var body = form.querySelector(".book-modal__body");
    if (body) body.scrollTop = 0;

    if (!opts.silent) {
      requestAnimationFrame(function () {
        var panel = form.querySelector('[data-book-step="' + step + '"]');
        var focusTarget = null;
        if (step === 1) {
          focusTarget =
            (serviceBoard && serviceBoard.querySelector(".service-board__row.is-checked")) ||
            (serviceBoard && serviceBoard.querySelector(".service-board__row")) ||
            bookNext;
        } else if (step === 2) {
          var stylistShell = form.querySelector("#book-stylist") && form.querySelector("#book-stylist").closest(".select-shell");
          focusTarget = (stylistShell && stylistShell.querySelector("button")) || bookNext;
        } else {
          focusTarget = el("name") || bookSubmit;
        }
        if (focusTarget && typeof focusTarget.focus === "function") focusTarget.focus();
      });
    }
  }

  function validateStep(step) {
    showMsg("");
    showFieldError("");
    if (step === 1) {
      if (!selectedServiceIds().length) {
        showMsg("Vyberte alespoň jednu službu.", serviceBoard);
        return false;
      }
      return true;
    }
    if (step === 2) {
      var date = el("date");
      var time = el("time");
      if (!date || !date.value) {
        showMsg("Zvolte datum.", date);
        return false;
      }
      if (date.value < todayISO()) {
        showMsg("Datum musí být dnes nebo později.", date);
        return false;
      }
      var open = slotsFor(date.value);
      if (!open.length) {
        showMsg("V tento den nemáme volný termín. Zavolejte, nebo zvolte jiný den.", date);
        return false;
      }
      if (!time || !time.value) {
        showMsg("Vyberte čas.", time);
        return false;
      }
      if (open.indexOf(time.value) === -1) {
        showMsg("Tento čas už dnes nejde. Zvolte pozdější.", time);
        return false;
      }
      return true;
    }
    if (step === 3) {
      var name = el("name");
      var email = el("email");
      var phone = el("phone");
      if (!name || !name.value.trim()) {
        showFieldError("Doplňte jméno.", name);
        return false;
      }
      if (!email || !email.value.trim() || !email.checkValidity()) {
        showFieldError("Doplňte platný e-mail.", email);
        return false;
      }
      if (!phone || !phone.value.trim()) {
        showFieldError("Doplňte telefon.", phone);
        return false;
      }
      return true;
    }
    return true;
  }

  function resetDoneState() {
    form.classList.remove("is-done");
    submitting = false;
    if (formDone) {
      formDone.hidden = true;
      formDone.textContent = "";
    }
    if (formError) formError.hidden = true;
    if (bookSubmit) {
      bookSubmit.disabled = false;
      bookSubmit.textContent = "Odeslat rezervaci";
    }
    steps.forEach(function (panel) {
      panel.hidden = false;
    });
  }

  function openBookModal(opts) {
    opts = opts || {};
    lastTrigger = opts.trigger || document.activeElement;
    lockedScrollY = window.scrollY || window.pageYOffset || 0;
    resetDoneState();
    showMsg("");
    showFieldError("");
    if (opts.resetServices) setServices([], "set");
    if (opts.service) setServices([opts.service], opts.addService ? "add" : "set");
    if (opts.stylist) setSelect("stylist", opts.stylist);
    initDateDefault();

    document.body.classList.add("modal-open");
    document.body.style.top = "-" + lockedScrollY + "px";
    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("is-open");
    fitDialogViewport();

    if (window.WJForms && typeof WJForms.enhanceForms === "function") {
      WJForms.enhanceForms(modal);
    }
    syncServicePick();

    var startStep = opts.service || selectedServiceIds().length ? 1 : 1;
    if (opts.jumpTerm && selectedServiceIds().length) startStep = 2;
    setStep(startStep, { silent: true });

    function focusInside() {
      var closeBtn = modal.querySelector(".book-modal__close");
      var target = closeBtn;
      if (opts.service || selectedServiceIds().length) {
        var checked = serviceBoard && serviceBoard.querySelector(".service-board__row.is-checked");
        target = checked || bookNext || closeBtn;
      }
      if (!target || typeof target.focus !== "function") return;
      try {
        target.focus({ preventScroll: true });
      } catch (err) {
        target.focus();
      }
    }
    focusInside();
    requestAnimationFrame(focusInside);
  }

  function closeBookModal() {
    closeOpenMenus();
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    document.body.style.top = "";
    fitDialogViewport();
    window.scrollTo(0, lockedScrollY);
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      try {
        lastTrigger.focus({ preventScroll: true });
      } catch (err) {
        lastTrigger.focus();
      }
    }
    lastTrigger = null;
  }

  function submitBooking() {
    if (submitting || form.classList.contains("is-done")) return;
    if (!validateStep(1)) {
      setStep(1);
      return;
    }
    if (!validateStep(2)) {
      setStep(2);
      return;
    }
    if (!validateStep(3)) {
      setStep(3);
      return;
    }

    submitting = true;
    if (bookSubmit) {
      bookSubmit.disabled = true;
      bookSubmit.textContent = "Odesílám…";
    }

    var stylist = document.getElementById("book-stylist");
    var info = SalonCatalog.estimate(selectedServiceIds());
    var payload = {
      services: info.names,
      estimate: SalonCatalog.moneySum(info.total) + " · " + SalonCatalog.durationLabel(info.minutes),
      stylist: stylist && stylist.value ? labelOf(stylist) : "Kdokoli podle termínu",
      date: el("date").value,
      time: el("time").value,
      name: el("name").value.trim(),
      email: el("email").value.trim(),
      phone: el("phone").value.trim(),
      note: (el("note").value || "").trim(),
    };

    try {
      var key = "wj-mia-bookings";
      var all = JSON.parse(localStorage.getItem(key) || "[]");
      all.unshift(payload);
      localStorage.setItem(key, JSON.stringify(all.slice(0, 30)));
    } catch (err) {}

    form.classList.add("is-done");
    steps.forEach(function (panel) {
      panel.hidden = true;
    });
    if (bookNext) bookNext.hidden = true;
    if (bookBack) bookBack.hidden = true;
    if (bookSubmit) bookSubmit.hidden = true;
    showMsg("");
    showFieldError("");

    var who = stylist && stylist.value ? ", " + labelOf(stylist).split(" · ")[0] : "";
    var when =
      info.names.join(" + ") +
      ", " +
      formatCZ(payload.date) +
      " v " +
      payload.time +
      who +
      " · " +
      payload.estimate;
    formDone.hidden = false;
    formDone.textContent =
      window.SALON && SALON.demo !== false
        ? "Děkujeme. Rezervaci jsme přijali (ukázka): " + when + "."
        : "Rezervace odeslána: " + when + ". Ozveme se na " + payload.phone + ".";
  }

  if (serviceBoard) {
    serviceBoard.addEventListener("change", function () {
      syncServicePick();
      if (!msg.hidden) showMsg("");
    });
  }

  form.addEventListener("change", function (e) {
    var name = e.target && e.target.name;
    if (name !== "date" && name !== "time") {
      if (!msg.hidden) showMsg("");
      return;
    }
    var date = el("date");
    if (!date || !date.value) {
      showMsg("");
      return;
    }
    if (date.value < todayISO()) {
      showMsg("Datum musí být dnes nebo později.", date);
      return;
    }
    var open = slotsFor(date.value);
    if (!open.length) {
      showMsg("V tento den nemáme volný termín. Zavolejte, nebo zvolte jiný den.", date);
      return;
    }
    var time = el("time");
    if (time && time.value && open.indexOf(time.value) === -1) {
      showMsg("Tento čas už dnes nejde. Zvolte pozdější.", time);
      return;
    }
    showMsg("");
  });

  if (bookNext) {
    bookNext.addEventListener("click", function () {
      if (!validateStep(currentStep)) return;
      setStep(Math.min(3, currentStep + 1));
    });
  }

  if (bookBack) {
    bookBack.addEventListener("click", function () {
      showMsg("");
      showFieldError("");
      setStep(Math.max(1, currentStep - 1));
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (currentStep < 3) {
      if (!validateStep(currentStep)) return;
      setStep(currentStep + 1);
      return;
    }
    submitBooking();
  });

  modal.querySelectorAll("[data-close-book]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      closeBookModal();
    });
  });

  document.addEventListener(
    "keydown",
    function (e) {
      if (!modal.classList.contains("is-open")) return;

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (closeOpenMenus()) return;
        closeBookModal();
        return;
      }

      if (e.key !== "Tab") return;
      var nodes = focusableIn(dialog);
      if (!nodes.length) return;
      e.preventDefault();
      var index = nodes.indexOf(document.activeElement);
      var nextIndex;
      if (e.shiftKey) nextIndex = index <= 0 ? nodes.length - 1 : index - 1;
      else nextIndex = index < 0 || index >= nodes.length - 1 ? 0 : index + 1;
      nodes[nextIndex].focus();
    },
    true
  );

  document.addEventListener("click", function (e) {
    var openBtn = e.target.closest("[data-open-book]");
    if (openBtn) {
      e.preventDefault();
      openBookModal({ trigger: openBtn, resetServices: true });
      return;
    }
    var serviceBtn = e.target.closest("[data-book-service]");
    if (serviceBtn) {
      e.preventDefault();
      openBookModal({
        trigger: serviceBtn,
        service: serviceBtn.getAttribute("data-book-service"),
      });
      return;
    }
    var stylistBtn = e.target.closest("[data-book-stylist]");
    if (stylistBtn) {
      e.preventDefault();
      openBookModal({
        trigger: stylistBtn,
        stylist: stylistBtn.getAttribute("data-book-stylist"),
        resetServices: false,
      });
    }
  });

  window.MiaBook = { open: openBookModal, close: closeBookModal, setStep: setStep };

  queueMicrotask(function () {
    initDateDefault();
    syncServicePick();
    setStep(1, { silent: true });
  });
  setTimeout(initDateDefault, 0);

  /* Page chrome: nav, smooth anchors, section reveal */
  var topBar = document.querySelector(".top");
  var banner = document.querySelector(".demo-banner");
  if (banner) {
    var syncBanner = function () {
      document.documentElement.style.setProperty("--banner-h", banner.offsetHeight + "px");
    };
    syncBanner();
    window.addEventListener("resize", syncBanner);
  }

  var navToggle = document.querySelector(".nav-toggle");
  var siteNav = document.getElementById("site-nav");
  if (topBar && navToggle && siteNav) {
    function setNav(open) {
      topBar.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      var label = navToggle.querySelector(".nav-toggle__label");
      if (label) label.textContent = open ? "Zavřít" : "Menu";
    }
    navToggle.addEventListener("click", function () {
      setNav(!topBar.classList.contains("is-open"));
    });
    siteNav.addEventListener("click", function (e) {
      if (e.target.closest("a, [data-open-book]")) setNav(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.classList.contains("is-open")) setNav(false);
    });
    document.addEventListener("click", function (e) {
      if (!topBar.contains(e.target)) setNav(false);
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = link.getAttribute("href");
      if (!id || id === "#") return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var behavior = reduceMotion ? "auto" : "smooth";
      if (target.id === "uvod") {
        window.scrollTo({ top: 0, behavior: behavior });
      } else {
        var heading = target.querySelector(".eyebrow") || target.querySelector("h2") || target;
        heading.scrollIntoView({ behavior: behavior, block: "start" });
      }
      if (history.replaceState) history.replaceState(null, "", id);
    });
  });

  var priceTabs = Array.prototype.slice.call(document.querySelectorAll("[data-price-tab]"));
  function selectPriceTab(btn) {
    var tab = btn.getAttribute("data-price-tab") || "all";
    priceTabs.forEach(function (b) {
      var active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
      b.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll("#price-board .price-item").forEach(function (item) {
      item.hidden = tab !== "all" && item.getAttribute("data-cat") !== tab;
    });
  }
  priceTabs.forEach(function (btn, index) {
    btn.addEventListener("click", function () {
      selectPriceTab(btn);
    });
    btn.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = priceTabs[(index + 1) % priceTabs.length];
      if (e.key === "ArrowLeft" || e.key === "ArrowUp")
        next = priceTabs[(index - 1 + priceTabs.length) % priceTabs.length];
      if (e.key === "Home") next = priceTabs[0];
      if (e.key === "End") next = priceTabs[priceTabs.length - 1];
      if (!next || next === btn) return;
      e.preventDefault();
      selectPriceTab(next);
      next.focus();
    });
  });

  var dialogBody = form.querySelector(".book-modal__body");
  if (dialogBody) {
    dialogBody.addEventListener(
      "scroll",
      function () {
        closeOpenMenus();
      },
      { passive: true }
    );
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitDialogViewport);
    window.visualViewport.addEventListener("scroll", fitDialogViewport);
  }

  if (!reduceMotion && "IntersectionObserver" in window) {
    var viewH = window.innerHeight || 800;
    document.querySelectorAll(".section").forEach(function (section) {
      var rect = section.getBoundingClientRect();
      var alreadyIn = rect.top < viewH * 0.92 && rect.bottom > 80;
      if (alreadyIn) section.classList.add("is-in");
      else section.classList.add("reveal");
    });
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    document.querySelectorAll(".reveal").forEach(function (node) {
      io.observe(node);
    });
  }

  var looks = document.querySelectorAll(".look");
  if (looks.length) {
    if ("IntersectionObserver" in window) {
      var lookIo = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-ready");
            lookIo.unobserve(entry.target);
          });
        },
        { rootMargin: "180px 0px" }
      );
      Array.prototype.forEach.call(looks, function (node) {
        lookIo.observe(node);
      });
    } else {
      Array.prototype.forEach.call(looks, function (node) {
        node.classList.add("is-ready");
      });
    }
  }
})();
