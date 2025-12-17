// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../base/LinearVestingBase.sol";
import "../../token/ERC20/IERC20.sol";

/**
 * @title LaunchpoolVesting
 * @notice Concrete single-beneficiary daily linear vesting contract used
 *         for the launchpool allocation.
 *
 * @dev Inherits vesting math and release logic from LinearVestingBase.
 */
contract LaunchpoolVesting is LinearVestingBase {
    /**
     * @dev Initializes launchpool vesting parameters.
     *
     * @param token_ ERC20 token being vested.
     * @param beneficiary_ Address receiving vested tokens.
     * @param startTimestamp_ Vesting start timestamp.
     * @param cliffDuration_ Duration before vesting begins.
     * @param vestingDuration_ Total vesting duration.
     * @param totalAmount_ Total amount allocated to this vesting contract.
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
