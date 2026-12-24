"use client";

import React from "react";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import AuthModal from "@/components/AuthModal";
import { NavTrailTracker } from "@/lib/nav-trail";

// Regroupe tous les "contextes" globaux du site (compte + panier)
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CartProvider>
        <NavTrailTracker />
        {children}
        <AuthModal />
      </CartProvider>
    </AuthProvider>
  );
}
