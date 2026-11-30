import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="text-center">
        <p className="font-mono text-sm text-indigo-600">404</p>
        <h1 className="mt-2 text-3xl font-semibold" data-testid="not-found-title">Page not found</h1>
        <p className="mt-2 text-slate-500">The page you are looking for does not exist.</p>
        <Link to="/" className={buttonVariants({ className: "mt-6" })} data-testid="not-found-home-link">
          Back to AttendTrack
        </Link>
      </div>
    </div>
  );
}
