import Link from "next/link";
import { WalletButton } from "@/components/shared/WalletButton";

export function Header() {
  return (
    <header className="flex h-14 items-center justify-between border-b border-gray-100 bg-white px-6">
      <div className="flex items-center gap-6">
        <Link href="/dashboard" className="text-sm font-semibold text-gray-900">
          Snowball AI
        </Link>
        <nav className="flex gap-4 text-sm text-gray-600">
          <Link href="/dashboard" className="hover:text-gray-900">
            Dashboard
          </Link>
          <Link href="/pitch" className="hover:text-gray-900">
            Pitch
          </Link>
        </nav>
      </div>
      <WalletButton />
    </header>
  );
}
