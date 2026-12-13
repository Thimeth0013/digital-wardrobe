import Link from "next/link";

/** Small round profile picture (Google photo, else the first initial) with a light border; opens Profile. */
export function ProfileButton({ name, image }: { name?: string | null; image?: string | null }) {
  const initial = name?.trim().charAt(0).toUpperCase();
  return (
    // 48px tap area around a 40px picture.
    <Link
      href="/settings"
      aria-label="Your profile"
      className="flex size-12 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-foreground/30"
    >
      <span className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-primary text-base font-semibold text-primary-foreground ring-1 ring-foreground/15 ring-offset-2 ring-offset-background">
        {image ? (
          // Google profile photo; tiny and already sized, no optimizer needed.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
        ) : (
          (initial ?? "")
        )}
      </span>
    </Link>
  );
}
