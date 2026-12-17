import { useRouter } from "@tanstack/react-router";
import { ChevronLeft, Search } from "lucide-react";
import type { ReactNode } from "react";
import { useUi } from "@/stores/useUi";

export function Header({
  title,
  back,
  action,
}: {
  title: string;
  back?: boolean;
  action?: ReactNode;
}) {
  const router = useRouter();
  const setSearchOpen = useUi((state) => state.setSearchOpen);
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-1 bg-bg/85 px-2 backdrop-blur-md">
      {back ? (
        <button
          type="button"
          aria-label="Orqaga"
          onClick={() => {
            if (window.history.length > 1) router.history.back();
            else void router.navigate({ to: "/" });
          }}
          className="grid size-11 place-items-center text-gold"
        >
          <ChevronLeft className="size-6" />
        </button>
      ) : (
        <span className="w-2" />
      )}
      <h1 className="min-w-0 flex-1 truncate font-serif text-3xl leading-none text-gold">{title}</h1>
      <button
        type="button"
        aria-label="Qidirish"
        onClick={() => setSearchOpen(true)}
        className="grid size-11 place-items-center text-dim"
      >
        <Search className="size-5" />
      </button>
      {action}
    </header>
  );
}
