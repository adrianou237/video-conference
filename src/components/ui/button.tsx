import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aurora-violet/60 focus-visible:ring-offset-2 focus-visible:ring-offset-void disabled:pointer-events-none disabled:opacity-40 active:scale-[0.97]",
  {
    variants: {
      variant: {
        default: "bg-white/[0.06] text-white hover:bg-white/[0.1] border border-white/10",
        primary:
          "bg-gradient-to-br from-aurora-violet to-[#5B3FE0] text-white shadow-glow hover:brightness-110",
        danger: "bg-danger/90 text-white hover:bg-danger shadow-[0_0_30px_-8px_rgba(251,113,133,0.6)]",
        ghost: "bg-transparent text-mist hover:bg-white/[0.06] hover:text-white",
        outline: "border border-white/15 bg-transparent text-white hover:bg-white/[0.06]",
        control:
          "bg-white/[0.06] text-white border border-white/10 hover:bg-white/[0.12] backdrop-blur-xl",
        "control-active":
          "bg-danger text-white border border-danger/50 shadow-[0_0_24px_-6px_rgba(251,113,133,0.7)]",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11 rounded-full",
        "icon-lg": "h-14 w-14 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
