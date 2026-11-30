import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/format";

// "/" sends signed-in users to their role dashboard, guests to the login page.
export default function Home() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center" data-testid="home-loading">
        <Loader2 className="size-6 animate-spin text-indigo-600" />
      </div>
    );
  }
  return <Navigate to={user ? ROLE_HOME[user.role] : "/login"} replace />;
}
