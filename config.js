// ============================================================
// City2Surf Supplier Portal — Configuration
// ============================================================
// Edit ONLY this file when setting up. Everything else reads
// from here. See README.md for step-by-step setup.
// ============================================================

window.C2S_CONFIG = {
  // ---- Event details (shown on the page) ----
  eventYear: 2027,
  eventDateLabel: "Sunday 14 March 2027",
  eventDateISO: "2027-03-14",
  organiserName: "Jacob Masters",
  organiserPhone: "+61411043212",
  organiserEmail: "jacob@city2surf.co.nz",

  // ---- Live data source ----
  // Publish your Google Sheet to web (File → Share → Publish to web),
  // pick the "Bookings" tab, format = CSV, and paste the URL here.
  // It will look like: https://docs.google.com/spreadsheets/d/e/.../pub?gid=0&single=true&output=csv
  bookingsCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRGFcfATGyidbeyom-25SKotmpB9Opf1P59_9PKILvuuTCNw1T_pJ1bDh-poNOx6VMBNKfXyct3Z3CD/pubhtml?gid=1095380604&single=true",

  // ---- Submission endpoint ----
  // Deploy /apps-script/Code.gs as a Google Apps Script Web App
  // (Execute as: Me, Who has access: Anyone). Paste the /exec URL here.
  submissionWebhookUrl: "https://script.google.com/macros/s/AKfycbz1GfJJh4yk5COXBLcPGIijXwPsyPOOl4LTuFdCuNyroQJJKuSdbMBDyWHUcgjVjx2m4g/exec",

  // ---- Course map (Google MyMaps) ----
  // Open your MyMaps map → Share → embed on my site → copy the src URL
  // from the iframe code (the part after src=" up to the closing ").
  courseMapEmbedUrl: "<iframe src="https://www.google.com/maps/d/embed?mid=15wDBoVtxxi3ctk_acCkxBB8Fd4cUIiM&ehbc=2E312F" width="640" height="480"></iframe>",

  // ---- Matching tolerance (0–1, higher = stricter) ----
  matchThreshold: 0.55,
};
