import { Link, Route, Routes } from 'react-router-dom';
import { Home } from './pages/Home';
import { Report } from './pages/Report';

export default function App() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="font-semibold text-slate-900">
            TokenTrim
          </Link>
          <span className="text-sm text-slate-500">Free LLM cost check</span>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/r/:id" element={<Report />} />
          <Route path="*" element={<p className="text-slate-700">Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
