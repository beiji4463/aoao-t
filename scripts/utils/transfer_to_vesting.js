/**
 * @file transfer_to_vesting.js
 *
 * @notice Transfers AOAO-T tokens to all vesting contracts based on
 *         the amounts specified in tokenomics.json.
 *
 * Requirements:
 *   - AOAO_T must already be deployed.
 *   - Vesting contracts (Launchpool, TeamPhase1, TeamPhase2, Airdrop)
 *     must already be deployed.
 *   - Deployer must hold enough tokens.
 *
 * Usage:
 *    npx hardhat run scripts/deploy/transfer_to_vesting.js --network <network>
 */

const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

function loadDeployment(contractName) {
  const network = hre.network.name;
  const file = path.join(
    __dirname,
    `../../deployments/${network}/${contractName}.json`
  );

  if (!fs.existsSync(file)) {
    throw new Error(`Deployment not found: ${file}`);
  }

  return JSON.parse(fs.readFileSync(file));
}

async function main() {
  console.log(`\n=== Transfer Tokens To Vesting Contracts ===\n`);

  const tokenomics = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../../tokenomics.json"))
  );

  const v = tokenomics.vesting;

  const tokenDeploy = loadDeployment("AOAO_T");
  const tokenAddress = tokenDeploy.address;

  console.log(`Token Address: ${tokenAddress}`);

  const token = await hre.ethers.getContractAt("AOAO_T", tokenAddress);


  async function send(name, amountStr) {
    if (amountStr === "0") {
      console.log(`${name}: amount = 0 (skipped)`);
      return;
    }

    const { address } = loadDeployment(name);
    const amount = hre.ethers.parseUnits(amountStr, 18);

    console.log(`\nSending ${amountStr} AOAO-T → ${name} (${address}) ...`);
    const tx = await token.transfer(address, amount);
    await tx.wait();

    console.log(`Sent ${amountStr} AOAO-T to ${name}`);
  }

  await send("PrivateSaleVesting", v.privateSale.totalAmount);
  await send("LaunchpoolVesting", v.launchpool.totalAmount);
  await send("TeamPhase1Vesting", v.teamPhase1.totalAmount);
  await send("TeamPhase2Vesting", v.teamPhase2.totalAmount);
  await send("AirdropVesting", v.airdrop.totalAmount);

  console.log("\nAll vesting transfers completed.\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
