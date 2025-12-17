/**
 * @file time.js
 *
 * @notice Helper utilities for manipulating blockchain time in Hardhat
 *         during unit testing. All vesting tests depend on predictable
 *         timestamps, so these utilities standardize time control.
 */

const ONE_DAY = 86400;

/**
 * Increase EVM time by N days.
 * @param {number} days Number of days to move forward
 */
async function increaseDays(days) {
  const seconds = days * ONE_DAY;

  await hre.network.provider.send("evm_increaseTime", [seconds]);
  await hre.network.provider.send("evm_mine");
}

/**
 * Set EVM time to an exact timestamp
 * @param {number} timestamp Unix timestamp to set
 */
async function setTimestamp(timestamp) {
  await hre.network.provider.send("evm_setNextBlockTimestamp", [timestamp]);
  await hre.network.provider.send("evm_mine");
}

/**
 * Mine a block immediately.
 */
async function mine() {
  await hre.network.provider.send("evm_mine");
}

module.exports = {
  ONE_DAY,
  increaseDays,
  setTimestamp,
  mine
};
