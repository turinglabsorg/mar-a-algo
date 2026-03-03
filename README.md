# MAGA20 — Make Algorand Great Again

> We're not here because Ethereum is expensive. We're here because Algorand is better.

## What is this?

MAGA20 is a full **ERC20-equivalent token** running on **Algorand** — yes, the blockchain where transactions actually finalize before your coffee gets cold.

We took the beloved ERC20 standard from Ethereum, looked at it, and said: *"We can do this in TypeScript, with instant finality, and without Solidity giving us PTSD. Let's go."*

The result? A fully functional ARC20-style token with all the ERC20 features you know and love — on a chain that was designed for speed from day one.

### "But Ethereum gas is cheap now!"

Yeah, we know. It's March 2026 and ETH L1 gas is sitting at **~0.06 gwei** — an ERC20 transfer costs about **$0.01**. Congratulations, Ethereum finally got affordable after mass-migrating everyone to L2s and bleeding users for years. Meanwhile, Algorand has been at **0.001 ALGO (~$0.0002)** since 2019. We didn't need a roadmap with 47 EIPs to get here.

## Features — The Honest Comparison

| Feature | Ethereum ERC20 | MAGA20 on Algorand |
|---------|---------------|-------------------|
| Transfer | ~$0.01 (at 0.06 gwei) | ~$0.0002 (0.001 ALGO) |
| Approve | ~$0.01 | ~$0.0002 |
| TransferFrom | ~$0.02 | ~$0.0002 |
| Finality | ~12 min (64 slots) | **~3.3 sec** (instant) |
| Fee volatility | 0.06 gwei today, $50 tomorrow | Always 0.001 ALGO |
| Smart contract language | Solidity | TEALScript (TypeScript) |
| L2 required for real usage? | Basically yes | No. L1 is the product |
| MEV / sandwich attacks | Still a thing | Not a thing |
| State rent | Free (for now) | MBR (refundable deposit) |

