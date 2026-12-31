import usePageMeta from '@hooks/usePageMeta';
// src/pages/public/NotFound.jsx
import { Link } from 'react-router-dom';

const NotFound = () => {
  usePageMeta({
    title: 'Page not found | Restroly',
    description: 'The page you are looking for does not exist.',
    noindex: true,
  });
  return (
    <div className="app-ui app-page font-ui flex min-h-screen flex-col items-center justify-center bg-surface px-4 text-fg">
      <div className="text-center">
        <h1 className="text-9xl font-extrabold text-accent-ink">404</h1>
        <h2 className="mt-4 text-2xl font-bold text-fg">Page Not Found</h2>
        <p className="mt-2 text-fg-3">
          Sorry, the page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-8 inline-block rounded-lg bg-accent px-6 py-3 font-medium text-on-accent btn-press hover:bg-accent-hover"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
