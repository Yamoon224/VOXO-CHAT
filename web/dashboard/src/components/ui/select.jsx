"use client"

// Liste déroulante AVEC recherche. Même API que le Select de shadcn/Radix
// (Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, SelectLabel,
// SelectSeparator) : les écrans existants en profitent sans changement.
// `SearchSelect` est le raccourci pour une simple liste d'options.
import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"
import { Check, ChevronDown, Search } from "lucide-react"
import { useTranslations } from "next-intl"

import { cn } from "src/lib/utils"

const SelectContext = React.createContext(null)
const useSelect = () => React.useContext(SelectContext)

function textOf(node) {
  if (node === null || node === undefined || typeof node === "boolean") return ""
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  return textOf(node.props?.children)
}

// Parcourt l'arbre JSX du Select pour retrouver les libellés des options (le contenu n'est monté qu'à l'ouverture).
function collectOptions(node, found = new Map()) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement(child)) return
    if (child.type === SelectItem) found.set(String(child.props.value), { label: textOf(child.props.children), disabled: Boolean(child.props.disabled) })
    else if (child.props?.children) collectOptions(child.props.children, found)
  })
  return found
}

function Select({ value, defaultValue, onValueChange, disabled, name, required, children, open: openProp, onOpenChange }) {
  const [inner, setInner] = React.useState(defaultValue ?? "")
  const [openInner, setOpenInner] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const controlled = value !== undefined
  const current = controlled ? value : inner
  const open = openProp ?? openInner
  const options = React.useMemo(() => collectOptions(children), [children])

  const setOpen = (next) => {
    if (!next) setSearch("")
    setOpenInner(next)
    onOpenChange?.(next)
  }
  const select = (next) => {
    if (!controlled) setInner(next)
    onValueChange?.(next)
    setOpen(false)
  }

  return (
    <SelectContext.Provider value={{ value: current === null || current === undefined ? "" : String(current), options, select, search, setSearch, disabled }}>
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        {children}
      </PopoverPrimitive.Root>
      {name && <input type="hidden" name={name} value={current ?? ""} required={required} disabled={disabled} />}
    </SelectContext.Provider>
  )
}

const SelectGroup = ({ className, ...props }) => <div role="group" className={className} {...props} />

function SelectValue({ placeholder, className }) {
  const { value, options } = useSelect()
  const option = options.get(value)
  const label = option?.label
  // Une option dont la valeur est vide (« Par défaut ») est une vraie sélection, pas un champ non rempli.
  const hasValue = option !== undefined || (value !== "" && value !== undefined)
  return <span className={cn("block truncate", !hasValue && "text-muted-foreground", className)}>{hasValue ? (label ?? value) : placeholder}</span>
}

const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => {
  const { disabled, value, options } = useSelect()
  return (
    <PopoverPrimitive.Trigger asChild>
      <button
        ref={ref}
        type="button"
        aria-haspopup="listbox"
        disabled={disabled}
        data-placeholder={value === "" && !options.has("") ? "" : undefined}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 whitespace-nowrap rounded-md border border-input bg-background px-3 py-2 text-left text-sm shadow-sm ring-offset-background transition-colors hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
          className
        )}
        {...props}>
        {children}
        <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
      </button>
    </PopoverPrimitive.Trigger>
  )
})
SelectTrigger.displayName = "SelectTrigger"

const SelectContent = React.forwardRef(({ className, children, align = "start", sideOffset = 4 }, ref) => {
  const t = useTranslations("Select")
  const { search, setSearch } = useSelect()
  const { options } = useSelect()
  const listRef = React.useRef(null)
  const visible = () => [...(listRef.current?.querySelectorAll("[data-select-item]:not([disabled])") || [])]
  // Aucun résultat : calculé à partir des options connues, pas du DOM (qui n'est pas encore monté au premier rendu).
  const query = search.trim().toLowerCase()
  const empty = options.size > 0 && ![...options].some(([value, option]) => !query || option.label.toLowerCase().includes(query) || value.toLowerCase().includes(query))

  const onInputKeyDown = (event) => {
    if (event.key === "ArrowDown") { event.preventDefault(); visible()[0]?.focus() }
    if (event.key === "Enter") { event.preventDefault(); visible()[0]?.click() }
  }
  const onListKeyDown = (event) => {
    const items = visible()
    const index = items.indexOf(document.activeElement)
    if (event.key === "ArrowDown") { event.preventDefault(); items[Math.min(index + 1, items.length - 1)]?.focus() }
    if (event.key === "ArrowUp") {
      event.preventDefault()
      if (index <= 0) event.currentTarget.parentElement.querySelector("input")?.focus()
      else items[index - 1]?.focus()
    }
  }

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-[60] w-[var(--radix-popover-trigger-width)] min-w-[10rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          className
        )}>
        <div className="flex items-center gap-2 border-b px-2.5">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder={t("search")}
            aria-label={t("search")}
            className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div ref={listRef} onKeyDown={onListKeyDown} role="listbox" className="max-h-60 overflow-y-auto p-1">
          {children}
          {empty && <p className="px-2 py-3 text-center text-xs text-muted-foreground">{t("empty")}</p>}
        </div>
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  )
})
SelectContent.displayName = "SelectContent"

const SelectLabel = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("px-2 py-1.5 text-xs font-semibold text-muted-foreground", className)} {...props} />
))
SelectLabel.displayName = "SelectLabel"

const SelectItem = React.forwardRef(({ className, children, value, disabled, ...props }, ref) => {
  const ctx = useSelect()
  const text = textOf(children)
  const query = ctx.search.trim().toLowerCase()
  if (query && !text.toLowerCase().includes(query) && !String(value).toLowerCase().includes(query)) return null
  const selected = ctx.value === String(value)
  return (
    <button
      ref={ref}
      type="button"
      role="option"
      aria-selected={selected}
      data-select-item=""
      disabled={disabled}
      onClick={() => ctx.select(String(value))}
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-left text-sm outline-none hover:bg-accent focus:bg-accent focus:text-accent-foreground disabled:pointer-events-none disabled:opacity-50",
        selected && "bg-primary/10 font-medium text-primary",
        className
      )}
      {...props}>
      <span className="truncate">{children}</span>
      {selected && <Check className="absolute right-2 h-4 w-4" />}
    </button>
  )
})
SelectItem.displayName = "SelectItem"

const SelectSeparator = ({ className, ...props }) => <div className={cn("-mx-1 my-1 h-px bg-muted", className)} {...props} />
const SelectScrollUpButton = () => null
const SelectScrollDownButton = () => null

// Raccourci : <SearchSelect value onChange options={[{ value, label }]} placeholder />
function SearchSelect({ value, onChange, options = [], placeholder, className, disabled, name, id, ariaLabel }) {
  return (
    <Select value={value ?? ""} onValueChange={onChange} disabled={disabled} name={name}>
      <SelectTrigger id={id} className={className} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>{option.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export {
  Select,
  SearchSelect,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}
