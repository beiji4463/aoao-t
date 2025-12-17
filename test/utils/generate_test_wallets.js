/**
 * @file generate_test_wallets.js
 *
 * @notice Generate random EOA wallets for testing.
 *         Outputs private keys and addresses to a JSON file
 *         in the current working directory.
 *
 * Usage:
 *   node generate_test_wallets.js
 */

const fs = require("fs");
const path = require("path");
const { Wallet } = require("ethers");

const COUNT = 10;
const OUTPUT_FILE = path.join(process.cwd(), "test_wallets.json");

function main() {
  const wallets = [];

  for (let i = 0; i < COUNT; i++) {
    const wallet = Wallet.createRandom();

    wallets.push({
      index: i,
      address: wallet.address,
      privateKey: wallet.privateKey
    });
  }

  const output = {
    generatedAt: new Date().toISOString(),
    count: COUNT,
    wallets
  };

  fs.writeFileSync(
    OUTPUT_FILE,
    JSON.stringify(output, null, 2),
    { encoding: "utf-8" }
  );

  console.log(`Generated ${COUNT} test wallets`);
  console.log(`Output file: ${OUTPUT_FILE}`);
}

main();
