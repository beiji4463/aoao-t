/**
 * @file verify_all.js
 *
 * @notice Runs verification for all deployed contracts in sequence by
 *         invoking each individual verification script.
 *
 * Usage:
 *   npx hardhat run scripts/verify/verify_all.js --network <network>
 *
 * Requirements:
 *   - Each individual verify script must exist:
 *       verify_launchpool_vesting.js
 *       verify_team_phase1_vesting.js
 *       verify_team_phase2_vesting.js
 *       verify_airdrop_vesting.js
 *       verify_private_sale_vesting.js
 *       verify_token.js
 */

const { execSync } = require("child_process");
const path = require("path");
const hre = require("hardhat");

function script(name) {
  return path.join(__dirname, name);
}

function runVerify(name) {
  const scriptPath = script(name);
  console.log(`\n>> Running: ${name}`);

  try {
    execSync(
      `npx hardhat run ${scriptPath} --network ${hre.network.name}`,
      { stdio: "inherit" }
    );
  } catch (err) {
    console.error(`\n[WARN] Verification failed for: ${name}`);
    console.error(err.message);
  }
}

async function main() {
  console.log(`\n=== Verifying All Contracts ===\n`);
  console.log(`Network: ${hre.network.name}\n`);

  runVerify("verify_launchpool_vesting.js");
  runVerify("verify_team_phase1_vesting.js");
  runVerify("verify_team_phase2_vesting.js");
  runVerify("verify_airdrop_vesting.js");
  runVerify("verify_private_sale_vesting.js");
  runVerify("verify_token.js");

  console.log(`\n=== Done ===\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
