// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title ILinearVesting
 * @notice Interface for linear token vesting contracts that release tokens
 *         over time based on a daily vesting schedule.
 *
 * @dev This interface defines the external API surface for all concrete
 *      single-beneficiary linear vesting contracts.
 *
 *      Implementations should:
 *      - Use seconds for time calculation, but truncate vesting to daily units.
 *      - Prevent releasing more than the total allocated amount.
 *      - Track the cumulative released amount per beneficiary.
 */
interface ILinearVesting {
    /**
     * @notice Emitted when tokens are released to the beneficiary.
     * @param amount The amount of tokens released in this operation.
     */
    event TokensReleased(uint256 amount);

    /**
     * @notice Returns the address of the ERC20 token being vested.
     */
    function token() external view returns (address);

    /**
     * @notice Returns the beneficiary address that receives vested tokens.
     */
    function beneficiary() external view returns (address);

    /**
     * @notice Returns the vesting start timestamp.
     */
    function startTimestamp() external view returns (uint256);

    /**
     * @notice Returns the cliff duration in days.
     */
    function cliffDuration() external view returns (uint256);

    /**
     * @notice Returns the total vesting duration in days.
     */
    function vestingDuration() external view returns (uint256);

    /**
     * @notice Returns the total amount of tokens allocated to this vesting schedule.
     */
    function totalAmount() external view returns (uint256);

    /**
     * @notice Returns the amount of tokens already released.
     */
    function released() external view returns (uint256);

    /**
     * @notice Returns the total vested (claimable) amount at a specific timestamp.
     *
     * @param timestamp The timestamp to evaluate vested amount at.
     * @return vestedAmount The amount of tokens vested up to the given time.
     */
    function vestedAmount(uint256 timestamp) external view returns (uint256 vestedAmount);

    /**
     * @notice Returns the amount of tokens that can currently be released.
     *
     * @return releasableAmount The amount of tokens currently claimable.
     */
    function releasable() external view returns (uint256 releasableAmount);

    /**
     * @notice Releases all currently vested tokens to the beneficiary.
     *
     * @dev Must emit {TokensReleased}.
     */
    function release() external;
}
