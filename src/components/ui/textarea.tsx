import * as React from "react"
import { cn } from "@/lib/utils"

import * as TextareaPrimitive from "@radix-ui/react-textarea"

const Textarea = React.forwardRef<
  React.ElementRef<typeof TextareaPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TextareaPrimitive.Root>
>(({ className, ...props }, ref) => (
  <TextareaPrimitive.Root
    ref={ref}
    className={cn(
      "flex w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
))
Textarea.displayName = TextareaPrimitive.Root.displayName

export { Textarea }
