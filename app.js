// ============================================================
// City2Surf Supplier Portal — main app logic
// ============================================================

(function () {
  const cfg = window.C2S_CONFIG;
  const $ = (sel) => document.querySelector(sel);
  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    }
    for (const c of children) {
      if (c == null) continue;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return node;
  };

  // -------- Page wiring ---------------------------------------
  let bookingsRows = null;
  let activeSupplier = null; // { name, business, candidates: [...] }

  document.addEventListener("DOMContentLoaded", async () => {
    paintEventInfo();
    bindLogin();
    try {
      bookingsRows = await window.C2S_SHEETS.loadBookings(cfg.bookingsCsvUrl);
      $("#login-status").textContent =
        "Loaded " + bookingsRows.length + " supplier records.";
    } catch (e) {
      $("#login-status").textContent = "⚠️ " + e.message;
      $("#login-status").classList.add("error");
    }
  });

  function paintEventInfo() {
    document.querySelectorAll("[data-event-year]").forEach((n) => (n.textContent = cfg.eventYear));
    document.querySelectorAll("[data-event-date]").forEach((n) => (n.textContent = cfg.eventDateLabel));
    document.querySelectorAll("[data-organiser-name]").forEach((n) => (n.textContent = cfg.organiserName));
    document.querySelectorAll("[data-organiser-phone]").forEach((n) => (n.textContent = cfg.organiserPhone));
    document.querySelectorAll("[data-organiser-email]").forEach((n) => (n.textContent = cfg.organiserEmail));
  }

  // -------- Login --------------------------------------------
  function bindLogin() {
    $("#login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!bookingsRows) {
        $("#login-status").textContent = "Records still loading — try again in a moment.";
        return;
      }
      const name = $("#input-name").value.trim();
      const business = $("#input-business").value.trim();
      if (!name || !business) return;

      const candidates = window.C2S_MATCH.findCandidates(
        bookingsRows,
        name,
        business,
        cfg.matchThreshold
      );

      if (candidates.length === 0) {
        $("#login-status").innerHTML =
          "We couldn't find a booking for <strong>" +
          escapeHtml(business) +
          "</strong>. Double-check the business name, or contact " +
          escapeHtml(cfg.organiserName) +
          " (" +
          escapeHtml(cfg.organiserEmail) +
          ").";
        $("#login-status").classList.add("error");
        return;
      }

      activeSupplier = { name, business, candidates };
      renderDashboard();
    });
  }

  // -------- Dashboard -----------------------------------------
  function renderDashboard() {
    $("#login-view").hidden = true;
    const dash = $("#dashboard-view");
    dash.hidden = false;
    dash.innerHTML = "";

    const { candidates } = activeSupplier;
    const matchedNameOnFile = candidates[0].row["Contact Person"] || "";
    const matchedSupplier = candidates[0].row["Supplier"] || "";

    dash.appendChild(
      el(
        "section",
        { class: "card welcome" },
        el("h2", {}, "Kia ora, " + activeSupplier.name + " 👋"),
        el(
          "p",
          {},
          "You're confirming " + matchedSupplier + "'s booking for City2Surf " + cfg.eventYear + " — " + cfg.eventDateLabel + "."
        ),
        candidates[0].contactScore < 0.6 && matchedNameOnFile
          ? el(
              "p",
              { class: "warn" },
              "ℹ️ The contact we have on file is \"" +
                matchedNameOnFile +
                "\". If that's no longer correct, you can update it in the form below."
            )
          : null
      )
    );

    // Tabs: 1) Need to know  2) Course map  3) Confirm for 2027
    const tabBar = el(
      "nav",
      { class: "tabs" },
      tabBtn("need-to-know", "Need to know", true),
      tabBtn("course-map", "Course map"),
      tabBtn("confirm", "Confirm for " + cfg.eventYear)
    );
    dash.appendChild(tabBar);

    dash.appendChild(renderNeedToKnow(candidates));
    dash.appendChild(renderCourseMap());
    dash.appendChild(renderConfirmForm(candidates));
  }

  function tabBtn(panelId, label, active = false) {
    const btn = el("button", { type: "button", class: "tab" + (active ? " active" : "") }, label);
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => (p.hidden = true));
      btn.classList.add("active");
      const panel = document.getElementById("panel-" + panelId);
      if (panel) panel.hidden = false;
    });
    return btn;
  }

  function renderNeedToKnow(candidates) {
    const panel = el("section", { id: "panel-need-to-know", class: "tab-panel" });

    candidates.forEach((c, i) => {
      const r = c.row;
      const card = el("div", { class: "card booking" });
      card.appendChild(el("h3", {}, r["To book"] || "Booking " + (i + 1)));

      const grid = el("dl", { class: "kv" });
      addKv(grid, "Date(s)", r["Dates Required"]);
      addKv(grid, "Time on site", r["Time On Site"]);
      addKv(grid, "Job", r["Job Description"]);
      addKv(grid, "Notes", r["Notes"]);
      card.appendChild(grid);

      const links = el("div", { class: "links" });
      if (isUrl(r["H&S Link"])) links.appendChild(linkBtn("Health & Safety induction", r["H&S Link"]));
      if (isUrl(r["Link to Brief"])) links.appendChild(linkBtn("Supplier brief", r["Link to Brief"]));
      if (isUrl(r["Map 1"])) links.appendChild(linkBtn("Site map", r["Map 1"]));
      if (links.children.length) card.appendChild(links);

      panel.appendChild(card);
    });

    panel.appendChild(
      el(
        "div",
        { class: "card contact" },
        el("h3", {}, "Your contact on the day"),
        el("p", {}, el("span", { "data-organiser-name": "" }), " — ", el("span", { "data-organiser-phone": "" })),
        el("p", {}, "Email: ", el("span", { "data-organiser-email": "" }))
      )
    );
    // Re-paint the contact details we just added
    paintEventInfo();
    return panel;
  }

  function renderCourseMap() {
    const panel = el("section", { id: "panel-course-map", class: "tab-panel", hidden: "" });
    panel.appendChild(
      el(
        "div",
        { class: "card" },
        el("h3", {}, "Course map"),
        el("p", {}, "All event sites and supplier drop-off points. Click a marker for details."),
        el("iframe", {
          src: cfg.courseMapEmbedUrl,
          class: "map-frame",
          loading: "lazy",
          title: "City2Surf course map",
        })
      )
    );
    return panel;
  }

  function renderConfirmForm(candidates) {
    const panel = el("section", { id: "panel-confirm", class: "tab-panel", hidden: "" });
    const top = candidates[0].row;

    const form = el("form", { id: "confirm-form", class: "card" });

    form.appendChild(el("h3", {}, "Confirm your booking for " + cfg.eventYear));
    form.appendChild(
      el(
        "p",
        { class: "muted" },
        "Quick check: are these still right? Update anything that's changed and tick to confirm."
      )
    );

    form.appendChild(field("Your name", "field-name", "text", activeSupplier.name, true));
    form.appendChild(field("Business", "field-business", "text", top["Supplier"] || activeSupplier.business, true));
    form.appendChild(
      field(
        "Job / what you're providing",
        "field-job",
        "textarea",
        top["Job Description"] || top["To book"] || "",
        true
      )
    );
    form.appendChild(field("Best contact phone", "field-phone", "tel", top["Phone Number"] || "", false));
    form.appendChild(field("Best contact email", "field-email", "email", top["Contact Email"] || "", false));

    // Confirmation checkbox
    const confirmRow = el("div", { class: "field checkbox-field" });
    const cb = el("input", { type: "checkbox", id: "field-confirm-2027", required: "" });
    confirmRow.appendChild(cb);
    confirmRow.appendChild(
      el(
        "label",
        { for: "field-confirm-2027" },
        "I confirm we're booked for City2Surf " + cfg.eventYear + ", " + cfg.eventDateLabel + "."
      )
    );
    form.appendChild(confirmRow);

    form.appendChild(field("Anything different vs last year? (Optional)", "field-changes", "textarea", "", false));

    const submitRow = el("div", { class: "actions" });
    const submitBtn = el("button", { type: "submit", class: "primary" }, "Submit confirmation");
    submitRow.appendChild(submitBtn);
    form.appendChild(submitRow);

    const status = el("p", { id: "submit-status", class: "muted" });
    form.appendChild(status);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      submitConfirmation(form, status, submitBtn, candidates);
    });

    panel.appendChild(form);
    return panel;
  }

  async function submitConfirmation(form, status, submitBtn, candidates) {
    submitBtn.disabled = true;
    status.textContent = "Submitting…";
    status.classList.remove("error", "success");

    const payload = {
      submittedAt: new Date().toISOString(),
      eventYear: cfg.eventYear,
      eventDate: cfg.eventDateISO,
      name: $("#field-name").value.trim(),
      business: $("#field-business").value.trim(),
      job: $("#field-job").value.trim(),
      phone: $("#field-phone").value.trim(),
      email: $("#field-email").value.trim(),
      confirmedFor2027: $("#field-confirm-2027").checked,
      changesForNextYear: $("#field-changes").value.trim(),
      matchedSupplierOnFile: candidates[0].row["Supplier"] || "",
      matchedContactOnFile: candidates[0].row["Contact Person"] || "",
      bookingCount: candidates.length,
    };

    if (!cfg.submissionWebhookUrl || cfg.submissionWebhookUrl.startsWith("REPLACE_")) {
      status.textContent =
        "⚠️ Submission webhook is not configured. (Open assets/js/config.js and paste your Apps Script /exec URL.) Payload logged to console for testing.";
      status.classList.add("error");
      console.log("Submission payload:", payload);
      submitBtn.disabled = false;
      return;
    }

    try {
      // We POST as text/plain to avoid CORS preflight against Apps Script
      // (which doesn't return Access-Control-Allow-Headers for application/json).
      const res = await fetch(cfg.submissionWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      status.textContent =
        "✅ Thanks " + payload.name + " — confirmation received. Jacob will be in touch if anything else is needed.";
      status.classList.add("success");
      form.querySelectorAll("input, textarea, button").forEach((n) => (n.disabled = true));
    } catch (e) {
      status.textContent = "Couldn't submit (" + e.message + "). Try again, or email " + cfg.organiserEmail + " directly.";
      status.classList.add("error");
      submitBtn.disabled = false;
    }
  }

  // -------- Helpers -------------------------------------------
  function field(label, id, type, value, required) {
    const row = el("div", { class: "field" });
    row.appendChild(el("label", { for: id }, label + (required ? " *" : "")));
    let input;
    if (type === "textarea") {
      input = el("textarea", { id, rows: "3" });
      input.value = value || "";
    } else {
      input = el("input", { id, type });
      input.value = value || "";
    }
    if (required) input.setAttribute("required", "");
    row.appendChild(input);
    return row;
  }

  function addKv(dl, key, value) {
    if (!value) return;
    dl.appendChild(el("dt", {}, key));
    dl.appendChild(el("dd", { class: "preserve-newlines" }, value.toString()));
  }

  function linkBtn(label, href) {
    return el("a", { class: "link-btn", href, target: "_blank", rel: "noopener" }, label);
  }

  function isUrl(s) {
    if (!s || typeof s !== "string") return false;
    return /^https?:\/\//i.test(s.trim());
  }

  function escapeHtml(s) {
    return (s || "").toString().replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
    );
  }
})();
