/**
 * @file deploy_all.js
 *
 * @notice Orchestrates the full deployment process by sequentially invoking
 *         each individual deployment script. This avoids duplicating logic
 *         and ensures all deployments remain consistent with their
 *         respective standalone scripts.
 *
 * Usage:
 *    npx hardhat run scripts/deploy/deploy_all.js --network <network>
 */

const hre = require("hardhat");
const path = require("path");

async function runScript(script) {
  const fullPath = path.join(__dirname, script);
  console.log(`\n>>> Running: ${script}`);
  await hre.run("run", { script: fullPath });
}

async function main() {
  console.log("\n=== AOAO-T Full Deployment Start ===\n");

  await runScript("./deploy_token.js");
  await runScript("./deploy_launchpool_vesting.js");
  await runScript("./deploy_team_phase1_vesting.js");
  await runScript("./deploy_team_phase2_vesting.js");
  await runScript("./deploy_airdrop_vesting.js");
  await runScript("./deploy_private_sale_vesting.js");

  await runScript("../utils/transfer_to_vesting.js");

  console.log("\n=== AOAO-T Full Deployment Completed ===\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
