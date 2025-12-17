/**
 * scripts/deploy/deploy_token.js
 */

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

function saveDeployment(network, contractName, address, constructorArgs) {
  const baseDir = path.join(__dirname, "../../deployments", network);

  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }

  const filePath = path.join(baseDir, `${contractName}.json`);

  const data = {
    address,
    constructorArgs,
    timestamp: new Date().toISOString(),
  };

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

  console.log(`Deployment saved: deployments/${network}/${contractName}.json`);
}

async function main() {
  const totalSupplyRaw = process.env.TOTAL_SUPPLY;
  if (!totalSupplyRaw) {
    throw new Error("Environment variable TOTAL_SUPPLY is not set.");
  }

  const initialSupply = hre.ethers.parseUnits(totalSupplyRaw, 18);

  const Token = await hre.ethers.getContractFactory("AOAO_T");
  const token = await Token.deploy(initialSupply);
  await token.waitForDeployment();

  const tokenAddress = await token.getAddress();

  console.log(`AOAO_T deployed to: ${tokenAddress}`);
  console.log("Constructor arguments:");
  console.log([initialSupply]);

  const network = hre.network.name;
  saveDeployment(network, "AOAO_T", tokenAddress, [initialSupply.toString()]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
