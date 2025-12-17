const { expect } = require("chai");
const { ONE_DAY, setTimestamp } = require("./utils/time");

/**
 * Shared behavior for all single-beneficiary linear vesting contracts
 * inheriting from LinearVestingBase.
 *
 * Vesting model:
 * - startTimestamp: unix timestamp (seconds)
 * - cliffDuration: days
 * - vestingDuration: days
 * - end = start + (cliff + vesting) * DAY
 * - vesting is day-based (UTC), not continuous
 * - cliff day releases 0
 * - only fully elapsed days after cliff are counted
 */
function shouldBehaveLikeLinearVesting(fixture) {
  describe("LinearVestingBase behavior", function () {
    let vesting, token, beneficiary;
    let start, cliffDays, vestingDays, total;

    beforeEach(async function () {
      const deployed = await fixture();
      vesting = deployed.vesting;
      token = deployed.token;
      beneficiary = deployed.beneficiary;

      start = BigInt(deployed.start);
      cliffDays = BigInt(deployed.cliff);
      vestingDays = BigInt(deployed.duration);
      total = BigInt(deployed.total);
    });

    const cliffTs = () => start + cliffDays * BigInt(ONE_DAY);
    const endTs = () => cliffTs() + vestingDays * BigInt(ONE_DAY);

    const truncateDay = (ts) =>
      (ts / BigInt(ONE_DAY)) * BigInt(ONE_DAY);

    const firstReleasableTs = () => {
      const c = cliffTs();
      const d1 = truncateDay(c) + BigInt(ONE_DAY);
      const d2 = truncateDay(d1) + BigInt(ONE_DAY);
      return d2;
    };

    const expectedVestedAt = (ts) => {
      if (ts < cliffTs()) return 0n;
      if (ts >= endTs()) return total;

      const dayTs = truncateDay(ts);
      if (dayTs < cliffTs()) return 0n;

      const elapsedDays = (dayTs - cliffTs()) / BigInt(ONE_DAY);
      return (total * elapsedDays) / vestingDays;
    };

    it("stores constructor parameters correctly", async function () {
      expect(await vesting.token()).to.equal(token.target);
      expect(await vesting.beneficiary()).to.equal(beneficiary.address);
      expect(await vesting.startTimestamp()).to.equal(start);
      expect(await vesting.cliffDuration()).to.equal(cliffDays);
      expect(await vesting.vestingDuration()).to.equal(vestingDays);
      expect(await vesting.totalAmount()).to.equal(total);
      expect(await vesting.released()).to.equal(0n);
    });

    it("has 0 vested and 0 releasable before cliff", async function () {
      const t = Number(cliffTs() - 1n);

      expect(await vesting.vestedAmount(t)).to.equal(0n);

      await setTimestamp(t);
      expect(await vesting.releasable()).to.equal(0n);
    });

    it("vestedAmount is 0 exactly at cliff moment", async function () {
      const t = Number(cliffTs());
      expect(await vesting.vestedAmount(t)).to.equal(0n);
    });

    it("vestedAmount increases linearly after cliff with daily truncation", async function () {
      const t = Number(firstReleasableTs());

      const expected = expectedVestedAt(BigInt(t));
      const actual = await vesting.vestedAmount(t);

      expect(actual).to.equal(expected);
      expect(actual).to.be.gt(0n);
    });

    it("vestedAmount is totalAmount after vesting ends", async function () {
      const end = Number(endTs());

      expect(await vesting.vestedAmount(end)).to.equal(total);
      expect(await vesting.vestedAmount(end + ONE_DAY)).to.equal(total);
    });

    it("release transfers vested amount and updates released", async function () {
      const t = Number(firstReleasableTs());
      await setTimestamp(t);

      const vested = await vesting.vestedAmount(t);

      await expect(vesting.release())
        .to.emit(vesting, "TokensReleased")
        .withArgs(vested);

      expect(await token.balanceOf(beneficiary.address)).to.equal(vested);
      expect(await vesting.released()).to.equal(vested);
    });

    it("cannot release twice without new vesting", async function () {
      const t = Number(firstReleasableTs());
      await setTimestamp(t);

      const vested = await vesting.vestedAmount(t);
      await vesting.release();

      expect(await vesting.released()).to.equal(vested);

      await expect(vesting.release()).to.be.revertedWith("Nothing to release");
    });

    it("multiple releases over time accumulate correctly", async function () {
      const t1 = Number(firstReleasableTs());
      await setTimestamp(t1);

      const vested1 = await vesting.vestedAmount(t1);
      await vesting.release();

      const tLater =
        firstReleasableTs() + 9n * BigInt(ONE_DAY);
      await setTimestamp(Number(tLater));

      const vestedLater = await vesting.vestedAmount(Number(tLater));
      const delta = vestedLater - vested1;

      await expect(vesting.release())
        .to.emit(vesting, "TokensReleased")
        .withArgs(delta);

      expect(await vesting.released()).to.equal(vestedLater);
    });

    it("final release only sends remaining amount up to total", async function () {
      const beforeEnd = endTs() - BigInt(ONE_DAY);
      await setTimestamp(Number(beforeEnd));

      const vestedBefore = await vesting.vestedAmount(Number(beforeEnd));
      await vesting.release();

      await setTimestamp(Number(endTs()));

      const vestedFinal = await vesting.vestedAmount(Number(endTs()));
      const remaining = vestedFinal - vestedBefore;

      await expect(vesting.release())
        .to.emit(vesting, "TokensReleased")
        .withArgs(remaining);

      expect(await vesting.released()).to.equal(vestedFinal);
    });
  });
}

module.exports = {
  shouldBehaveLikeLinearVesting,
};
