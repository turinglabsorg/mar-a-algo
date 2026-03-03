import { algo } from '@algorandfoundation/algokit-utils';
import { getAlgorandClient, getNetwork, loadKey } from './lib';

const ACCOUNTS = ['donald', 'elon', 'jd'];
const FUND_AMOUNT = 100; // 100 ALGO each

async function main() {
  const network = getNetwork();
  const algorand = getAlgorandClient();

  console.log(`=== Funding accounts on ${network.toUpperCase()} ===\n`);

  if (network === 'localnet') {
    const dispenser = await algorand.account.localNetDispenser();
    console.log(`Dispenser: ${dispenser.addr}\n`);

    for (const name of ACCOUNTS) {
      const key = loadKey(name);
      const info = await algorand.account.getInformation(key.addr);
      const currentBalance = Number(info.amount) / 1_000_000;

      if (currentBalance >= FUND_AMOUNT) {
        console.log(`[${name}] ${key.addr} - ${currentBalance.toFixed(2)} ALGO (already funded)`);
        continue;
      }

      await algorand.send.payment({
        sender: dispenser.addr,
        receiver: key.addr,
        amount: algo(FUND_AMOUNT),
      });

      const newInfo = await algorand.account.getInformation(key.addr);
      const newBalance = Number(newInfo.amount) / 1_000_000;
      console.log(`[${name}] ${key.addr} - ${newBalance.toFixed(2)} ALGO`);
    }

    console.log('\nAll accounts funded!');
  } else {
    // Testnet / Mainnet: show balances and instructions
    for (const name of ACCOUNTS) {
      const key = loadKey(name);
      try {
        const info = await algorand.account.getInformation(key.addr);
        const balance = Number(info.amount) / 1_000_000;
        const status = balance >= 1 ? '(funded)' : '(needs funding)';
        console.log(`[${name}] ${key.addr} - ${balance.toFixed(6)} ALGO ${status}`);
      } catch {
        console.log(`[${name}] ${key.addr} - 0.000000 ALGO (needs funding)`);
      }
    }

    if (network === 'testnet') {
      console.log('\n--- How to fund on TESTNET ---');
      console.log('Option 1: Lora Dispenser (web)');
      console.log('  https://bank.testnet.algorand.network/');
      console.log('  Sign in with Google, paste each address above\n');
      console.log('Option 2: AlgoKit CLI');
      console.log('  algokit dispenser login');
      for (const name of ACCOUNTS) {
        const key = loadKey(name);
        console.log(`  algokit dispenser fund -r ${key.addr} -a 10000000`);
      }
    } else {
      console.log('\n--- MAINNET ---');
      console.log('Fund accounts with real ALGO before deploying.');
    }
  }
}

main().catch(console.error);
