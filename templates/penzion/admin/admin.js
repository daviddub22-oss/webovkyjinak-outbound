(function () {
  const AUTH_KEY = "wj_penzion_admin_auth";
  const DEMO_PASSWORD = "penzion";
  const api = window.WJPenzionBooking;
  if (!api) {
    console.error("WJPenzionBooking missing");
    return;
  }

  const loginView = document.getElementById("login-view");
  const appView = document.getElementById("app-view");
  const loginForm = document.getElementById("login-form");
  const loginError = document.getElementById("login-error");
  const rows = document.getElementById("rows");
  const empty = document.getElementById("empty");
  const stats = document.getElementById("stats");
  const filterStatus = document.getElementById("filter-status");
  const filterQ = document.getElementById("filter-q");
  const dialog = document.getElementById("edit-dialog");
  const editForm = document.getElementById("edit-form");
  const dialogTitle = document.getElementById("dialog-title");

  function isAuthed() {
    return sessionStorage.getItem(AUTH_KEY) === "1";
  }

  function setAuth(on) {
    if (on) sessionStorage.setItem(AUTH_KEY, "1");
    else sessionStorage.removeItem(AUTH_KEY);
  }

  function nightsBetween(checkIn, checkOut) {
    const a = new Date(checkIn + "T12:00:00");
    const b = new Date(checkOut + "T12:00:00");
    return Math.max(0, Math.round((b - a) / 86400000));
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const [y, m, d] = iso.split("-");
    return d + "." + m + "." + y;
  }

  function badge(status) {
    const map = {
      pending: "Čeká",
      confirmed: "Potvrzeno",
      cancelled: "Zrušeno",
    };
    return (
      '<span class="badge badge--' +
      status +
      '">' +
      (map[status] || status) +
      "</span>"
    );
  }

  function getFiltered() {
    const status = filterStatus.value;
    const q = filterQ.value.trim().toLowerCase();
    return api.readReservations().filter((item) => {
      if (status !== "all" && item.status !== status) return false;
      if (!q) return true;
      const hay = [item.id, item.name, item.email, item.phone, item.roomLabel, item.note]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function renderStats() {
    const all = api.readReservations();
    const counts = {
      all: all.length,
      pending: all.filter((x) => x.status === "pending").length,
      confirmed: all.filter((x) => x.status === "confirmed").length,
      cancelled: all.filter((x) => x.status === "cancelled").length,
    };
    stats.innerHTML = [
      ["Vše", counts.all],
      ["Čeká", counts.pending],
      ["Potvrzeno", counts.confirmed],
      ["Zrušeno", counts.cancelled],
    ]
      .map(
        ([label, value]) =>
          '<div class="stat"><strong>' + value + "</strong><span>" + label + "</span></div>"
      )
      .join("");
  }

  function render() {
    const items = getFiltered();
    renderStats();
    rows.innerHTML = "";
    empty.hidden = items.length > 0;

    items.forEach((item) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td><strong>" +
        item.id +
        "</strong></td>" +
        "<td>" +
        item.name +
        '<span class="host-meta">' +
        item.email +
        (item.phone ? " · " + item.phone : "") +
        "</span></td>" +
        "<td>" +
        (item.roomLabel || item.room) +
        "</td>" +
        "<td>" +
        formatDate(item.checkIn) +
        " → " +
        formatDate(item.checkOut) +
        '<span class="host-meta">' +
        (item.nights || nightsBetween(item.checkIn, item.checkOut)) +
        " nocí</span></td>" +
        "<td>" +
        item.guests +
        "</td>" +
        "<td>" +
        badge(item.status) +
        "</td>" +
        '<td><div class="row-actions">' +
        '<button class="btn btn--ghost btn--sm" data-edit="' +
        item.id +
        '" type="button">Upravit</button>' +
        (item.status !== "confirmed"
          ? '<button class="btn btn--ghost btn--sm" data-status="' +
            item.id +
            ':confirmed" type="button">Potvrdit</button>'
          : "") +
        (item.status !== "cancelled"
          ? '<button class="btn btn--ghost btn--sm btn--danger" data-status="' +
            item.id +
            ':cancelled" type="button">Zrušit</button>'
          : "") +
        '<button class="btn btn--ghost btn--sm btn--danger" data-del="' +
        item.id +
        '" type="button">Smazat</button>' +
        "</div></td>";
      rows.appendChild(tr);
    });
  }

  function openDialog(item) {
    dialogTitle.textContent = item ? "Upravit " + item.id : "Nová rezervace";
    editForm.id.value = item ? item.id : "";
    editForm.name.value = item ? item.name : "";
    editForm.email.value = item ? item.email : "";
    editForm.phone.value = item ? item.phone || "" : "";
    editForm.guests.value = String(item ? item.guests : 2);
    editForm.checkIn.value = item ? item.checkIn : "";
    editForm.checkOut.value = item ? item.checkOut : "";
    editForm.room.value = item ? item.room : "lipovy";
    editForm.status.value = item ? item.status : "pending";
    editForm.note.value = item ? item.note || "" : "";
    dialog.showModal();
  }

  function showApp() {
    loginView.hidden = true;
    appView.hidden = false;
    render();
  }

  function showLogin() {
    loginView.hidden = false;
    appView.hidden = true;
  }

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const password = new FormData(loginForm).get("password");
    if (String(password) === DEMO_PASSWORD) {
      setAuth(true);
      loginError.hidden = true;
      showApp();
    } else {
      loginError.hidden = false;
    }
  });

  document.getElementById("logout-btn").addEventListener("click", () => {
    setAuth(false);
    showLogin();
  });

  filterStatus.addEventListener("change", render);
  filterQ.addEventListener("input", render);

  rows.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const all = api.readReservations();

    if (btn.dataset.edit) {
      const item = all.find((x) => x.id === btn.dataset.edit);
      if (item) openDialog(item);
      return;
    }

    if (btn.dataset.status) {
      const [id, status] = btn.dataset.status.split(":");
      api.writeReservations(
        all.map((x) => (x.id === id ? { ...x, status } : x))
      );
      render();
      return;
    }

    if (btn.dataset.del) {
      if (!confirm("Smazat rezervaci " + btn.dataset.del + "?")) return;
      api.writeReservations(all.filter((x) => x.id !== btn.dataset.del));
      render();
    }
  });

  document.getElementById("add-btn").addEventListener("click", () => openDialog(null));

  editForm.addEventListener("submit", (e) => {
    const submitter = e.submitter;
    if (!submitter || submitter.value !== "save") return;
    e.preventDefault();

    const fd = new FormData(editForm);
    const checkIn = String(fd.get("checkIn"));
    const checkOut = String(fd.get("checkOut"));
    if (checkOut <= checkIn) {
      alert("Odjezd musí být po příjezdu.");
      return;
    }

    const room = String(fd.get("room"));
    const id = String(fd.get("id") || "");
    const payload = {
      id: id || "R-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      guests: Number(fd.get("guests") || 1),
      room,
      roomLabel: api.ROOM_LABELS[room] || room,
      checkIn,
      checkOut,
      nights: nightsBetween(checkIn, checkOut),
      note: String(fd.get("note") || "").trim(),
      status: String(fd.get("status") || "pending"),
      createdAt: new Date().toISOString(),
    };

    const all = api.readReservations();
    if (id) {
      api.writeReservations(
        all.map((x) => (x.id === id ? { ...payload, createdAt: x.createdAt } : x))
      );
    } else {
      api.writeReservations([payload, ...all]);
    }
    dialog.close();
    render();
  });

  document.getElementById("seed-btn").addEventListener("click", () => {
    localStorage.removeItem(api.STORAGE_KEY);
    location.reload();
  });

  document.getElementById("export-btn").addEventListener("click", () => {
    const items = api.readReservations();
    const header = [
      "id",
      "name",
      "email",
      "phone",
      "room",
      "checkIn",
      "checkOut",
      "nights",
      "guests",
      "status",
      "note",
    ];
    const lines = [header.join(",")].concat(
      items.map((item) =>
        header
          .map((key) => {
            const val = String(item[key] ?? "").replaceAll('"', '""');
            return '"' + val + '"';
          })
          .join(",")
      )
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rezervace-penzion.csv";
    a.click();
    URL.revokeObjectURL(url);
  });

  if (isAuthed()) showApp();
  else showLogin();
})();
