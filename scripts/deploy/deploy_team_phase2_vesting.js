/**
 * @file deploy_team_phase2_vesting.js
 *
 * @notice Deploys the TeamPhase2Vesting contract using parameters from
 *         tokenomics.json. The deployed address and constructor arguments
 *         will be written to deployments/<network>/TeamPhase2Vesting.json.
 *
 * Usage:
 *    npx hardhat run scripts/deploy/deploy_team_phase2_vesting.js --network <network>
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
  console.log(`\n=== Deploy TeamPhase2Vesting ===\n`);


  const tokenomics = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../../tokenomics.json"))
  );

  const params = tokenomics.vesting.teamPhase2;

  if (!params) {
    throw new Error("Missing teamPhase2 parameters in tokenomics.json");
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


  const Vesting = await hre.ethers.getContractFactory("TeamPhase2Vesting");
  const vesting = await Vesting.deploy(...args);

  console.log("\nDeploying...");
  await vesting.waitForDeployment();

  const vestingAddress = await vesting.getAddress();
  console.log(`\nTeamPhase2Vesting deployed at: ${vestingAddress}`);


  const artifact = await hre.artifacts.readArtifact("TeamPhase2Vesting");

  await saveDeployment(
    "TeamPhase2Vesting",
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
