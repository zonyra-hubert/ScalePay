"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDatabase } from "@/hooks/use-database";
import { ModeToggle } from "@/components/mode-toggle";
import { NotificationsDropdown } from "@/components/dashboard/notifications-dropdown";
import {
  LayoutDashboard,
  Receipt,
  Wallet,
  LogOut,
  Settings,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { profile, logOut, isDemo } = useDatabase();

  if (!profile) return null;

  const navItems = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/transactions", label: "Transactions", icon: Receipt },
    { href: "/dashboard/budgets", label: "Budgets", icon: Wallet },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ];

  // Overview matches exactly; other sections also own their nested routes.
  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
        <div className="container mx-auto px-4 h-14 sm:h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-8">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 font-semibold text-base sm:text-lg tracking-tight text-foreground"
            >
              <Logo size={24} />
              <span>ScalePay</span>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                      active
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right side controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {isDemo && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-warning/10 text-warning border border-warning/25">
                Demo
              </span>
            )}

            <ModeToggle />
            <NotificationsDropdown />

            {/* User Details & Logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-border">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name || "User"}
                  className="w-7 h-7 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-secondary text-foreground font-medium text-xs flex items-center justify-center border border-border">
                  {profile.full_name?.charAt(0).toUpperCase() || "U"}
                </div>
              )}
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-xs font-medium text-foreground leading-tight">
                  {profile.full_name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {profile.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => logOut()}
                className="size-9 grid place-items-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                title="Sign Out"
                aria-label="Sign Out"
                id="logout-btn"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Primary"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] border-t border-border bg-background/85 backdrop-blur-md"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 py-1.5 text-xs font-medium transition-colors",
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "h-7 w-12 grid place-items-center rounded-full transition-colors",
                  active && "bg-secondary",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
