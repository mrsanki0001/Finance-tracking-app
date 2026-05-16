import { SignIn } from "@clerk/react";
import { TrendingUp } from "lucide-react";
import { Link } from "wouter";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="flex items-center px-8 py-5 border-b border-border">
        <Link href="/">
          <div className="flex items-center gap-2.5 cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg text-foreground">SpendWise</span>
          </div>
        </Link>
      </header>
      <div className="flex-1 flex items-center justify-center py-12 px-4">
        <SignIn
          routing="path"
          path={`${basePath}/sign-in`}
          signUpUrl={`${basePath}/sign-up`}
          fallbackRedirectUrl={`${basePath}/dashboard`}
          appearance={{
            variables: {
              colorPrimary: "#2c9c6e",
              colorBackground: "#ffffff",
              colorText: "#0d2218",
              borderRadius: "0.625rem",
              fontFamily: "Inter, sans-serif",
            },
          }}
        />
      </div>
    </div>
  );
}
