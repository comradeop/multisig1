// frontend/src/components/ProposalForm.jsx
import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import abi from "../contract/ExpenseMultisigAbi";
import { resolveEnsName } from "../utils/resolveEns";

const CONTRACT_ADDRESS_DEFAULT = import.meta.env.VITE_CONTRACT_ADDRESS;
function getActiveContract() {
  try {
    return localStorage.getItem("ACTIVE_MULTISIG") || CONTRACT_ADDRESS_DEFAULT;
  } catch (e) {
    return CONTRACT_ADDRESS_DEFAULT;
  }
}

const ZERO = "0x0000000000000000000000000000000000000000";

export default function ProposalForm({ onSubmitted }) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const [resolvedAddress, setResolvedAddress] = useState(null);
  const [resolvingEns, setResolvingEns] = useState(false);

  useEffect(() => {
    let t;
    async function doResolve() {
      if (!to || !to.trim().toLowerCase().endsWith(".eth")) {
        setResolvedAddress(null);
        setResolvingEns(false);
        return;
      }
      setResolvingEns(true);
      try {
        const addr = await resolveEnsName(to.trim());
        setResolvedAddress(addr);
      } catch (err) {
        console.error("ENS resolve error:", err);
        setResolvedAddress(null);
      } finally {
        setResolvingEns(false);
      }
    }
    t = setTimeout(doResolve, 500);
    return () => clearTimeout(t);
  }, [to]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!window.ethereum) return alert("Install MetaMask");
    let toAddress = to.trim();

    try {
      if (toAddress.toLowerCase().endsWith(".eth")) {
        if (resolvedAddress) {
          toAddress = resolvedAddress;
        } else {
          const resolved = await resolveEnsName(toAddress);
          if (!resolved) return alert("Could not resolve ENS name to an address (check spelling).");
          toAddress = resolved;
        }
      }

      setLoading(true);
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();

      const active = getActiveContract();
      if (!active || !ethers.isAddress(active)) {
        setLoading(false);
        console.error("Proposal creation failed - invalid active contract:", active);
        return alert("Active multisig contract not configured or invalid. Please select a multisig.");
      }

      const contract = new ethers.Contract(active, abi, signer);

      const valueWei = amount ? ethers.parseEther(amount) : 0n;

      try {
        const rpcProvider = new ethers.JsonRpcProvider(import.meta.env.VITE_AURORA_RPC);
        const bal = await rpcProvider.getBalance(active);
        if (valueWei > bal) {
          setLoading(false);
          return alert("Contract balance is too low for this amount. Please deposit first.");
        }
      } catch (rpcErr) {
        console.warn("Aurora RPC balance check failed:", rpcErr);
      }

      const ptype = 0;
      const tx = await contract.createProposal(toAddress, valueWei, description, ptype, ZERO);
      await tx.wait();

      alert("Proposal created!");
      setTo("");
      setAmount("");
      setDescription("");
      setResolvedAddress(null);
      if (onSubmitted) onSubmitted();
    } catch (err) {
      console.error("Proposal creation error:", err);
      alert("Error: " + (err?.message || String(err)));
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setTo("");
    setAmount("");
    setDescription("");
    setResolvedAddress(null);
  }

  return (
    <form onSubmit={handleSubmit} className="form-vertical" style={{ width: "100%" }}>
      <div style={{ marginBottom: 12 }}>
        <label className="label">Recipient Address</label>
        <input className="input" value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x... or name.eth" />
        {to && to.trim().toLowerCase().endsWith(".eth") && (
          <div style={{ marginTop: 6, fontSize: 13 }}>
            {resolvingEns ? (
              "Resolving ENS..."
            ) : resolvedAddress ? (
              <>Resolved address: <code style={{ fontSize: 12 }}>{resolvedAddress}</code></>
            ) : (
              <span style={{ color: "orange" }}>Could not resolve ENS name</span>
            )}
          </div>
        )}
      </div>

      <div style={{ marginBottom: 12 }}>
        <label className="label">Amount (AURA)</label>
        <input className="input" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.1" />
      </div>

      <div style={{ marginBottom: 12 }}>
        <label className="label">Description</label>
        <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Expense purpose" />
      </div>

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8 }}>
        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Submitting..." : "Submit Proposal"}
        </button>
        <button type="button" className="btn secondary" onClick={handleClear}>Clear</button>
      </div>
    </form>
  );
}
