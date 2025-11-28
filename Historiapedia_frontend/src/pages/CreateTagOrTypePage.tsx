import { JSX, useContext } from "react";
import { CreateTagForm } from "../components/tag_components/CreateTagForm";
import { CreateTagTypeForm } from "../components/tag_components/CreateTagTypeForm";
import { UserContext } from "../contexts/UserContext";
import { useNavigate } from "react-router-dom";

export function CreateTagOrTypePage(): JSX.Element {
    const navigate = useNavigate()
    const loggedInUser = useContext(UserContext)
    if (!loggedInUser.user || !["admin", "editor"].includes(loggedInUser.user.role))
        navigate("/");
    return <>
        {(loggedInUser.user && ["admin", "editor"].includes(loggedInUser.user.role)) ?
            <>
                <CreateTagForm />
                {loggedInUser.user.role == "admin" && <CreateTagTypeForm />}
            </> :
            <p>you shouldn't be here...</p>}
    </>
}