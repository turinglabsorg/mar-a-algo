import algosdk from 'algosdk';
import fs from 'fs';
import path from 'path';

const KEYS_DIR = path.join(__dirname, '..', 'keys');
const ACCOUNTS = ['donald', 'elon', 'jd'];

function generateAccount(name: string) {
  const account = algosdk.generateAccount();
  const mnemonic = algosdk.secretKeyToMnemonic(account.sk);

  const data = {
    name,
    addr: account.addr,
    mnemonic,
  };

  const filePath = path.join(KEYS_DIR, `${name}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`[${name}] ${account.addr}`);

  return data;
}

async function main() {
  // Create keys directory if not exists
  if (!fs.existsSync(KEYS_DIR)) {
    fs.mkdirSync(KEYS_DIR, { recursive: true });
  }

  console.log('=== Generating MAGA20 accounts ===\n');

  for (const name of ACCOUNTS) {
    const filePath = path.join(KEYS_DIR, `${name}.json`);
    if (fs.existsSync(filePath)) {
      const existing = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      console.log(`[${name}] ${existing.addr} (already exists, skipping)`);
    } else {
      generateAccount(name);
    }
  }

  console.log(`\nKeys saved in: ${KEYS_DIR}`);
  console.log('Run "npm run fund" to fund on localnet');
  console.log('Run "NETWORK=testnet npm run fund" to check testnet balances');
}

main().catch(console.error);
