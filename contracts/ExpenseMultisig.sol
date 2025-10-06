// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract ExpenseMultisig is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum ProposalType { ETH_TRANSFER, ERC20_TRANSFER, ADD_SIGNER, REMOVE_SIGNER }

    struct Proposal {
        address proposer;
        address to;
        uint256 value;
        string description;
        bool executed;
        uint256 approvals;
        ProposalType ptype;
        address token; // ERC20 token address OR for add/remove signer the signer address (if used)
    }

    mapping(address => bool) public isSigner;
    address[] public signers;
    uint256 public threshold;
    Proposal[] public proposals;
    mapping(uint256 => mapping(address => bool)) public approved;

    event Deposit(address indexed sender, uint256 amount);
    event ProposalCreated(uint256 indexed id, address proposer, ProposalType ptype, address to, uint256 value, string description);
    event Approved(uint256 indexed id, address indexed signer);
    event Revoked(uint256 indexed id, address indexed signer);
    event Executed(uint256 indexed id, address executor);
    event SignerAdded(address signer);
    event SignerRemoved(address signer);

    modifier onlySigner() {
        require(isSigner[msg.sender], "Not a signer");
        _;
    }

    constructor(address[] memory _signers, uint256 _threshold) {
        require(_signers.length > 0, "Must have signers");
        require(_threshold > 0 && _threshold <= _signers.length, "Invalid threshold");
        for (uint i = 0; i < _signers.length; i++) {
            address s = _signers[i];
            require(s != address(0), "Invalid signer");
            require(!isSigner[s], "Duplicate signer");
            isSigner[s] = true;
            signers.push(s);
        }
        threshold = _threshold;
    }

    receive() external payable {
        emit Deposit(msg.sender, msg.value);
    }

    function createProposal(
        address to,
        uint256 value,
        string memory description,
        ProposalType ptype,
        address tokenOrSigner
    ) external onlySigner returns (uint256) {
        require(to != address(0) || ptype == ProposalType.ADD_SIGNER || ptype == ProposalType.REMOVE_SIGNER, "Invalid 'to' address");
        if (ptype == ProposalType.ETH_TRANSFER) {
            require(value <= address(this).balance, "Insufficient contract balance");
        }
        Proposal memory p = Proposal({
            proposer: msg.sender,
            to: to,
            value: value,
            description: description,
            executed: false,
            approvals: 0,
            ptype: ptype,
            token: tokenOrSigner
        });
        proposals.push(p);
        uint256 id = proposals.length - 1;
        emit ProposalCreated(id, msg.sender, ptype, to, value, description);
        return id;
    }

    function approve(uint256 proposalId) external onlySigner {
        require(proposalId < proposals.length, "Invalid proposal");
        Proposal storage p = proposals[proposalId];
        require(!p.executed, "Already executed");
        require(!approved[proposalId][msg.sender], "Already approved");
        approved[proposalId][msg.sender] = true;
        p.approvals += 1;
        emit Approved(proposalId, msg.sender);
    }

    function revoke(uint256 proposalId) external onlySigner {
        require(proposalId < proposals.length, "Invalid proposal");
        Proposal storage p = proposals[proposalId];
        require(!p.executed, "Already executed");
        require(approved[proposalId][msg.sender], "Not approved");
        approved[proposalId][msg.sender] = false;
        p.approvals -= 1;
        emit Revoked(proposalId, msg.sender);
    }

    function execute(uint256 proposalId) external nonReentrant onlySigner {
        require(proposalId < proposals.length, "Invalid proposal");
        Proposal storage p = proposals[proposalId];
        require(!p.executed, "Already executed");
        require(p.approvals >= threshold, "Not enough approvals");

        p.executed = true;

        if (p.ptype == ProposalType.ETH_TRANSFER) {
            (bool ok, ) = p.to.call{value: p.value}("");
            require(ok, "ETH transfer failed");
        } else if (p.ptype == ProposalType.ERC20_TRANSFER) {
            require(p.token != address(0), "Token address required");
            IERC20(p.token).safeTransfer(p.to, p.value);
        } else if (p.ptype == ProposalType.ADD_SIGNER) {
            address newSigner = p.token == address(0) ? p.to : p.token;
            _addSigner(newSigner);
        } else if (p.ptype == ProposalType.REMOVE_SIGNER) {
            address remSigner = p.token == address(0) ? p.to : p.token;
            _removeSigner(remSigner);
        } else {
            revert("Unknown proposal type");
        }

        emit Executed(proposalId, msg.sender);
    }

    function _addSigner(address _s) internal {
        require(_s != address(0), "Invalid signer");
        require(!isSigner[_s], "Already signer");
        isSigner[_s] = true;
        signers.push(_s);
        emit SignerAdded(_s);
    }

    function _removeSigner(address _s) internal {
        require(isSigner[_s], "Not a signer");
        isSigner[_s] = false;
        uint256 active = activeSignersCount();
        if (threshold > active) {
            threshold = active;
        }
        emit SignerRemoved(_s);
    }

    function activeSignersCount() public view returns (uint256) {
        uint256 cnt = 0;
        for (uint i = 0; i < signers.length; i++) {
            if (isSigner[signers[i]]) cnt++;
        }
        return cnt;
    }

    function getSigners() public view returns (address[] memory) {
        uint256 cnt = activeSignersCount();
        address[] memory out = new address[](cnt);
        uint idx = 0;
        for (uint i = 0; i < signers.length; i++) {
            if (isSigner[signers[i]]) {
                out[idx] = signers[i];
                idx++;
            }
        }
        return out;
    }

    function getProposalsCount() public view returns (uint256) {
        return proposals.length;
    }

    function getProposal(uint256 id) public view returns (
        address proposer,
        address to,
        uint256 value,
        string memory description,
        bool executed,
        uint256 approvals,
        ProposalType ptype,
        address token
    ) {
        Proposal storage p = proposals[id];
        return (p.proposer, p.to, p.value, p.description, p.executed, p.approvals, p.ptype, p.token);
    }
}
