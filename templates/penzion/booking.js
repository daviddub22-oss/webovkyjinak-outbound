(function () {
  const STORAGE_KEY = "wj_penzion_reservations_v1";
  const ROOM_LABELS = {
    lipovy: "Lipový pokoj",
    sadovy: "Sadový apartmán",
    podkrovi: "Podkroví",
  };

  function readReservations() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function writeReservations(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function uid() {
    return "R-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  function nightsBetween(checkIn, checkOut) {
    const a = new Date(checkIn + "T12:00:00");
    const b = new Date(checkOut + "T12:00:00");
    const diff = Math.round((b - a) / 86400000);
    return Number.isFinite(diff) ? diff : 0;
  }

  function validateDates(checkIn, checkOut) {
    if (!checkIn || !checkOut) return "Vyplňte příjezd i odjezd.";
    if (checkOut <= checkIn) return "Odjezd musí být po příjezdu.";
    return "";
  }

  function seedDemoIfEmpty() {
    const current = readReservations();
    if (current.length) return;
    const today = new Date();
    const fmt = (d) => d.toISOString().slice(0, 10);
    const inA = new Date(today);
    inA.setDate(today.getDate() + 5);
    const outA = new Date(today);
    outA.setDate(today.getDate() + 7);
    const inB = new Date(today);
    inB.setDate(today.getDate() + 12);
    const outB = new Date(today);
    outB.setDate(today.getDate() + 14);

    writeReservations([
      {
        id: "R-DEMO01",
        name: "Marie Nováková",
        email: "marie@example.cz",
        phone: "+420 777 111 222",
        guests: 2,
        room: "lipovy",
        roomLabel: ROOM_LABELS.lipovy,
        checkIn: fmt(inA),
        checkOut: fmt(outA),
        nights: 2,
        note: "Příjezd kolem 17:00",
        status: "confirmed",
        createdAt: new Date().toISOString(),
      },
      {
        id: "R-DEMO02",
        name: "Jan Svoboda",
        email: "jan@example.cz",
        phone: "",
        guests: 4,
        room: "sadovy",
        roomLabel: ROOM_LABELS.sadovy,
        checkIn: fmt(inB),
        checkOut: fmt(outB),
        nights: 2,
        note: "Dětská postýlka",
        status: "pending",
        createdAt: new Date().toISOString(),
      },
    ]);
  }

  function fillDatesDefaults() {
    const today = new Date();
    const inDate = new Date(today);
    inDate.setDate(today.getDate() + 3);
    const outDate = new Date(today);
    outDate.setDate(today.getDate() + 5);
    const toValue = (d) => d.toISOString().slice(0, 10);

    document.querySelectorAll('input[type="date"][name="checkIn"]').forEach((el) => {
      if (!el.value) el.value = toValue(inDate);
      el.min = toValue(today);
    });
    document.querySelectorAll('input[type="date"][name="checkOut"]').forEach((el) => {
      if (!el.value) el.value = toValue(outDate);
      el.min = toValue(today);
    });
  }

  function syncQuickToMain(data) {
    const form = document.getElementById("booking-form");
    if (!form) return;
    if (data.checkIn) form.checkIn.value = data.checkIn;
    if (data.checkOut) form.checkOut.value = data.checkOut;
    if (data.guests) form.guests.value = data.guests;
    if (data.room) form.room.value = data.room;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    form.name.focus();
  }

  function saveReservation(payload) {
    const items = readReservations();
    items.unshift(payload);
    writeReservations(items);
  }

  seedDemoIfEmpty();
  fillDatesDefaults();

  const quick = document.getElementById("quick-book");
  if (quick) {
    quick.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(quick);
      const checkIn = String(fd.get("checkIn") || "");
      const checkOut = String(fd.get("checkOut") || "");
      const err = validateDates(checkIn, checkOut);
      if (err) {
        alert(err);
        return;
      }
      syncQuickToMain({
        checkIn,
        checkOut,
        guests: String(fd.get("guests") || "2"),
        room: String(fd.get("room") || "lipovy"),
      });
    });
  }

  document.querySelectorAll("[data-room]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const room = btn.getAttribute("data-room");
      const form = document.getElementById("booking-form");
      if (form && room) form.room.value = room;
    });
  });

  const form = document.getElementById("booking-form");
  const status = document.getElementById("form-status");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const checkIn = String(fd.get("checkIn") || "");
      const checkOut = String(fd.get("checkOut") || "");
      const err = validateDates(checkIn, checkOut);
      if (err) {
        status.textContent = err;
        status.classList.add("is-visible");
        status.style.background = "rgba(155, 107, 47, 0.14)";
        status.style.color = "var(--warn)";
        return;
      }

      const room = String(fd.get("room") || "lipovy");
      const reservation = {
        id: uid(),
        name: String(fd.get("name") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        guests: Number(fd.get("guests") || 1),
        room,
        roomLabel: ROOM_LABELS[room] || room,
        checkIn,
        checkOut,
        nights: nightsBetween(checkIn, checkOut),
        note: String(fd.get("note") || "").trim(),
        status: "pending",
        createdAt: new Date().toISOString(),
      };

      if (!reservation.name || !reservation.email) {
        status.textContent = "Vyplňte jméno a e-mail.";
        status.classList.add("is-visible");
        return;
      }

      saveReservation(reservation);
      status.style.background = "rgba(63, 107, 78, 0.12)";
      status.style.color = "var(--ok)";
      status.innerHTML =
        "Rezervace <strong>" +
        reservation.id +
        "</strong> je uložená. Otevřete <a href=\"admin/\">administraci</a> a potvrďte ji.";
      status.classList.add("is-visible");
      form.reset();
      fillDatesDefaults();
    });
  }

  window.WJPenzionBooking = {
    STORAGE_KEY,
    ROOM_LABELS,
    readReservations,
    writeReservations,
  };
})();
