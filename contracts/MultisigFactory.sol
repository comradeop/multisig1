// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./ExpenseMultisig.sol";

contract MultisigFactory {
    event MultisigCreated(address indexed creator, address multisig, address[] signers, uint256 threshold);

    address[] public allMultisigs;

    /// @notice Create a new ExpenseMultisig instance
    /// @param signers list of signer addresses
    /// @param threshold required approvals (m)
    function createMultisig(address[] calldata signers, uint256 threshold) external returns (address) {
        require(signers.length >= 1, "need >=1 signer");
        require(threshold >= 1 && threshold <= signers.length, "invalid threshold");

        ExpenseMultisig m = new ExpenseMultisig(signers, threshold);

        address multisigAddr = address(m);
        allMultisigs.push(multisigAddr);

        emit MultisigCreated(msg.sender, multisigAddr, signers, threshold);
        return multisigAddr;
    }

    function getAll() external view returns (address[] memory) {
        return allMultisigs;
    }
}
