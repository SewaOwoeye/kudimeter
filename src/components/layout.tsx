import { Link, useLocation } from "react-router-dom"
import { Moon, Sun, Wallet, LayoutDashboard, History } from "lucide-react"
import { useTheme } from "./theme-provider"
import { Button } from "./ui/button"
import { Toaster } from "./ui/sonner"

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, setTheme } = useTheme()
  const location = useLocation()

  const navItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Budgets", path: "/budgets", icon: Wallet },
    { name: "Expense History", path: "/history", icon: History },
  ]

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-surface min-h-screen sticky top-0">
        <div className="p-6 pb-2">
          <Link to="/" className="flex items-center gap-2 font-serif text-3xl">
            <Wallet className="h-7 w-7 text-accent-fg" />
            Kudimeter
          </Link>
        </div>
        <nav className="flex-1 flex flex-col gap-2 px-4 py-8">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`px-4 py-3 text-sm font-medium transition-colors w-max border-b-2 ${
                  isActive
                    ? "border-accent text-accent-fg bg-accent-soft/50"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </div>
              </Link>
            )
          })}
        </nav>
        <div className="p-4 border-t border-border">
          <Button
            variant="ghost"
            className="w-full flex justify-start gap-3 px-4 text-muted-foreground hover:text-foreground"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            <span>Toggle Theme</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden border-b border-border bg-surface sticky top-0 z-10 flex items-center justify-between px-4 h-16">
        <Link to="/" className="flex items-center gap-2 font-serif text-2xl">
          <Wallet className="h-6 w-6 text-accent-fg" />
          Kudimeter
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="flex-1 w-full p-4 md:p-8 lg:p-12 max-w-6xl">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden border-t border-border bg-surface sticky bottom-0 z-10 flex">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex-1 py-3 flex flex-col items-center justify-center text-[10px] font-medium border-t-2 -mt-[2px] ${
                isActive
                  ? "border-accent text-accent-fg"
                  : "border-transparent text-muted-foreground"
              }`}
            >
              <item.icon className="h-5 w-5 mb-1" />
              {item.name}
            </Link>
          )
        })}
      </div>
      <Toaster 
        position="top-right" 
        toastOptions={{ 
          className: "bg-surface border-border text-foreground font-sans",
          classNames: {
            title: "font-serif text-lg",
            description: "text-muted-foreground"
          }
        }} 
      />
    </div>
  )
}
