// frontend/src/components/CreateMultisig.jsx
import React, { useState } from "react";
import { ethers } from "ethers";
import factoryAbi from "../contract/MultisigFactoryAbi";

let FACTORY_ADDRESS = import.meta.env.VITE_FACTORY_ADDRESS || null;
const AURORA_RPC = import.meta.env.VITE_AURORA_RPC || "https://testnet.aurora.dev";

// Optional: fallback to deployed-addresses.json
try {
  // eslint-disable-next-line import/no-unresolved, @typescript-eslint/no-var-requires
  const deployed = require("../../deployed-addresses.json");
  if (!FACTORY_ADDRESS && deployed?.MultisigFactory) {
    FACTORY_ADDRESS = deployed.MultisigFactory;
  }
} catch (e) {
  // ignore if missing
}

export default function CreateMultisig({ onCreated }) {
  const [signersText, setSignersText] = useState("");
  const [threshold, setThreshold] = useState(2);
  const [loading, setLoading] = useState(false);

  function parseSigners(text) {
    return text.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
  }

  async function doCreate(e) {
    e?.preventDefault?.();
    const signers = parseSigners(signersText);
    if (signers.length < 1) return alert("Add at least one signer address");
    if (threshold < 1 || threshold > signers.length) return alert("Invalid threshold");

    if (!FACTORY_ADDRESS || !ethers.isAddress(FACTORY_ADDRESS)) {
      return alert("Factory address not configured properly. Please check your environment or deployed-addresses.json");
    }

    try {
      setLoading(true);
      if (!window.ethereum) return alert("Install MetaMask");
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const factory = new ethers.Contract(FACTORY_ADDRESS, factoryAbi, signer);

      const tx = await factory.createMultisig(signers, Number(threshold));
      const receipt = await tx.wait();

      // try to get the MultisigCreated event
      let newAddr = null;
      if (receipt && receipt.events) {
        for (const ev of receipt.events) {
          if (ev.event === "MultisigCreated" && ev.args && ev.args.multisig) {
            newAddr = ev.args.multisig;
            break;
          }
        }
      }

      // fallback: read last multisig from factory
      if (!newAddr) {
        try {
          const rpc = new ethers.JsonRpcProvider(AURORA_RPC);
          const factoryRead = new ethers.Contract(FACTORY_ADDRESS, factoryAbi, rpc);
          const arr = await factoryRead.getAll();
          if (Array.isArray(arr) && arr.length) newAddr = arr[arr.length - 1];
        } catch (err) {
          console.warn("fallback getAll failed", err);
        }
      }

      if (!newAddr) {
        alert("Created but could not determine new multisig address automatically. Check factory events.");
      } else {
        // auto-activate new multisig
        localStorage.setItem("ACTIVE_MULTISIG", newAddr);
        window.dispatchEvent(new Event("activeMultisigChanged"));
        if (onCreated) onCreated(newAddr);
        alert("Multisig created: " + newAddr);
      }

      setSignersText("");
      setThreshold(2);
    } catch (err) {
      console.error(err);
      alert("Create failed: " + (err?.message || err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={doCreate}>
      <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 6 }}>Signers (comma or newline separated)</div>
      <textarea
        value={signersText}
        onChange={(e) => setSignersText(e.target.value)}
        placeholder="0x123..., 0x456..., ..."
        style={{ width: "100%", minHeight: 90, padding: 10, borderRadius: 8, border: "1px solid #e9eef0" }}
      />
      <div style={{ marginTop: 10 }}>
        <div style={{ fontSize: 13, color: "var(--muted)" }}>Threshold</div>
        <input
          type="number"
          min={1}
          max={20}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          style={{ marginTop: 6, padding: 8, borderRadius: 8, border: "1px solid #e9eef0", width: 80 }}
        />
      </div>

      <div style={{ marginTop: 12 }}>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Creating…" : "Create Multisig"}
        </button>
      </div>
    </form>
  );
}
