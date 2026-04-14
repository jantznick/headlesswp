import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <div>
      <h1 className="text-xl font-semibold text-zinc-900">Page not found</h1>
      <p className="mt-2 text-zinc-600">That URL doesn&apos;t exist in this app.</p>
      <Link to="/" className="mt-4 inline-block text-blue-700 underline">
        ← Home
      </Link>
    </div>
  );
}
