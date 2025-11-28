import { createContext } from "react";

export const UserContext = createContext<{ user: { name: string, role: string } | null, setUser: (val: { name: string, role: string } | null) => void }>({
    user: null,
    setUser: () => { },
});