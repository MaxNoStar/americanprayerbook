import { cva, type VariantProps } from "class-variance-authority";
import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-medium transition-[color,background-color,border-color,opacity,transform] duration-150 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rubric min-h-11",
  {
    variants: {
      variant: {
        primary: "bg-ink text-paper hover:bg-ink-soft",
        ghost:
          "bg-transparent text-ink hover:bg-paper-deep md:hover:bg-paper-deep/60 md:active:scale-[0.98]",
        outline:
          "bg-transparent text-ink shadow-[var(--shadow-border)] hover:bg-paper-deep md:border md:border-rule/50 md:bg-paper/70 md:backdrop-blur-xs md:hover:border-rule/75 md:hover:bg-paper-deep/60",
        rubric: "bg-rubric text-accent-fg hover:opacity-90",
      },
      size: {
        sm: "px-3 text-sm rounded-[var(--radius-sm)]",
        md: "px-4 text-sm rounded-[var(--radius-md)]",
        icon: "size-11 rounded-[var(--radius-md)] md:rounded-full",
      },
    },
    defaultVariants: { variant: "ghost", size: "md" },
  },
);

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>
>(function Button({ className, variant, size, ...props }, ref) {
  return (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
});
