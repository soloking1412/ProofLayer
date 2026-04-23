// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/utils/ReentrancyGuard.sol";

interface IProofCred {
    function mint(
        address builder,
        uint256 milestoneId,
        address funder,
        bytes32 specHash,
        string calldata ecosystemTag
    ) external returns (uint256);
}

contract ProofLayerEscrow is ReentrancyGuard {
    enum Status { Funded, ProofSubmitted, Verified, Refunded }
    enum VerifyMode { AUTO, PEER }

    struct Milestone {
        address funder;
        address builder;
        uint256 amount;
        uint256 deadline;
        bytes32 specHash;
        bytes32 proofHash;
        Status status;
        VerifyMode mode;
        string ecosystemTag;
    }

    error ZeroAmount();
    error NotBuilder();
    error NotFunder();
    error WrongStatus();
    error DeadlineNotPassed();
    error DeadlinePassed();
    error HashMismatch();
    error AlreadyVoted();
    error TransferFailed();

    uint256 public constant PEER_QUORUM = 1;

    mapping(uint256 => Milestone) public milestones;
    mapping(uint256 => mapping(address => bool)) public peerVotes;
    mapping(uint256 => uint256) public voteCount;
    uint256 public nextId;
    address public immutable proofCred;

    event MilestoneCreated(uint256 indexed id, address funder, address builder, uint256 amount);
    event ProofSubmitted(uint256 indexed id, bytes32 proofHash);
    event MilestoneVerified(uint256 indexed id, VerifyMode mode);
    event FundsReleased(uint256 indexed id, address builder, uint256 amount);
    event Refunded(uint256 indexed id, address funder, uint256 amount);

    constructor(address _proofCred) {
        proofCred = _proofCred;
    }

    function createMilestone(
        address builder,
        uint256 deadline,
        bytes32 specHash,
        VerifyMode mode,
        string calldata ecosystemTag
    ) external payable nonReentrant returns (uint256 milestoneId) {
        if (msg.value == 0) revert ZeroAmount();

        milestoneId = nextId++;
        milestones[milestoneId] = Milestone({
            funder: msg.sender,
            builder: builder,
            amount: msg.value,
            deadline: deadline,
            specHash: specHash,
            proofHash: bytes32(0),
            status: Status.Funded,
            mode: mode,
            ecosystemTag: ecosystemTag
        });

        emit MilestoneCreated(milestoneId, msg.sender, builder, msg.value);
    }

    function submitProof(uint256 milestoneId, bytes32 proofHash) external {
        Milestone storage m = milestones[milestoneId];
        if (msg.sender != m.builder) revert NotBuilder();
        if (m.status != Status.Funded) revert WrongStatus();

        m.proofHash = proofHash;
        m.status = Status.ProofSubmitted;

        emit ProofSubmitted(milestoneId, proofHash);
    }

    function verifyAuto(uint256 milestoneId, bytes32 expectedHash) external {
        Milestone storage m = milestones[milestoneId];
        if (msg.sender != m.funder) revert NotFunder();
        if (m.status != Status.ProofSubmitted) revert WrongStatus();
        if (m.mode != VerifyMode.AUTO) revert WrongStatus();
        if (m.proofHash != expectedHash) revert HashMismatch();

        _release(milestoneId);
    }

    function votePeer(uint256 milestoneId) external {
        Milestone storage m = milestones[milestoneId];
        if (m.status != Status.ProofSubmitted) revert WrongStatus();
        if (m.mode != VerifyMode.PEER) revert WrongStatus();
        if (peerVotes[milestoneId][msg.sender]) revert AlreadyVoted();

        peerVotes[milestoneId][msg.sender] = true;
        voteCount[milestoneId]++;

        if (voteCount[milestoneId] >= PEER_QUORUM) {
            _release(milestoneId);
        }
    }

    function refund(uint256 milestoneId) external nonReentrant {
        Milestone storage m = milestones[milestoneId];
        if (msg.sender != m.funder) revert NotFunder();
        if (m.status == Status.Verified || m.status == Status.Refunded) revert WrongStatus();
        if (block.timestamp <= m.deadline) revert DeadlineNotPassed();

        uint256 amount = m.amount;
        address funder = m.funder;

        m.status = Status.Refunded;
        m.amount = 0;

        (bool ok,) = funder.call{value: amount}("");
        if (!ok) revert TransferFailed();

        emit Refunded(milestoneId, funder, amount);
    }

    function _release(uint256 milestoneId) internal nonReentrant {
        Milestone storage m = milestones[milestoneId];

        uint256 amount = m.amount;
        address builder = m.builder;
        VerifyMode mode = m.mode;

        m.status = Status.Verified;
        m.amount = 0;

        emit MilestoneVerified(milestoneId, mode);

        (bool ok,) = builder.call{value: amount}("");
        if (!ok) revert TransferFailed();

        emit FundsReleased(milestoneId, builder, amount);

        try IProofCred(proofCred).mint(
            builder,
            milestoneId,
            m.funder,
            m.specHash,
            m.ecosystemTag
        ) {} catch {}
    }
}
