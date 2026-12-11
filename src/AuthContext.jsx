import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext({});
const EMPTY_AUTH = Object.freeze({});

export function authRoles(auth) {
  return [
    auth?.user?.role,
    auth?.currentUser?.role,
    auth?.role,
    ...(Array.isArray(auth?.roles) ? auth.roles : []),
    ...(Array.isArray(auth?.user?.roles) ? auth.user.roles : []),
    ...(Array.isArray(auth?.user?.authorities) ? auth.user.authorities : []),
  ].map((role) => {
    const value = typeof role === 'object' && role
      ? role.authority || role.role || role.name
      : role;
    return String(value || '').toUpperCase().replace(/^ROLE_/, '');
  });
}

export function AuthProvider({ auth, children }) {
  const source = auth || EMPTY_AUTH;
  const [session, setSession] = useState(source);
  const [loading, setLoading] = useState(Boolean(source.onAuthStateChanged));

  useEffect(() => {
    if (source.onAuthStateChanged) {
      setLoading(true);
      return source.onAuthStateChanged((nextSession) => {
        setSession(nextSession || {
          isAuthenticated: false,
          user: null,
          currentUser: null,
          role: null,
          roles: [],
        });
        setLoading(false);
      });
    }
    setSession(source);
    setLoading(false);
    return undefined;
  }, [source]);

  const value = useMemo(() => ({
    ...source,
    ...session,
    loading,
    login: source.login ? async (...args) => {
      const result = await source.login(...args);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        return result;
      }
      if (authRoles(result).length) {
        setSession((current) => ({
          ...current,
          ...result,
          user: result.user || current.user,
          currentUser: result.currentUser || current.currentUser,
          isAuthenticated: true,
        }));
      }
      return result;
    } : undefined,
    register: source.register ? async (...args) => {
      const result = await source.register(...args);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        return result;
      }
      if (authRoles(result).length) {
        setSession((current) => ({
          ...current,
          ...result,
          user: result.user || current.user,
          currentUser: result.currentUser || current.currentUser,
          isAuthenticated: true,
        }));
      }
      return result;
    } : undefined,
    googleSignIn: source.googleSignIn ? async (...args) => {
      const result = await source.googleSignIn(...args);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        return result;
      }
      if (authRoles(result).length) {
        setSession((current) => ({
          ...current,
          ...result,
          user: result.user || current.user,
          currentUser: result.currentUser || current.currentUser,
          isAuthenticated: true,
        }));
      }
      return result;
    } : undefined,
    logout: async (...args) => {
      if (source.logout) {
        const result = await source.logout(...args);
        if (result?.success === false || result?.ok === false || result?.error
          || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
          return result;
        }
      }
      setSession({
        isAuthenticated: false,
        user: null,
        currentUser: null,
        role: null,
        roles: [],
      });
      return undefined;
    },
  }), [source, session, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
