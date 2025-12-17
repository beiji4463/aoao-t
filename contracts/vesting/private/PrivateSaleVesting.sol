// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";
import "../base/PrivateSaleVestingBase.sol";

/**
 * @title PrivateSaleVesting
 * @dev Concrete vesting contract for private-sale participants. This contract
 *      implements the administrative setters while inheriting the core
 *      vesting logic from {PrivateSaleVestingBase}.
 *
 * Only the contract owner may assign or update user vesting parameters.
 */
contract PrivateSaleVesting is PrivateSaleVestingBase, Ownable {
    /**
     * @dev Constructor.
     *
     * @param token_ The ERC20 token being vested.
     * @param startTimestamp_ The global vesting start timestamp.
     *
     * Requirements:
     * - `startTimestamp_` must be in the future.
     */
    constructor(IERC20 token_, uint256 startTimestamp_)
        PrivateSaleVestingBase(token_, startTimestamp_)
    {}

    /**
     * @notice Assigns or updates vesting parameters for a single user.
     *
     * @param user The user address.
     * @param allocation Total allocation for the user.
     * @param cliffDuration Cliff duration in days.
     * @param vestingDuration Vesting duration in days.
     *
     * Requirements:
     * - Caller must be the owner.
     */
    function setUserInfo(
        address user,
        uint256 allocation,
        uint256 cliffDuration,
        uint256 vestingDuration
    ) external onlyOwner {
        _setUserInfo(user, allocation, cliffDuration, vestingDuration);
    }

    /**
     * @notice Batch assigns or updates vesting parameters for multiple users.
     *
     * @param users Array of user addresses.
     * @param allocations Array of allocation values.
     * @param cliffs Array of cliff durations (in days).
     * @param vestings Array of vesting durations (in days).
     *
     * Requirements:
     * - All arrays must have the same length.
     * - Caller must be the owner.
     */
    function batchSetUserInfo(
        address[] calldata users,
        uint256[] calldata allocations,
        uint256[] calldata cliffs,
        uint256[] calldata vestings
    ) external onlyOwner {
        uint256 len = users.length;
        require(
            len == allocations.length &&
            len == cliffs.length &&
            len == vestings.length,
            "array length mismatch"
        );

        for (uint256 i = 0; i < len; i++) {
            _setUserInfo(users[i], allocations[i], cliffs[i], vestings[i]);
        }
    }
}
