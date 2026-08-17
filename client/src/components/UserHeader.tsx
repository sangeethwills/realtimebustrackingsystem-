import { LogOut, User, Shield, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function UserHeader() {
  const { user, logout, isAdmin } = useAuth();

  if (!user) return null;

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg">
        {isAdmin ? (
          <Shield className="w-4 h-4 text-green-600" />
        ) : (
          <Users className="w-4 h-4 text-green-600" />
        )}
        <span className="text-sm font-medium text-green-700">
          {isAdmin ? 'Admin' : 'User'}
        </span>
      </div>
      
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
          <User className="w-4 h-4 text-green-600" />
        </div>
        <div className="text-sm">
          <p className="font-medium text-gray-900">{user.displayName || user.email}</p>
          <p className="text-gray-500">{user.role}</p>
        </div>
      </div>
      
      <button
        onClick={handleLogout}
        className="flex items-center gap-2 px-3 py-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        title="Logout"
      >
        <LogOut className="w-4 h-4" />
        <span className="text-sm font-medium">Logout</span>
      </button>
    </div>
  );
}
