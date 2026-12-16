/* Studio MIA Lysá — demo z šablony kadernictvi. Hlavní template se nemění.
   demo: true = ukázkové termíny a simulované odeslání.
   Ceník na jejich webu není veřejný → ceny jsou orientační ukázka.
   Úpravy z admin/ se ukládají do localStorage (demo CMS). */
(function () {
  var STORE_KEY = "mia-salon-cms";

  var DEFAULTS = {
    demo: true,
    closedDays: [0],
    slots: ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"],
    availability: null,
    phone: { tel: "+420774370256", label: "+420 774 370 256", sample: false },
    email: { value: "nadenickovamila@gmail.com", sample: false },
    address: {
      label: "Šafaříkova 69, 289 22 Lysá nad Labem",
      href: "https://www.google.com/maps/search/?api=1&query=%C5%A0afa%C5%99%C3%ADkova%2069%2C%20Lys%C3%A1%20nad%20Labem",
      sample: false,
    },
    hours: [
      { days: "Pondělí–pátek", time: "9:00–18:00" },
      { days: "Sobota", time: "po domluvě" },
      { days: "Neděle", time: "zavřeno" },
    ],
    socials: [
      { id: "instagram", href: "https://www.instagram.com/studio_mia_lysa/", sample: false },
      { id: "facebook", href: "https://www.facebook.com/profile.php?id=100008245331027", sample: false },
    ],
    notices: [
      {
        id: "kde-nas-najdete",
        tone: "info",
        kicker: "Adresa",
        title: "Šafaříkova 69 · naproti výstavišti",
        text: "Jsme tři minuty od vlaku i autobusu. Objednejte se online, telefonem nebo přes Instagram @studio_mia_lysa.",
        active: true,
      },
    ],
    people: [
      {
        id: "mila",
        name: "Míla Bodláková",
        note: "kadeřnice",
        role: "Kadeřnice",
        bio: "Střihy, barvení a péče. Neustále se vzděláváme a sledujeme nejnovější trendy.",
        initials: "MB",
        photo: "mila",
        bookable: true,
        onTeam: true,
        cta: "book",
        ctaLabel: "Objednat k Míle →",
      },
      {
        id: "michaela",
        name: "Michaela Bartošová",
        note: "kadeřnice",
        role: "Kadeřnice",
        bio: "Střihy, styling a barva. Tel. 775 083 558",
        initials: "Mi",
        photo: "michaela",
        bookable: true,
        onTeam: true,
        cta: "book",
        ctaLabel: "Objednat k Michaele →",
      },
      {
        id: "anastazie",
        name: "Anastázie Fidlerová",
        note: "kadeřnice",
        role: "Kadeřnice",
        bio: "Moderní střihy a úpravy. Tel. 732 810 070",
        initials: "AF",
        photo: "anastazie",
        bookable: true,
        onTeam: true,
        cta: "book",
        ctaLabel: "Objednat k Anastázii →",
      },
      {
        id: "bara",
        name: "Bára Čvančarová",
        note: "kadeřnice",
        role: "Kadeřnice",
        bio: "Střih a péče o vlasy. Tel. 608 038 281",
        initials: "BČ",
        photo: "bara",
        bookable: true,
        onTeam: true,
        cta: "book",
        ctaLabel: "Objednat k Báře →",
      },
      {
        id: "katerina-m",
        name: "Kateřina Müllerová",
        note: "nehty",
        role: "Modeláž nehtů",
        bio: "Modeláž a péče o nehty. Tel. 773 918 965",
        initials: "KM",
        photo: "nehty",
        bookable: false,
        onTeam: true,
        cta: "tel",
        ctaLabel: "Zavolat →",
      },
      {
        id: "katerina-kos",
        name: "Kateřina Maternová",
        note: "kosmetika",
        role: "Kosmetika",
        bio: "Kosmetické ošetření. Tel. 739 058 579 · @kosmetika_maternova",
        initials: "Ka",
        photo: "kosmetika",
        bookable: false,
        onTeam: true,
        cta: "tel",
        ctaLabel: "Zavolat →",
      },
      {
        id: "marie",
        name: "Marie Nebylová",
        note: "pedikúra",
        role: "Pedikúra",
        bio: "Pedikúra. Tel. 774 607 603 · @pediglow.lysa",
        initials: "MN",
        photo: "pedikura",
        bookable: false,
        onTeam: true,
        cta: "tel",
        ctaLabel: "Zavolat →",
      },
    ],
    services: [
      {
        id: "damsky",
        name: "Dámský střih",
        cat: "strihy",
        group: "strih",
        lead: true,
        featured: true,
        minutes: 60,
        from: 490,
        blurb: "Konzultace, střih a foukaná v jedné návštěvě.",
        detail: "Konzultace, mytí, střih a finální foukaná podle délky vlasů.",
      },
      {
        id: "pansky",
        name: "Pánský střih",
        cat: "strihy",
        group: "strih",
        featured: true,
        minutes: 40,
        from: 350,
        blurb: "Nůžky, strojek a styling.",
        detail: "Pánský střih nůžkami i strojkem včetně stylingu.",
      },
      {
        id: "detske",
        name: "Dětský střih",
        cat: "strihy",
        minutes: 30,
        from: 280,
        detail: "Střih pro děti v klidném tempu.",
      },
      {
        id: "foukana",
        name: "Foukaná a styling",
        cat: "strihy",
        minutes: 45,
        from: 350,
        detail: "Mytí, pečující maska a foukaná přes kartáč nebo vlny.",
      },
      {
        id: "barva",
        name: "Barvení Matrix",
        cat: "barveni",
        group: "barva",
        lead: true,
        featured: true,
        minutes: 120,
        from: 1290,
        blurb: "Šetrnost, lesk a stálobarevnost.",
        detail: "Barvení barvami Matrix. Šetrné k vlasům, s leskem a stálým výsledkem.",
      },
      {
        id: "melir",
        name: "Melír / proužky",
        cat: "barveni",
        group: "barva",
        featured: true,
        minutes: 150,
        from: 1590,
        blurb: "Prosvětlení a barevné proužky.",
        detail: "Melírování a barevné proužky podle vašeho typu a přání.",
      },
      {
        id: "bond",
        name: "Bond ultim8",
        cat: "pece",
        featured: true,
        minutes: 90,
        from: 990,
        blurb: "Ochrana vlákna při barvě a zesvětlení.",
        detail: "Ochranná péče Bond ultim8 při barvení a zesvětlování.",
      },
      {
        id: "steampod",
        name: "SteamPod žehlení",
        cat: "pece",
        minutes: 60,
        from: 690,
        detail: "Zdravé žehlení parní žehličkou L’Oréal Professionnel SteamPod.",
      },
      {
        id: "keratin",
        name: "Brazilský keratin",
        cat: "pece",
        minutes: 180,
        from: 2490,
        detail: "Keratinové vyhlazení pro hladké a lesklé vlasy. Termín dopředu.",
      },
      {
        id: "uces",
        name: "Společenský účes",
        cat: "pece",
        minutes: 75,
        from: 890,
        detail: "Účes na svatbu, ples nebo večer.",
      },
      {
        id: "konzultace",
        name: "Konzultace zdarma",
        cat: "pece",
        minutes: 15,
        from: 0,
        detail: "15 minut bez závazku, než se pustíme do větší změny.",
      },
    ],
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      return data && typeof data === "object" ? data : null;
    } catch (err) {
      return null;
    }
  }

  function saveStore(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }

  function clearStore() {
    localStorage.removeItem(STORE_KEY);
  }

  function mergeById(baseList, overrideList, fields) {
    if (!Array.isArray(overrideList) || !overrideList.length) return baseList;
    var map = {};
    overrideList.forEach(function (item) {
      if (item && item.id) map[item.id] = item;
    });
    return baseList.map(function (item) {
      var patch = map[item.id];
      if (!patch) return item;
      var next = Object.assign({}, item);
      fields.forEach(function (field) {
        if (patch[field] !== undefined) next[field] = patch[field];
      });
      return next;
    });
  }

  function buildSalon() {
    var salon = clone(DEFAULTS);
    var stored = loadStore();
    if (!stored) return salon;

    if (Array.isArray(stored.notices)) salon.notices = stored.notices;
    if (Array.isArray(stored.people) && stored.people.length) salon.people = stored.people;
    if (Array.isArray(stored.services) && stored.services.length) {
      salon.services = mergeById(salon.services, stored.services, [
        "name",
        "minutes",
        "from",
        "blurb",
        "detail",
        "featured",
        "group",
        "cat",
        "lead",
      ]);
      // allow newly added services from admin
      var known = {};
      salon.services.forEach(function (s) {
        known[s.id] = true;
      });
      stored.services.forEach(function (s) {
        if (s && s.id && !known[s.id]) salon.services.push(s);
      });
    }
    return salon;
  }

  var SALON = buildSalon();

  function stylists() {
    return (SALON.people || []).filter(function (person) {
      return person.bookable;
    }).map(function (person) {
      return { id: person.id, name: person.name, note: person.note || "" };
    });
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function money(amount) {
    if (!amount) return "zdarma";
    var text = String(amount);
    if (text.length > 3) text = text.slice(0, -3) + "\u00a0" + text.slice(-3);
    return "od\u00a0" + text + "\u00a0Kč";
  }

  function moneySum(amount) {
    if (!amount) return "zdarma";
    var text = String(amount);
    if (text.length > 3) text = text.slice(0, -3) + "\u00a0" + text.slice(-3);
    return "od\u00a0" + text + "\u00a0Kč";
  }

  function duration(minutes) {
    return "cca\u00a0" + minutes + "\u00a0min";
  }

  function durationLabel(minutes) {
    if (!minutes) return "cca\u00a00\u00a0min";
    if (minutes < 60) return "cca\u00a0" + minutes + "\u00a0min";
    var hours = minutes / 60;
    var text = Number.isInteger(hours) ? String(hours) : String(Math.round(hours * 10) / 10).replace(".", ",");
    return "cca\u00a0" + text + "\u00a0h";
  }

  function serviceById(id) {
    return SALON.services.find(function (service) {
      return service.id === id;
    });
  }

  function estimate(ids) {
    var total = 0;
    var minutes = 0;
    var names = [];
    (ids || []).forEach(function (id) {
      var service = serviceById(id);
      if (!service) return;
      total += service.from || 0;
      minutes += service.minutes || 0;
      names.push(service.name);
    });
    return { total: total, minutes: minutes, names: names, count: names.length };
  }

  function fillSelect(select, items, placeholder) {
    if (!select) return;
    var html = "";
    if (placeholder) html += '<option value="">' + esc(placeholder) + "</option>";
    items.forEach(function (item) {
      html += '<option value="' + esc(item.id) + '">' + esc(item.label) + "</option>";
    });
    select.innerHTML = html;
  }

  function noticeIcon(tone) {
    if (tone === "ok") {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 6 9 17l-5-5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    if (tone === "warn") {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 9v4m0 4h.01M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5m0 3h.01" stroke-linecap="round"/></svg>';
  }

  function renderNotices() {
    var root = document.getElementById("salon-notices");
    if (!root) return;
    var items = (SALON.notices || []).filter(function (notice) {
      return notice && notice.active !== false && (notice.title || notice.text);
    });
    if (!items.length) {
      root.hidden = true;
      root.innerHTML = "";
      return;
    }
    root.hidden = false;
    root.innerHTML = items
      .map(function (notice) {
        var tone = notice.tone === "warn" || notice.tone === "ok" ? notice.tone : "info";
        return (
          '<article class="info-card info-card--' +
          tone +
          '"><span class="info-card__mark">' +
          noticeIcon(tone) +
          '</span><div class="info-card__copy">' +
          (notice.kicker ? '<p class="info-card__kicker">' + esc(notice.kicker) + "</p>" : "") +
          (notice.title ? '<p class="info-card__title">' + esc(notice.title) + "</p>" : "") +
          (notice.text ? '<p class="info-card__text">' + esc(notice.text) + "</p>" : "") +
          "</div></article>"
        );
      })
      .join("");
  }

  function renderTeam() {
    var board = document.getElementById("team-board");
    if (!board) return;
    var people = (SALON.people || []).filter(function (person) {
      return person.onTeam !== false;
    });
    board.innerHTML = people
      .map(function (person) {
        var hasCustom = !!(person.photoData && String(person.photoData).indexOf("data:image") === 0);
        var photo = hasCustom ? "custom" : person.photo || "tym";
        var photoStyle = hasCustom
          ? ' style="background-image:linear-gradient(180deg, transparent 55%, rgba(246,241,234,0.35)),url(\'' +
            String(person.photoData).replace(/'/g, "%27") +
            "');background-size:cover;background-position:center 18%\""
          : "";
        var cta;
        if (person.cta === "tel") {
          cta =
            '<a class="team-card__book" data-salon-tel href="tel:' +
            esc(SALON.phone.tel) +
            '">' +
            esc(person.ctaLabel || "Zavolat →") +
            "</a>";
        } else {
          cta =
            '<button type="button" class="team-card__book" data-book-stylist="' +
            esc(person.id) +
            '">' +
            esc(person.ctaLabel || "Objednat →") +
            "</button>";
        }
        return (
          '<article class="team-card"><div class="team-card__photo team-card__photo--' +
          esc(photo) +
          '"' +
          photoStyle +
          ' role="img" aria-label="' +
          esc(person.name) +
          '"><span class="team-card__initials" aria-hidden="true">' +
          esc(person.initials || person.name.charAt(0)) +
          '</span></div><div class="team-card__body"><h3>' +
          esc(person.name) +
          '</h3><p class="team-card__role">' +
          esc(person.role || "") +
          "</p><p>" +
          esc(person.bio || "") +
          "</p>" +
          cta +
          "</div></article>"
        );
      })
      .join("");
  }

  function render() {
    renderNotices();
    renderTeam();

    var board = document.getElementById("service-board");
    if (board) {
      var catOrder = ["strihy", "barveni", "pece"];
      var catLabel = {
        strihy: "Střihy a styling",
        barveni: "Barvení",
        pece: "Péče a účesy",
      };
      var byCat = {};
      SALON.services.forEach(function (service) {
        var cat = service.cat || "pece";
        if (!byCat[cat]) byCat[cat] = [];
        byCat[cat].push(service);
      });
      board.innerHTML = catOrder
        .filter(function (cat) {
          return byCat[cat] && byCat[cat].length;
        })
        .map(function (cat) {
          return (
            '<section class="service-board__group">' +
            '<h3 class="service-board__cat">' +
            esc(catLabel[cat] || cat) +
            "</h3>" +
            '<div class="service-board__table" role="list">' +
            byCat[cat]
              .map(function (service) {
                return (
                  '<label class="service-board__row" role="listitem">' +
                  '<input type="checkbox" name="services" value="' +
                  esc(service.id) +
                  '">' +
                  '<span class="service-board__name">' +
                  esc(service.name) +
                  '</span><span class="service-board__meta"><span class="service-board__time">' +
                  esc(duration(service.minutes)) +
                  '</span><span class="service-board__price">' +
                  esc(money(service.from)) +
                  "</span></span></label>"
                );
              })
              .join("") +
            "</div></section>"
          );
        })
        .join("");
    }

    fillSelect(
      document.getElementById("book-stylist"),
      stylists().map(function (person) {
        return { id: person.id, label: person.name + " · " + person.note };
      }),
      "Kdokoli podle termínu"
    );

    fillSelect(
      document.querySelector('#book-form [name="time"]'),
      SALON.slots.map(function (slot) {
        return { id: slot, label: slot };
      }),
      "Vyberte čas"
    );

    ["barva", "strih"].forEach(function (group) {
      var list = document.getElementById("atelier-" + group);
      if (!list) return;
      list.innerHTML = SALON.services
        .filter(function (service) {
          return service.featured && service.group === group;
        })
        .map(function (service) {
          return (
            '<li><button type="button" class="atelier__row" data-book-service="' +
            esc(service.id) +
            '"><span class="atelier__name">' +
            esc(service.name) +
            '</span><span class="atelier__desc">' +
            esc(service.blurb || "") +
            '</span><span class="atelier__price">' +
            esc(money(service.from)) +
            '</span><span class="atelier__go">Rezervovat</span></button></li>'
          );
        })
        .join("");
    });

    var board = document.getElementById("price-board");
    if (board) {
      board.innerHTML = SALON.services
        .map(function (service) {
          return (
            '<article class="price-item" data-cat="' +
            esc(service.cat) +
            '"><div class="price-item__main"><h3>' +
            esc(service.name) +
            "</h3><p>" +
            esc(service.detail) +
            '</p></div><div class="price-item__meta"><span class="price-item__time">' +
            esc(duration(service.minutes)) +
            "</span><strong>" +
            esc(money(service.from)) +
            '</strong><button type="button" class="price-item__book" data-book-service="' +
            esc(service.id) +
            '">Rezervovat</button></div></article>'
          );
        })
        .join("");
    }

    var hours = document.querySelector("[data-salon-hours]");
    if (hours) {
      hours.innerHTML = SALON.hours
        .map(function (row) {
          return "<div><dt>" + esc(row.days) + "</dt><dd>" + esc(row.time) + "</dd></div>";
        })
        .join("");
    }

    var phone = document.querySelector("[data-salon-phone]");
    if (phone) {
      phone.textContent = SALON.phone.label;
      phone.href = "tel:" + SALON.phone.tel;
    }
    document.querySelectorAll("[data-salon-tel]").forEach(function (link) {
      link.href = "tel:" + SALON.phone.tel;
    });

    var address = document.querySelector("[data-salon-address]");
    if (address) {
      address.textContent = SALON.address.label;
      address.href = SALON.address.href;
    }

    SALON.socials.forEach(function (social) {
      var link = document.querySelector('[data-social="' + social.id + '"]');
      if (!link) return;
      link.href = social.href;
    });

    if (!SALON.demo) {
      document.querySelectorAll("[data-demo-only]").forEach(function (node) {
        node.remove();
      });
    }
  }

  // compat for booking code that still reads SALON.stylists
  Object.defineProperty(SALON, "stylists", {
    enumerable: true,
    get: function () {
      return stylists();
    },
  });

  window.SALON = SALON;
  window.SalonCatalog = {
    money: money,
    moneySum: moneySum,
    duration: duration,
    durationLabel: durationLabel,
    serviceById: serviceById,
    estimate: estimate,
  };
  window.SalonStore = {
    KEY: STORE_KEY,
    defaults: function () {
      return clone(DEFAULTS);
    },
    load: loadStore,
    save: function (payload) {
      saveStore(payload);
      SALON = buildSalon();
      window.SALON = SALON;
      Object.defineProperty(SALON, "stylists", {
        enumerable: true,
        get: function () {
          return stylists();
        },
      });
      render();
    },
    reset: function () {
      clearStore();
      SALON = buildSalon();
      window.SALON = SALON;
      Object.defineProperty(SALON, "stylists", {
        enumerable: true,
        get: function () {
          return stylists();
        },
      });
      render();
    },
    refresh: render,
  };
  render();
})();
