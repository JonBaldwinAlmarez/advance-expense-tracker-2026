// Money formatting used across the cards
export const formatMoney = (n: number): string =>
  n.toLocaleString("en-US", { maximumFractionDigits: 2 });

// Text rating for the savings rate card
export const getSavingsRating = (rate: number): string =>
  rate > 30 ? "Excellent" : rate > 20 ? "Good" : "Needs improvement";
