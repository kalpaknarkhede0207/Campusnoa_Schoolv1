import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f3f5f8] flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg p-6 max-w-sm w-full text-center">
        <p className="text-xs font-mono text-slate-400">404</p>
        <h1 className="text-base font-semibold text-slate-900 mt-1">Page Not Found</h1>
        <p className="text-xs text-slate-500 mt-1">
          The requested route does not exist in Campusnoa School ERP.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