> Gas comparison based on [Etherscan Gas Tracker](https://etherscan.io/gastracker) data from March 3, 2026 (ETH ~$2,000, gas ~0.06 gwei). Algorand fees are fixed at 0.001 ALGO per transaction.

## The MAGA20 Token

```
Name:      MarAAlgo
Symbol:    MAGA
Decimals:  18
Supply:    1,000,000,000 (1 billion)
Minting:   Owner only (Donald, obviously)
Burning:   Anyone can burn their own tokens
```

## The Cast

- **Donald** — Token creator, owner, the one who deploys. Has all the tokens. Tremendous tokens.
- **Elon** — Gets approved for spending. Moves tokens around. Very busy.
- **JD** — Receives tokens from everyone. Burns some. A man of the people.

## How ERC20 Becomes MAGA20

The ERC20 standard on Ethereum uses Solidity mappings for balances and allowances. On Algorand, we use **Box Storage** — key-value pairs stored on-chain with a small minimum balance requirement (MBR).

Here's the translation cheat sheet:

| ERC20 (Solidity) | MAGA20 (TEALScript) |
|-------------------|---------------------|
| `mapping(address => uint256) balances` | `BoxMap<Address, uint64>` |
| `mapping(address => mapping(address => uint256)) allowances` | `BoxMap<{owner: Address, spender: Address}, uint64>` |
| `constructor()` | `createApplication()` + `initSupply()` |
| `msg.sender` | `this.txn.sender` |
| `require()` | `assert()` |
| Free to read | Free to read (but tx fees to write) |
| Gas fees go to miners/validators | MBR stays in the app account |

**Key difference:** On Algorand, creating a new balance entry (box) costs a small MBR deposit (~0.0189 ALGO). This is *refundable* — you get it back when the box is deleted. On Ethereum, gas is gone forever, even if it's only a penny now.

## Quick Start

### Prerequisites

- Node.js 20+
- [AlgoKit CLI](https://github.com/algorandfoundation/algokit-cli) (`brew install algorandfoundation/tap/algokit`)
- Docker (for localnet)

### Localnet (the safe space)

```bash
# Start local Algorand network
algokit localnet start

# Generate accounts, fund them, build & deploy — one command
npm run setup

# Run the full demo
npm run interact
```

### Testnet (the real deal, but with fake money)

```bash
# Generate keys (same keys work on all networks)
npm run generate-keys

# Check balances & get funding instructions
npm run setup:testnet

# Fund accounts at https://bank.testnet.algorand.network/
# Then deploy
npm run deploy:testnet

# Run the demo on testnet
npm run interact:testnet
```

### Mainnet (you absolute madlad)

```bash
# Fund with real ALGO, then:
npm run deploy:mainnet
npm run interact:mainnet
```

## Project Structure

```
mar-a-algo/
├── contracts/
│   ├── MAGA20.algo.ts          # The smart contract (TEALScript)
│   ├── artifacts/              # Compiled TEAL + ABI
│   └── clients/                # Auto-generated TypeScript client
├── scripts/
│   ├── lib.ts                  # Multi-network config (localnet/testnet/mainnet)
│   ├── generate-keys.ts        # Create Donald, Elon, JD accounts
│   ├── fund-accounts.ts        # Fund accounts (auto on localnet, instructions on testnet)
│   ├── deploy.ts               # Deploy the token
│   └── interact.ts             # Full demo: transfer, approve, transferFrom, mint, burn
├── keys/                       # Account keys & app info (gitignored, obviously)
│   ├── donald.json
│   ├── elon.json
│   ├── jd.json
│   ├── app.localnet.json
│   └── app.testnet.json
└── __test__/
    └── MAGA20.test.ts          # 20 tests, all passing, beautiful tests
```

## The Demo Output

```
╔══════════════════════════════════════════════════╗
║      MAGA20 Token - Live Demo (TESTNET )      ║
╚══════════════════════════════════════════════════╝

--- Token Info ---
Name:     MarAAlgo
Symbol:   MAGA
Decimals: 18
Supply:   1,000,000,000
App ID:   756479038

--- Initial Balances ---
  Donald:   1,000,000,000 MAGA
  Elon:                 0 MAGA
  JD:                   0 MAGA

--- Donald sends 10,000 to Elon ---
Done!

--- Donald sends 5,000 to JD ---
Done!

--- Elon sends 3,000 to JD ---
Done!

--- Donald approves Elon to spend 50,000 ---
Allowance (donald -> elon): 50,000 MAGA

--- Elon uses transferFrom to send 20,000 from Donald to JD ---
Remaining allowance: 30,000 MAGA

--- Donald mints 100,000 new tokens to JD ---
New total supply: 1,000,100,000

--- JD burns 10,000 of his tokens ---
Final total supply: 1,000,090,000

  Donald:     999,965,000 MAGA
  Elon:             7,000 MAGA
  JD:             118,000 MAGA

╔══════════════════════════════════════════════════╗
║                 Demo complete!                   ║
╚══════════════════════════════════════════════════╝
```

## Live on Testnet — Receipts or It Didn't Happen

Every single transaction from the demo above is on-chain and verifiable. No trust required. Don't trust, verify — isn't that what you people say?

**App ID:** [756479038](https://lora.algokit.io/testnet/application/756479038)

### Accounts

| Who | Address | Explorer |
|-----|---------|----------|
| Donald | `S7SNKXHZVN6BZCREPNPAIO6SPPGIXE2KGCPQ3YBPC6XWK25DIMTNPTWPHI` | [view](https://lora.algokit.io/testnet/account/S7SNKXHZVN6BZCREPNPAIO6SPPGIXE2KGCPQ3YBPC6XWK25DIMTNPTWPHI) |
| Elon | `OIRUDNFPAVN2P2SOEZ2IOQHBYWU7PYOP7TY4Z56P7PJL2E5YRK5IJDV5YY` | [view](https://lora.algokit.io/testnet/account/OIRUDNFPAVN2P2SOEZ2IOQHBYWU7PYOP7TY4Z56P7PJL2E5YRK5IJDV5YY) |
| JD | `4SGEI4SIKAHOCU7PCDESTUGLFUM2Y34U5XRDRVQ6OLNRJJGB7AVSWKX7F4` | [view](https://lora.algokit.io/testnet/account/4SGEI4SIKAHOCU7PCDESTUGLFUM2Y34U5XRDRVQ6OLNRJJGB7AVSWKX7F4) |

### Deployment

| Step | Transaction | Description |
|------|-------------|-------------|
| Create App | [BNCZVF...PWLQGQ](https://lora.algokit.io/testnet/transaction/BNCZVFZMFH6QUW3VPHCCBH7CFZ3C3PGJ6ZE3QCNMNAKUB4PWLQGQ) | Donald deploys the MAGA20 contract |
| Init Supply | [OANQTR...5Z6WAQ](https://lora.algokit.io/testnet/transaction/OANQTRTX6IFBTB7UR2WGEPWYW5YDYHBBXVZ26CU35AY3DF5Z6WAQ) | Mint 1B MAGA to Donald + fund app MBR |

### Transfers — Moving Tokens Around

| Action | Amount | From | To | Transaction |
|--------|--------|------|-----|-------------|
| `transfer` | 10,000 MAGA | Donald | Elon | [NATKMO...ZHFPQ](https://lora.algokit.io/testnet/transaction/NATKMOTXT7ZKWCYMUB74QXFUB47HHMFQ53QKUY2VR52RX7CZHFPQ) |
| `transfer` | 5,000 MAGA | Donald | JD | [HQZRWS...TA6BA](https://lora.algokit.io/testnet/transaction/HQZRWSK2GDHLXLLGNR5F3M2K5JS7DC6DKFVLAY5OZ4WNJJQTA6BA) |
| `transfer` | 3,000 MAGA | Elon | JD | [5JNABU...KJ3Q](https://lora.algokit.io/testnet/transaction/5JNABUYLGQO2PSGNLROXMN5VTSQMZ6D2BYGBEEGE2O2WKWTNKJ3Q) |

### Approve & TransferFrom — The Delegation Dance

| Action | Details | Transaction |
|--------|---------|-------------|
| `approve` | Donald approves Elon to spend 50,000 MAGA | [TYWKBL...R5DA](https://lora.algokit.io/testnet/transaction/TYWKBL4U6BNLKYNFUB6PFPHFFNXFVGHNG7LKOXLVFUR7IVK4R5DA) |
| `allowance` check | Confirms 50,000 MAGA allowance | [LM6YZK...C3SA](https://lora.algokit.io/testnet/transaction/LM6YZKFCSRHPFFDG3RBKE6XLMU5BR3LXZ4GNGBP4PB4QXIOYC3SA) |
| `transferFrom` | Elon moves 20,000 MAGA from Donald to JD | [ZFIYQU...AZJNQ](https://lora.algokit.io/testnet/transaction/ZFIYQUUJMHKJM42BS56OLPEVIVJDBB3QECPDBULEFBI4E36AZJNQ) |
| `allowance` check | Confirms 30,000 MAGA remaining | [TKA2I2...QPLQ](https://lora.algokit.io/testnet/transaction/TKA2I277MROOMUUDMSLD4KFFBXW5C7QHCFSZ2WRWLASIKEWHQPLQ) |

### Mint & Burn — Supply Management

| Action | Details | Transaction |
|--------|---------|-------------|
| `mint` | Donald mints 100,000 new MAGA to JD | [WNCDNJ...K25Q](https://lora.algokit.io/testnet/transaction/WNCDNJZV3SNNAJ3FG4VK3NED2SSNSOFOHFQJW4D5DHL45UJGK25Q) |
| `getTotalSupply` | Confirms supply is now 1,000,100,000 | [4544S4...UV7A](https://lora.algokit.io/testnet/transaction/4544S4ZKMWMPK7W4OVT5DDQGDMMD6KQRMQPV4IMHLS7PPU3XUV7A) |
| `burn` | JD burns 10,000 of his own MAGA | [NCYHZA...WRUA](https://lora.algokit.io/testnet/transaction/NCYHZA66TS2WAENBSNJ7IXM4EDEQH5ZZM2S7RJPSXERXJUW3WRUA) |
| `getTotalSupply` | Final supply: 1,000,090,000 | [UOOEWJ...LLQQ](https://lora.algokit.io/testnet/transaction/UOOEWJQHEW5XSCFY45HEFKVU6GOCIN2ZP6M4O4BKQ7NOTV33LLQQ) |

### Final Balances (on-chain reads)

| Who | Balance | Proof |
|-----|---------|-------|
| Donald | 999,965,000 MAGA | [NES3HM...2YGQ](https://lora.algokit.io/testnet/transaction/NES3HMDQLGKOPFYHEG7BX742WGFZORWZJP3S7WPFP75JBJO52YGQ) |
| Elon | 7,000 MAGA | [3RKK6C...5OKA](https://lora.algokit.io/testnet/transaction/3RKK6CIN5QPNDV5S7D2YTPWXEE2I56H2LKA3MCYOIMDXQVSO5OKA) |
| JD | 118,000 MAGA | [VNMFUJ...AOPQ](https://lora.algokit.io/testnet/transaction/VNMFUJPYIM6PAEUZ4TXUKY3MDF2JZA5HKB3I5ETB7VUELKY6AOPQ) |

> Every. Single. Transaction. On chain. Verified. No cap.

## Available Scripts

| Command | What it does |
|---------|-------------|
| `npm run build` | Compile TEALScript + generate TypeScript client |
| `npm run test` | Run all 20 tests |
| `npm run generate-keys` | Create Donald, Elon, JD keypairs |
| `npm run fund` | Fund accounts on localnet |
| `npm run deploy` | Deploy to localnet |
| `npm run interact` | Run the full demo on localnet |
| `npm run setup` | All of the above in one shot |
| `npm run deploy:testnet` | Deploy to Algorand testnet |
| `npm run interact:testnet` | Demo on testnet |
| `npm run deploy:mainnet` | Deploy to mainnet (YOLO) |

## Network Configuration

Set `NETWORK` environment variable to switch networks. No API keys needed — AlgoNode provides free public endpoints.

```bash
NETWORK=localnet  # Default — Docker-based local network
NETWORK=testnet   # Algorand TestNet via AlgoNode (free)
NETWORK=mainnet   # Algorand MainNet via AlgoNode (free, real money)
```

## Why Algorand?

1. **3.3 second finality** — Your transaction is done before you can say "EIP-4844"
2. **Predictable fees** — Always 0.001 ALGO. No gas wars, no fee spikes, no checking the gas tracker before you click "confirm"
3. **No MEV** — Nobody's sandwiching your swaps. No dark forests here
4. **TypeScript smart contracts** — Because life's too short for Solidity
5. **True instant finality** — No "pending" state. No waiting for 12 confirmations. No reorgs. It's done. Move on
6. **L1 is the product** — You don't need to bridge to an L2, wait for a sequencer, and pray for a forced inclusion. It just works

## Satire Notice

**This project is entirely satirical.** The name "MAGA20", the "Make Algorand Great Again" slogan, and the account names (Donald, Elon, JD) are a parody. This project has no political affiliation, no endorsement from any public figure, and absolutely no connection to any political movement, campaign, or ideology. It's a developer joke about porting ERC20 to Algorand. That's it. Please laugh, or at least exhale slightly harder through your nose.

## Disclaimer

This is an experimental project for educational purposes. The token has no financial value. Not financial advice. DYOR. We are not responsible for any ALGO spent deploying this to mainnet at 3 AM.

## License

MIT — Free as in freedom, free as in beer, free as in Algorand transaction fees (almost).

---

*Built with [AlgoKit](https://developer.algorand.org/algokit/) and an unreasonable amount of enthusiasm.*

*Make Algorand Great Again.*
