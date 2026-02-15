import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Brain, BookOpen, Activity, TrendingUp, Home, Mic } from "lucide-react";

export function Navigation() {
  return (
    <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <Brain className="w-6 h-6 text-blue-600" />
            <span>MedAI Tutor</span>
          </Link>
          
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
            <Link href="/training">
              <Button variant="ghost" size="sm" className="text-blue-600 font-medium">
                <Mic className="w-4 h-4 mr-2" />
                Adaptive Training
              </Button>
            </Link>
            <Link href="/tutor">
              <Button variant="ghost" size="sm">
                <Brain className="w-4 h-4 mr-2" />
                AI Tutor
              </Button>
            </Link>
            <Link href="/cases">
              <Button variant="ghost" size="sm">
                <Activity className="w-4 h-4 mr-2" />
                Cases
              </Button>
            </Link>
            <Link href="/resources">
              <Button variant="ghost" size="sm">
                <BookOpen className="w-4 h-4 mr-2" />
                Resources
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <TrendingUp className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}