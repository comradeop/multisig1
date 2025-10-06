// scripts/check-balance.js
import { ethers } from "ethers";
import dotenv from "dotenv";

dotenv.config();

async function main() {
  const addr =
    process.env.CHECK_TARGET ||
    "0xeea5A2E05710f49Ad8C31cd27BE8D0e2779B3Da3";

  const rpc = process.env.AURORA_RPC || "https://0x4e4542b3.rpc.aurora-cloud.dev";
  const provider = new ethers.JsonRpcProvider(rpc);

  const bal = await provider.getBalance(addr);
  console.log("Contract balance:", ethers.formatEther(bal), "AURA");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
