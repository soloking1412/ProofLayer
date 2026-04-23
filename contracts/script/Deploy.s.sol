// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Script.sol";
import "../src/ProofCred.sol";
import "../src/ProofLayerEscrow.sol";

contract Deploy is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerKey);

        ProofCred cred = new ProofCred();
        ProofLayerEscrow escrow = new ProofLayerEscrow(address(cred));
        cred.setEscrow(address(escrow));

        vm.stopBroadcast();

        console.log("ProofCred:        ", address(cred));
        console.log("ProofLayerEscrow: ", address(escrow));
    }
}
