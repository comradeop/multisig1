// frontend/src/components/Deposit.jsx
import React, { useState } from "react";
import { ethers } from "ethers";

export default function Deposit({ small = false }) {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const target = import.meta.env.VITE_CONTRACT_ADDRESS;

  async function doDeposit(e) {
    e && e.preventDefault && e.preventDefault();
    if (!window.ethereum) return alert("Install MetaMask");
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return alert("Enter a valid amount");
    try {
      setLoading(true);
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const tx = await signer.sendTransaction({
        to: target,
        value: ethers.parseEther(String(amount || "0"))
      });
      await tx.wait();
      alert("Deposit sent! Tx: " + tx.hash);
      setAmount("");
    } catch (err) {
      console.error(err);
      alert("Deposit failed: " + (err?.message || err));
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
