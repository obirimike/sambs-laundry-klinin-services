import { HTMLAttributes } from "react";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  className?: string;
  variant?: "light" | "dark" | "blue" | "glass";
}

const variantStyles: Record<NonNullable<SkeletonProps["variant"]>, string> = {
  light: "animate-pulse bg-slate-200",
  dark: "animate-pulse bg-white/10",
  blue: "animate-pulse bg-blue-950/60",
  glass: "animate-pulse bg-white/15",
};

export default function Skeleton({
  className = "",
  variant = "light",
  ...props
}: SkeletonProps) {
  return (
    <div
      className={`rounded-md ${variantStyles[variant]} ${className}`}
      aria-hidden="true"
      {...props}
    />
  );
}
