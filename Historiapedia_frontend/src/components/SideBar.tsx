import { JSX, useContext } from "react";
import { TagTypeList } from "./tag_components/TagTypeList";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../contexts/UserContext";

/**
 * A sidebar which contains a list of Tag Types as links with sub-lists of related Tags, also as links.
 * Also contains a nav button for the create tag and tag type page, visible to users with the appropriate permissions.
 * Permission determined by use of the role property on the UserContext.
 * @returns a div element with the class name "sidebar."
 */
export function SideBar(): JSX.Element {
    const loggedInUser = useContext(UserContext)
    const navigate = useNavigate();
    const navigateToCreateTagOrType = () => {
        navigate("/page/createTagOrType");
    }

    return <div className="sidebar">
        <TagTypeList />
        {loggedInUser.user && ["admin", "editor"].includes(loggedInUser.user.role) &&
            <button id="newTagNavBtn" onClick={navigateToCreateTagOrType} className="create">New Tag</button>}
    </div>
}