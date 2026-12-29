/** `$0.50` and `$0.000312`. Nobody knows what `null` was, and that is no zero. */
export const formatUsd = (usd: number | null) => {
  if (usd === null) {
    return "unknown";
  }

  return `$${usd.toFixed(6).replace(/(\.\d\d\d*?)0+$/, "$1")}`;
};
