import Image from "next/image";
import Link from "next/link";
import sambLogo from "../../public/images/logo/samb-logo.jpeg";

type BrandLockupProps = {
  href?: string;
  label?: string;
  size?: "xs" | "sm" | "md";
  tone?: "light" | "dark";
  showName?: boolean;
  contextLabel?: string;
  priority?: boolean;
  className?: string;
};

const SIZE_CLASSES = {
  xs: {
    logo: "h-8 w-8 rounded-lg",
    image: 32,
    name: "text-xs",
    inscription: "text-[9px]",
    gap: "gap-2",
  },
  sm: {
    logo: "h-9 w-9 rounded-xl",
    image: 36,
    name: "text-sm",
    inscription: "text-[10px]",
    gap: "gap-2.5",
  },
  md: {
    logo: "h-11 w-11 rounded-xl",
    image: 44,
    name: "text-base",
    inscription: "text-[11px] sm:text-xs",
    gap: "gap-3",
  },
} as const;

export default function BrandLockup({
  href,
  label,
  size = "md",
  tone = "light",
  showName = true,
  contextLabel,
  priority = false,
  className = "",
}: BrandLockupProps) {
  const sizing = SIZE_CLASSES[size];
  const textColor = tone === "dark" ? "text-white" : "text-slate-900";
  const inscriptionColor =
    tone === "dark" ? "text-slate-300" : "text-slate-500";

  const contents = (
    <>
      <span
        className={`relative flex shrink-0 items-center justify-center overflow-hidden border border-slate-200 bg-white ${sizing.logo}`}
      >
        <Image
          src={sambLogo}
          alt=""
          width={sizing.image}
          height={sizing.image}
          sizes={`${sizing.image}px`}
          priority={priority}
          className="h-full w-full object-contain"
        />
      </span>
      {showName && (
        <span className="min-w-0 leading-tight">
          <span
            className={`block truncate font-extrabold tracking-tight ${sizing.name} ${textColor}`}
          >
            SAMB&apos;s
          </span>
          <span
            className={`block truncate font-medium ${sizing.inscription} ${inscriptionColor}`}
          >
            Laundry &amp; Klinin Services
          </span>
          {contextLabel && (
            <span className={`block truncate text-[9px] ${inscriptionColor}`}>
              {contextLabel}
            </span>
          )}
        </span>
      )}
    </>
  );

  const sharedClassName = `inline-flex min-w-0 items-center ${sizing.gap} ${className}`;

  if (href) {
    return (
      <Link
        href={href}
        aria-label={label}
        className={`${sharedClassName} transition-opacity hover:opacity-90`}
      >
        {contents}
      </Link>
    );
  }

  return <span className={sharedClassName}>{contents}</span>;
}
