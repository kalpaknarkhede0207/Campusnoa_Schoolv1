import Link from 'next/link';

export default function DashboardNotFound() {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
      <p className="text-xs font-mono text-slate-400">404</p>
      <h2 className="text-base font-semibold text-slate-900 mt-1">Module Route Not Found</h2>
      <p className="text-xs text-slate-500 mt-1">
        Verify the URL or select a module from the sidebar.
      </p>
      <Link
        href="/dashboard"
        className="mt-4 inline-block px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800"
      >
        Go to Overview
      </Link>
    </div>
  );
}
