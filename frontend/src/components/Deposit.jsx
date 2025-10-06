// frontend/src/components/Deposit.jsx
import React, { useState } from "react";
import { ethers } from "ethers";

export default function Deposit({ small = false }) {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  // Use ACTIVE_MULTISIG if set in localStorage, otherwise fallback to env var
  function getTarget() {
    try {
      const stored = typeof window !== "undefined" ? localStorage.getItem("ACTIVE_MULTISIG") : null;
      return stored || import.meta.env.VITE_CONTRACT_ADDRESS || null;
    } catch (e) {
      return import.meta.env.VITE_CONTRACT_ADDRESS || null;
    }
  }

  async function doDeposit(e) {
    e && e.preventDefault && e.preventDefault();
    if (!window.ethereum) return alert("Install MetaMask or compatible wallet");
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return alert("Enter a valid amount");

    const target = getTarget();
    if (!target || !ethers.isAddress(target)) {
      console.error("Deposit failed: invalid target:", target);
      return alert("Deposit target contract address is not configured. Please select an active multisig or contact the admin.");
    }

    try {
      setLoading(true);
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();

      const value = ethers.parseEther(String(amount || "0"));

      const tx = await signer.sendTransaction({
        to: target,
        value
      });

      await tx.wait();
      alert("Deposit sent! Tx: " + tx.hash);
      setAmount("");
    } catch (err) {
      console.error("Deposit failed:", err);
      // Unwrap known ethers error messages if present
      const msg = err?.error?.message || err?.message || String(err);
      alert("Deposit failed: " + msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={doDeposit} style={{ marginTop: 6 }}>
      <div className="actions-deposit-row" style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ width: small ? 100 : 130, padding: 8 }}
        />
        <button type="submit" className="btn deposit" disabled={loading}>
          {loading ? "Sending..." : "Deposit"}
        </button>
      </div>
    </form>
  );
}
