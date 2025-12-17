const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { shouldBehaveLikeLinearVesting } = require("./LinearVesting.behavior");

describe("TeamPhase2Vesting", function () {
  const START_OFFSET = 3600;
  const CLIFF = 365;
  const DURATION = 1095;
  const TOTAL = ethers.parseEther("98000000");

  /**
   * Deploys:
   *   - AOAO_T ERC20 token
   *   - TeamPhase2Vesting contract
   *   - Transfers allocated tokens into the vesting contract
   *
   * Returns objects required by LinearVesting behavior.
   */
  async function deployFixture() {
    const [deployer, beneficiary] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("AOAO_T");
    const token = await Token.deploy(ethers.parseEther("1000000000"));

    const block = await ethers.provider.getBlock("latest");
    const START = block.timestamp + START_OFFSET;

    const Vesting = await ethers.getContractFactory("TeamPhase2Vesting");
    const vesting = await Vesting.deploy(
      token.target,
      beneficiary.address,
      START,
      CLIFF,
      DURATION,
      TOTAL
    );

    await token.transfer(vesting.target, TOTAL);

    return {
      deployer,
      beneficiary,
      token,
      vesting,
      start: START,
      cliff: CLIFF,
      duration: DURATION,
      total: TOTAL
    };
  }

  describe("Deployment", function () {
    it("stores constructor parameters correctly", async function () {
      const { vesting, token, beneficiary, start, cliff, duration, total } =
        await loadFixture(deployFixture);

      expect(await vesting.token()).to.equal(token.target);
      expect(await vesting.beneficiary()).to.equal(beneficiary.address);
      expect(await vesting.startTimestamp()).to.equal(start);
      expect(await vesting.cliffDuration()).to.equal(cliff);
      expect(await vesting.vestingDuration()).to.equal(duration);
      expect(await vesting.totalAmount()).to.equal(total);
      expect(await vesting.released()).to.equal(0);
    });
  });

  describe("Vesting Behavior", function () {
    shouldBehaveLikeLinearVesting(async () => loadFixture(deployFixture));
  });
});
