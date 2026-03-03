import { microAlgo } from '@algorandfoundation/algokit-utils';
import { Maga20Factory } from '../contracts/clients/MAGA20Client';
import { getAlgorandClient, getAccount, getNetwork, saveApp } from './lib';

const TOKEN_NAME = 'MarAAlgo';
const TOKEN_SYMBOL = 'MAGA';
const TOKEN_DECIMALS = 18;
const TOTAL_SUPPLY = 1_000_000_000; // 1 billion tokens

const APP_BASE_MBR = 100_000;
const BALANCE_BOX_MBR = 18_900;

async function main() {
  const network = getNetwork();
  const algorand = getAlgorandClient();
  const donald = getAccount('donald');
  const donaldAddr = donald.addr;

  algorand.setSignerFromAccount(donald);

  console.log(`=== Deploying MAGA20 Token on ${network.toUpperCase()} ===\n`);
  console.log(`Creator (donald): ${donaldAddr}`);
  console.log(`Token: ${TOKEN_NAME} (${TOKEN_SYMBOL})`);
  console.log(`Decimals: ${TOKEN_DECIMALS}`);
  console.log(`Total Supply: ${TOTAL_SUPPLY.toLocaleString()}\n`);

  // Deploy
  const factory = new Maga20Factory({
    algorand,
    defaultSender: donaldAddr,
  });

  console.log('Deploying contract...');
  const { appClient } = await factory.send.create.createApplication({
    args: {
      name: TOKEN_NAME,
      symbol: TOKEN_SYMBOL,
      decimals: TOKEN_DECIMALS,
      totalSupply: TOTAL_SUPPLY,
    },
  });

  const appId = Number(appClient.appClient.appId);
  const appAddress = appClient.appClient.appAddress;

  console.log(`App ID: ${appId}`);
  console.log(`App Address: ${appAddress}\n`);

  // Fund app and init supply
  console.log('Funding app and minting initial supply to donald...');
  await appClient.send.initSupply({
    args: {
      mbrPay: await algorand.createTransaction.payment({
        sender: donaldAddr,
        receiver: appAddress,
        amount: microAlgo(APP_BASE_MBR + BALANCE_BOX_MBR),
      }),
    },
  });

  // Verify
  const balance = await appClient.send.balanceOf({ args: { account: donaldAddr } });
  console.log(`Donald balance: ${balance.return?.toLocaleString()} ${TOKEN_SYMBOL}`);

  // Save app info
  saveApp({
    appId,
    appAddress,
    creator: donaldAddr,
    tokenName: TOKEN_NAME,
    tokenSymbol: TOKEN_SYMBOL,
    decimals: TOKEN_DECIMALS,
    totalSupply: TOTAL_SUPPLY,
    network,
  });

  console.log(`\nDeploy complete! App info saved to keys/app.${network}.json`);
  console.log(`Run "NETWORK=${network} npm run interact" to play with the token`);
}

main().catch(console.error);
