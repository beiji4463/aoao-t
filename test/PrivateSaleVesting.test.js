const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { ONE_DAY, setTimestamp } = require("./utils/time");

describe("PrivateSaleVesting", function () {
  const START_OFFSET = 3600;
  const TOKEN_SUPPLY = ethers.parseEther("1000000000");

  const MIN_CLIFF = 90;
  const MAX_CLIFF = 180;
  const MIN_VESTING = 180;
  const MAX_VESTING = 365;

  async function deployFixture() {
    const [owner, user1, user2, random] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("AOAO_T");
    const token = await Token.deploy(TOKEN_SUPPLY);

    const block = await ethers.provider.getBlock("latest");
    const START = block.timestamp + START_OFFSET;

    const Vesting = await ethers.getContractFactory("PrivateSaleVesting");
    const vesting = await Vesting.deploy(token.target, START);

    await token.transfer(vesting.target, ethers.parseEther("100000000"));

    return { owner, user1, user2, random, token, vesting, start: START };
  }

  describe("Deployment", function () {
    it("stores start timestamp", async function () {
      const { vesting, start } = await loadFixture(deployFixture);
      expect(await vesting.startTimestamp()).to.equal(start);
    });
  });

  describe("Admin UserInfo Setters", function () {
    it("only owner can set user info", async function () {
      const { vesting, user1, random } = await loadFixture(deployFixture);

      await expect(
        vesting.connect(random).setUserInfo(user1.address, 1000, 120, 200)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("rejects zero user", async function () {
      const { vesting, owner } = await loadFixture(deployFixture);

      await expect(
        vesting
          .connect(owner)
          .setUserInfo(ethers.ZeroAddress, 1000, 120, 200)
      ).to.be.revertedWith("zero user");
    });

    it("rejects zero allocation", async function () {
      const { vesting, owner, user1 } = await loadFixture(deployFixture);

      await expect(
        vesting.connect(owner).setUserInfo(user1.address, 0, 120, 200)
      ).to.be.revertedWith("alloc = 0");
    });

    it("rejects cliff out of range", async function () {
      const { vesting, owner, user1 } = await loadFixture(deployFixture);

      await expect(
        vesting
          .connect(owner)
          .setUserInfo(user1.address, 1000, MIN_CLIFF - 1, 200)
      ).to.be.revertedWith("cliff out of range");

      await expect(
        vesting
          .connect(owner)
          .setUserInfo(user1.address, 1000, MAX_CLIFF + 1, 200)
      ).to.be.revertedWith("cliff out of range");
    });

    it("rejects vesting out of range", async function () {
      const { vesting, owner, user1 } = await loadFixture(deployFixture);

      await expect(
        vesting
          .connect(owner)
          .setUserInfo(user1.address, 1000, 120, MIN_VESTING - 1)
      ).to.be.revertedWith("vesting out of range");

      await expect(
        vesting
          .connect(owner)
          .setUserInfo(user1.address, 1000, 120, MAX_VESTING + 1)
      ).to.be.revertedWith("vesting out of range");
    });

    it("batchSetUserInfo works correctly", async function () {
      const { vesting, owner, user1, user2 } = await loadFixture(deployFixture);

      await vesting.connect(owner).batchSetUserInfo(
        [user1.address, user2.address],
        [1000, 2000],
        [120, 150],
        [200, 250]
      );

      expect(await vesting.allocationOf(user1.address)).to.equal(1000);
      expect(await vesting.cliffOf(user2.address)).to.equal(150);
    });
  });

  describe("VestedAmount", function () {
    it("returns zero before cliff", async function () {
      const { vesting, owner, user1, start } = await loadFixture(deployFixture);

      await vesting
        .connect(owner)
        .setUserInfo(user1.address, 1000, 120, 200);

      const ts = start + 120 * ONE_DAY - 1;
      expect(await vesting.vestedAmount(user1.address, ts)).to.equal(0n);
    });

    it("cliff reached but same-day truncation still yields 0", async function () {
      const { vesting, owner, user1, start } = await loadFixture(deployFixture);

      await vesting
        .connect(owner)
        .setUserInfo(user1.address, 1000, 120, 200);

      const ts = start + 120 * ONE_DAY;
      expect(await vesting.vestedAmount(user1.address, ts)).to.equal(0n);
    });

    it("linear vesting progresses day by day", async function () {
      const { vesting, owner, user1, start } = await loadFixture(deployFixture);

      const allocation = 1_000_000;
      const cliff = 120;
      const vest = 200;

      await vesting
        .connect(owner)
        .setUserInfo(user1.address, allocation, cliff, vest);

      const ts = start + cliff * ONE_DAY + ONE_DAY;

      const dayTs = Math.floor(ts / ONE_DAY) * ONE_DAY;
      const cliffTs = start + cliff * ONE_DAY;
      const dayCliff = Math.floor(cliffTs / ONE_DAY) * ONE_DAY;

      let expected = 0n;
      if (dayTs >= dayCliff) {
        const elapsedDays = (dayTs - dayCliff) / ONE_DAY;
        expected = BigInt(
          Math.floor((allocation * elapsedDays) / vest)
        );
      }

      expect(
        await vesting.vestedAmount(user1.address, ts)
      ).to.equal(expected);
    });

    it("returns full allocation after vesting ends", async function () {
      const { vesting, owner, user1, start } = await loadFixture(deployFixture);

      await vesting
        .connect(owner)
        .setUserInfo(user1.address, 100_000, 120, 200);

      const ts = start + (120 + 200) * ONE_DAY + 5000;
      expect(await vesting.vestedAmount(user1.address, ts)).to.equal(100_000n);
    });
  });

  describe("Claim", function () {
    it("cannot claim before cliff", async function () {
      const { vesting, owner, user1 } = await loadFixture(deployFixture);

      await vesting
        .connect(owner)
        .setUserInfo(user1.address, 1000, 120, 200);

      await expect(vesting.connect(user1).claim()).to.be.revertedWith(
        "nothing to claim"
      );
    });

    it("claims vested amount and updates released", async function () {
      const { vesting, owner, user1, start } = await loadFixture(deployFixture);

      await vesting
        .connect(owner)
        .setUserInfo(user1.address, 10_000, 120, 200);

      const ts = start + 120 * ONE_DAY + 10 * ONE_DAY;
      await setTimestamp(ts);

      const vested = await vesting.vestedAmount(user1.address, ts);

      await expect(vesting.connect(user1).claim())
        .to.emit(vesting, "Claimed")
        .withArgs(user1.address, vested);

      expect(await vesting.releasedOf(user1.address)).to.equal(vested);
    });

    it("multiple claims accumulate correctly", async function () {
      const { vesting, owner, user1, start } = await loadFixture(deployFixture);

      await vesting
        .connect(owner)
        .setUserInfo(user1.address, 50_000, 120, 200);

      const ts1 = start + 120 * ONE_DAY + 5 * ONE_DAY;
      await setTimestamp(ts1);
      const vested1 = await vesting.vestedAmount(user1.address, ts1);
      await vesting.connect(user1).claim();

      const ts2 = start + 120 * ONE_DAY + 20 * ONE_DAY;
      await setTimestamp(ts2);
      const vested2 = await vesting.vestedAmount(user1.address, ts2);
      await vesting.connect(user1).claim();

      expect(await vesting.releasedOf(user1.address)).to.equal(vested2);
      expect(vested2).to.be.greaterThan(vested1);
    });

    it("users do not interfere with each other's vesting", async function () {
      const { vesting, owner, user1, user2, start } =
        await loadFixture(deployFixture);

      await vesting
        .connect(owner)
        .setUserInfo(user1.address, 10_000, 120, 200);
      await vesting
        .connect(owner)
        .setUserInfo(user2.address, 50_000, 150, 250);

      const ts = start + 200 * ONE_DAY;
      await setTimestamp(ts);

      const vested1 = await vesting.vestedAmount(user1.address, ts);
      const vested2 = await vesting.vestedAmount(user2.address, ts);

      await vesting.connect(user1).claim();
      await vesting.connect(user2).claim();

      expect(await vesting.releasedOf(user1.address)).to.equal(vested1);
      expect(await vesting.releasedOf(user2.address)).to.equal(vested2);
    });
  });
});
