// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../base/LinearVestingBase.sol";
import "../../token/ERC20/IERC20.sol";

/**
 * @title TeamPhase2Vesting
 * @notice Linear vesting contract for the second phase of team allocation.
 *
 * @dev Inherits vesting logic and release functionality from LinearVestingBase.
 */
contract TeamPhase2Vesting is LinearVestingBase {
    /**
     * @dev Initializes team phase 2 vesting parameters.
     *
     * @param token_ ERC20 token being vested.
     * @param beneficiary_ The team wallet receiving vested tokens.
     * @param startTimestamp_ Vesting start timestamp.
     * @param cliffDuration_ Duration before vesting begins.
     * @param vestingDuration_ Total vesting duration.
     * @param totalAmount_ Total amount allocated to the team (phase 2).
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
