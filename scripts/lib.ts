import algosdk from 'algosdk';
import { AlgorandClient } from '@algorandfoundation/algokit-utils';
import { Config } from '@algorandfoundation/algokit-utils';
import fs from 'fs';
import path from 'path';

Config.configure({ populateAppCallResources: true });

export type Network = 'localnet' | 'testnet' | 'mainnet';

const KEYS_DIR = path.join(__dirname, '..', 'keys');

export function getNetwork(): Network {
  const net = (process.env.NETWORK || 'localnet').toLowerCase();
  if (net !== 'localnet' && net !== 'testnet' && net !== 'mainnet') {
    throw new Error(`Invalid NETWORK "${net}". Use: localnet, testnet, mainnet`);
  }
  return net as Network;
}

export interface KeyFile {
  name: string;
  addr: string;
  mnemonic: string;
}

export interface AppFile {
  appId: number;
  appAddress: string;
  creator: string;
  tokenName: string;
  tokenSymbol: string;
  decimals: number;
  totalSupply: number;
  network: Network;
}

function appFilePath(): string {
  const network = getNetwork();
  return path.join(KEYS_DIR, `app.${network}.json`);
}

export function loadKey(name: string): KeyFile {
  const filePath = path.join(KEYS_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Key file not found: ${filePath}. Run "npm run generate-keys" first.`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

export function loadApp(): AppFile {
  const filePath = appFilePath();
  if (!fs.existsSync(filePath)) {
    throw new Error(`App file not found: ${filePath}. Run "NETWORK=${getNetwork()} npm run deploy" first.`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

export function saveApp(data: AppFile) {
  const filePath = appFilePath();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

export function getAccount(name: string) {
  const key = loadKey(name);
  return algosdk.mnemonicToSecretKey(key.mnemonic);
}

export function getAlgorandClient(): AlgorandClient {
  const network = getNetwork();
  switch (network) {
    case 'localnet':
      return AlgorandClient.defaultLocalNet();
    case 'testnet':
      return AlgorandClient.testNet();
    case 'mainnet':
      return AlgorandClient.mainNet();
  }
}

export function getAlgodClient(): algosdk.Algodv2 {
  const network = getNetwork();
  switch (network) {
    case 'localnet':
      return new algosdk.Algodv2(
        'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        'http://localhost',
        4001
      );
    case 'testnet':
      return new algosdk.Algodv2('', 'https://testnet-api.algonode.cloud', 443);
    case 'mainnet':
      return new algosdk.Algodv2('', 'https://mainnet-api.algonode.cloud', 443);
  }
}
