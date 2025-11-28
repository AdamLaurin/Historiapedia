import { createContext } from "react";

export const LoggedInContext = createContext<{ isLoggedIn: boolean, setIsLoggedIn: (val: boolean) => void }>({
    isLoggedIn: false,
    setIsLoggedIn: () => { },
});
