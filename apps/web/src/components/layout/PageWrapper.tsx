import React from "react";
import { Navbar } from "./Navbar";
import { BottomNav } from "./BottomNav";

interface PageWrapperProps {
  children: React.ReactNode;
  className?: string;
  fullWidth?: boolean;
}

export function PageWrapper({ children, className = "", fullWidth = false }: PageWrapperProps) {
  return (
    <div className="min-h-dvh flex flex-col">
      <Navbar />
      <main
        className={`flex-1 pt-16 pb-20 md:pb-8 ${
          fullWidth ? "" : "max-w-7xl mx-auto w-full px-4"
        } ${className}`}
      >
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
