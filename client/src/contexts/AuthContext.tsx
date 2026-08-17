import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  signInWithEmailAndPassword,
  signOut,
  createUserWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged
} from 'firebase/auth';
import { auth } from '../lib/supabase';

export type UserRole = 'admin' | 'user';

export interface User {
  uid: string;
  email: string;
  role: UserRole;
  displayName?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isUser: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock user data for demo mode
const MOCK_USERS = {
  'admin@bustracker.com': { password: 'admin123', role: 'admin' as UserRole },
  'user@bustracker.com': { password: 'user123', role: 'user' as UserRole },
  'admin': { password: 'admin', role: 'admin' as UserRole },
  'user': { password: 'user', role: 'user' as UserRole }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    // Check if we're in demo mode (no Firebase auth available)
    if (!auth) {
      setIsDemoMode(true);
      setLoading(false);
      return;
    }

    // Ensure Firebase auth persists across refresh
    setPersistence(auth, browserLocalPersistence).catch(() => {
      // ignore persistence errors, fallback to default
    });

    // Use real Firebase auth listener
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // Restore role from localStorage if available
        const rolesRaw = localStorage.getItem('app:roles') || '{}';
        let roles: Record<string, UserRole> = {};
        try { roles = JSON.parse(rolesRaw); } catch { roles = {}; }
        const key = firebaseUser.uid || firebaseUser.email || '';
        const savedRole = roles[key] || roles[firebaseUser.email || ''];
        const role: UserRole = savedRole || (firebaseUser.email?.includes('admin') ? 'admin' : 'user');

        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          role,
          displayName: firebaseUser.displayName || undefined
        });
        setIsDemoMode(false);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    console.log('SignIn called with:', { email, isDemoMode, auth: !!auth });
    try {
      // Check if we're in demo mode (no Firebase auth available)
      if (!auth || isDemoMode) {
        console.log('Using demo mode authentication');
        // Demo mode authentication
        const mockUser = MOCK_USERS[email as keyof typeof MOCK_USERS];
        console.log('Mock user found:', mockUser);
        if (mockUser && mockUser.password === password) {
          const newUser = {
            uid: `demo-${email}`,
            email,
            role: mockUser.role,
            displayName: email.split('@')[0]
          };
          console.log('Setting user:', newUser);
          setUser(newUser);
          return;
        } else {
          console.log('Invalid credentials for demo mode');
          throw new Error('Invalid credentials');
        }
      }

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // Determine role using stored mapping or heuristic
      const rolesRaw = localStorage.getItem('app:roles') || '{}';
      let roles: Record<string, UserRole> = {};
      try { roles = JSON.parse(rolesRaw); } catch { roles = {}; }
      const key = firebaseUser.uid || firebaseUser.email || '';
      const role: UserRole = roles[key] || roles[firebaseUser.email || ''] || (firebaseUser.email?.includes('admin') ? 'admin' : 'user');

      setUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        role,
        displayName: firebaseUser.displayName || undefined
      });
      setIsDemoMode(false);
    } catch (error: any) {
      console.error('Sign in error:', error);
      // If Firebase auth fails, try demo mode as fallback
      const mockUser = MOCK_USERS[email as keyof typeof MOCK_USERS];
      if (mockUser && mockUser.password === password) {
        setUser({
          uid: `demo-${email}`,
          email,
          role: mockUser.role,
          displayName: email.split('@')[0]
        });
        return;
      }
      throw new Error(error.message || 'Failed to sign in');
    }
  };

  const signUp = async (email: string, password: string, role: UserRole) => {
    try {
      if (!auth || isDemoMode) {
        // Demo mode - just set the user
        setUser({
          uid: `demo-${email}`,
          email,
          role,
          displayName: email.split('@')[0]
        });
        return;
      }

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // Persist role mapping for future sessions (by uid and email)
      const rolesRaw = localStorage.getItem('app:roles') || '{}';
      let roles: Record<string, UserRole> = {};
      try { roles = JSON.parse(rolesRaw); } catch { roles = {}; }
      roles[firebaseUser.uid] = role;
      if (firebaseUser.email) roles[firebaseUser.email] = role;
      localStorage.setItem('app:roles', JSON.stringify(roles));

      setUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        role,
        displayName: firebaseUser.displayName || undefined
      });
      setIsDemoMode(false);
    } catch (error: any) {
      console.error('Sign up error:', error);
      // If Firebase auth fails, fall back to demo mode
      setUser({
        uid: `demo-${email}`,
        email,
        role,
        displayName: email.split('@')[0]
      });
    }
  };

  const logout = async () => {
    try {
      if (auth) {
        await signOut(auth);
      }
      setUser(null);
    } catch (error: any) {
      console.error('Logout error:', error);
      throw new Error(error.message || 'Failed to logout');
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    signIn,
    signUp,
    logout,
    isAdmin: user?.role === 'admin',
    isUser: user?.role === 'user'
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
