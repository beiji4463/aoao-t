const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { shouldBehaveLikeLinearVesting } = require("./LinearVesting.behavior");

describe("TeamPhase1Vesting", function () {
  const START_OFFSET = 3600;
  const CLIFF = 0;
  const DURATION = 365;
  const TOTAL = ethers.parseEther("2000000");

  /**
   * Deploys:
   *  - AOAO_T token
   *  - TeamPhase1Vesting contract
   *  - Funds vesting contract
   *
   * Returns objects required by LinearVesting behavior.
   */
  async function deployFixture() {
    const [deployer, beneficiary] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("AOAO_T");
    const token = await Token.deploy(ethers.parseEther("1000000000"));

    const block = await ethers.provider.getBlock("latest");
    const START = block.timestamp + START_OFFSET;

    const Vesting = await ethers.getContractFactory("TeamPhase1Vesting");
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
