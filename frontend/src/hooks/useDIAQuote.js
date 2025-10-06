import { useState, useEffect } from "react";

/**
 * useDIAQuote - fetches DIA data for a given assetName.
 * assetName examples: "Bitcoin", "Ethereum", "Aurora" (confirm exact asset name on diadata)
 */
export function useDIAQuote(assetName, refreshInterval = 60_000) {
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!assetName) return;
    let mounted = true;
    const endpoint = `https://api.diadata.org/v1/assetQuotation/${assetName}/0x0000000000000000000000000000000000000000`;

    async function fetchQuote() {
      try {
        const res = await fetch(endpoint);
        if (!res.ok) throw new Error("DIA API error");
        const data = await res.json();
        if (mounted) setQuote(data);
      } catch (e) {
        if (mounted) setError(e.message);
      }
    }

    fetchQuote();
    const id = setInterval(fetchQuote, refreshInterval);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, [assetName, refreshInterval]);

  return { quote, error };
}
