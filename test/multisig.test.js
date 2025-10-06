const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ExpenseMultisig", function () {
  let Multisig, ms, owner, s1, s2, s3, recipient;

  beforeEach(async function () {
    [owner, s1, s2, s3, recipient] = await ethers.getSigners();
    const signers = [s1.address, s2.address, s3.address];
    Multisig = await ethers.getContractFactory("ExpenseMultisig");
    ms = await Multisig.deploy(signers, 2);
    await ms.deployed();
  });

  it("accepts deposits", async function () {
    const tx = await owner.sendTransaction({ to: ms.address, value: ethers.utils.parseEther("1.0") });
    await tx.wait();
    const balance = await ethers.provider.getBalance(ms.address);
    expect(balance).to.equal(ethers.utils.parseEther("1.0"));
  });

  it("create, approve, and execute ETH transfer with threshold", async function () {
    // deposit
    await owner.sendTransaction({ to: ms.address, value: ethers.utils.parseEther("3.0") });

    // create proposal by signer1: send 1 ETH to recipient
    const createTx = await ms.connect(s1).createProposal(recipient.address, ethers.utils.parseEther("1.0"), "Expense payment", 0, ethers.constants.AddressZero);
    const rc = await createTx.wait();
    const id = 0;

    // cannot execute yet (only 0 approvals)
    await expect(ms.connect(s1).execute(id)).to.be.revertedWith("Not enough approvals");

    // approve by s1 and s2
    await ms.connect(s1).approve(id);
    await ms.connect(s2).approve(id);

    const beforeBalance = await ethers.provider.getBalance(recipient.address);

    // execute
    await ms.connect(s2).execute(id);
    const afterBalance = await ethers.provider.getBalance(recipient.address);
    expect(afterBalance.sub(beforeBalance)).to.equal(ethers.utils.parseEther("1.0"));
  });

  it("revoke approval", async function () {
    await owner.sendTransaction({ to: ms.address, value: ethers.utils.parseEther("1.0") });

    await ms.connect(s1).createProposal(recipient.address, ethers.utils.parseEther("0.1"), "p", 0, ethers.constants.AddressZero);
    await ms.connect(s1).approve(0);
    await ms.connect(s1).revoke(0);
    const p = await ms.getProposal(0);
    expect(p.approvals).to.equal(0);
  });

  it("add signer via proposal", async function () {
    const newSigner = owner.address;
    await ms.connect(s1).createProposal(ethers.constants.AddressZero, 0, "add signer", 2, newSigner);
    await ms.connect(s1).approve(0);
    await ms.connect(s2).approve(0);
    await ms.connect(s2).execute(0);

    expect(await ms.isSigner(newSigner)).to.equal(true);
  });
});
