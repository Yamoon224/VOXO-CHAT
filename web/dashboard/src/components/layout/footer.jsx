'use client'

export function Footer() {
  return (
    <footer className="mt-auto px-4 py-5 sm:px-6 lg:px-8">
      <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} VOXO</p>
    </footer>
  )
}
