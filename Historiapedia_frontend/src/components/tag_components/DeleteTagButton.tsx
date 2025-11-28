import { JSX, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { UpdateSidebarContext } from "../../contexts/UpdateSidebarContext";

/**
 * A button used for the deletion of a tag.
 * Makes use of the UpdateSidebarContext to allow for the sidebar to be reloaded to remove the tag which was just deleted.
 * A successful deletion results in a navigation to the root page ("/").
 * @param tagName the name of the tag to be deleted.
 * @returns a button element with the class name "delete."
 */
export function DeleteTagButton({ tagName }: { tagName: string }): JSX.Element {
    // A context for updating the sidebar whenever another component updates tags or tag types
    const updateSidebar = useContext(UpdateSidebarContext);
    const navigate = useNavigate();

    const handleDeleteTag = async () => {
        const response = await fetch(`http://localhost:1339/tags/${tagName}`, { method: "DELETE", credentials: "include" });
        const result = await response.json();
        if (response.ok) {
            alert("Tag successfully deleted");
            updateSidebar?.setUpdateSidebar(result);
            navigate(`/`);
        } else {
            alert(result.message);
        }
    }

    return <>
        <button onClick={handleDeleteTag} className="delete">Delete Tag</button>
    </>
}