// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title IPrivateSaleVesting
 * @dev Interface for private sale vesting contracts with per-user cliff and vesting durations.
 *
 * This interface exposes only the methods intended for external users:
 * - querying allocation state
 * - querying vesting progress
 * - claiming vested tokens
 *
 * Administrative functions (e.g., setting user parameters) are intentionally
 * omitted to follow the principle of exposing only the minimal public API.
 */
interface IPrivateSaleVesting {
    /**
     * @notice Returns the global vesting start timestamp.
     */
    function startTimestamp() external view returns (uint256);

    /**
     * @notice Returns the total allocation assigned to a specific user.
     * @param user The address of the user.
     */
    function allocationOf(address user) external view returns (uint256);

    /**
     * @notice Returns the amount already claimed by a specific user.
     * @param user The address of the user.
     */
    function releasedOf(address user) external view returns (uint256);

    /**
     * @notice Returns the cliff duration (in days) configured for a user.
     * @param user The address of the user.
     */
    function cliffOf(address user) external view returns (uint256);

    /**
     * @notice Returns the vesting duration (in days) configured for a user.
     * @param user The address of the user.
     */
    function vestingDurationOf(address user) external view returns (uint256);

    /**
     * @notice Returns the vested amount of a user at a specific timestamp.
     * @param user The address of the user.
     * @param timestamp The timestamp for which to compute vesting.
     */
    function vestedAmount(address user, uint256 timestamp)
        external
        view
        returns (uint256);

    /**
     * @notice Returns the amount a user can claim at the current block timestamp.
     * @param user The address of the user.
     */
    function releasable(address user) external view returns (uint256);

    /**
     * @notice Claims all vested tokens for the caller.
     *
     * Emits a {Claimed} event.
     */
    function claim() external;

    /**
     * @dev Emitted when a user claims vested tokens.
     * @param user The user receiving tokens.
     * @param amount The amount of tokens claimed.
     */
    event Claimed(address indexed user, uint256 amount);
}
