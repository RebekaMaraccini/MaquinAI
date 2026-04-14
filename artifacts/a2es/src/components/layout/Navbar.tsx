import { Link, useLocation } from "wouter";
import { Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const [location] = useLocation();

  const links = [
    { href: "/scan", label: "Escanear Máquina" },
    { href: "/equipment", label: "Ver Acervo" },
    { href: "/dashboard", label: "Dashboard ESG" },
    { href: "/chat", label: "Chat Especialista" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-border z-50 flex items-center px-6">
      <div className="flex-1 flex items-center">
        <Link href="/">
          <div className="flex items-center gap-2 font-bold text-xl text-primary cursor-pointer">
            <Leaf className="w-6 h-6" />
            <span>A²ES</span>
          </div>
        </Link>
      </div>
      <div className="flex items-center gap-6 text-sm font-medium">
        {links.map((link) => (
          <Link key={link.href} href={link.href}>
            <div className={`cursor-pointer transition-colors hover:text-primary ${location.startsWith(link.href) ? "text-primary" : "text-foreground"}`}>
              {link.label}
            </div>
          </Link>
        ))}
      </div>
    </nav>
  );
}
