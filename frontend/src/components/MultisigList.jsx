// frontend/src/components/MultisigList.jsx
import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import factoryAbi from "../contract/MultisigFactoryAbi";
import multisigAbi from "../contract/ExpenseMultisigAbi"; // reuse your multisig ABI to call common functions

// Try env var first, then deployed-addresses.json fallback (if present)
let FACTORY_ADDRESS = import.meta.env.VITE_FACTORY_ADDRESS || null;
let AURORA_RPC = import.meta.env.VITE_AURORA_RPC || "https://testnet.aurora.dev";

// Attempt to import deployed-addresses.json if the file exists in the build.
// NOTE: path is relative to this file: ../../deployed-addresses.json (frontend/deployed-addresses.json)
let deployed = null;
try {
  // eslint-disable-next-line import/no-unresolved, @typescript-eslint/no-var-requires
  deployed = require("../../deployed-addresses.json");
  if (!FACTORY_ADDRESS && deployed && deployed.MultisigFactory) {
    FACTORY_ADDRESS = deployed.MultisigFactory;
  }
  if (deployed && deployed.AuroraRpc && !import.meta.env.VITE_AURORA_RPC) {
    AURORA_RPC = deployed.AuroraRpc;
  }
} catch (e) {
  // file not present or bundler doesn't allow require — that's fine, fallback to env only
  deployed = null;
}

function short(a = "") {
  if (!a) return "";
  return a.slice(0, 6) + "…" + a.slice(-4);
}

/**
 * Utility: given a multisig contract instance and an address, attempt to detect
 * whether `addr` is a signer/owner of that multisig. We try a few common function names
 * to support different multisig implementations.
 */
async function isSignerOf(multisigContract, addr) {
  if (!addr) return false;
  try {
    // common helper: getSigners() returning address[]
    if (typeof multisigContract.getSigners === "function") {
      const arr = await multisigContract.getSigners();
      return Array.isArray(arr) && arr.some(a => a.toLowerCase() === addr.toLowerCase());
    }

    // sometimes named owners() or getOwners()
    if (typeof multisigContract.getOwners === "function") {
      const arr = await multisigContract.getOwners();
      return Array.isArray(arr) && arr.some(a => a.toLowerCase() === addr.toLowerCase());
    }
    if (typeof multisigContract.owners === "function") {
      const arr = await multisigContract.owners();
      if (Array.isArray(arr)) return arr.some(a => a.toLowerCase() === addr.toLowerCase());
    }

    // single-item accessor signers(uint256) - try reading first N entries (cheap)
    if (typeof multisigContract.signers === "function") {
      // attempt first 20 entries (most multisigs are small)
      for (let i = 0; i < 20; i++) {
        try {
          const val = await multisigContract.signers(i);
          if (!val) break;
          if (val.toLowerCase() === addr.toLowerCase()) return true;
        } catch (e) {
          break; // index out of range or function not behaving like this
        }
      }
    }

    // sometimes there's an isSigner(address) boolean
    if (typeof multisigContract.isSigner === "function") {
      try {
        const ok = await multisigContract.isSigner(addr);
        if (typeof ok === "boolean") return ok;
      } catch (e) {}
    }

    // fallback: if contract exposes a 'creator' or 'owner' public var
    if (typeof multisigContract.creator === "function") {
      try {
        const creator = await multisigContract.creator();
        if (creator && creator.toLowerCase() === addr.toLowerCase()) return true;
      } catch (e) {}
    }
  } catch (err) {
    // ignore errors per-contract so other checks still proceed
    // console.debug("isSignerOf error", err);
  }
  return false;
}

export default function MultisigList({ onSelect, connectedAccount }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  async function load() {
    setLoading(true);
    try {
      // Validate factory address before trying to instantiate it
      if (!FACTORY_ADDRESS || !ethers.isAddress(FACTORY_ADDRESS)) {
        console.warn("Factory address not configured or invalid:", FACTORY_ADDRESS);
        setList([]);
        setLoading(false);
        return;
      }

      const provider = new ethers.JsonRpcProvider(AURORA_RPC);
      const factory = new ethers.Contract(FACTORY_ADDRESS, factoryAbi, provider);

      // getAll may return addresses or an object — normalize to array
      const arr = await factory.getAll();
      const addresses = Array.isArray(arr) ? arr : [];

      // If no connectedAccount provided, show full list (or you may choose to show empty)
      if (!connectedAccount) {
        setList(addresses);
        setLoading(false);
        return;
      }

      // Filter: for each multisig address, check if connectedAccount is a signer.
      const filtered = [];
      for (const addr of addresses) {
        try {
          if (!addr || !ethers.isAddress(addr)) {
            console.warn("Skipping invalid multisig address from factory:", addr);
            continue;
          }
          const msContract = new ethers.Contract(addr, multisigAbi, provider);
          const ok = await isSignerOf(msContract, connectedAccount);
          if (ok) filtered.push(addr);
        } catch (err) {
          // if reading the multisig fails, skip it
          console.warn("skip multisig", addr, err);
        }
      }

      setList(filtered);
    } catch (err) {
      console.error("Could not load multisigs", err);
      setList([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const handler = () => load(); // refresh when active changes (or you can be more specific)
    window.addEventListener("activeMultisigChanged", handler);
    return () => window.removeEventListener("activeMultisigChanged", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectedAccount]);

  function makeActive(addr) {
    if (!addr) return;
    localStorage.setItem("ACTIVE_MULTISIG", addr);
    window.dispatchEvent(new Event("activeMultisigChanged"));
    if (onSelect) onSelect(addr);
  }

  function openExplorer(a) {
    const base = import.meta.env.VITE_EXPLORER || (deployed && deployed.VITE_EXPLORER) || "https://0x4e4542b3.explorer.aurora-cloud.dev";
    if (!a) return;
    window.open(`${base}/address/${a}`, "_blank");
  }

  function copyToClipboard(a) {
    navigator.clipboard?.writeText(a);
  }

  if (collapsed) {
    return (
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Your Multisigs</strong>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn small secondary" onClick={() => setCollapsed(false)}>Expand</button>
            <button className="btn small secondary" onClick={load} disabled={loading}>{loading ? "..." : "Refresh"}</button>
          </div>
        </div>
      </div>
    );
  }

  const active = (typeof window !== "undefined") ? (localStorage.getItem("ACTIVE_MULTISIG") || "") : "";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>Your Multisigs</strong>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn small secondary" onClick={load} disabled={loading}>{loading ? "..." : "Refresh"}</button>
          <button className="btn small secondary" onClick={() => setCollapsed(true)}>Collapse</button>
        </div>
      </div>

      <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
        {list.length === 0 && <div className="proposal-card">No multisigs found for this account</div>}

        {list.map((a, i) => {
          const isActive = active === a;
          return (
            <div
              key={a}
              className={`proposal-card multisig-row ${isActive ? "active-multisig" : ""}`}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{`#${i} — ${short(a)}`}</div>
                <div style={{ color: "var(--muted)", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a}</div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
                <button className="btn small secondary" onClick={() => copyToClipboard(a)}>Copy</button>
                <button className="btn small ghost" onClick={() => openExplorer(a)}>Explorer</button>
                <button className="btn small" onClick={() => makeActive(a)}>{isActive ? "Active" : "Open"}</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
