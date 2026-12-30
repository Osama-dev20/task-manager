import { createContext, useContext } from "react";
export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export const homeFor = (role) => role === "admin" ? "/admin/dashboard" : "/user/dashboard";
