// src/layouts/PublicLayout.jsx
import { Outlet } from 'react-router-dom';

const PublicLayout = () => (
  <div className="app-ui app-page font-ui min-h-screen bg-surface text-fg">
    <Outlet />
  </div>
);

export default PublicLayout;
