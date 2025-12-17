/**
 * @file verify_private_sale_vesting.js
 *
 * @notice Verifies the PrivateSaleVesting contract on Etherscan using the
 *         constructor arguments recorded during deployment.
 *
 * Usage:
 *   npx hardhat run scripts/verify/verify_private_sale_vesting.js --network <network>
 *
 * Requirements:
 *   - ETHERSCAN_API_KEY must be set in hardhat.config.js or .env
 *   - Deployment file must exist:
 *       deployments/<network>/PrivateSaleVesting.json
 */

const fs = require("fs");
const path = require("path");
const hre = require("hardhat");


function loadDeployment(name) {
  const network = hre.network.name;
  const file = path.join(
    __dirname,
    `../../deployments/${network}/${name}.json`
  );

  if (!fs.existsSync(file)) {
    throw new Error(`Deployment file not found: ${file}`);
  }

  return JSON.parse(fs.readFileSync(file));
}


async function main() {
  console.log(`\n=== Verifying PrivateSaleVesting ===\n`);

  const deployInfo = loadDeployment("PrivateSaleVesting");

  const address = deployInfo.address;
  const args = deployInfo.args;

  console.log(`Contract Address: ${address}`);
  console.log("Constructor Arguments:");
  console.log(args);

  console.log("\nSubmitting verification request...\n");

  try {
    await hre.run("verify:verify", {
      address: address,
      constructorArguments: args,
      contract: "contracts/vesting/private/PrivateSaleVesting.sol:PrivateSaleVesting",
    });

    console.log("\nPrivateSaleVesting verified successfully.\n");

  } catch (err) {
    console.error("\nVerification failed:\n");
    console.error(err);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
