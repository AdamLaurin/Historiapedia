import { createContext } from "react";

export const UpdateSidebarContext = createContext<{ updateSidebar: object, setUpdateSidebar: (val: object) => void } | null>(null);
