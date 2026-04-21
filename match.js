// ============================================================
// Fuzzy matching for supplier name + business
// ============================================================
// We're matching against two columns from Bookings:
//   - "Supplier"        ← the business
//   - "Contact Person"  ← the human's name
//
// A row is considered a match if its Supplier score clears the
// threshold. The Contact Person score is then used as a secondary
// signal (a) to break ties when multiple rows match the business,
// and (b) to flag rows where the name on file may need updating.
// ============================================================

(function () {
  // Normalise: lowercase, strip punctuation, collapse whitespace.
  function normalise(s) {
    return (s || "")
      .toString()
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Levenshtein distance → similarity ratio.
  // Catches character-level typos ("Basick" vs "BASCIK").
  function levenshteinRatio(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const m = a.length,
      n = b.length;
    // Big length differences can't be typos — bail out fast.
    if (Math.abs(m - n) / Math.max(m, n) > 0.4) return 0;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return 1 - dp[m][n] / Math.max(m, n);
  }

  // Similarity blends four signals; range 0–1.
  //   Jaccard:     token overlap as a fraction of the union.
  //   Overlap:     fraction of the smaller token set contained in the larger.
  //                This handles "Bentley" vs "Bentley Coachlines" cleanly.
  //   CharContain: fallback for "spectrumlighting" vs "Spectrum Lighting".
  //   Levenshtein: character-level typo tolerance ("Basick" vs "BASCIK").
  function similarity(a, b) {
    const A = normalise(a);
    const B = normalise(b);
    if (!A || !B) return 0;
    if (A === B) return 1;

    const at = new Set(A.split(" "));
    const bt = new Set(B.split(" "));
    const inter = [...at].filter((t) => bt.has(t)).length;
    const union = new Set([...at, ...bt]).size;

    const jaccard = union === 0 ? 0 : inter / union;
    const overlap = Math.min(at.size, bt.size) === 0 ? 0 : inter / Math.min(at.size, bt.size);
    const charContain = A.includes(B) || B.includes(A) ? 1 : 0;
    const lev = levenshteinRatio(A, B);

    return Math.max(jaccard, overlap * 0.85, charContain * 0.85, lev * 0.85);
  }

  // Find candidate Bookings rows for a given (name, business).
  // Returns rows annotated with scores, sorted best-first.
  function findCandidates(rows, name, business, threshold) {
    return rows
      .map((row, idx) => {
        const supplierScore = similarity(business, row["Supplier"]);
        const contactScore = similarity(name, row["Contact Person"]);
        return {
          row,
          rowIndex: idx,
          supplierScore,
          contactScore,
          combinedScore: supplierScore * 0.75 + contactScore * 0.25,
        };
      })
      .filter((c) => c.supplierScore >= threshold)
      .sort((a, b) => b.combinedScore - a.combinedScore);
  }

  window.C2S_MATCH = { normalise, similarity, findCandidates };
})();
