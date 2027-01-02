import { createContext, useContext } from "react";
import { roleBase } from "../utils/roles";
export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export const homeFor = (role) => roleBase(role) + "/dashboard";
