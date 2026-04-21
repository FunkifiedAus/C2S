// ============================================================
// Google Sheets (CSV) loader
// ============================================================
// Relies on PapaParse being loaded globally (via CDN in index.html).
// Loads the published-to-web CSV of the Bookings tab and returns
// an array of row objects keyed by header.
// ============================================================

(function () {
  async function loadBookings(csvUrl) {
    if (!csvUrl || csvUrl.startsWith("REPLACE_")) {
      throw new Error(
        "bookingsCsvUrl is not set. Open assets/js/config.js and paste your published Bookings CSV URL."
      );
    }

    // Cache-bust so a freshly edited sheet is seen right away.
    const url = csvUrl + (csvUrl.includes("?") ? "&" : "?") + "t=" + Date.now();

    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(
        "Couldn't load Bookings sheet (HTTP " + res.status + "). Check the sheet is still published to web."
      );
    }
    const text = await res.text();

    const parsed = Papa.parse(text, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
    });

    // Drop rows where the Supplier column is blank (spacers etc.).
    return parsed.data.filter((r) => (r["Supplier"] || "").trim() !== "");
  }

  window.C2S_SHEETS = { loadBookings };
})();
