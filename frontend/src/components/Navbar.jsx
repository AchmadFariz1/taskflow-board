import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isDemoMode } from '../api/axiosClient';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/projects" className="navbar-brand">
          <span className="brand-mark">T</span>
          <span>TaskFlow</span>
        </Link>

        <div className="navbar-actions">
          {isDemoMode && (
            <span
              className="btn btn-secondary btn-sm"
              style={{ cursor: 'default' }}
              title="Data demo tersimpan di localStorage browser"
            >
              Mode Demo
            </span>
          )}
          <Link to="/projects" className="btn btn-ghost btn-sm">
            Projects
          </Link>
          <div className="user-pill" title={user?.email}>
            <span className="user-avatar">{initials}</span>
            <span className="user-name-text">{user?.name}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleLogout}
          >
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}
