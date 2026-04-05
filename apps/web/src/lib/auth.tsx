import { createContext, useContext, useState, type ReactNode } from "react";

export type Role = "BUYER" | "SELLER" | "ADMIN";

type User = {
  id: string;
  username: string;
  role: Role;
  creditScore: number;
};

type AuthContextValue = {
  user: User | null;
  loginAsDemo: (role: Role) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const demoUsers: Record<Role, User> = {
  BUYER: { id: "buyer-demo", username: "buyer-demo", role: "BUYER", creditScore: 95 },
  SELLER: { id: "seller-demo", username: "seller-demo", role: "SELLER", creditScore: 99 },
  ADMIN: { id: "admin-demo", username: "admin-demo", role: "ADMIN", creditScore: 100 }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(demoUsers.BUYER);

  return (
    <AuthContext.Provider
      value={{
        user,
        loginAsDemo: (role: Role) => setUser(demoUsers[role]),
        logout: () => setUser(null)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
