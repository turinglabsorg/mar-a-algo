import { describe, test, expect, beforeAll, beforeEach } from '@jest/globals';
import { algorandFixture } from '@algorandfoundation/algokit-utils/testing';
import { Config, algo, microAlgo } from '@algorandfoundation/algokit-utils';
import { AlgorandClient } from '@algorandfoundation/algokit-utils';
import { Maga20Client, Maga20Factory } from '../contracts/clients/MAGA20Client';

const fixture = algorandFixture();
Config.configure({ populateAppCallResources: true });

let appClient: Maga20Client;
let creatorAddr: string;
let appAddress: string;

// Store reference to the algorand client and creator account from beforeAll
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let creatorAccount: any;
let algorandClient: typeof fixture.algorand;

const TOKEN_NAME = 'MarAAlgo';
const TOKEN_SYMBOL = 'MAGA';
const TOKEN_DECIMALS = 18;
const TOTAL_SUPPLY = 1_000_000;

// MBR: 2500 + 400*(key_len + value_len)
const BALANCE_BOX_MBR = 18_900;
const ALLOWANCE_BOX_MBR = 31_300;
const APP_BASE_MBR = 100_000;

// Helper to create MBR payment from the creator
async function mbrPayment(amount: number) {
  return algorandClient.createTransaction.payment({
    sender: creatorAddr,
    receiver: appAddress,
    amount: microAlgo(amount),
  });
}

