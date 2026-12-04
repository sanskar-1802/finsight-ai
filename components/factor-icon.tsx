import {
  CalendarCheckIcon,
  ClockCountdownIcon,
  CoinsIcon,
  DropIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  ScalesIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { FactorKey } from "@/lib/services/riskEngine";

const ICONS = {
  profitability: CoinsIcon,
  liquidity: DropIcon,
  leverage: ScalesIcon,
  debtService: HandCoinsIcon,
  cashReserve: PiggyBankIcon,
  receivables: ClockCountdownIcon,
  concentration: UsersThreeIcon,
  maturity: CalendarCheckIcon,
} satisfies Record<FactorKey, unknown>;

export function FactorIcon({ factor, size = 22 }: { factor: FactorKey; size?: number }) {
  const Icon = ICONS[factor];
  return <Icon size={size} aria-hidden="true" />;
}
