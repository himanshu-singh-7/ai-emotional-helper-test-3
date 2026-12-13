"use client"

import * as React from "react"
import * as SlotPrimitive from "@radix-ui/react-slot"

import { cn } from "@/lib/utils"

type SlotProps = React.ComponentPropsWithoutRef<typeof SlotPrimitive.Root>

const Slot = React.forwardRef<HTMLDivElement, SlotProps>((props, ref) => {
  return <SlotPrimitive.Root ref={ref} {...props} />
})
Slot.displayName = SlotPrimitive.Root.displayName

export { Slot }
