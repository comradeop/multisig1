import "@nomicfoundation/hardhat-ethers";
import dotenv from "dotenv";

dotenv.config();

const AURORA_RPC =
  process.env.AURORA_RPC || "https://0x4e4542b3.rpc.aurora-cloud.dev";
const DEPLOYER_PK = process.env.DEPLOYER_PK
  ? `0x${process.env.DEPLOYER_PK}`
  : undefined;

export default {
  defaultNetwork: "aurora_of_aura",
  networks: {
    hardhat: {
      type: "edr-simulated",   // ✅ required in v3
      chainId: 1337,
    },
    aurora_of_aura: {
      type: "http",            // ✅ required in v3
      url: AURORA_RPC,
      chainId: 1313161907,
      accounts: DEPLOYER_PK ? [DEPLOYER_PK] : [],
    },
  },
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
};
