/**
 * @file deploy_launchpool_vesting.js
 *
 * @notice Deploys the LaunchpoolVesting contract using parameters from
 *         tokenomics.json. The deployed address and constructor arguments
 *         will be written to deployments/<network>/LaunchpoolVesting.json.
 *
 * Usage:
 *    npx hardhat run scripts/deploy/deploy_launchpool_vesting.js --network <network>
 */

const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function saveDeployment(name, address, args, abi) {
  const network = hre.network.name;

  const folder = path.join(__dirname, `../../deployments/${network}`);
  const file = path.join(folder, `${name}.json`);

  fs.mkdirSync(folder, { recursive: true });

  const data = {
    network,
    address,
    args,
    deployer: (await hre.ethers.getSigners())[0].address,
    blockNumber: await hre.ethers.provider.getBlockNumber(),
    abi
  };

  fs.writeFileSync(
    file,
    JSON.stringify(
      data,
      (key, value) => (typeof value === "bigint" ? value.toString() : value),
      2
    )
  );
  console.log(`Deployment written to: ${file}`);
}

async function main() {
  console.log(`\n=== Deploy LaunchpoolVesting ===\n`);


  const tokenomics = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../../tokenomics.json"))
  );

  const params = tokenomics.vesting.launchpool;

  if (!params) {
    throw new Error("Missing launchpool parameters in tokenomics.json");
  }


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


  const beneficiary = params.beneficiary;
  const startTimestamp = params.startTimestamp;
  const cliffDuration = params.cliffDuration;
  const vestingDuration = params.vestingDuration;

  const totalAmount = hre.ethers.parseUnits(params.totalAmount, 18);

  const args = [
    tokenAddress,
    beneficiary,
    startTimestamp,
    cliffDuration,
    vestingDuration,
    totalAmount
  ];

  console.log("\nConstructor Arguments:");
  console.log(args);


  const Vesting = await hre.ethers.getContractFactory("LaunchpoolVesting");
  const vesting = await Vesting.deploy(...args);

  console.log("\nDeploying...");
  await vesting.waitForDeployment();

  const vestingAddress = await vesting.getAddress();
  console.log(`\nLaunchpoolVesting deployed at: ${vestingAddress}`);

  const artifact = await hre.artifacts.readArtifact("LaunchpoolVesting");

  await saveDeployment(
    "LaunchpoolVesting",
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
