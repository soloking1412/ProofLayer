// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/ProofLayerEscrow.sol";
import "../src/ProofCred.sol";

contract ProofLayerEscrowTest is Test {
    ProofLayerEscrow escrow;
    ProofCred cred;

    address funder = address(0x1);
    address builder = address(0x2);
    address stranger = address(0x3);

    bytes32 specHash = keccak256("spec-v1");
    bytes32 proofHash = keccak256("ci-run-abc123");
    uint256 deadline;

    function setUp() public {
        cred = new ProofCred();
        escrow = new ProofLayerEscrow(address(cred));
        cred.setEscrow(address(escrow));
        deadline = block.timestamp + 7 days;
        vm.deal(funder, 10 ether);
    }

    function _create(ProofLayerEscrow.VerifyMode mode) internal returns (uint256 id) {
        vm.prank(funder);
        id = escrow.createMilestone{value: 1 ether}(builder, deadline, specHash, mode, "EVM");
    }

    function test_CreateMilestone_StoresCorrectState() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.AUTO);

        (
            address f, address b, uint256 amt, uint256 dl,
            bytes32 sh, bytes32 ph, ProofLayerEscrow.Status st,
            ProofLayerEscrow.VerifyMode m, string memory tag
        ) = escrow.milestones(id);

        assertEq(f, funder);
        assertEq(b, builder);
        assertEq(amt, 1 ether);
        assertEq(dl, deadline);
        assertEq(sh, specHash);
        assertEq(ph, bytes32(0));
        assertEq(uint8(st), uint8(ProofLayerEscrow.Status.Funded));
        assertEq(uint8(m), uint8(ProofLayerEscrow.VerifyMode.AUTO));
        assertEq(tag, "EVM");
    }

    function test_CreateMilestone_RejectsZeroAmount() public {
        vm.prank(funder);
        vm.expectRevert(ProofLayerEscrow.ZeroAmount.selector);
        escrow.createMilestone{value: 0}(builder, deadline, specHash, ProofLayerEscrow.VerifyMode.AUTO, "EVM");
    }

    function test_SubmitProof_OnlyBuilder() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.AUTO);

        vm.prank(stranger);
        vm.expectRevert(ProofLayerEscrow.NotBuilder.selector);
        escrow.submitProof(id, proofHash);
    }

    function test_VerifyAuto_MatchingHash_ReleasesFunds() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.AUTO);

        vm.prank(builder);
        escrow.submitProof(id, proofHash);

        uint256 before = builder.balance;

        vm.prank(funder);
        escrow.verifyAuto(id, proofHash);

        assertEq(builder.balance - before, 1 ether);

        (,,,,,,ProofLayerEscrow.Status st,,) = escrow.milestones(id);
        assertEq(uint8(st), uint8(ProofLayerEscrow.Status.Verified));
    }

    function test_VerifyAuto_WrongHash_Reverts() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.AUTO);

        vm.prank(builder);
        escrow.submitProof(id, proofHash);

        vm.prank(funder);
        vm.expectRevert(ProofLayerEscrow.HashMismatch.selector);
        escrow.verifyAuto(id, keccak256("wrong"));
    }

    function test_VotePeer_ReachesQuorum_ReleasesFunds() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.PEER);

        vm.prank(builder);
        escrow.submitProof(id, proofHash);

        uint256 before = builder.balance;

        vm.prank(stranger);
        escrow.votePeer(id);

        assertEq(builder.balance - before, 1 ether);
    }

    function test_Refund_AfterDeadline_ReturnsFunds() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.AUTO);

        vm.warp(deadline + 1);

        uint256 before = funder.balance;

        vm.prank(funder);
        escrow.refund(id);

        assertEq(funder.balance - before, 1 ether);

        (,,,,,,ProofLayerEscrow.Status st,,) = escrow.milestones(id);
        assertEq(uint8(st), uint8(ProofLayerEscrow.Status.Refunded));
    }

    function test_Refund_BeforeDeadline_Reverts() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.AUTO);

        vm.prank(funder);
        vm.expectRevert(ProofLayerEscrow.DeadlineNotPassed.selector);
        escrow.refund(id);
    }

    function test_Release_MintsNFTToBuilder() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.AUTO);

        vm.prank(builder);
        escrow.submitProof(id, proofHash);

        vm.prank(funder);
        escrow.verifyAuto(id, proofHash);

        assertEq(cred.balanceOf(builder), 1);

        uint256[] memory tokens = cred.credsOf(builder);
        assertEq(tokens.length, 1);
        assertEq(cred.ownerOf(tokens[0]), builder);
    }

    function test_DoubleVerify_Reverts() public {
        uint256 id = _create(ProofLayerEscrow.VerifyMode.AUTO);

        vm.prank(builder);
        escrow.submitProof(id, proofHash);

        vm.prank(funder);
        escrow.verifyAuto(id, proofHash);

        vm.prank(funder);
        vm.expectRevert(ProofLayerEscrow.WrongStatus.selector);
        escrow.verifyAuto(id, proofHash);
    }
}
