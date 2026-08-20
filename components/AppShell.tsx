"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import PlugMeLoadingScreen from "@/components/PlugMeLoadingScreen";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [showSplash, setShowSplash] = useState(true);

  return (
    <>
      {showSplash && (
        <PlugMeLoadingScreen
          targetRoute={pathname}
          onFinish={() => setShowSplash(false)}
        />
      )}
      {children}
    </>
  );
}
