// ============================================================
// Google Sheets (CSV) loader
// ============================================================
// Relies on PapaParse being loaded globally (via CDN in index.html).
// Loads the published-to-web CSV of the Bookings tab and returns
// an array of row objects keyed by header.
// ============================================================

(function () {
  // Common mistake: people paste the "pubhtml" share URL Google
  // shows by default. Convert it to the CSV variant transparently.
  function toCsvUrl(u) {
    if (!u) return u;
    let out = u;
    if (out.includes("/pubhtml")) {
      out = out.replace("/pubhtml", "/pub");
      console.warn(
        "[C2S] bookingsCsvUrl was a 'pubhtml' link — auto-rewriting to '/pub' + 'output=csv'. Edit config.js to fix permanently."
      );
    }
    if (!/[?&]output=csv\b/.test(out)) {
      out += (out.includes("?") ? "&" : "?") + "output=csv";
    }
    return out;
  }

  async function loadBookings(csvUrl) {
    if (!csvUrl || csvUrl.startsWith("REPLACE_")) {
      throw new Error(
        "bookingsCsvUrl is not set. Open config.js and paste your published Bookings CSV URL."
      );
    }

    const fixed = toCsvUrl(csvUrl);

    // Cache-bust so a freshly edited sheet is seen right away.
    const url = fixed + (fixed.includes("?") ? "&" : "?") + "t=" + Date.now();

    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(
        "Couldn't load Bookings sheet (HTTP " + res.status + "). Check the sheet is still published to web."
      );
    }
    const text = await res.text();

    // Defensive: if Google handed us HTML anyway (e.g. bad URL), bail clearly.
    if (text.trim().startsWith("<")) {
      throw new Error(
        "Got HTML back from Google instead of CSV. Re-publish the Bookings tab as CSV (File → Share → Publish to web → Comma-separated values)."
      );
    }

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
