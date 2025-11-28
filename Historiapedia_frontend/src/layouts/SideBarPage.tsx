import { JSX } from "react";
import { Outlet } from "react-router-dom";
import { SideBar } from "../components/SideBar";
import "../styles/SideBarPage.css"
import { UpdateSidebarProvider } from "../components/UpdateSidebar";

export function SideBarPage(): JSX.Element {
    return (
        <div className="sideBarPage">
            <UpdateSidebarProvider>
                <SideBar />
                <Outlet />
            </UpdateSidebarProvider>
        </div>
    );
}