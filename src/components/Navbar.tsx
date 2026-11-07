"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { ShieldCheck, FileText, Inbox, Sliders, Smartphone, Clock, UserCheck } from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const [currentRole, setCurrentRole] = useState<"EXECUTIVE" | "DESK_HEAD">("EXECUTIVE");
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const navLinks = [
    { href: "/claims", label: "Claims Hub", icon: FileText, badge: "3" },
    { href: "/queries", label: "Query Inbox", icon: Inbox, badge: "1", badgeColor: "bg-amber-500" },
    { href: "/admin/rules", label: "Rules Matrix", icon: Sliders },
    { href: "/doctor/sign/demo-token", label: "Doctor Portal", icon: Smartphone },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
        {/* Brand & Identity */}
        <div className="flex items-center space-x-3">
          <Link href="/claims" className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 leading-tight">Cashless Claims OS</div>
              <div className="text-[11px] text-slate-500 leading-none">Company A Hospital · Nashik</div>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1 pl-6">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    isActive
                      ? "bg-slate-100 text-blue-700 font-semibold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{link.label}</span>
                  {link.badge && (
                    <span
                      className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full text-white font-mono ${
                        link.badgeColor || "bg-slate-600"
                      }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Section: Time & Role Switcher */}
        <div className="flex items-center space-x-4">
          <div className="hidden sm:flex items-center space-x-1.5 text-xs text-slate-500 font-mono bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>IST: {currentTime || "07:00 PM"}</span>
          </div>

          <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
            <button
              onClick={() => setCurrentRole("EXECUTIVE")}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-medium transition-all ${
                currentRole === "EXECUTIVE"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <UserCheck className="w-3 h-3 text-blue-600" />
              <span>Desk Exec</span>
            </button>
            <button
              onClick={() => setCurrentRole("DESK_HEAD")}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-medium transition-all ${
                currentRole === "DESK_HEAD"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>Desk Head (Approver)</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
