import { forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonStyles = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-foreground text-white hover:bg-foreground/80",
        accent: "bg-primary text-primary-foreground hover:bg-primary/75",
        secondary: "border bg-surface text-foreground hover:bg-secondary",
        ghost: "text-foreground hover:bg-foreground/5",
      },
      size: { sm: "h-9 px-4 text-xs", md: "h-11 px-5 text-[13px]", icon: "size-10" },
    },
    defaultVariants: { variant: "primary", size: "sm" },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, type = "button", ...props }, ref) => (
  <button ref={ref} type={type} className={cn(buttonStyles({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";
