import {
  ArrowRight02Icon,
  ArrowUp02Icon,
  ArrowUpRight01Icon,
  Cancel01Icon,
  Loading03Icon,
  Mic01Icon,
  MinusSignIcon,
  PlusSignIcon,
  SentIcon,
  Plant01Icon,
  Search01Icon,
  ArrowDown01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

const icons = {
  arrowRight: ArrowRight02Icon,
  arrowUp: ArrowUp02Icon,
  externalLink: ArrowUpRight01Icon,
  close: Cancel01Icon,
  loading: Loading03Icon,
  microphone: Mic01Icon,
  minus: MinusSignIcon,
  plus: PlusSignIcon,
  send: SentIcon,
  plant: Plant01Icon,
  search: Search01Icon,
  down: ArrowDown01Icon,
} as const;

type IconProps = {
  name: keyof typeof icons;
  size?: number;
  className?: string;
};

/** Decorative action icon. Keep the accessible label on its enclosing control. */
export function Icon({ name, size = 18, className = "" }: IconProps) {
  return (
    <HugeiconsIcon
      icon={icons[name]}
      size={size}
      strokeWidth={1.8}
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    />
  );
}
