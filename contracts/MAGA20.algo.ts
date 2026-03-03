import { Contract } from '@algorandfoundation/tealscript';

type AllowanceKey = { owner: Address; spender: Address };

export class MAGA20 extends Contract {
  // Token metadata
  name = GlobalStateKey<string>({ key: 'name' });

  symbol = GlobalStateKey<string>({ key: 'symbol' });

  decimals = GlobalStateKey<uint64>({ key: 'decimals' });

  totalSupply = GlobalStateKey<uint64>({ key: 'totalSupply' });

  owner = GlobalStateKey<Address>({ key: 'owner' });

  // Balances stored in boxes
  balances = BoxMap<Address, uint64>({ prefix: 'b' });

  // Allowances stored in boxes: (owner, spender) -> amount
  allowances = BoxMap<AllowanceKey, uint64>({ prefix: '' });

  // Initialize the token (global state only, no boxes)
  createApplication(name: string, symbol: string, decimals: uint64, totalSupply: uint64): void {
    this.name.value = name;
    this.symbol.value = symbol;
    this.decimals.value = decimals;
    this.totalSupply.value = totalSupply;
    this.owner.value = this.txn.sender;
  }

  // Fund the app and mint initial supply to owner (must send MBR payment)
  initSupply(mbrPay: PayTxn): void {
    assert(this.txn.sender === this.owner.value, 'only owner can init');
    verifyPayTxn(mbrPay, {
      receiver: this.app.address,
    });
    this.balances(this.txn.sender).value = this.totalSupply.value;
  }

  // === View methods ===

  getName(): string {
    return this.name.value;
  }

  getSymbol(): string {
    return this.symbol.value;
  }

  getDecimals(): uint64 {
    return this.decimals.value;
  }

  getTotalSupply(): uint64 {
    return this.totalSupply.value;
  }

  balanceOf(account: Address): uint64 {
    if (this.balances(account).exists) {
      return this.balances(account).value;
    }
    return 0;
  }

  allowance(tokenOwner: Address, spender: Address): uint64 {
    const key: AllowanceKey = { owner: tokenOwner, spender: spender };
    if (this.allowances(key).exists) {
      return this.allowances(key).value;
    }
    return 0;
  }

  // === Write methods ===

  transfer(mbrPay: PayTxn, to: Address, amount: uint64): boolean {
    const from = this.txn.sender;

    // MBR payment to cover box creation for new recipient
    verifyPayTxn(mbrPay, {
      receiver: this.app.address,
    });

    assert(this.balances(from).exists, 'sender has no balance');
    assert(this.balances(from).value >= amount, 'insufficient balance');

    this.balances(from).value = this.balances(from).value - amount;

    if (this.balances(to).exists) {
      this.balances(to).value = this.balances(to).value + amount;
    } else {
      this.balances(to).value = amount;
    }

    // Emit Transfer event
    log(concat('Transfer:', concat(from, concat(to, itob(amount)))));

    return true;
  }

  approve(mbrPay: PayTxn, spender: Address, amount: uint64): boolean {
    const key: AllowanceKey = { owner: this.txn.sender, spender: spender };

    // MBR payment to cover allowance box creation
    verifyPayTxn(mbrPay, {
      receiver: this.app.address,
    });

    this.allowances(key).value = amount;

    // Emit Approval event
    log(concat('Approval:', concat(this.txn.sender, concat(spender, itob(amount)))));

    return true;
  }

  transferFrom(mbrPay: PayTxn, from: Address, to: Address, amount: uint64): boolean {
    const spender = this.txn.sender;
    const key: AllowanceKey = { owner: from, spender: spender };

    // MBR payment for potential new box
    verifyPayTxn(mbrPay, {
      receiver: this.app.address,
    });

    // Check allowance
    assert(this.allowances(key).exists, 'no allowance set');
    assert(this.allowances(key).value >= amount, 'insufficient allowance');

    // Check balance
    assert(this.balances(from).exists, 'from has no balance');
    assert(this.balances(from).value >= amount, 'insufficient balance');

    // Decrease allowance
    this.allowances(key).value = this.allowances(key).value - amount;

    // Transfer
    this.balances(from).value = this.balances(from).value - amount;

    if (this.balances(to).exists) {
      this.balances(to).value = this.balances(to).value + amount;
    } else {
      this.balances(to).value = amount;
    }

    // Emit Transfer event
    log(concat('Transfer:', concat(from, concat(to, itob(amount)))));

    return true;
  }

  // === Additional ERC20-like methods ===

  increaseAllowance(mbrPay: PayTxn, spender: Address, addedValue: uint64): boolean {
    const key: AllowanceKey = { owner: this.txn.sender, spender: spender };

    verifyPayTxn(mbrPay, {
      receiver: this.app.address,
    });

    let currentAllowance: uint64 = 0;
    if (this.allowances(key).exists) {
      currentAllowance = this.allowances(key).value;
    }

    this.allowances(key).value = currentAllowance + addedValue;

    return true;
  }

  decreaseAllowance(spender: Address, subtractedValue: uint64): boolean {
    const key: AllowanceKey = { owner: this.txn.sender, spender: spender };

    assert(this.allowances(key).exists, 'no allowance set');
    assert(this.allowances(key).value >= subtractedValue, 'decreased allowance below zero');

    this.allowances(key).value = this.allowances(key).value - subtractedValue;

    return true;
  }

  // Mint new tokens (only owner)
  mint(mbrPay: PayTxn, to: Address, amount: uint64): boolean {
    assert(this.txn.sender === this.owner.value, 'only owner can mint');

    verifyPayTxn(mbrPay, {
      receiver: this.app.address,
    });

    this.totalSupply.value = this.totalSupply.value + amount;

    if (this.balances(to).exists) {
      this.balances(to).value = this.balances(to).value + amount;
    } else {
      this.balances(to).value = amount;
    }

    return true;
  }

  // Burn tokens from sender
  burn(amount: uint64): boolean {
    const from = this.txn.sender;

    assert(this.balances(from).exists, 'sender has no balance');
    assert(this.balances(from).value >= amount, 'insufficient balance to burn');

    this.balances(from).value = this.balances(from).value - amount;
    this.totalSupply.value = this.totalSupply.value - amount;

    return true;
  }
}
