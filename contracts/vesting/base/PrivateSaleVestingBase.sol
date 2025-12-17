// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../../token/ERC20/IERC20.sol";
import "../interfaces/IPrivateSaleVesting.sol";

/**
 * @dev Base contract implementing C-V (Cliff + Vesting) daily-truncated vesting logic
 *      for private-sale participants. Each user has independently configured:
 *      - allocation
 *      - cliff duration (days)
 *      - vesting duration (days)
 *
 * This base contract exposes the vesting math and user-facing view functions.
 * Administrative setters (owner-only) are expected to be implemented in the
 * derived contract.
 */
abstract contract PrivateSaleVestingBase is IPrivateSaleVesting {
    IERC20 private immutable _token;
    uint256 private immutable _startTimestamp;

    struct UserInfo {
        uint256 allocation;
        uint256 released;
        uint256 cliffDuration;
        uint256 vestingDuration;
    }

    mapping(address => UserInfo) internal _users;

    uint256 internal constant _MIN_CLIFF = 90;
    uint256 internal constant _MAX_CLIFF = 180;

    uint256 internal constant _MIN_VESTING = 180;
    uint256 internal constant _MAX_VESTING = 365;

    constructor(IERC20 token_, uint256 startTimestamp_) {
        require(address(token_) != address(0), "token = zero");
        require(startTimestamp_ > block.timestamp, "start < now");

        _token = token_;
        _startTimestamp = startTimestamp_;
    }

    function startTimestamp() external view override returns (uint256) {
        return _startTimestamp;
    }

    function allocationOf(address user) external view override returns (uint256) {
        return _users[user].allocation;
    }

    function releasedOf(address user) external view override returns (uint256) {
        return _users[user].released;
    }

    function cliffOf(address user) external view override returns (uint256) {
        return _users[user].cliffDuration;
    }

    function vestingDurationOf(address user) external view override returns (uint256) {
        return _users[user].vestingDuration;
    }

    function vestedAmount(address user, uint256 timestamp)
        public
        view
        override
        returns (uint256)
    {
        UserInfo memory u = _users[user];
        if (u.allocation == 0) return 0;

        uint256 start = _startTimestamp;

        uint256 t1 = start + u.cliffDuration * 1 days;

        if (timestamp < t1) {
            return 0;
        }

        uint256 t2 = t1 + u.vestingDuration * 1 days;

        if (timestamp >= t2) {
            return u.allocation;
        }

        uint256 dayTs = _truncateToDay(timestamp);
        uint256 dayCliff = _truncateToDay(t1);

        if (dayTs < dayCliff) {
            return 0;
        }
        uint256 elapsedDays = (dayTs - dayCliff) / 1 days;

        return (u.allocation * elapsedDays) / u.vestingDuration;
    }

    function releasable(address user)
        public
        view
        override
        returns (uint256)
    {
        return vestedAmount(user, block.timestamp) - _users[user].released;
    }

    function claim() external override {
        address user = msg.sender;
        uint256 amount = releasable(user);
        require(amount > 0, "nothing to claim");

        _users[user].released += amount;

        emit Claimed(user, amount);

        require(_token.transfer(user, amount), "transfer failed");
    }

    function _truncateToDay(uint256 ts) internal pure returns (uint256) {
        return (ts / 1 days) * 1 days;
    }

    function _setUserInfo(
        address user,
        uint256 allocation,
        uint256 cliff,
        uint256 vesting
    ) internal {
        require(user != address(0), "zero user");
        require(allocation > 0, "alloc = 0");
        require(_users[user].allocation == 0, "user already set");

        require(cliff >= _MIN_CLIFF && cliff <= _MAX_CLIFF, "cliff out of range");
        require(vesting >= _MIN_VESTING && vesting <= _MAX_VESTING, "vesting out of range");

        UserInfo storage u = _users[user];
        u.allocation = allocation;
        u.cliffDuration = cliff;
        u.vestingDuration = vesting;
    }
}
