import type { Wallet } from "@/lib/life/types";

export function money(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so'm`;
}

export function WalletCard({ wallet }: { wallet: Wallet }) {
  return (
    <article className="rounded-card border border-line bg-surface p-4" style={{ borderLeftColor: wallet.color, borderLeftWidth: 3 }}>
      <p className="text-sm text-dim">{wallet.name}</p>
      <p className={`font-serif text-3xl ${wallet.balance < 0 ? "text-danger" : "text-gold"}`}>
        {money(wallet.balance)}
      </p>
    </article>
  );
}
