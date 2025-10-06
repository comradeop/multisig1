// frontend/src/components/PriceFeedDashboard.jsx
import React, { useEffect, useRef, useState } from "react";
import { ethers } from "ethers";

const FEEDS = [
  { symbol: "SOL", name: "Solana", aggregator: "0x8Bf647D737c5e00814252E3cB67b90def047AA56", img: "/tokens/sol.png" },
  { symbol: "NEAR", name: "NEAR", aggregator: "0x7869623D03871674351e6f8bd6a5B2aD0a82dc46", img: "/tokens/near.png" },
  { symbol: "BNB", name: "BNB", aggregator: "0x4842B1b7210a089b451ff41D229bD324Fc6CB305", img: "/tokens/bnb.png" }
];

const AGG_ABI = [
  "function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)",
  "function decimals() view returns (uint8)"
];

const RPC = import.meta.env.VITE_AURORA_RPC || "https://0x4e4542b3.rpc.aurora-cloud.dev";

function formatPrice(p) {
  if (p == null || Number.isNaN(p)) return "—";
  return Number(p).toLocaleString(undefined, { maximumFractionDigits: 4 });
}

function demoPrice(symbol) {
  const base = { SOL: 230, NEAR: 3, BNB: 1170 }[symbol] || (Math.random() * 100);
  const jitter = (Math.random() - 0.5) * (base * 0.02);
  return Math.max(0.01, base + jitter);
}

export default function PriceFeedDashboard() {
  const providerRef = useRef(null);
  const [state, setState] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    providerRef.current = new ethers.JsonRpcProvider(RPC);
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadAll() {
    setLoading(true);
    const next = {};
    for (const f of FEEDS) {
      try {
        const c = new ethers.Contract(f.aggregator, AGG_ABI, providerRef.current);
        let decimals = 8;
        try {
          decimals = Number((await c.decimals()).toString());
        } catch (dErr) {}
        const ld = await c.latestRoundData();
        const ans = ld && ld[1] != null ? ld[1].toString() : null;
        const price = ans && ans !== "0" ? Number(ans) / Math.pow(10, decimals) : demoPrice(f.symbol);
        next[f.symbol] = { name: f.name, price, img: f.img };
      } catch (err) {
        console.warn("feed error", f.symbol, err);
        next[f.symbol] = { name: f.name, price: demoPrice(f.symbol), img: f.img };
      }
    }
    setState(next);
    setLoading(false);
  }

  return (
    <div>
      {/* Top row: only Refresh button — heading comes from Dashboard card */}
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginBottom: 8 }}>
        <button className="btn small secondary" onClick={loadAll} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* token boxes */}
      <div>
        {FEEDS.map((f) => {
          const d = state[f.symbol] || {};
          return (
            <div
              key={f.symbol}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#fff",
                padding: "12px",
                borderRadius: 10,
                marginBottom: 10,
                boxShadow: "0 6px 18px rgba(11,22,36,0.03)",
                border: "1px solid rgba(11,22,36,0.03)"
              }}
            >
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <img src={f.img} alt={f.symbol} className="token-img" width="40" height="40" />
                <div>
                  <div style={{ fontWeight: 700 }}>{d.name || f.name}</div>
                  <div style={{ color: "var(--muted)", fontSize: 12 }}>{f.symbol}</div>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 800, color: "var(--accent-600)" }}>
                  {d.price != null ? `$${formatPrice(d.price)}` : "—"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}