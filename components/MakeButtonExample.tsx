"use client";

import { useState } from "react";
import PlugMeLoadingScreen from "./PlugMeLoadingScreen";

export default function MakeButtonExample() {
  const [showSplash, setShowSplash] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowSplash(true)}
        className="rounded-lg bg-rose-600 px-6 py-3 font-semibold text-white hover:bg-rose-500"
      >
        Make
      </button>

      {showSplash && (
        <PlugMeLoadingScreen
          // 👇 change this to whatever route your original plug layout lives at
          targetRoute="/dashboard"
        />
      )}
    </>
  );
}
