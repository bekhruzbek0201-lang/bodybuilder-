export function Avatar({ name }: { name: string }) {
  const letter = (name.trim().charAt(0) || "15").toUpperCase();
  return (
    <span className="grid size-11 place-items-center rounded-full border border-gold font-serif text-lg text-gold">
      {letter}
    </span>
  );
}
