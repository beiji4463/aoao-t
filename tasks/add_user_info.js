/**
 * @file add_user_info.js
 *
 * @notice Hardhat task to add a single user's vesting configuration to the
 *         PrivateSaleVesting contract. This task reads the deployment artifact
 *         from deployments/<network>/PrivateSaleVesting.json.
 *
 * Usage:
 *   npx hardhat add_user_info \
 *     --user <address> \
 *     --allocation <amount> \
 *     --lockdays <days> \
 *     --vestingdays <days> \
 *     --network <network>
 */

const fs = require("fs");
const path = require("path");
const { task } = require("hardhat/config");

function loadPrivateSaleDeployment(network) {
  const filePath = path.join(
    __dirname,
    `../deployments/${network}/PrivateSaleVesting.json`
  );

  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Deployment file missing for PrivateSaleVesting: ${filePath}`
    );
  }

  return JSON.parse(fs.readFileSync(filePath));
}

task("add_user_info", "Adds a user's vesting info to PrivateSaleVesting")
  .addParam("user", "Beneficiary address")
  .addParam("allocation", "Token allocation amount (whole number)")
  .addParam("lockdays", "Cliff duration in days")
  .addParam("vestingdays", "Vesting duration in days")
  .setAction(async (args, hre) => {
    const { user, allocation, lockdays, vestingdays } = args;
    const { ethers } = hre;
    const signer = new ethers.Wallet(
      process.env.PRIVATE_KEY,
      ethers.provider
    );   

    console.log("\n=== Add User Info to PrivateSaleVesting ===\n");

    let normalizedUser;
    try {
      const lower = user.toLowerCase();
      normalizedUser = hre.ethers.getAddress(lower);
    } catch (err) {
      throw new Error(
        `Invalid address format: "${user}".\n` +
          `Please provide a valid hex address (0x...).`
      );
    }

    const allocationUnits = (() => {
      try {
        return hre.ethers.parseUnits(allocation, 18);
      } catch {
        throw new Error(
          `Invalid allocation value: "${allocation}". Must be a numeric string.`
        );
      }
    })();

    const lockDaysNum = Number(lockdays);
    const vestingDaysNum = Number(vestingdays);

    if (!Number.isInteger(lockDaysNum) || lockDaysNum < 0) {
      throw new Error(`Invalid lockdays value: "${lockdays}". Must be a non-negative integer.`);
    }

    if (!Number.isInteger(vestingDaysNum) || vestingDaysNum < 0) {
      throw new Error(
        `Invalid vestingdays value: "${vestingdays}". Must be a non-negative integer.`
      );
    }

    const network = hre.network.name;
    const deployment = loadPrivateSaleDeployment(network);
    const vestingAddress = deployment.address;

    console.log(`PrivateSaleVesting address: ${vestingAddress}\n`);

    const vesting = await hre.ethers.getContractAt(
      "PrivateSaleVesting",
      vestingAddress,
      signer
    );

    console.log("Submitting transaction with parameters:");
    console.log(`  Beneficiary:   ${normalizedUser}`);
    console.log(`  Allocation:    ${allocation} tokens`);
    console.log(`  Lock days:     ${lockDaysNum}`);
    console.log(`  Vesting days:  ${vestingDaysNum}\n`);

    const tx = await vesting.setUserInfo(
      normalizedUser,
      allocationUnits,
      lockDaysNum,
      vestingDaysNum
    );

    await tx.wait();

    console.log("User info successfully added!");
    console.log(`Tx hash: ${tx.hash}\n`);
  });
