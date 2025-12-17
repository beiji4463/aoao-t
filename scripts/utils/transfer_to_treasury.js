/**
 * @file transfer_to_treasury.js
 *
 * @notice Transfers AOAO-T tokens to treasury addresses defined
 *         in tokenomics.json (e.g. NAV backstop, ecosystem fund).
 *
 * Requirements:
 *   - AOAO_T must already be deployed.
 *   - Deployer must hold enough tokens.
 *   - Treasury addresses are read from tokenomics.json and may be
 *     mixed-case (checksum or non-checksum).
 *
 * Usage:
 *   npx hardhat run scripts/utils/transfer_to_treasury.js --network <network>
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

function loadTokenomics() {
  const file = path.join(__dirname, "../../tokenomics.json");
  if (!fs.existsSync(file)) {
    throw new Error(`tokenomics.json not found`);
  }
  return JSON.parse(fs.readFileSync(file));
}

async function main() {
  console.log(`\n=== Transfer Tokens To Treasury ===\n`);

  const tokenomics = loadTokenomics();
  const treasury = tokenomics.treasury;

  if (!treasury || Object.keys(treasury).length === 0) {
    console.log("No treasury config found (skipped).");
    return;
  }

  const tokenDeploy = loadDeployment("AOAO_T");
  const tokenAddress = tokenDeploy.address;

  console.log(`Token Address: ${tokenAddress}`);

  const token = await hre.ethers.getContractAt("AOAO_T", tokenAddress);

  for (const [name, cfg] of Object.entries(treasury)) {
    const { address, amount } = cfg;

    if (!amount || amount === "0") {
      console.log(`${name}: amount = 0 (skipped)`);
      continue;
    }

    let checksumAddress;
    try {
      checksumAddress = hre.ethers.getAddress(address);
    } catch (e) {
      throw new Error(`Invalid address for treasury "${name}": ${address}`);
    }

    const value = hre.ethers.parseUnits(amount, 18);

    console.log(
      `\nSending ${amount} AOAO-T → ${name}\n` +
      `  Address : ${checksumAddress} `
    );

    const tx = await token.transfer(checksumAddress, value);
    await tx.wait();

    console.log(`Sent ${amount} AOAO-T to ${name}`);
  }

  console.log("\nAll treasury transfers completed.\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
