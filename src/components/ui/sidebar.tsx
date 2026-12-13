"use client"

import * as React from "react"
import { Slot } from "@/components/ui/slot"

const SidebarContext = React.createContext<{
  open?: boolean
  mode?: "sidebar" | "popup"
} | undefined>({})

const SidebarProvider = React.createContext<{
  onOpenChange?: (open: boolean) => void
} | undefined>({})

const Sidebar = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    defaultOpen?: boolean
    open?: boolean
    onOpenChange?: (open: boolean) => void
    mode?: "sidebar" | "popup"
  }
>((props, ref) => {
  const { open = true, defaultOpen, mode = "sidebar", onOpenChange, className, ...sidebarProps } = props
  const [isOpen, setIsOpen] = React.useState(defaultOpen ?? open)
  const isControlled = open !== undefined

  return (
    <SidebarProvider value={{ onOpenChange }}>
      <SidebarContext.Provider value={{ open: isControlled ? open : isOpen, mode }}>
        <div
          ref={ref}
          data-mode={mode}
          data-open={isOpen ? "true" : "false"}
          className={cn("relative z-20", className)}
          {...sidebarProps}
        />
      </SidebarContext.Provider>
    </SidebarProvider>
  )
})
Sidebar.displayName = "Sidebar"

const SidebarTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>((props, ref) => {
  const { onOpenChange } = React.useContext(SidebarProvider)
  const { mode } = React.useContext(SidebarContext)

  return (
    <button
      ref={ref}
      onClick={() => onOpenChange?.(mode === "sidebar" ? undefined : true)}
      className={cn("inline-flex items-center justify-center", mode === "sidebar" ? "hidden" : "")}
      {...props}
    />
  )
})
SidebarTrigger.displayName = "SidebarTrigger"

const SidebarContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    className?: string
  }
>((props, ref) => {
  const { className, ...sidebarContentProps } = props
  const ctx = React.useContext(SidebarContext)
  const { onOpenChange } = React.useContext(SidebarProvider)

  return (
    <aside
      ref={ref}
      data-mode={ctx?.mode}
      data-open={ctx?.open ? "true" : "false"}
      className={cn(
        "fixed left-0 top-0 h-full border-r z-20 flex flex-col",
        ctx?.mode === "popup"
          ? "w-[--radix-sidebar-trigger-width] translate-x-[calc(-100%-4px)] rounded-xl border shadow-xl data-[open=true:translate-x-0] data-[close=pointer-events-none] data-[close=translate-x-[calc(-100%-4px)]]"
          : "w-[14rem]",
        className
      )}
      {...sidebarContentProps}
    />
  )
})
SidebarContent.displayName = "SidebarContent"

const SidebarHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>((props, ref) => {
  const { className, ...headerProps } = props
  return (
    <div
      ref={ref}
      className={cn("flex flex-col", className)}
      {...headerProps}
    />
  )
})
SidebarHeader.displayName = "SidebarHeader"

const SidebarFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>((props, ref) => {
  const { className, ...footerProps } = props
  return (
    <div
      ref={ref}
      className={cn("mt-auto flex flex-col", className)}
      {...footerProps}
    />
  )
})
SidebarFooter.displayName = "SidebarFooter"

const SidebarGroup = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    className?: string
  }
>((props, ref) => {
  const { className, ...groupProps } = props
  return (
    <div
      ref={ref}
      className={cn("space-y-1 px-3 py-2 text-sm font-medium", className)}
      {...groupProps}
    />
  )
})
SidebarGroup.displayName = "SidebarGroup"

const SidebarMenu = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>((props, ref) => {
  const { className, ...menuProps } = props
  return (
    <div
      ref={ref}
      className={cn("space-y-1 px-2", className)}
      {...menuProps}
    />
  )
})
SidebarMenu.displayName = "SidebarMenu"

const SidebarItem = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    className?: string
  }
>((props, ref) => {
  const { className, ...itemProps } = props
  return (
    <button
      ref={ref}
      className={cn(
        "flex w-full items-center rounded-md px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 data-[active]:bg-accent data-[active]:text-accent-foreground",
        className
      )}
      {...itemProps}
    />
  )
})
SidebarItem.displayName = "SidebarItem"

const SidebarSkeleton = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>((props, ref) => {
  const { className, ...skeletonProps } = props
  return (
    <div
      ref={ref}
      className={cn("h-4 w-24 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse", className)}
      {...skeletonProps}
    />
  )
})
SidebarSkeleton.displayName = "SidebarSkeleton"

export {
  Sidebar,
  SidebarTrigger,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarGroup,
  SidebarMenu,
  SidebarItem,
  SidebarSkeleton,
}