describe('MAGA20', () => {
  beforeEach(fixture.beforeEach);

  beforeAll(async () => {
    await fixture.beforeEach();

    // Save references that persist across tests
    creatorAccount = fixture.context.testAccount;
    algorandClient = fixture.algorand;
    creatorAddr = creatorAccount.addr.toString();

    // Deploy the MAGA20 contract
    const factory = new Maga20Factory({
      algorand: algorandClient,
      defaultSender: creatorAccount.addr,
    });

    const createResult = await factory.send.create.createApplication({
      args: {
        name: TOKEN_NAME,
        symbol: TOKEN_SYMBOL,
        decimals: TOKEN_DECIMALS,
        totalSupply: TOTAL_SUPPLY,
      },
    });
    appClient = createResult.appClient;
    appAddress = appClient.appClient.appAddress;

    // Init supply: fund app with MBR and mint initial supply to creator
    await appClient.send.initSupply({
      args: {
        mbrPay: await algorandClient.createTransaction.payment({
          sender: creatorAddr,
          receiver: appAddress,
          amount: microAlgo(APP_BASE_MBR + BALANCE_BOX_MBR),
        }),
      },
    });
  });

  // === Metadata tests ===

  test('getName returns token name', async () => {
    const result = await appClient.send.getName({ args: [] });
    expect(result.return).toBe(TOKEN_NAME);
  });

  test('getSymbol returns token symbol', async () => {
    const result = await appClient.send.getSymbol({ args: [] });
    expect(result.return).toBe(TOKEN_SYMBOL);
  });

  test('getDecimals returns decimals', async () => {
    const result = await appClient.send.getDecimals({ args: [] });
    expect(result.return).toBe(BigInt(TOKEN_DECIMALS));
  });

  test('getTotalSupply returns total supply', async () => {
    const result = await appClient.send.getTotalSupply({ args: [] });
    expect(result.return).toBe(BigInt(TOTAL_SUPPLY));
  });

  // === Balance tests ===

  test('creator has full supply after deploy', async () => {
    const result = await appClient.send.balanceOf({
      args: { account: creatorAddr },
    });
    expect(result.return).toBe(BigInt(TOTAL_SUPPLY));
  });

  test('unknown account has zero balance', async () => {
    const randomAddr = (await algorandClient.account.random()).addr.toString();
    const result = await appClient.send.balanceOf({
      args: { account: randomAddr },
    });
    expect(result.return).toBe(BigInt(0));
  });

  // === Transfer tests ===

  test('transfer tokens to new address', async () => {
    const recipient = (await algorandClient.account.random()).addr.toString();
    const amount = 1000;

    const transferResult = await appClient.send.transfer({
      args: {
        mbrPay: await mbrPayment(BALANCE_BOX_MBR),
        to: recipient,
        amount,
      },
    });
    expect(transferResult.return).toBe(true);

    const recipientBal = await appClient.send.balanceOf({
      args: { account: recipient },
    });
    expect(recipientBal.return).toBe(BigInt(amount));
  });

  test('transfer fails with insufficient balance', async () => {
    const recipient = (await algorandClient.account.random()).addr.toString();

    await expect(
      appClient.send.transfer({
        args: {
          mbrPay: await mbrPayment(BALANCE_BOX_MBR),
          to: recipient,
          amount: TOTAL_SUPPLY * 10,
        },
      })
    ).rejects.toThrow();
  });

  // === Approve / Allowance tests ===

  test('approve sets allowance', async () => {
    const spender = (await algorandClient.account.random()).addr.toString();
    const amount = 500;

    const approveResult = await appClient.send.approve({
      args: {
        mbrPay: await mbrPayment(ALLOWANCE_BOX_MBR),
        spender,
        amount,
      },
    });
    expect(approveResult.return).toBe(true);

    const allowanceResult = await appClient.send.allowance({
      args: { tokenOwner: creatorAddr, spender },
    });
    expect(allowanceResult.return).toBe(BigInt(amount));
  });

  test('allowance returns 0 for non-approved', async () => {
    const spender = (await algorandClient.account.random()).addr.toString();
    const result = await appClient.send.allowance({
      args: { tokenOwner: creatorAddr, spender },
    });
    expect(result.return).toBe(BigInt(0));
  });

  // === TransferFrom tests ===

  test('transferFrom with approval', async () => {
    // Create and fund a spender account
    const spenderAccount = await algorandClient.account.random();
    const spenderAddr = spenderAccount.addr.toString();
    await algorandClient.send.payment({
      sender: creatorAddr,
      receiver: spenderAddr,
      amount: algo(1),
    });

    const recipient = (await algorandClient.account.random()).addr.toString();
    const approveAmount = 300;
    const transferAmount = 200;

    // Creator approves spender
    await appClient.send.approve({
      args: {
        mbrPay: await mbrPayment(ALLOWANCE_BOX_MBR),
        spender: spenderAddr,
        amount: approveAmount,
      },
    });

    // Spender calls transferFrom (creator -> recipient)
    const spenderClient = appClient.clone({
      defaultSender: spenderAddr,
      defaultSigner: spenderAccount.signer,
    });

    const result = await spenderClient.send.transferFrom({
      args: {
        mbrPay: await algorandClient.createTransaction.payment({
          sender: spenderAddr,
          receiver: appAddress,
          amount: microAlgo(BALANCE_BOX_MBR),
          signer: spenderAccount.signer,
        }),
        from: creatorAddr,
        to: recipient,
        amount: transferAmount,
      },
    });
    expect(result.return).toBe(true);

    // Check remaining allowance
    const remaining = await appClient.send.allowance({
      args: { tokenOwner: creatorAddr, spender: spenderAddr },
    });
    expect(remaining.return).toBe(BigInt(approveAmount - transferAmount));
  });

  test('transferFrom fails without approval', async () => {
    const spenderAccount = await algorandClient.account.random();
    await algorandClient.send.payment({
      sender: creatorAddr,
      receiver: spenderAccount.addr.toString(),
      amount: algo(1),
    });
    const recipient = (await algorandClient.account.random()).addr.toString();

    const spenderClient = appClient.clone({
      defaultSender: spenderAccount.addr.toString(),
      defaultSigner: spenderAccount.signer,
    });

    await expect(
      spenderClient.send.transferFrom({
        args: {
          mbrPay: await algorandClient.createTransaction.payment({
            sender: spenderAccount.addr.toString(),
            receiver: appAddress,
            amount: microAlgo(BALANCE_BOX_MBR),
            signer: spenderAccount.signer,
          }),
          from: creatorAddr,
          to: recipient,
          amount: 100,
        },
      })
    ).rejects.toThrow();
  });

  // === IncreaseAllowance / DecreaseAllowance ===

  test('increaseAllowance adds to existing allowance', async () => {
    const spender = (await algorandClient.account.random()).addr.toString();

    await appClient.send.approve({
      args: {
        mbrPay: await mbrPayment(ALLOWANCE_BOX_MBR),
        spender,
        amount: 100,
      },
    });

    await appClient.send.increaseAllowance({
      args: {
        mbrPay: await mbrPayment(0),
        spender,
        addedValue: 50,
      },
    });

    const result = await appClient.send.allowance({
      args: { tokenOwner: creatorAddr, spender },
    });
    expect(result.return).toBe(BigInt(150));
  });

  test('decreaseAllowance subtracts from allowance', async () => {
    const spender = (await algorandClient.account.random()).addr.toString();

    await appClient.send.approve({
      args: {
        mbrPay: await mbrPayment(ALLOWANCE_BOX_MBR),
        spender,
        amount: 100,
      },
    });

    await appClient.send.decreaseAllowance({
      args: { spender, subtractedValue: 30 },
    });

    const result = await appClient.send.allowance({
      args: { tokenOwner: creatorAddr, spender },
    });
    expect(result.return).toBe(BigInt(70));
  });

  test('decreaseAllowance fails below zero', async () => {
    const spender = (await algorandClient.account.random()).addr.toString();

    await appClient.send.approve({
      args: {
        mbrPay: await mbrPayment(ALLOWANCE_BOX_MBR),
        spender,
        amount: 10,
      },
    });

    await expect(
      appClient.send.decreaseAllowance({
        args: { spender, subtractedValue: 20 },
      })
    ).rejects.toThrow();
  });

  // === Mint / Burn ===

  test('owner can mint new tokens', async () => {
    const recipient = (await algorandClient.account.random()).addr.toString();
    const mintAmount = 5000;

    const result = await appClient.send.mint({
      args: {
        mbrPay: await mbrPayment(BALANCE_BOX_MBR),
        to: recipient,
        amount: mintAmount,
      },
    });
    expect(result.return).toBe(true);

    const recipientBal = await appClient.send.balanceOf({
      args: { account: recipient },
    });
    expect(recipientBal.return).toBe(BigInt(mintAmount));
  });

  test('non-owner cannot mint', async () => {
    const nonOwner = await algorandClient.account.random();
    await algorandClient.send.payment({
      sender: creatorAddr,
      receiver: nonOwner.addr.toString(),
      amount: algo(1),
    });

    const nonOwnerClient = appClient.clone({
      defaultSender: nonOwner.addr.toString(),
      defaultSigner: nonOwner.signer,
    });

    await expect(
      nonOwnerClient.send.mint({
        args: {
          mbrPay: await algorandClient.createTransaction.payment({
            sender: nonOwner.addr.toString(),
            receiver: appAddress,
            amount: microAlgo(BALANCE_BOX_MBR),
            signer: nonOwner.signer,
          }),
          to: nonOwner.addr.toString(),
          amount: 100,
        },
      })
    ).rejects.toThrow();
  });

  test('burn reduces supply and balance', async () => {
    const burnAmount = 1000;

    const supplyBefore = await appClient.send.getTotalSupply({ args: [] });
    const balanceBefore = await appClient.send.balanceOf({
      args: { account: creatorAddr },
    });

    const result = await appClient.send.burn({
      args: { amount: burnAmount },
    });
    expect(result.return).toBe(true);

    const supplyAfter = await appClient.send.getTotalSupply({ args: [] });
    expect(supplyAfter.return).toBe(supplyBefore.return! - BigInt(burnAmount));

    const balanceAfter = await appClient.send.balanceOf({
      args: { account: creatorAddr },
    });
    expect(balanceAfter.return).toBe(balanceBefore.return! - BigInt(burnAmount));
  });

  test('burn fails with insufficient balance', async () => {
    await expect(
      appClient.send.burn({
        args: { amount: TOTAL_SUPPLY * 10 },
      })
    ).rejects.toThrow();
  });

  // === Global state ===

  test('global state metadata is correctly set', async () => {
    const state = await appClient.state.global.getAll();
    expect(state.name).toBe(TOKEN_NAME);
    expect(state.symbol).toBe(TOKEN_SYMBOL);
    expect(state.decimals).toBe(BigInt(TOKEN_DECIMALS));
  });
});
