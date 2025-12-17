// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../interfaces/ILinearVesting.sol";
import "../../token/ERC20/IERC20.sol";

/**
 * @title LinearVestingBase
 * @dev Abstract contract providing common logic for single-beneficiary linear
 *      token vesting schedules with daily vesting truncation.
 *
 *      Implementations must provide constructor parameters and may extend
 *      additional logic as required by concrete vesting pools.
 */
abstract contract LinearVestingBase is ILinearVesting {
    IERC20 private immutable _token;
    address private immutable _beneficiary;

    uint256 private immutable _startTimestamp;
    uint256 private immutable _cliffDuration;
    uint256 private immutable _vestingDuration;
    uint256 private immutable _totalAmount;

    uint256 private _released;

    /**
     * @dev Sets the vesting parameters.
     */
    constructor(
        IERC20 token_,
        address beneficiary_,
        uint256 startTimestamp_,
        uint256 cliffDuration_,
        uint256 vestingDuration_,
        uint256 totalAmount_
    ) {
        require(address(token_) != address(0), "Invalid token");
        require(beneficiary_ != address(0), "Invalid beneficiary");
        require(startTimestamp_ > block.timestamp, "start < now");
        require(vestingDuration_ > 0, "Invalid duration");
        require(totalAmount_ > 0, "Invalid amount");

        _token = token_;
        _beneficiary = beneficiary_;
        _startTimestamp = startTimestamp_;
        _cliffDuration = cliffDuration_;
        _vestingDuration = vestingDuration_;
        _totalAmount = totalAmount_;
    }

    /** @inheritdoc ILinearVesting*/
    function token() external view override returns (address) {
        return address(_token);
    }

    /** @inheritdoc ILinearVesting*/
    function beneficiary() external view override returns (address) {
        return _beneficiary;
    }

    /** @inheritdoc ILinearVesting*/
    function startTimestamp() external view override returns (uint256) {
        return _startTimestamp;
    }

    /** @inheritdoc ILinearVesting*/
    function cliffDuration() external view override returns (uint256) {
        return _cliffDuration;
    }

    /** @inheritdoc ILinearVesting*/
    function vestingDuration() external view override returns (uint256) {
        return _vestingDuration;
    }

    /** @inheritdoc ILinearVesting*/
    function totalAmount() external view override returns (uint256) {
        return _totalAmount;
    }

    /** @inheritdoc ILinearVesting*/
    function released() external view override returns (uint256) {
        return _released;
    }

    /** @inheritdoc ILinearVesting*/
    function vestedAmount(uint256 timestamp)
        public
        view
        override
        returns (uint256)
    {
        uint256 cliffTs = _startTimestamp + _cliffDuration * 1 days;
        uint256 endTs = cliffTs + _vestingDuration * 1 days;

        if (timestamp < cliffTs) {
            return 0;
        }
        if (timestamp >= endTs) {
            return _totalAmount;
        }

        uint256 dayTimestamp = (timestamp / 1 days) * 1 days;
        if (dayTimestamp < cliffTs) {
            return 0;
        }

        uint256 elapsedDays = (dayTimestamp - cliffTs) / 1 days;
        return (_totalAmount * elapsedDays) / _vestingDuration;
    }

    /** @inheritdoc ILinearVesting*/
    function releasable()
        public
        view
        override
        returns (uint256)
    {
        uint256 vested = vestedAmount(block.timestamp);
        return vested - _released;
    }

    /** @inheritdoc ILinearVesting*/
    function release() external override {
        uint256 amount = releasable();
        require(amount > 0, "Nothing to release");

        _released += amount;

        emit TokensReleased(amount);

        require(_token.transfer(_beneficiary, amount), "Transfer failed");
    }
}
