// frontend/src/utils/resolveEns.js
import { ethers } from "ethers";

/**
 * resolveEnsName(name)
 * - If name endsWith ".eth", resolves via a MAINNET RPC.
 * - Returns address string or null.
 */
export async function resolveEnsName(name) {
  if (!name) return null;
  const n = name.trim();
  if (!n.toLowerCase().endsWith(".eth")) return null;

  const rpc = import.meta.env.VITE_MAINNET_RPC;
  if (!rpc) {
    throw new Error("VITE_MAINNET_RPC not set in frontend/.env");
  }

  const provider = new ethers.JsonRpcProvider(rpc);
  const addr = await provider.resolveName(n);
  return addr; // null if not resolvable
}
