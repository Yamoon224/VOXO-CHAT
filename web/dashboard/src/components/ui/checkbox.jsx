import * as React from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

// Case à cocher native (accessible au clavier, compatible formulaires) habillée aux couleurs du thème.
const Checkbox = React.forwardRef(({ className, ...props }, ref) => (
  <span className={cn("relative inline-flex h-4 w-4 shrink-0", className)}>
    <input
      ref={ref}
      type="checkbox"
      className="peer h-4 w-4 cursor-pointer appearance-none rounded-sm border border-input bg-background shadow-sm transition-colors checked:border-primary checked:bg-primary hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
      {...props} />
    <Check className="pointer-events-none absolute inset-0 m-auto h-3 w-3 text-primary-foreground opacity-0 peer-checked:opacity-100" strokeWidth={3} aria-hidden />
  </span>
))
Checkbox.displayName = "Checkbox"

export { Checkbox }
