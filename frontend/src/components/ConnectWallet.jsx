// frontend/src/components/ConnectWallet.jsx
import React, { useEffect, useState, useRef } from "react";
import { ethers } from "ethers";

// constants
const AURORA_CHAIN_ID_HEX = "0x4e4542b3";
let AURORA_RPC = import.meta.env.VITE_AURORA_RPC || "https://0x4e4542b3.rpc.aurora-cloud.dev";

// Try to read from deployed-addresses.json (optional)
try {
  // eslint-disable-next-line import/no-unresolved, @typescript-eslint/no-var-requires
  const deployed = require("../../deployed-addresses.json");
  if (deployed?.AuroraRpc && !import.meta.env.VITE_AURORA_RPC) {
    AURORA_RPC = deployed.AuroraRpc;
  }
} catch (e) {
  // ignore if file not present
}

function shortAddr(a = "") {
  if (!a) return "";
  return a.slice(0, 6) + "…" + a.slice(-4);
}

export default function ConnectWallet({ onAccountChange, showShort = true }) {
  const [account, setAccount] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [balance, setBalance] = useState(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    async function init() {
      if (!window.ethereum) return;
      try {
        const addrs = await window.ethereum.request({ method: "eth_accounts" });
        const a = Array.isArray(addrs) && addrs.length ? addrs[0] : null;
        if (a) {
          setAccount(a);
          onAccountChange?.(a);
          await fetchBalance(a);
        }
      } catch (e) {}
    }
    init();

    const handleAccountsChanged = (addrs) => {
      const a = Array.isArray(addrs) && addrs.length ? addrs[0] : null;
      setAccount(a);
      onAccountChange?.(a);
      if (a) fetchBalance(a);
      if (!a) {
        localStorage.removeItem("connected");
      }
    };

    window.ethereum?.on?.("accountsChanged", handleAccountsChanged);

    return () => {
      mounted.current = false;
      window.ethereum?.removeListener?.("accountsChanged", handleAccountsChanged);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onAccountChange]);

  async function fetchBalance(addr) {
    try {
      const provider = window.ethereum
        ? new ethers.BrowserProvider(window.ethereum)
        : new ethers.JsonRpcProvider(AURORA_RPC);
      const bal = await provider.getBalance(addr);
      setBalance(Number(ethers.formatEther(bal)));
    } catch (e) {
      setBalance(null);
    }
  }

  async function ensureNetwork() {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: AURORA_CHAIN_ID_HEX }],
      });
    } catch (err) {
      if (err?.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: AURORA_CHAIN_ID_HEX,
              chainName: "Aurora Virtual Chain",
              nativeCurrency: { name: "AURA", symbol: "AURA", decimals: 18 },
              rpcUrls: [AURORA_RPC],
            },
          ],
        });
      } else {
        console.error("Network switch error", err);
      }
    }
  }

  async function connect() {
    if (!window.ethereum) return alert("Please install MetaMask");
    setConnecting(true);
    try {
      await ensureNetwork();
      const addrs = await window.ethereum.request({ method: "eth_requestAccounts" });
      const a = Array.isArray(addrs) && addrs.length ? addrs[0] : null;
      setAccount(a);
      onAccountChange?.(a);
      if (a) await fetchBalance(a);
      localStorage.setItem("connected", "1");
    } catch (err) {
      console.error("Connect failed", err);
      alert("Could not connect wallet: " + (err?.message || err));
    } finally {
      setConnecting(false);
    }
  }

  async function disconnect() {
    try {
      localStorage.removeItem("connected");
      setAccount(null);
      setBalance(null);
      onAccountChange?.(null);
      // reload to reset provider/signer state in the UI
      window.location.reload();
    } catch (err) {
      console.error("Disconnect error", err);
    }
  }

  function copyAddress() {
    if (!account) return;
    navigator.clipboard
      .writeText(account)
      .then(() => alert("Address copied to clipboard"))
      .catch(() => alert("Copy failed"));
  }

  return (
    <div className="connect-wallet-top">
      {!account ? (
        <button className="btn" onClick={connect} disabled={connecting}>
          {connecting ? "Connecting…" : "Connect Wallet"}
        </button>
      ) : (
        <div className="wallet-block">
          <div className="wallet-pill">
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ fontWeight: 800 }}>{showShort ? shortAddr(account) : account}</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                {balance != null ? `${balance.toFixed(4)} AURA` : "— AURA"}
              </div>
            </div>
          </div>

          <div className="wallet-actions">
            <button className="btn small secondary" onClick={copyAddress}>Copy</button>
            <button className="btn small" onClick={disconnect}>Disconnect</button>
          </div>
        </div>
      )}
    </div>
  );
}
