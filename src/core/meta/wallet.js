export function createWallet() {
  return { earned: 0, spent: 0 };
}

export function availableCoins(wallet) {
  return wallet.earned - wallet.spent;
}

export function earnCoins(wallet, amount) {
  return { ...wallet, earned: wallet.earned + amount };
}

export function canSpend(wallet, amount) {
  return availableCoins(wallet) >= amount;
}

export function spendCoins(wallet, amount) {
  if (!canSpend(wallet, amount)) throw new Error('Not enough coins');
  return { ...wallet, spent: wallet.spent + amount };
}
