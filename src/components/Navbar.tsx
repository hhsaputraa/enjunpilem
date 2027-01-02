"use client"

import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  Film,
  Tv,
  Heart,
  Clock,
  List,
  LogOut,
  User,
  Compass,
  SquareLibrary,
  RefreshCw,
  Home,
  LayoutDashboard,
} from "lucide-react"
import { Button } from "./ui/button"
import { supabase } from "@/integrations/supabase/client"
import { useCallback, useEffect, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import { prefetchSharedFilmsRoute } from "@/utils/prefetchSharedFilms"
import { SearchBar } from "@/components/SearchBar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useUserProfile } from "@/hooks/useUserProfile"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { LogoImage } from "@/components/LogoImage"
import { ThemeToggle } from "@/components/ThemeToggle"

const NAV_LINKS = [
  { name: "Home", path: "/", icon: Home },
  { name: "Movies", path: "/navmovies", icon: Film },
  { name: "TV Shows", path: "/navtvshows", icon: Tv },
  { name: "Collections", path: "/collections", icon: SquareLibrary },
  { name: "Shared Films", path: "/shared-films", icon: Compass },
] as const

const Navbar = () => {
  const { user } = useAuth()
  const { isAdmin } = useIsAdmin()
  const queryClient = useQueryClient()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const lastScrollYRef = useRef(0)
  const revealReasonRef = useRef<"scroll" | "hover">("scroll")
  const hideTimerRef = useRef<number | null>(null)
  const menuOpenRef = useRef(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const { data: profile } = useUserProfile(user?.id)
  const avatarUrl =
    profile?.avatar_url ||
    (user as { user_metadata?: { avatar_url?: string } } | null)?.user_metadata?.avatar_url

  menuOpenRef.current = menuOpen

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const isHeaderEngaged = useCallback(() => {
    if (menuOpenRef.current) return true
    const activeEl = document.activeElement
    return Boolean(headerRef.current && activeEl && headerRef.current.contains(activeEl))
  }, [])

  useEffect(() => {
    clearHideTimer()
    lastScrollYRef.current = typeof window !== "undefined" ? Math.max(0, window.scrollY) : 0
    revealReasonRef.current = "scroll"
    setHidden(false)
  }, [location.pathname, clearHideTimer])

  useEffect(() => {
    let ticking = false

    const handleScroll = () => {
      if (ticking) return
      ticking = true

      window.requestAnimationFrame(() => {
        const currentY = Math.max(0, window.scrollY)
        const delta = currentY - lastScrollYRef.current
        const nextScrolled = currentY > 20

        setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled))

        if (currentY <= 32 || isHeaderEngaged()) {
          clearHideTimer()
          revealReasonRef.current = "scroll"
          setHidden((prev) => (prev ? false : prev))
        } else if (delta > 6 && currentY > 64) {
          clearHideTimer()
          revealReasonRef.current = "scroll"
          setHidden((prev) => (prev ? prev : true))
        } else if (delta < -4) {
          clearHideTimer()
          revealReasonRef.current = "scroll"
          setHidden((prev) => (prev ? false : prev))
        }

        if (Math.abs(delta) >= 4 || currentY <= 32) {
          lastScrollYRef.current = currentY
        }

        ticking = false
      })
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", handleScroll)
      clearHideTimer()
    }
  }, [clearHideTimer, isHeaderEngaged])

  const handleSensorEnter = () => {
    clearHideTimer()
    revealReasonRef.current = "hover"
    setHidden(false)
  }

  const handleHeaderMouseLeave = () => {
    if (revealReasonRef.current !== "hover") return
    if (window.scrollY <= 64 || isHeaderEngaged()) return

    clearHideTimer()
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null
      if (!isHeaderEngaged() && window.scrollY > 64) {
        setHidden(true)
      }
    }, 280)
  }

  const handleHeaderFocusCapture = () => {
    clearHideTimer()
    setHidden(false)
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      navigate("/")
      toast({
        title: "Logged out",
        description: "See you next time!",
      })
    } catch (err) {
      const error = err as Error
      toast({
        title: "Error logging out",
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const getUserInitials = () => {
    if (!user || !user.email) return "U"
    return user.email.charAt(0).toUpperCase()
  }

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/"
    return location.pathname.startsWith(path)
  }

  return (
    <>
      {hidden && (
        <div
          data-testid="navbar-top-sensor"
          aria-hidden="true"
          onMouseEnter={handleSensorEnter}
          className="fixed inset-x-0 top-0 z-40 h-5"
        />
      )}

      <header
        ref={headerRef}
        onMouseEnter={clearHideTimer}
        onMouseLeave={handleHeaderMouseLeave}
        onFocusCapture={handleHeaderFocusCapture}
        className={cn(
          "sticky top-0 z-50 w-full border-b backdrop-blur-md transition-[transform,opacity,background-color,border-color] duration-300 ease-out motion-reduce:transition-none",
          scrolled
            ? "bg-background/95 border-border/70 shadow-sm"
            : "bg-background/85 border-border/40",
          hidden ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
        )}
      >
        <div className="container relative mx-auto flex h-16 items-center justify-between gap-4 px-4 lg:px-6">
          {/* Logo Only */}
          <Link
            to="/"
            aria-label="EnjunPilem"
            title="EnjunPilem"
            className="group inline-flex shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogoImage
              size={32}
              className="h-8 w-8 rounded-lg object-cover transition-transform duration-200 group-hover:scale-105"
            />
          </Link>

          {/* Dead-Center Minimal Icon-Only Hover-Reveal Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1.5 md:absolute md:left-1/2 md:flex md:-translate-x-1/2"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.path)
              const prefetchProps =
                link.path === "/shared-films"
                  ? {
                      onMouseEnter: () => prefetchSharedFilmsRoute(queryClient, "desktop"),
                      onFocus: () => prefetchSharedFilmsRoute(queryClient, "desktop"),
                    }
                  : undefined

              return (
                <Link
                  key={link.path}
                  to={link.path}
                  aria-current={active ? "page" : undefined}
                  {...prefetchProps}
                  className={cn(
                    "group inline-flex h-9 items-center rounded-full px-2.5 text-[13px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <link.icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105",
                      active && "text-primary"
                    )}
                    aria-hidden="true"
                  />
                  <span className="grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity,margin] duration-200 ease-out motion-reduce:transition-none group-hover:ml-2 group-hover:grid-cols-[1fr] group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:grid-cols-[1fr] group-focus-visible:opacity-100">
                    <span className="overflow-hidden whitespace-nowrap leading-none">
                      {link.name}
                    </span>
                  </span>
                </Link>
              )
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-1.5">
            <SearchBar collapsible />

            <ThemeToggle />

            {user ? (
              <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 overflow-hidden rounded-full p-0 font-normal ring-2 ring-transparent transition-all hover:ring-primary/20"
                  >
                    <Avatar className="h-full w-full">
                      <AvatarImage src={avatarUrl} />
                      <AvatarFallback className="bg-primary/10 font-bold text-primary">
                        {getUserInitials()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 overflow-hidden rounded-2xl border-border/60 bg-popover shadow-xl"
                >
                  <DropdownMenuLabel className="bg-muted/30 p-4 font-normal">
                    <div className="flex flex-col space-y-1.5">
                      <p className="text-sm font-semibold leading-none text-foreground">
                        {user.email?.split("@")[0]}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <div className="p-1">
                    <DropdownMenuItem asChild className="rounded-xl">
                      <Link to="/profile" className="cursor-pointer">
                        <User className="mr-2 h-4 w-4" />
                        <span>Profile</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="rounded-xl">
                      <Link to="/favorites" className="cursor-pointer">
                        <Heart className="mr-2 h-4 w-4" />
                        <span>Favorites</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="rounded-xl">
                      <Link to="/watchlist" className="cursor-pointer">
                        <Clock className="mr-2 h-4 w-4" />
                        <span>Watchlist</span>
                      </Link>
                    </DropdownMenuItem>
                    {isAdmin && (
                      <>
                        <DropdownMenuItem
                          asChild
                          className="rounded-xl font-semibold text-primary focus:bg-primary/10 focus:text-primary"
                        >
                          <Link to="/admin" className="cursor-pointer">
                            <LayoutDashboard className="mr-2 h-4 w-4" />
                            <span>Admin Studio</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          asChild
                          className="rounded-xl text-[#0AC4E0] focus:bg-[#0AC4E0]/10 focus:text-[#0AC4E0]"
                        >
                          <Link to="/import-collection" className="cursor-pointer">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            <span>Import Items</span>
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuItem asChild className="rounded-xl">
                      <Link to="/collections" className="cursor-pointer">
                        <List className="mr-2 h-4 w-4" />
                        <span>Collections</span>
                      </Link>
                    </DropdownMenuItem>
                  </div>
                  <DropdownMenuSeparator />
                  <div className="p-1">
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="cursor-pointer rounded-xl bg-destructive/5 text-destructive focus:bg-destructive/10 focus:text-destructive"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                onClick={() => navigate("/auth")}
                size="sm"
                className="h-9 rounded-full px-5 text-xs font-semibold shadow-sm transition-shadow hover:shadow-md"
              >
                Sign In
              </Button>
            )}
          </div>
        </div>
      </header>
    </>
  )
}

export default Navbar
