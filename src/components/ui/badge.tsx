import * as React from "react"
import { cn } from "@/lib/utils"

import * as BadgePrimitive from "@radix-ui/react-badge"

const Badge = React.forwardRef<
  React.ElementRef<typeof BadgePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof BadgePrimitive.Root> & {
    variant?: "default" | "secondary" | "destructive" | "outline"
  }
>(({ className, variant, ...props }, ref) => {
  const variants = {
    variant: {
      default: "bg-primary text-primary-foreground",
      secondary:
        "bg-secondary text-secondary-foreground",
      destructive:
        "bg-destructive text-destructive-foreground",
      outline: "border border-input",
    },
  }

  return (
    <BadgePrimitive.Root
      ref={ref}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
        variants.variant[variant],
        className
      )}
      {...props}
    />
  )
})
Badge.displayName = BadgePrimitive.Root.displayName

export { Badge }
