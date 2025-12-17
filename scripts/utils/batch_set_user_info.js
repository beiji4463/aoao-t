/**
 * @file batch_set_user_info.js
 *
 * @notice Batch imports all private-sale user parameters from tokenomics.json
 *         into the PrivateSaleVesting contract using batchSetUserInfo().
 *
 * Usage:
 *   npx hardhat run scripts/admin/batch_set_user_info.js --network <network>
 */

const fs = require("fs");
const path = require("path");
const hre = require("hardhat");


function loadPrivateSaleDeployment(network) {
  const filePath = path.join(
    __dirname,
    `../../deployments/${network}/PrivateSaleVesting.json`
  );

  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Deployment file missing for PrivateSaleVesting: ${filePath}`
    );
  }

  return JSON.parse(fs.readFileSync(filePath));
}

async function main() {
  const { ethers } = hre;
  const signer = new ethers.Wallet(
    process.env.PRIVATE_KEY,
    ethers.provider
  );

  console.log("\n=== Batch Import Private-Sale Users ===\n");

  const tokenomics = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../../tokenomics.json"))
  );

  const privateSale = tokenomics.vesting?.privateSale;
  if (!privateSale) {
    throw new Error("tokenomics.json missing vesting.privateSale");
  }

  if (!Array.isArray(privateSale.users) || privateSale.users.length === 0) {
    throw new Error("tokenomics.json missing vesting.privateSale.users array");
  }

  const users = privateSale.users;
  console.log(`Loaded ${users.length} private-sale users from tokenomics.json\n`);

  const network = hre.network.name;
  const deployInfo = loadPrivateSaleDeployment(network);
  const vestingAddress = deployInfo.address;

  console.log(`PrivateSaleVesting Address: ${vestingAddress}\n`);

  const vesting = await hre.ethers.getContractAt(
    "PrivateSaleVesting",
    vestingAddress,
    signer
  );

  const addresses = [];
  const allocations = [];
  const cliffDays = [];
  const vestingDays = [];

  for (const u of users) {
    if (!u.address) {
      console.warn("Skipping entry without address:", u);
      continue;
    }

    let normalized;
    try {
      const lower = u.address.toLowerCase();
      normalized = hre.ethers.getAddress(lower);
    } catch {
      console.warn(`Skipping invalid address: ${u.address}`);
      continue;
    }

    if (!u.allocation || isNaN(Number(u.allocation))) {
      console.warn(`Skipping user with invalid allocation: ${JSON.stringify(u)}`);
      continue;
    }

    const cliff = Number(u.cliffDuration);
    const vestingDuration = Number(u.vestingDuration);

    if (!Number.isInteger(cliff) || cliff < 0) {
      console.warn(`Skipping user with invalid cliffDuration: ${JSON.stringify(u)}`);
      continue;
    }

    if (!Number.isInteger(vestingDuration) || vestingDuration < 0) {
      console.warn(`Skipping user with invalid vestingDuration: ${JSON.stringify(u)}`);
      continue;
    }

    addresses.push(normalized);
    allocations.push(hre.ethers.parseUnits(u.allocation, 18));
    cliffDays.push(cliff);
    vestingDays.push(vestingDuration);
  }

  console.log("Batch summary:");
  console.log(`  Valid users:       ${addresses.length}`);
  console.log(`  Invalid/skipped:   ${users.length - addresses.length}\n`);

  if (addresses.length === 0) {
    throw new Error("No valid users found. Aborting.");
  }

  console.log("Submitting batchSetUserInfo transaction...");

  const tx = await vesting.batchSetUserInfo(
    addresses,
    allocations,
    cliffDays,
    vestingDays
  );

  console.log(`Transaction submitted: ${tx.hash}`);
  await tx.wait();

  console.log("\nPrivate-sale user data imported successfully.\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
