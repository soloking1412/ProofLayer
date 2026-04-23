// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/ProofCred.sol";
import "../src/ProofLayerEscrow.sol";

contract ProofCredTest is Test {
    ProofCred cred;
    ProofLayerEscrow escrow;

    address builder;
    address funder;
    address rando;

    function setUp() public {
        builder = makeAddr("builder");
        funder = makeAddr("funder");
        rando = makeAddr("rando");

        cred = new ProofCred();
        escrow = new ProofLayerEscrow(address(cred));
        cred.setEscrow(address(escrow));

        vm.deal(funder, 10 ether);
    }

    function _fullFlow() internal returns (uint256 id) {
        vm.prank(funder);
        id = escrow.createMilestone{value: 1 ether}(
            builder,
            block.timestamp + 7 days,
            keccak256("spec"),
            ProofLayerEscrow.VerifyMode.AUTO,
            "EVM"
        );
        vm.prank(builder);
        escrow.submitProof(id, keccak256("proof"));
        vm.prank(funder);
        escrow.verifyAuto(id, keccak256("proof"));
    }

    function test_Mint_OnlyEscrow() public {
        vm.prank(rando);
        vm.expectRevert(ProofCred.NotEscrow.selector);
        cred.mint(builder, 0, funder, keccak256("spec"), "EVM");
    }

    function test_Transfer_Reverts() public {
        uint256 id = _fullFlow();

        uint256 tokenId = cred.credsOf(builder)[0];

        vm.prank(builder);
        vm.expectRevert(ProofCred.Soulbound.selector);
        cred.transferFrom(builder, rando, tokenId);
    }

    function test_TokenURI_ReturnsValidBase64JSON() public {
        _fullFlow();

        uint256 tokenId = cred.credsOf(builder)[0];
        string memory uri = cred.tokenURI(tokenId);

        bytes memory prefix = bytes("data:application/json;base64,");
        bytes memory uriBytes = bytes(uri);

        for (uint256 i = 0; i < prefix.length; i++) {
            assertEq(uriBytes[i], prefix[i]);
        }

        assertTrue(uriBytes.length > prefix.length);
    }

    function test_CredsOf_ReturnsAllTokensForAddress() public {
        bytes32 spec = keccak256("spec");
        bytes32 proof = keccak256("proof");

        for (uint256 i = 0; i < 3; i++) {
            vm.prank(funder);
            uint256 id = escrow.createMilestone{value: 1 ether}(
                builder,
                block.timestamp + 7 days,
                spec,
                ProofLayerEscrow.VerifyMode.AUTO,
                "EVM"
            );
            vm.prank(builder);
            escrow.submitProof(id, proof);
            vm.prank(funder);
            escrow.verifyAuto(id, proof);
        }

        uint256[] memory tokens = cred.credsOf(builder);
        assertEq(tokens.length, 3);
    }
}
