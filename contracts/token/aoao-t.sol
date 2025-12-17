// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "./ERC20/ERC20.sol";

contract AOAO_T is ERC20 {
    constructor(uint256 initialSupply) ERC20("AOAO Token", "AOAO-T") {
        _mint(msg.sender, initialSupply);
    }

    // Optional: override decimals
    function decimals() public pure override returns (uint8) {
        return 18;
    }
}