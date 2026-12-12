import Link from "next/link";

/** Round profile picture (Google photo, else the first initial) that opens the profile page. */
export function ProfileButton({ name, image }: { name?: string | null; image?: string | null }) {
  const initial = name?.trim().charAt(0).toUpperCase();
  return (
    <Link
      href="/settings"
      aria-label="Your profile"
      className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-xl font-semibold text-primary-foreground outline-none ring-offset-2 ring-offset-background focus-visible:ring-3 focus-visible:ring-foreground/30"
    >
      {image ? (
        // Google profile photo; tiny and already sized, no optimizer needed.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
      ) : (
        (initial ?? "")
      )}
    </Link>
  );
}
