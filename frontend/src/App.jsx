// frontend/src/App.jsx
import React, { useState } from "react";
import Dashboard from "./components/Dashboard";
import ConnectWallet from "./components/ConnectWallet";
import "./styles.css";

export default function App() {
  const [account, setAccount] = useState(null);

  return (
    <div className="app-shell">
      {/* Topbar - single source of truth for title + wallet */}
      <header className="topbar topbar--app">
        <div className="brand">
          <div className="brand-title">Multisig Expense Manager</div>
          <div className="brand-sub">Secure group funds & approvals</div>
        </div>

        <div className="top-actions">
          <ConnectWallet
            onAccountChange={(acct) => setAccount(acct)}
            showShort={true}
          />
        </div>
      </header>

      {/* Main dashboard */}
      <Dashboard connectedAccount={account} />
    </div>
  );
}
