// frontend/src/components/Proposals.jsx
import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import abi from "../contract/ExpenseMultisigAbi";

const CONTRACT_ADDRESS_DEFAULT = import.meta.env.VITE_CONTRACT_ADDRESS;
const AURORA_RPC = import.meta.env.VITE_AURORA_RPC;
function getActiveContract() {
  try {
    return localStorage.getItem("ACTIVE_MULTISIG") || CONTRACT_ADDRESS_DEFAULT;
  } catch (e) {
    return CONTRACT_ADDRESS_DEFAULT;
  }
}

export default function Proposals() {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(false);

  async function loadProposals() {
    setLoading(true);
    try {
      const provider = new ethers.JsonRpcProvider(AURORA_RPC);
      const contractAddr = getActiveContract();
      if (!contractAddr || !ethers.isAddress(contractAddr)) {
        setProposals([]);
        setLoading(false);
        return console.warn("Cannot load proposals: invalid active contract:", contractAddr);
      }
      const contract = new ethers.Contract(contractAddr, abi, provider);

      const countBN = await contract.getProposalsCount();
      const count = Number(countBN.toString());
      const items = [];
      for (let i = 0; i < count; i++) {
        const p = await contract.getProposal(i);
        items.push({
          id: i,
          proposer: p[0],
          to: p[1],
          value: p[2].toString(),
          description: p[3],
          executed: p[4],
          approvals: Number(p[5].toString())
        });
      }
      setProposals(items);
    } catch (err) {
      console.error("Could not load proposals:", err);
      alert("Could not load proposals: " + (err?.message || err));
      setProposals([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProposals();
    const handler = () => loadProposals();
    window.addEventListener("activeMultisigChanged", handler);
    window.addEventListener("refreshProposals", handler);
    return () => {
      window.removeEventListener("activeMultisigChanged", handler);
      window.removeEventListener("refreshProposals", handler);
    };
  }, []);

  async function doAction(action, id) {
    if (!window.ethereum) return alert("Install MetaMask");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const active = getActiveContract();
      if (!active || !ethers.isAddress(active)) return alert("No active multisig selected or invalid address.");

      const contract = new ethers.Contract(active, abi, signer);

      let tx;
      if (action === "approve") tx = await contract.approve(id);
      if (action === "revoke") tx = await contract.revoke(id);
      if (action === "execute") tx = await contract.execute(id);

      await tx.wait();
      alert(`${action} successful`);
      loadProposals();
    } catch (err) {
      console.error("Action error:", err);
      alert("Action error: " + (err?.message || err));
    }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h4 style={{ margin: 0 }}>Proposals</h4>
        <div>
          <button className="btn small secondary" onClick={loadProposals} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      <div>
        {proposals.length === 0 && <div className="proposal-card">No proposals yet</div>}
        {proposals.map(p => (
          <div key={p.id} className="proposal-card">
            <div style={{ fontWeight: 800 }}>#{p.id} {p.description}</div>
            <div className="small-muted" style={{ marginTop: 6 }}>Proposer: {p.proposer}</div>
            <div className="small-muted">To: {p.to}</div>
            <div style={{ marginTop: 6 }}>Value: {ethers.formatEther(BigInt(p.value || "0"))} AURA</div>
            <div style={{ marginTop: 6 }}>Approvals: {p.approvals}</div>
            <div style={{ marginTop: 6 }}>Executed: {String(p.executed)}</div>

            <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
              <button className="btn small" onClick={() => doAction("approve", p.id)}>Approve</button>
              <button className="btn small secondary" onClick={() => doAction("revoke", p.id)}>Revoke</button>
              <button className="btn small ghost" onClick={() => doAction("execute", p.id)}>Execute</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
