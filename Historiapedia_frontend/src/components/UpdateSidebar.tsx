import { ReactNode, useState } from "react";
import { UpdateSidebarContext } from "../contexts/UpdateSidebarContext";

export const UpdateSidebarProvider = ({ children }: { children: ReactNode }) => {
    const [updateSidebar, setUpdateSidebar] = useState({});

    return (
        <UpdateSidebarContext.Provider value={{ updateSidebar, setUpdateSidebar }}>
            {children}
        </UpdateSidebarContext.Provider>
    );
};
