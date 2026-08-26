import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const DEFAULT_USERS = [
  { id: 1, username: 'admin', name: 'Litesh Sarkar', role: 'ADMIN', pin: '1234', title: 'Owner / Administrator' },
  { id: 2, username: 'cashier', name: 'Rahul Sharma', role: 'CASHIER', pin: '2222', title: 'Cashier & Billing Desk' },
  { id: 3, username: 'waiter1', name: 'Anil Kumar', role: 'WAITER', pin: '3333', title: 'Floor Captain / Waiter' },
  { id: 4, username: 'staff', name: 'Pooja Verma', role: 'STAFF', pin: '4444', title: 'General Staff' }
];

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('sarkar_user');
    return saved ? JSON.parse(saved) : DEFAULT_USERS[0];
  });

  const [availableUsers, setAvailableUsers] = useState(DEFAULT_USERS);

  useEffect(() => {
    fetch('/api/auth/users')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.users?.length > 0) {
          setAvailableUsers(data.users);
        }
      })
      .catch(err => console.log('Using local user definitions'));
  }, []);

  const switchUser = (user) => {
    setCurrentUser(user);
    localStorage.setItem('sarkar_user', JSON.stringify(user));
  };

  const isAdmin = currentUser?.role === 'ADMIN';
  const isCashier = currentUser?.role === 'CASHIER' || isAdmin;
  const isWaiter = currentUser?.role === 'WAITER' || currentUser?.role === 'STAFF' || isCashier;

  return (
    <AuthContext.Provider value={{
      currentUser,
      availableUsers,
      switchUser,
      isAdmin,
      isCashier,
      isWaiter
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
