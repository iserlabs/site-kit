import Link from "next/link";
import { bookAction, type Home } from "@/lib/homes";

export function BookButton({ home }: { home: Home }) {
  const action = bookAction(home);
  return (
    <Link className="button" href={action.href}>
      {action.label}
    </Link>
  );
}
