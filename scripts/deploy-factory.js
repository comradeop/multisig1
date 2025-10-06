// scripts/deploy-factory.js (robust ESM script — works with or without hre.ethers)
import hre from "hardhat";
import dotenv from "dotenv";
import { ethers as EthersLib } from "ethers"; // standalone ethers used as fallback
dotenv.config();

async function main() {
  const { run, network, artifacts } = hre;

  // Compile to ensure artifacts are present
  try {
    await run("compile");
  } catch (e) {
    // we'll surface compile errors later if needed
  }

  // Try to source ethers from Hardhat first
  let hhEthers = hre.ethers; // may be undefined if plugin not loaded

  // Decide signer/provider:
  let signer;
  let provider;

  if (hhEthers && typeof hhEthers.getSigners === "function") {
    try {
      const signers = await hhEthers.getSigners();
      if (signers && signers.length > 0) {
        signer = signers[0];
        provider = signer.provider;
      }
    } catch (e) {
      // ignore, fallback below
    }
  }

  // Fallback: use standalone ethers + DEPLOYER_PK + AURORA_RPC
  if (!signer) {
    const pkRaw = process.env.DEPLOYER_PK;
    if (!pkRaw) {
      throw new Error(
        "No signer available from provider and DEPLOYER_PK not set in .env. Add DEPLOYER_PK or use a network with unlocked accounts."
      );
    }
    const pk = pkRaw.startsWith("0x") ? pkRaw : `0x${pkRaw}`;
    const rpc = process.env.AURORA_RPC || (network.config && network.config.url) || "https://0x4e4542b3.rpc.aurora-cloud.dev";
    provider = new EthersLib.JsonRpcProvider(rpc);
    signer = new EthersLib.Wallet(pk, provider);
  }

  console.log("Deploying factory with:", await (async () => {
    try { return signer.address ?? (await signer.getAddress()); } catch { return "(unknown)"; }
  })());

  // Get contract factory (prefer Hardhat's factory if available, otherwise use artifact + ethers ContractFactory)
  let contract;
  if (hhEthers && typeof hhEthers.getContractFactory === "function") {
    // use Hardhat's helper
    const Factory = await hhEthers.getContractFactory("MultisigFactory", signer);
    contract = await Factory.deploy();
    // wait for deployment (ethers v6 vs v5)
    if (typeof contract.waitForDeployment === "function") {
      await contract.waitForDeployment();
    } else if (typeof contract.deployed === "function") {
      await contract.deployed();
    } else if (contract.hash && provider) {
      await provider.waitForTransaction(contract.hash);
    }
  } else {
    // fallback: read artifact and use ethers ContractFactory
    const artifact = await artifacts.readArtifact("MultisigFactory");
    const factory = new EthersLib.ContractFactory(artifact.abi, artifact.bytecode, signer);
    contract = await factory.deploy();
    // Wait for tx confirmation
    const tx = contract.deployTransaction ?? contract.transactionHash ?? null;
    if (tx && provider) {
      const txHash = tx.hash ?? tx;
      await provider.waitForTransaction(txHash);
    } else {
      // best-effort wait
      if (typeof contract.waitForDeployment === "function") {
        await contract.waitForDeployment();
      } else if (typeof contract.deployed === "function") {
        await contract.deployed();
      }
    }
  }

  const address = contract.target ?? contract.address ?? (contract.deployTransaction && contract.deployTransaction.to) ?? "unknown";
  console.log("MultisigFactory deployed at:", address);
}

main().catch((err) => {
  console.error("Deployment failed:", err && err.message ? err.message : err);
  if (err && err.stack) console.error(err.stack);
  process.exitCode = 1;
});
