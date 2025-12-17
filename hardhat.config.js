require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();
require("./tasks/add_user_info");

const {
  MAINNET_RPC_URL,
  SEPOLIA_RPC_URL,
  PRIVATE_KEY,
  ETHERSCAN_API_KEY,
} = process.env;

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    compilers: [
      {
        version: "0.8.28",
      }
    ]
  },
  networks: {
    hardhat: {}, 
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },    
    mainnet: {
      url: MAINNET_RPC_URL,
      accounts: [PRIVATE_KEY],
    },
    sepolia: {
      url: SEPOLIA_RPC_URL,
      accounts: [PRIVATE_KEY],
    },
  },
  etherscan: {
    apiKey: ETHERSCAN_API_KEY,
  },
};
