# AOAO Token

[![Solidity](https://img.shields.io/badge/Solidity-0.8.28-blue)](https://soliditylang.org/)
[![Hardhat](https://img.shields.io/badge/Hardhat-2.26.3-yellow)](https://hardhat.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A production-ready ERC20 token with a comprehensive vesting system supporting multiple allocation pools, cliff periods, and daily-truncated linear vesting schedules.

## Overview

AOAO Token implements a complete tokenomics distribution system with:

- **ERC20 Token**: Fixed supply of 1,000,000,000 AOAO tokens
- **Vesting Contracts**: Five distinct vesting pools for different stakeholder groups
- **Treasury Allocations**: Direct transfers for NAV backstop and ecosystem funds

### Tokenomics Distribution

| Allocation | Amount | Percentage | Cliff | Vesting Duration |
|------------|--------|------------|-------|------------------|
| Private Sale | 350,000,000 | 35% | 90-180 days* | 180-365 days* |
| NAV Backstop | 250,000,000 | 25% | - | Immediate |
| Launchpool | 150,000,000 | 15% | 0 days | 1,826 days (~5 years) |
| Ecosystem | 100,000,000 | 10% | - | Immediate |
| Team Phase 2 | 98,000,000 | 9.8% | 365 days | 1,095 days (3 years) |
| Airdrop | 50,000,000 | 5% | 60 days | 305 days |
| Team Phase 1 | 2,000,000 | 0.2% | 0 days | 365 days (1 year) |

\* *Private sale participants have individually configured cliff and vesting periods*

## Architecture

```
contracts/
├── token/
│   ├── aoao-t.sol              # AOAO_T ERC20 token
│   └── ERC20/                  # ERC20 implementation
├── vesting/
│   ├── interfaces/
│   │   ├── ILinearVesting.sol      # Linear vesting interface
│   │   └── IPrivateSaleVesting.sol # Private sale interface
│   ├── base/
│   │   ├── LinearVestingBase.sol       # Single-beneficiary vesting logic
│   │   └── PrivateSaleVestingBase.sol  # Multi-user vesting logic
│   ├── linear/
│   │   ├── LaunchpoolVesting.sol   # Launchpool allocation
│   │   ├── TeamPhase1Vesting.sol   # Team phase 1 allocation
│   │   ├── TeamPhase2Vesting.sol   # Team phase 2 allocation
│   │   └── AirdropVesting.sol      # Airdrop allocation
│   └── private/
│       └── PrivateSaleVesting.sol  # Private sale with per-user config
```

### Vesting Model

The vesting system implements a **daily-truncated linear vesting** model:

- Vesting calculations are based on complete UTC days, not continuous time
- Tokens vest proportionally over the vesting duration after the cliff period
- The cliff day itself releases 0 tokens
- Only fully elapsed days after cliff are counted toward vesting

```
Timeline:
|------ Cliff ------|------------- Vesting Duration --------------|
     (0 tokens)              (linear daily release)

vestedAmount = (totalAmount * elapsedDays) / vestingDuration
```

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd aoao-token

# Install dependencies
npm install

# Create environment file
cp .env.example .env
# Edit .env with your configuration
```

## Configuration

Create a `.env` file with the following variables:

```env
MAINNET_RPC_URL=<your-mainnet-rpc-url>
SEPOLIA_RPC_URL=<your-sepolia-rpc-url>
PRIVATE_KEY=<deployer-private-key>
ETHERSCAN_API_KEY=<etherscan-api-key>
TOTAL_SUPPLY=1000000000
```

Customize `tokenomics.json` to configure:
- Token metadata (name, symbol, decimals)
- Vesting schedules for each pool
- Beneficiary addresses
- Treasury allocation addresses

## Usage

### Compile Contracts

```bash
npx hardhat compile
```

### Run Tests

```bash
npx hardhat test
```

### Deploy

Deploy all contracts in sequence:

```bash
npx hardhat run scripts/deploy/deploy_all.js --network <network>
```

Or deploy individually:

```bash
# Deploy token
npx hardhat run scripts/deploy/deploy_token.js --network <network>

# Deploy vesting contracts
npx hardhat run scripts/deploy/deploy_launchpool_vesting.js --network <network>
npx hardhat run scripts/deploy/deploy_team_phase1_vesting.js --network <network>
npx hardhat run scripts/deploy/deploy_team_phase2_vesting.js --network <network>
npx hardhat run scripts/deploy/deploy_airdrop_vesting.js --network <network>
npx hardhat run scripts/deploy/deploy_private_sale_vesting.js --network <network>

# Transfer tokens to vesting contracts
npx hardhat run scripts/utils/transfer_to_vesting.js --network <network>
```

### Verify Contracts

```bash
npx hardhat run scripts/verify/verify_all.js --network <network>
```

### Manage Private Sale Users

Add a single user:

```bash
npx hardhat add_user_info \
  --user <address> \
  --allocation <amount> \
  --lockdays <cliff-days> \
  --vestingdays <vesting-days> \
  --network <network>
```

Batch add users via script:

```bash
npx hardhat run scripts/utils/batch_set_user_info.js --network <network>
```

## Contract Interfaces

### ILinearVesting

Single-beneficiary linear vesting interface for launchpool, team, and airdrop allocations.

```solidity
interface ILinearVesting {
    function token() external view returns (address);
    function beneficiary() external view returns (address);
    function startTimestamp() external view returns (uint256);
    function cliffDuration() external view returns (uint256);
    function vestingDuration() external view returns (uint256);
    function totalAmount() external view returns (uint256);
    function released() external view returns (uint256);
    function vestedAmount(uint256 timestamp) external view returns (uint256);
    function releasable() external view returns (uint256);
    function release() external;
}
```

### IPrivateSaleVesting

Multi-user vesting interface for private sale participants with individually configured schedules.

```solidity
interface IPrivateSaleVesting {
    function startTimestamp() external view returns (uint256);
    function allocationOf(address user) external view returns (uint256);
    function releasedOf(address user) external view returns (uint256);
    function cliffOf(address user) external view returns (uint256);
    function vestingDurationOf(address user) external view returns (uint256);
    function vestedAmount(address user, uint256 timestamp) external view returns (uint256);
    function releasable(address user) external view returns (uint256);
    function claim() external;
}
```

## Security Considerations

- **Immutable Parameters**: Linear vesting contracts have immutable vesting parameters set at deployment
- **Owner Controls**: Private sale user management is restricted to contract owner via OpenZeppelin's `Ownable`
- **Input Validation**: All constructors and setters validate inputs (non-zero addresses, valid durations, etc.)
- **Cliff/Vesting Bounds**: Private sale enforces cliff (90-180 days) and vesting (180-365 days) boundaries
- **Transfer Safety**: Token transfers use `require` statements to ensure success

## Testing

The test suite includes:

- **Unit Tests**: Individual contract functionality
- **Behavior Tests**: Shared linear vesting behavior across all vesting contracts
- **Edge Cases**: Cliff boundaries, vesting end, multiple claims, user isolation

```bash
# Run all tests
npx hardhat test

# Run specific test file
npx hardhat test test/PrivateSaleVesting.test.js

# Run with gas reporting
REPORT_GAS=true npx hardhat test
```

## Networks

| Network | Chain ID | Configuration |
|---------|----------|---------------|
| Hardhat | 31337 | Local development |
| Localhost | 31337 | Local node |
| Sepolia | 11155111 | Ethereum testnet |
| Mainnet | 1 | Ethereum mainnet |

## Dependencies

- [Hardhat](https://hardhat.org/) - Development environment
- [OpenZeppelin Contracts](https://openzeppelin.com/contracts/) - `Ownable` access control
- [Ethers.js](https://docs.ethers.org/) - Ethereum library
- [Chai](https://www.chaijs.com/) - Assertion library

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
