"use client";

import * as React from "react";
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { cn } from "@/lib/utils";

function TooltipProvider({
  delay = 180,
  children,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider delay={delay} {...props}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

function ActionTooltip({
  label,
  side = "top",
  sideOffset = 6,
  className,
  children,
}: {
  label: string;
  side?: "top" | "bottom" | "left" | "right";
  sideOffset?: number;
  className?: string;
  children: React.ReactElement<Record<string, unknown>>;
}) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger render={children} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side={side} sideOffset={sideOffset} className="z-50">
          <TooltipPrimitive.Popup
            className={cn(
              "pointer-events-none rounded-md bg-ink px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white shadow-md transition duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0",
              className,
            )}
          >
            {label}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export { ActionTooltip, TooltipProvider };
