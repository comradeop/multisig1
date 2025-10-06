// scripts/fund-contract.js (ESM)
import dotenv from "dotenv";
import { ethers } from "ethers";

dotenv.config();

async function main() {
  const rpc = process.env.AURORA_RPC || "https://0x4e4542b3.rpc.aurora-cloud.dev";
  const rawPk = process.env.DEPLOYER_PK;
  if (!rawPk) throw new Error("Set DEPLOYER_PK in .env (private key, no 0x OR with 0x)");
  const pk = rawPk.startsWith("0x") ? rawPk : "0x" + rawPk;

  const provider = new ethers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(pk, provider);

  const target = process.env.FUND_TARGET || "0xeea5A2E05710f49Ad8C31cd27BE8D0e2779B3Da3";
  const amount = process.env.FUND_AMOUNT || "1.0"; // in AURA

  console.log("Funding target:", target);
  console.log("From:", wallet.address);
  console.log("Amount (AURA):", amount);

  const tx = await wallet.sendTransaction({
    to: target,
    value: ethers.parseEther(amount)
  });

  console.log("Sent tx:", tx.hash);
  await tx.wait();
  console.log("Confirmed. Tx hash:", tx.hash);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
