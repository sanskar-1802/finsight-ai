import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

// Themed for FinSight (docs/DESIGN.md): cobalt primary, 44px min height, hover
// lift with a soft brand shadow, active press, never wraps. Focus ring comes
// from the global :focus-visible rule in globals.css, so no outline-none here.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold whitespace-nowrap transition-[transform,background-color,box-shadow,color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-brand text-brand-foreground hover:-translate-y-px hover:shadow-[0_6px_16px_-8px_color-mix(in_oklch,var(--brand)_60%,transparent)]",
        secondary:
          "bg-secondary text-secondary-foreground hover:-translate-y-px hover:bg-brand-soft hover:text-brand-ink",
        outline:
          "border border-input bg-card text-foreground hover:border-brand-line hover:bg-brand-soft hover:text-brand-ink",
        ghost: "text-foreground hover:bg-brand-soft hover:text-brand-ink",
        destructive:
          "bg-destructive text-white hover:-translate-y-px hover:bg-destructive/90",
        link: "min-h-0 px-0 text-brand-ink underline-offset-4 hover:text-brand hover:underline",
      },
      size: {
        default: "min-h-11 px-4.5",
        sm: "min-h-9 px-3 text-[13px]",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
