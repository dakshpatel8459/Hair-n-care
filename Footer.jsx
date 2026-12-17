import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-slate-900">HairVision AI</p>
          <p className="mt-1 text-xs text-slate-500">
            Visual observations and general hair-care insights only — not medical advice or diagnosis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm">
          <Link to="/" className="hover:text-purple-700">
            Home
          </Link>
          <Link to="/how-it-works" className="hover:text-purple-700">
            How It Works
          </Link>
          <Link to="/privacy" className="hover:text-purple-700">
            Privacy &amp; Safety
          </Link>
          <Link to="/upload" className="hover:text-purple-700">
            Upload Photo
          </Link>
        </div>
      </div>
    </footer>
  );
}
