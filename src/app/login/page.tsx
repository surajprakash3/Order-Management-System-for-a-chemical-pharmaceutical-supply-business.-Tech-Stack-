"use client";

import React, { useActionState, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authenticate } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, Mail, Shield, User, Loader2, Beaker } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [state, dispatch, isPending] = useActionState(authenticate, undefined);
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");

  // When the server action returns "OK", the session cookie is already set.
  // Navigate client-side — router.push triggers middleware which redirects
  // to the correct dashboard based on role.
  useEffect(() => {
    if (state === "OK") {
      router.push("/");
    }
  }, [state, router]);

  // Only show error messages, not the "OK" success sentinel
  const errorMessage = state && state !== "OK" ? state : undefined;

  // One-click sign-in: build FormData manually and call dispatch directly.
  const quickSignIn = (email: string, pass: string) => {
    setEmailInput(email);
    setPasswordInput(pass);
    const fd = new FormData();
    fd.append("email", email);
    fd.append("password", pass);
    dispatch(fd);
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black overflow-hidden px-4">
      {/* Background decorations */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-violet-600/10 blur-[120px]" />

      <div className="w-full max-w-md z-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 mb-2 animate-pulse">
            <Beaker className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-cyan-300 bg-clip-text text-transparent">
            PharmaFlow OS
          </h1>
          <p className="text-sm text-slate-400">
            Chemical &amp; Pharmaceutical Supply Chain Console
          </p>
        </div>

        <Card className="border-slate-800 bg-slate-900/60 backdrop-blur-xl shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl font-bold text-white text-center">Sign In</CardTitle>
            <CardDescription className="text-center text-slate-400">
              Access your inventory and order portal
            </CardDescription>
          </CardHeader>
          <form action={dispatch}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="name@company.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    required
                    className="pl-10 bg-slate-950/50 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500 focus:ring-cyan-500"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-300">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    required
                    className="pl-10 bg-slate-950/50 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500 focus:ring-cyan-500"
                  />
                </div>
              </div>

              {errorMessage && (
                <div className="p-3 text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg">
                  {errorMessage}
                </div>
              )}
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button
                type="submit"
                disabled={isPending || state === "OK"}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold transition-all duration-200"
              >
                {isPending || state === "OK" ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Authenticating...
                  </>
                ) : (
                  "Access Terminal"
                )}
              </Button>

              <div className="relative w-full py-2">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-800" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-slate-900 px-2 text-slate-500">Quick Sandbox Access</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 w-full">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending || state === "OK"}
                  onClick={() => quickSignIn("admin@company.com", "AdminPass123!")}
                  className="border-slate-800 bg-slate-950/40 text-slate-300 hover:bg-slate-800/60 hover:text-white text-xs gap-1"
                >
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  As Admin
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending || state === "OK"}
                  onClick={() => quickSignIn("seller@company.com", "SellerPass123!")}
                  className="border-slate-800 bg-slate-950/40 text-slate-300 hover:bg-slate-800/60 hover:text-white text-xs gap-1"
                >
                  <User className="w-3.5 h-3.5 text-violet-400" />
                  As Seller
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending || state === "OK"}
                  onClick={() => quickSignIn("surajprak101@gmail.com", "suraj@123")}
                  className="border-slate-800 bg-slate-950/40 text-slate-300 hover:bg-slate-800/60 hover:text-white text-xs gap-1"
                >
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  As Suraj
                </Button>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </main>
  );
}
