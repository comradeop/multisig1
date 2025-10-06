// frontend/src/contract/MultisigFactoryAbi.js
// Paste of the compiled MultisigFactory ABI. Exported as default.

const abi = [
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "address", "name": "creator", "type": "address" },
      { "indexed": false, "internalType": "address", "name": "multisig", "type": "address" },
      { "indexed": false, "internalType": "address[]", "name": "signers", "type": "address[]" },
      { "indexed": false, "internalType": "uint256", "name": "threshold", "type": "uint256" }
    ],
    "name": "MultisigCreated",
    "type": "event"
  },
  {
    "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "name": "allMultisigs",
    "outputs": [{ "internalType": "address", "name": "", "type": "address" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "address[]", "name": "signers", "type": "address[]" },
      { "internalType": "uint256", "name": "threshold", "type": "uint256" }
    ],
    "name": "createMultisig",
    "outputs": [{ "internalType": "address", "name": "", "type": "address" }],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getAll",
    "outputs": [{ "internalType": "address[]", "name": "", "type": "address[]" }],
    "stateMutability": "view",
    "type": "function"
  }
];

export default abi;
