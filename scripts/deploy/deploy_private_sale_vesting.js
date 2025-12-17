/**
 * @file deploy_private_sale_vesting.js
 *
 * @notice Deploys the PrivateSaleVesting contract using parameters from
 *         tokenomics.json. This contract does not take per-user vesting data
 *         during deployment; user allocations must be imported separately via
 *         batchSetUserInfo().
 *
 * Deployment record will be written to:
 *    deployments/<network>/PrivateSaleVesting.json
 *
 * Usage:
 *    npx hardhat run scripts/deploy/deploy_private_sale_vesting.js --network <network>
 */

const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function saveDeployment(name, address, args, abi) {
  const network = hre.network.name;
  const dir = path.join(__dirname, `../../deployments/${network}`);
  const file = path.join(dir, `${name}.json`);

  fs.mkdirSync(dir, { recursive: true });

  const data = {
    network,
    address,
    args,
    deployer: (await hre.ethers.getSigners())[0].address,
    blockNumber: await hre.ethers.provider.getBlockNumber(),
    abi
  };

  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  console.log(`Deployment written to: ${file}`);
}

async function main() {
  console.log(`\n=== Deploy PrivateSaleVesting ===\n`);


  const tokenomics = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../../tokenomics.json"))
  );

  const params = tokenomics.vesting.privateSale;

  if (!params) {
    throw new Error("Missing privateSale parameters in tokenomics.json");
  }

  const startTimestamp = params.startTimestamp;
  console.log(`Start Timestamp: ${startTimestamp}`);


  const network = hre.network.name;
  const tokenDeployFile = path.join(
    __dirname,
    `../../deployments/${network}/AOAO_T.json`
  );

  if (!fs.existsSync(tokenDeployFile)) {
    throw new Error("Token deployment not found. Deploy AOAO_T first.");
  }

  const tokenInfo = JSON.parse(fs.readFileSync(tokenDeployFile));
  const tokenAddress = tokenInfo.address;

  console.log(`Using Token Address: ${tokenAddress}`);


  const args = [tokenAddress, startTimestamp];

  console.log("\nConstructor Arguments:");
  console.log(args);


  const Vesting = await hre.ethers.getContractFactory("PrivateSaleVesting");
  const vesting = await Vesting.deploy(...args);

  console.log("\nDeploying...");
  await vesting.waitForDeployment();

  const vestingAddress = await vesting.getAddress();
  console.log(`\nPrivateSaleVesting deployed at: ${vestingAddress}`);


  const artifact = await hre.artifacts.readArtifact("PrivateSaleVesting");

  await saveDeployment(
    "PrivateSaleVesting",
    vestingAddress,
    args,
    artifact.abi
  );

  console.log("\nDeployment completed.\n");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
