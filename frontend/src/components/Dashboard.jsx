// frontend/src/components/Dashboard.jsx
import React, { useRef, useState, useEffect } from "react";
import MultisigList from "./MultisigList";
import Deposit from "./Deposit";
import ProposalForm from "./ProposalForm";
import Proposals from "./Proposals";
import PriceFeedDashboard from "./PriceFeedDashboard";
import CreateMultisig from "./CreateMultisig";
// Note: DO NOT import ConnectWallet here — keep wallet UI in App.jsx

function shortAddr(a = "") {
  if (!a) return "";
  return a.slice(0, 6) + "…" + a.slice(-4);
}

export default function Dashboard({ connectedAccount }) {
  const defaultContract =
    import.meta.env.VITE_CONTRACT_ADDRESS || "0xeea5A2E05710f49Ad8C31cd27BE8D0e2779B3Da3";

  const [activeMultisig, setActiveMultisig] = useState(() => {
    return localStorage.getItem("ACTIVE_MULTISIG") || defaultContract;
  });

  const copyRef = useRef(null);
  const [openProposals, setOpenProposals] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // sync with storage + custom events
  useEffect(() => {
    function updateActive() {
      const v = localStorage.getItem("ACTIVE_MULTISIG") || defaultContract;
      setActiveMultisig(v);
    }
    window.addEventListener("storage", updateActive);
    window.addEventListener("activeMultisigChanged", updateActive);
    return () => {
      window.removeEventListener("storage", updateActive);
      window.removeEventListener("activeMultisigChanged", updateActive);
    };
  }, [defaultContract]);

  function setActiveAndPersist(addr) {
    if (!addr) return;
    localStorage.setItem("ACTIVE_MULTISIG", addr);
    setActiveMultisig(addr);
    window.dispatchEvent(new Event("activeMultisigChanged"));
  }

  function copyContract() {
    if (!activeMultisig) return alert("No active multisig selected");
    navigator.clipboard?.writeText(activeMultisig).then(() => {
      const el = copyRef.current;
      if (el) {
        const prev = el.innerText;
        el.innerText = "Copied!";
        setTimeout(() => (el.innerText = prev), 1200);
      } else {
        alert("Address copied");
      }
    }).catch(() => alert("Copy failed"));
  }

  function openExplorer(addr = activeMultisig) {
    if (!addr) return;
    const base =
      import.meta.env.VITE_EXPLORER || "https://0x4e4542b3.explorer.aurora-cloud.dev";
    window.open(`${base}/address/${addr}`, "_blank");
  }

  return (
    <div style={{ width: "100%" }}>
      {/* NOTE: Header + ConnectWallet intentionally removed here.
          Keep header / wallet in App.jsx to avoid duplicate UI. */}

      {/* Main grid */}
      <div className="dashboard-grid" style={{ alignItems: "start" }}>
        {/* Left: quick actions */}
        <aside className="sidebar">
          <div className="card">
            <div style={{ fontWeight: 800 }}>Quick Actions</div>

            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 13, color: "var(--muted)", fontWeight: 700 }}>
                Create Multisig
              </div>
              <div style={{ marginTop: 8 }}>
                <CreateMultisig onCreated={(addr) => setActiveAndPersist(addr)} />
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 13, color: "var(--muted)", fontWeight: 700 }}>
                Deposit to Contract
              </div>
              <div style={{ marginTop: 10 }}>
                <Deposit />
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 13, color: "var(--muted)", fontWeight: 700 }}>
                Active Multisig
              </div>
              <div
                style={{
                  marginTop: 8,
                  display: "flex",
                  gap: 8,
                  alignItems: "center"
                }}
              >
                <div
                  style={{ fontSize: 13, color: "var(--text)", fontWeight: 700 }}
                >
                  {shortAddr(activeMultisig)}
                </div>
                <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                  <button ref={copyRef} className="btn small secondary" onClick={copyContract}>
                    Copy
                  </button>
                  <button className="btn small ghost" onClick={() => openExplorer(activeMultisig)}>
                    Explorer
                  </button>
                </div>
              </div>
            </div>

            {/* Show Modal Button */}
            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 13, color: "var(--muted)", fontWeight: 700 }}>
                Your Multisigs
              </div>
              <button
                className="btn small secondary"
                onClick={() => setShowModal(true)}
                style={{ marginTop: 8 }}
              >
                Show All
              </button>
            </div>
          </div>
        </aside>

        {/* Center */}
        <main className="main">
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Create Proposal</h3>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                Using: <strong>{shortAddr(activeMultisig)}</strong>
              </div>
            </div>

            <div className="panel-body open" style={{ marginTop: 12 }}>
              <ProposalForm onSubmitted={() => window.dispatchEvent(new Event("refreshProposals"))} />
            </div>

            <div style={{ marginTop: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0 }}>Proposals</h3>
                <div>
                  <button className="btn small secondary" onClick={() => setOpenProposals(s => !s)}>
                    {openProposals ? "Close" : "Open"}
                  </button>
                </div>
              </div>

              <div className={`panel-body ${openProposals ? "open" : "closed"}`} style={{ marginTop: 12 }}>
                <Proposals />
              </div>
            </div>
          </div>
        </main>

        {/* Right */}
        <aside className="rightbar">
          <div className="card pricefeed-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 800 }}>Market Prices</div>
            </div>
            <div style={{ marginTop: 12 }}>
              <PriceFeedDashboard />
            </div>
          </div>
        </aside>
      </div>

      {/* Modal — for viewing all multisigs */}
      {showModal && (
        <div className="multisig-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="multisig-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2>Your Multisigs</h2>
              <button className="btn small secondary" onClick={() => setShowModal(false)}>Close</button>
            </div>
            <div style={{ marginTop: 16 }}>
              <MultisigList
                connectedAccount={connectedAccount}
                expanded
                allowMultiple
                onSelect={(addr) => { setActiveAndPersist(addr); setShowModal(false); }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="footer" style={{ marginTop: 28 }}>&nbsp;</div>
    </div>
  );
}
