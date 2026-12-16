(function () {
  var DEMO_PASSWORD = "mia";
  var AUTH_KEY = "mia-admin-auth";

  var loginView = document.getElementById("login-view");
  var appView = document.getElementById("app-view");
  var loginForm = document.getElementById("login-form");
  var loginError = document.getElementById("login-error");
  var logoutBtn = document.getElementById("logout-btn");
  var saveBtn = document.getElementById("save-btn");
  var resetBtn = document.getElementById("reset-btn");
  var saveStatus = document.getElementById("save-status");
  var pageTitle = document.getElementById("page-title");
  var pageEyebrow = document.getElementById("page-eyebrow");

  var noticesList = document.getElementById("notices-list");
  var pricesRows = document.getElementById("prices-rows");
  var teamList = document.getElementById("team-list");
  var personModal = document.getElementById("person-modal");
  var personForm = document.getElementById("person-form");
  var personPhotoFile = document.getElementById("person-photo-file");
  var personPhotoPreview = document.getElementById("person-photo-preview");
  var personPhotoInitials = document.getElementById("person-photo-initials");
  var personPhotoClear = document.getElementById("person-photo-clear");

  var titles = {
    notices: { title: "Informace", eyebrow: "Web" },
    prices: { title: "Ceník", eyebrow: "Služby" },
    team: { title: "Tým", eyebrow: "Salon" },
  };

  var state = {
    notices: [],
    services: [],
    people: [],
  };

  var modalDraft = { photoData: "" };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function uid(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 8);
  }

  function readPhotoFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type)) {
        reject(new Error("Vyberte JPG, PNG nebo WebP."));
        return;
      }
      if (file.size > 2.5 * 1024 * 1024) {
        reject(new Error("Foto je moc velké (max cca 2 MB)."));
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 720;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Foto se nepodařilo načíst."));
      };
      img.src = url;
    });
  }

  function setPreview(el, initialsEl, photoData, initials) {
    if (!el) return;
    if (photoData) {
      el.classList.add("has-photo");
      el.style.backgroundImage =
        'linear-gradient(180deg, transparent 55%, rgba(246,241,234,0.35)),url("' + photoData + '")';
      el.style.backgroundSize = "cover";
      el.style.backgroundPosition = "center 18%";
    } else {
      el.classList.remove("has-photo");
      el.style.backgroundImage = "";
      el.style.backgroundSize = "";
      el.style.backgroundPosition = "";
    }
    if (initialsEl) initialsEl.textContent = initials || "?";
  }

  function pf(name) {
    return personForm.elements.namedItem(name);
  }

  function openPersonModal() {
    modalDraft = { photoData: "" };
    personForm.reset();
    pf("onTeam").checked = true;
    pf("bookable").checked = true;
    pf("ctaLabel").value = "Objednat →";
    pf("cta").value = "book";
    setPreview(personPhotoPreview, personPhotoInitials, "", "?");
    personPhotoClear.hidden = true;
    personPhotoFile.value = "";
    personModal.hidden = false;
    document.body.classList.add("modal-open");
    enhanceControls(personModal);
    pf("name").focus();
  }

  function closePersonModal() {
    personModal.hidden = true;
    document.body.classList.remove("modal-open");
    modalDraft = { photoData: "" };
    personForm.reset();
    personPhotoFile.value = "";
  }

  function showStatus(message, isError) {
    saveStatus.hidden = false;
    saveStatus.textContent = message;
    saveStatus.classList.toggle("is-error", !!isError);
    window.clearTimeout(showStatus._t);
    showStatus._t = window.setTimeout(function () {
      saveStatus.hidden = true;
    }, 3200);
  }

  function isAuthed() {
    return sessionStorage.getItem(AUTH_KEY) === "1";
  }

  function setAuth(on) {
    if (on) sessionStorage.setItem(AUTH_KEY, "1");
    else sessionStorage.removeItem(AUTH_KEY);
  }

  function showApp() {
    loginView.hidden = true;
    appView.hidden = false;
  }

  function showLogin() {
    appView.hidden = true;
    loginView.hidden = false;
  }

  function hydrateFromStore() {
    var defaults = window.SalonStore.defaults();
    var stored = window.SalonStore.load() || {};
    state.notices = (stored.notices || defaults.notices || []).map(function (n) {
      return Object.assign({}, n);
    });
    state.services = (stored.services || defaults.services || []).map(function (s) {
      return Object.assign({}, s);
    });
    state.people = (stored.people || defaults.people || []).map(function (p) {
      return Object.assign({}, p);
    });
  }

  function enhanceControls(root) {
    if (window.WJForms && typeof window.WJForms.enhanceForms === "function") {
      window.WJForms.enhanceForms(root || document);
    }
  }

  function collectFromDom() {
    state.notices = Array.prototype.map.call(noticesList.querySelectorAll("[data-notice]"), function (card) {
      var fromInput = card.querySelector('[name="from"]');
      return {
        id: card.dataset.id,
        tone: card.querySelector('[name="tone"]').value,
        kicker: card.querySelector('[name="kicker"]').value.trim(),
        title: card.querySelector('[name="title"]').value.trim(),
        text: card.querySelector('[name="text"]').value.trim(),
        from: fromInput ? fromInput.value : "",
        active: card.querySelector('[name="active"]').checked,
      };
    });

    state.services = Array.prototype.map.call(pricesRows.querySelectorAll("tr[data-service]"), function (row) {
      var base = state.services.find(function (s) {
        return s.id === row.dataset.id;
      }) || { id: row.dataset.id, cat: "pece" };
      return Object.assign({}, base, {
        name: row.querySelector('[name="name"]').value.trim(),
        minutes: Number(row.querySelector('[name="minutes"]').value) || 0,
        from: Number(row.querySelector('[name="from"]').value) || 0,
        detail: row.querySelector('[name="detail"]').value.trim(),
      });
    });

    state.people = Array.prototype.map.call(teamList.querySelectorAll("[data-person]"), function (card) {
      var base = state.people.find(function (p) {
        return p.id === card.dataset.id;
      }) || {};
      var name = card.querySelector('[name="name"]').value.trim();
      var photoData = card._photoData || base.photoData || "";
      var photoSelect = card.querySelector('[name="photo"]');
      var photo = photoData ? "custom" : photoSelect ? photoSelect.value : base.photo || "tym";
      return Object.assign({}, base, {
        id: card.dataset.id,
        name: name,
        note: card.querySelector('[name="note"]').value.trim(),
        role: card.querySelector('[name="role"]').value.trim(),
        bio: card.querySelector('[name="bio"]').value.trim(),
        initials: card.querySelector('[name="initials"]').value.trim() || (name ? name.charAt(0) : "?"),
        photo: photo,
        photoData: photoData,
        bookable: card.querySelector('[name="bookable"]').checked,
        onTeam: card.querySelector('[name="onTeam"]').checked,
        cta: card.querySelector('[name="cta"]').value,
        ctaLabel: card.querySelector('[name="ctaLabel"]').value.trim(),
      });
    });
  }

  function renderNotices() {
    if (!state.notices.length) {
      noticesList.innerHTML = '<p class="hint">Zatím žádná hláška. Přidejte třeba zavření o svátcích.</p>';
      return;
    }
    noticesList.innerHTML = state.notices
      .map(function (notice) {
        return (
          '<article class="card" data-notice data-id="' +
          esc(notice.id) +
          '"><div class="card__head"><h2 class="card__title">' +
          esc(notice.title || "Nová informace") +
          '</h2><button type="button" class="btn btn--danger btn--sm" data-remove-notice>Smazat</button></div><div class="card__grid card__grid--2"><label class="field">Nadpis<input name="title" value="' +
          esc(notice.title || "") +
          '"></label><label class="field">Kicker<input name="kicker" value="' +
          esc(notice.kicker || "") +
          '" placeholder="Otevírací doba"></label><label class="field">Tón<select name="tone"><option value="info"' +
          (notice.tone === "info" ? " selected" : "") +
          '>Info</option><option value="warn"' +
          (notice.tone === "warn" ? " selected" : "") +
          '>Upozornění</option><option value="ok"' +
          (notice.tone === "ok" ? " selected" : "") +
          '>Dobrá zpráva</option></select></label><label class="field">Platí od<input name="from" type="date" data-allow-past value="' +
          esc(notice.from || "") +
          '"></label><label class="field field--check"><input type="checkbox" name="active"' +
          (notice.active !== false ? " checked" : "") +
          '> Zobrazit na webu</label></div><label class="field">Text<textarea name="text" rows="3">' +
          esc(notice.text || "") +
          "</textarea></label></article>"
        );
      })
      .join("");
  }

  function renderPrices() {
    pricesRows.innerHTML = state.services
      .map(function (service) {
        return (
          '<tr data-service data-id="' +
          esc(service.id) +
          '"><td><input name="name" value="' +
          esc(service.name || "") +
          '"></td><td class="cell-min"><input name="minutes" type="number" min="0" step="5" value="' +
          esc(service.minutes || 0) +
          '"></td><td class="cell-price"><input name="from" type="number" min="0" step="10" value="' +
          esc(service.from || 0) +
          '"></td><td><textarea name="detail" rows="2">' +
          esc(service.detail || "") +
          "</textarea></td></tr>"
        );
      })
      .join("");
  }

  function renderTeam() {
    if (!state.people.length) {
      teamList.innerHTML = '<p class="hint">Zatím nikdo. Přidejte prvního člena týmu.</p>';
      return;
    }
    teamList.innerHTML = state.people
      .map(function (person) {
        var hasCustom = !!(person.photoData && String(person.photoData).indexOf("data:image") === 0);
        var previewStyle = hasCustom
          ? ' style="background-image:linear-gradient(180deg, transparent 55%, rgba(246,241,234,0.35)),url(\'' +
            String(person.photoData).replace(/'/g, "%27") +
            "');background-size:cover;background-position:center 18%\""
          : "";
        return (
          '<article class="card" data-person data-id="' +
          esc(person.id) +
          '"><div class="card__head"><h2 class="card__title">' +
          esc(person.name || "Člen týmu") +
          '</h2><button type="button" class="btn btn--danger btn--sm" data-remove-person>Smazat</button></div><div class="photo-field"><div class="photo-field__preview' +
          (hasCustom ? " has-photo" : "") +
          '"' +
          previewStyle +
          ' data-preview><span>' +
          esc(person.initials || "?") +
          '</span></div><div class="photo-field__actions"><label class="field">Vlastní foto<input type="file" data-photo-input accept="image/jpeg,image/png,image/webp"></label><p class="hint">' +
          (hasCustom ? "Vlastní foto je nastavené." : "Nebo použijte výchozí styl níže.") +
          '</p>' +
          (hasCustom
            ? '<button type="button" class="btn btn--ghost btn--sm" data-clear-photo>Odstranit foto</button>'
            : "") +
          '</div></div><div class="card__grid card__grid--3"><label class="field">Jméno<input name="name" value="' +
          esc(person.name || "") +
          '"></label><label class="field">Poznámka v rezervaci<input name="note" value="' +
          esc(person.note || "") +
          '"></label><label class="field">Iniciály<input name="initials" maxlength="2" value="' +
          esc(person.initials || "") +
          '"></label></div><div class="card__grid card__grid--2"><label class="field">Role na kartě<input name="role" value="' +
          esc(person.role || "") +
          '"></label><label class="field">Text tlačítka<input name="ctaLabel" value="' +
          esc(person.ctaLabel || "") +
          '"></label><label class="field">Výchozí styl<select name="photo"' +
          (hasCustom ? " disabled" : "") +
          '><option value="mila"' +
          (person.photo === "mila" ? " selected" : "") +
          '>Míla</option><option value="michaela"' +
          (person.photo === "michaela" ? " selected" : "") +
          '>Michaela</option><option value="anastazie"' +
          (person.photo === "anastazie" ? " selected" : "") +
          '>Anastázie</option><option value="bara"' +
          (person.photo === "bara" ? " selected" : "") +
          '>Bára</option><option value="nehty"' +
          (person.photo === "nehty" ? " selected" : "") +
          '>Nehty</option><option value="kosmetika"' +
          (person.photo === "kosmetika" ? " selected" : "") +
          '>Kosmetika</option><option value="pedikura"' +
          (person.photo === "pedikura" || !person.photo || person.photo === "custom" ? " selected" : "") +
          '>Pedikúra</option></select></label><label class="field">CTA<select name="cta"><option value="book"' +
          (person.cta !== "tel" ? " selected" : "") +
          '>Rezervace</option><option value="tel"' +
          (person.cta === "tel" ? " selected" : "") +
          '>Telefon</option></select></label></div><label class="field">Bio<textarea name="bio" rows="3">' +
          esc(person.bio || "") +
          '</textarea></label><div class="card__grid card__grid--2"><label class="field field--check"><input type="checkbox" name="onTeam"' +
          (person.onTeam !== false ? " checked" : "") +
          '> Na webu v týmu</label><label class="field field--check"><input type="checkbox" name="bookable"' +
          (person.bookable ? " checked" : "") +
          "> Volitelný v rezervaci</label></div></article>"
        );
      })
      .join("");

    Array.prototype.forEach.call(teamList.querySelectorAll("[data-person]"), function (card) {
      var person = state.people.find(function (p) {
        return p.id === card.dataset.id;
      });
      card._photoData = person && person.photoData ? person.photoData : "";
    });
  }

  function renderAll() {
    renderNotices();
    renderPrices();
    renderTeam();
    enhanceControls(appView);
  }

  function switchTab(tab) {
    document.querySelectorAll(".shell-link").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.dataset.tab === tab);
    });
    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      panel.hidden = panel.id !== "tab-" + tab;
    });
    var meta = titles[tab] || titles.notices;
    pageTitle.textContent = meta.title;
    pageEyebrow.textContent = meta.eyebrow;
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var password = new FormData(loginForm).get("password");
    if (String(password) === DEMO_PASSWORD) {
      setAuth(true);
      loginError.hidden = true;
      loginForm.reset();
      hydrateFromStore();
      renderAll();
      showApp();
    } else {
      loginError.hidden = false;
    }
  });

  logoutBtn.addEventListener("click", function () {
    setAuth(false);
    showLogin();
  });

  document.querySelectorAll(".shell-link").forEach(function (btn) {
    btn.addEventListener("click", function () {
      collectFromDom();
      switchTab(btn.dataset.tab);
      renderAll();
    });
  });

  document.getElementById("notice-add").addEventListener("click", function () {
    collectFromDom();
    state.notices.unshift({
      id: uid("notice"),
      tone: "warn",
      kicker: "Otevírací doba",
      title: "Nová informace",
      text: "",
      from: "",
      active: true,
    });
    renderNotices();
    enhanceControls(noticesList);
  });

  document.getElementById("person-add").addEventListener("click", function () {
    collectFromDom();
    openPersonModal();
  });

  personModal.querySelectorAll("[data-close-modal]").forEach(function (el) {
    el.addEventListener("click", closePersonModal);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !personModal.hidden) closePersonModal();
  });

  pf("name").addEventListener("input", function () {
    var name = pf("name").value.trim();
    if (!pf("initials").value.trim() && name) {
      personPhotoInitials.textContent = name.charAt(0).toUpperCase();
    }
  });

  pf("initials").addEventListener("input", function () {
    personPhotoInitials.textContent = pf("initials").value.trim() || "?";
  });

  personPhotoFile.addEventListener("change", function () {
    var file = personPhotoFile.files && personPhotoFile.files[0];
    if (!file) return;
    readPhotoFile(file)
      .then(function (dataUrl) {
        modalDraft.photoData = dataUrl;
        setPreview(
          personPhotoPreview,
          personPhotoInitials,
          dataUrl,
          pf("initials").value.trim() || pf("name").value.trim().charAt(0) || "?"
        );
        personPhotoClear.hidden = false;
      })
      .catch(function (err) {
        showStatus(err.message || "Foto se nepodařilo nahrát.", true);
        personPhotoFile.value = "";
      });
  });

  personPhotoClear.addEventListener("click", function () {
    modalDraft.photoData = "";
    personPhotoFile.value = "";
    personPhotoClear.hidden = true;
    setPreview(
      personPhotoPreview,
      personPhotoInitials,
      "",
      pf("initials").value.trim() || pf("name").value.trim().charAt(0) || "?"
    );
  });

  personForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = pf("name").value.trim();
    if (!name) {
      pf("name").focus();
      return;
    }
    state.people.push({
      id: uid("person"),
      name: name,
      note: pf("note").value.trim(),
      role: pf("role").value.trim(),
      bio: pf("bio").value.trim(),
      initials: pf("initials").value.trim() || name.charAt(0).toUpperCase(),
      photo: modalDraft.photoData ? "custom" : "tym",
      photoData: modalDraft.photoData || "",
      bookable: pf("bookable").checked,
      onTeam: pf("onTeam").checked,
      cta: pf("cta").value,
      ctaLabel: pf("ctaLabel").value.trim() || "Objednat →",
    });
    closePersonModal();
    renderTeam();
    enhanceControls(teamList);
    showStatus("Člen týmu přidán. Nezapomeňte uložit změny.");
    switchTab("team");
  });

  teamList.addEventListener("change", function (e) {
    var input = e.target.closest("[data-photo-input]");
    if (!input) return;
    var card = input.closest("[data-person]");
    var file = input.files && input.files[0];
    if (!card || !file) return;
    readPhotoFile(file)
      .then(function (dataUrl) {
        card._photoData = dataUrl;
        var person = state.people.find(function (p) {
          return p.id === card.dataset.id;
        });
        if (person) {
          person.photoData = dataUrl;
          person.photo = "custom";
        }
        collectFromDom();
        renderTeam();
        enhanceControls(teamList);
      })
      .catch(function (err) {
        showStatus(err.message || "Foto se nepodařilo nahrát.", true);
        input.value = "";
      });
  });

  noticesList.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove-notice]");
    if (!btn) return;
    var card = btn.closest("[data-notice]");
    collectFromDom();
    state.notices = state.notices.filter(function (n) {
      return n.id !== card.dataset.id;
    });
    renderNotices();
    enhanceControls(noticesList);
  });

  teamList.addEventListener("click", function (e) {
    var clearBtn = e.target.closest("[data-clear-photo]");
    if (clearBtn) {
      var clearCard = clearBtn.closest("[data-person]");
      if (!clearCard) return;
      clearCard._photoData = "";
      var clearPerson = state.people.find(function (p) {
        return p.id === clearCard.dataset.id;
      });
      if (clearPerson) {
        clearPerson.photoData = "";
        if (clearPerson.photo === "custom") clearPerson.photo = "tym";
      }
      collectFromDom();
      renderTeam();
      enhanceControls(teamList);
      return;
    }

    var btn = e.target.closest("[data-remove-person]");
    if (!btn) return;
    var card = btn.closest("[data-person]");
    collectFromDom();
    state.people = state.people.filter(function (p) {
      return p.id !== card.dataset.id;
    });
    renderTeam();
    enhanceControls(teamList);
  });

  saveBtn.addEventListener("click", function () {
    collectFromDom();
    try {
      window.SalonStore.save({
        notices: state.notices,
        services: state.services,
        people: state.people,
      });
      showStatus("Uloženo. Web v tomto prohlížeči ukáže nové údaje.");
    } catch (err) {
      showStatus("Uložení selhalo.", true);
    }
  });

  resetBtn.addEventListener("click", function () {
    if (!window.confirm("Vrátit informace, ceník i tým na výchozí hodnoty?")) return;
    window.SalonStore.reset();
    hydrateFromStore();
    renderAll();
    showStatus("Obnoveno na výchozí data.");
  });

  if (isAuthed()) {
    hydrateFromStore();
    renderAll();
    showApp();
  } else {
    showLogin();
  }
})();
