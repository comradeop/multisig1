// scripts/deploy.js
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import hre from "hardhat";
import { ethers as EthersLib } from "ethers";

dotenv.config();

async function main() {
  const CONTRACT_NAME = "ExpenseMultisig";

  const signersEnv = process.env.DEPLOY_SIGNERS || "";
  const thresholdEnv = process.env.THRESHOLD || "2";
  const outputFile = process.env.DEPLOY_OUTPUT || "deployed-addresses.json";

  const threshold = parseInt(thresholdEnv, 10);
  if (isNaN(threshold) || threshold <= 0) {
    throw new Error("Invalid THRESHOLD in .env (must be positive integer)");
  }

  // Resolve signers
  if (!signersEnv.trim()) throw new Error("DEPLOY_SIGNERS must be set in .env");
  const signers = signersEnv.split(",").map((s) => s.trim());
  console.log("Using signers from DEPLOY_SIGNERS:", signers);

  if (threshold > signers.length) {
    throw new Error(`THRESHOLD (${threshold}) cannot be > number of signers (${signers.length})`);
  }

  // Provider
  const rpcUrl = process.env.AURORA_RPC;
  if (!rpcUrl) throw new Error("Missing AURORA_RPC in .env");
  const provider = new EthersLib.JsonRpcProvider(rpcUrl);

  // Deployer
  if (!process.env.DEPLOYER_PK) throw new Error("Missing DEPLOYER_PK in .env");
  const pk = process.env.DEPLOYER_PK.startsWith("0x")
    ? process.env.DEPLOYER_PK
    : `0x${process.env.DEPLOYER_PK}`;
  const deployerSigner = new EthersLib.Wallet(pk, provider);
  console.log("Using DEPLOYER_PK as deployer:", await deployerSigner.getAddress());

  // Balance check
  const balance = await provider.getBalance(await deployerSigner.getAddress());
  console.log("Deployer balance:", EthersLib.formatEther(balance), "ETH");
  if (balance === 0n) throw new Error("Deployer has 0 balance — fund it first!");

  console.log(`\nDeploying ${CONTRACT_NAME} with signers:`, signers, "threshold:", threshold);

  // ✅ Load artifact from Hardhat build
  const artifact = await hre.artifacts.readArtifact(CONTRACT_NAME);
  const Factory = new EthersLib.ContractFactory(
    artifact.abi,
    artifact.bytecode,
    deployerSigner
  );

  // Deploy
  const contract = await Factory.deploy(signers, threshold);
  await contract.waitForDeployment();

  const deployedAddress = await contract.getAddress();
  console.log(`${CONTRACT_NAME} deployed at: ${deployedAddress}`);

  // Save deployment info
  const out = {
    name: CONTRACT_NAME,
    address: deployedAddress,
    signers,
    threshold,
    rpcUrl,
    timestamp: new Date().toISOString(),
  };

  const outPath = path.resolve(process.cwd(), outputFile);
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log(`Saved deployment metadata to: ${outPath}`);
}

main().catch((err) => {
  console.error("Deployment failed:", err);
  process.exit(1);
});
