import { microAlgo } from '@algorandfoundation/algokit-utils';
import { Maga20Client } from '../contracts/clients/MAGA20Client';
import { getAlgorandClient, getAccount, getNetwork, loadApp } from './lib';

const BALANCE_BOX_MBR = 18_900;
const ALLOWANCE_BOX_MBR = 31_300;

let callCounter = 0;
const note = () => new TextEncoder().encode(`n${++callCounter}`);

async function main() {
  const algorand = getAlgorandClient();
  const app = loadApp();

  // Load all accounts and register signers
  const donald = getAccount('donald');
  const elon = getAccount('elon');
  const jd = getAccount('jd');
  algorand.setSignerFromAccount(donald);
  algorand.setSignerFromAccount(elon);
  algorand.setSignerFromAccount(jd);

  // Create client as donald (the deployer/owner)
  const donaldClient = new Maga20Client({
    algorand,
    appId: BigInt(app.appId),
    defaultSender: donald.addr,
  });

  const elonClient = donaldClient.clone({
    defaultSender: elon.addr,
  });

  const jdClient = donaldClient.clone({
    defaultSender: jd.addr,
  });

  // Helper for MBR payments
  async function mbrPay(sender: string, amount: number) {
    return algorand.createTransaction.payment({
      sender,
      receiver: app.appAddress,
      amount: microAlgo(amount),
    });
  }

  const network = getNetwork();
  console.log('╔══════════════════════════════════════════════════╗');
  console.log(`║      MAGA20 Token - Live Demo (${network.toUpperCase().padEnd(8)})      ║`);
  console.log('╚══════════════════════════════════════════════════╝\n');

  // 1. Token info
  console.log('--- Token Info ---');
  const name = await donaldClient.send.getName({ args: [], note: note() });
  const symbol = await donaldClient.send.getSymbol({ args: [], note: note() });
  const decimals = await donaldClient.send.getDecimals({ args: [], note: note() });
  const totalSupply = await donaldClient.send.getTotalSupply({ args: [], note: note() });
  console.log(`Name:     ${name.return}`);
  console.log(`Symbol:   ${symbol.return}`);
  console.log(`Decimals: ${decimals.return}`);
  console.log(`Supply:   ${totalSupply.return?.toLocaleString()}`);
  console.log(`App ID:   ${app.appId}`);
  console.log();

  // 2. Check initial balances
  console.log('--- Initial Balances ---');
  await printBalances(donaldClient, donald.addr, elon.addr, jd.addr, symbol.return!);

  // 3. Donald transfers to Elon and JD
  console.log('--- Donald sends 10,000 to Elon ---');
  await donaldClient.send.transfer({
    args: {
      mbrPay: await mbrPay(donald.addr, BALANCE_BOX_MBR),
      to: elon.addr,
      amount: 10_000,
    },
  });
  console.log('Done!\n');

  console.log('--- Donald sends 5,000 to JD ---');
  await donaldClient.send.transfer({
    args: {
      mbrPay: await mbrPay(donald.addr, BALANCE_BOX_MBR),
      to: jd.addr,
      amount: 5_000,
    },
  });
  console.log('Done!\n');

  await printBalances(donaldClient, donald.addr, elon.addr, jd.addr, symbol.return!);

  // 4. Elon transfers to JD
  console.log('--- Elon sends 3,000 to JD ---');
  await elonClient.send.transfer({
    args: {
      mbrPay: await mbrPay(elon.addr, 0), // box already exists
      to: jd.addr,
      amount: 3_000,
    },
  });
  console.log('Done!\n');

  await printBalances(donaldClient, donald.addr, elon.addr, jd.addr, symbol.return!);

  // 5. Approve + TransferFrom demo
  console.log('--- Donald approves Elon to spend 50,000 ---');
  await donaldClient.send.approve({
    args: {
      mbrPay: await mbrPay(donald.addr, ALLOWANCE_BOX_MBR),
      spender: elon.addr,
      amount: 50_000,
    },
  });

  const allowance = await donaldClient.send.allowance({
    args: { tokenOwner: donald.addr, spender: elon.addr },
    note: note(),
  });
  console.log(`Allowance (donald -> elon): ${allowance.return?.toLocaleString()} ${symbol.return}\n`);

  console.log('--- Elon uses transferFrom to send 20,000 from Donald to JD ---');
  await elonClient.send.transferFrom({
    args: {
      mbrPay: await mbrPay(elon.addr, 0), // JD's box already exists
      from: donald.addr,
      to: jd.addr,
      amount: 20_000,
    },
  });
  console.log('Done!\n');

  const remainingAllowance = await donaldClient.send.allowance({
    args: { tokenOwner: donald.addr, spender: elon.addr },
    note: note(),
  });
  console.log(`Remaining allowance: ${remainingAllowance.return?.toLocaleString()} ${symbol.return}\n`);

  await printBalances(donaldClient, donald.addr, elon.addr, jd.addr, symbol.return!);

  // 6. Mint (only donald can, he's the owner)
  console.log('--- Donald mints 100,000 new tokens to JD ---');
  await donaldClient.send.mint({
    args: {
      mbrPay: await mbrPay(donald.addr, 0), // box already exists
      to: jd.addr,
      amount: 100_000,
    },
  });

  const newSupply = await donaldClient.send.getTotalSupply({ args: [], note: note() });
  console.log(`New total supply: ${newSupply.return?.toLocaleString()}\n`);

  await printBalances(donaldClient, donald.addr, elon.addr, jd.addr, symbol.return!);

  // 7. Burn
  console.log('--- JD burns 10,000 of his tokens ---');
  await jdClient.send.burn({ args: { amount: 10_000 } });

  const finalSupply = await donaldClient.send.getTotalSupply({ args: [], note: note() });
  console.log(`Final total supply: ${finalSupply.return?.toLocaleString()}\n`);

  await printBalances(donaldClient, donald.addr, elon.addr, jd.addr, symbol.return!);

  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║                 Demo complete!                   ║');
  console.log('╚══════════════════════════════════════════════════╝');
}

async function printBalances(
  client: Maga20Client,
  donald: string,
  elon: string,
  jd: string,
  symbol: string
) {
  const donaldBal = await client.send.balanceOf({ args: { account: donald }, note: note() });
  const elonBal = await client.send.balanceOf({ args: { account: elon }, note: note() });
  const jdBal = await client.send.balanceOf({ args: { account: jd }, note: note() });

  console.log(`  Donald: ${donaldBal.return?.toLocaleString().padStart(15)} ${symbol}`);
  console.log(`  Elon:   ${elonBal.return?.toLocaleString().padStart(15)} ${symbol}`);
  console.log(`  JD:     ${jdBal.return?.toLocaleString().padStart(15)} ${symbol}`);
  console.log();
}

main().catch(console.error);
