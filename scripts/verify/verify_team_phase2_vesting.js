/**
 * @file verify_team_phase2_vesting.js
 *
 * @notice Verifies the TeamPhase2Vesting contract on Etherscan using the
 *         constructor arguments recorded during deployment.
 *
 * Usage:
 *   npx hardhat run scripts/verify/verify_team_phase2_vesting.js --network <network>
 *
 * Requirements:
 *   - ETHERSCAN_API_KEY must be configured in hardhat.config.js or .env
 *   - Deployment file must exist:
 *       deployments/<network>/TeamPhase2Vesting.json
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
  console.log(`\n=== Verifying TeamPhase2Vesting ===\n`);

  const deployInfo = loadDeployment("TeamPhase2Vesting");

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
      contract: "contracts/vesting/linear/TeamPhase2Vesting.sol:TeamPhase2Vesting",
    });

    console.log("\nTeamPhase2Vesting verified successfully.\n");

  } catch (err) {
    console.error("\nVerification failed:\n");
    console.error(err);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
