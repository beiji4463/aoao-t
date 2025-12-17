// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../base/LinearVestingBase.sol";
import "../../token/ERC20/IERC20.sol";

/**
 * @title AirdropVesting
 * @notice Linear vesting contract for the airdrop allocation. The beneficiary
 *         is typically a distribution wallet that sends tokens to users
 *         off-chain or via centralized processes.
 *
 * @dev Inherits vesting logic and release functionality from LinearVestingBase.
 */
contract AirdropVesting is LinearVestingBase {
    /**
     * @dev Initializes airdrop vesting parameters.
     *
     * @param token_ ERC20 token being vested.
     * @param beneficiary_ The distribution wallet receiving vested tokens.
     * @param startTimestamp_ Vesting start timestamp.
     * @param cliffDuration_ Duration before vesting begins.
     * @param vestingDuration_ Total vesting duration.
     * @param totalAmount_ Total amount allocated to the airdrop pool.
     */
    constructor(
        IERC20 token_,
        address beneficiary_,
        uint256 startTimestamp_,
        uint256 cliffDuration_,
        uint256 vestingDuration_,
        uint256 totalAmount_
    )
        LinearVestingBase(
            token_,
            beneficiary_,
            startTimestamp_,
            cliffDuration_,
            vestingDuration_,
            totalAmount_
        )
    {}
}
