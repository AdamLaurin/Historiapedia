import { JSX, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { UpdateSidebarContext } from "../../contexts/UpdateSidebarContext";

/**
 * A button used for the deletion of a tag type.
 * Makes use of the UpdateSidebarContext to allow for the sidebar to be reloaded to remove the tag type which was just deleted.
 * A successful deletion results in a navigation to the root page ("/").
 * @param tagTypeName the name of the tag type to be deleted.
 * @returns a button element with the class name "delete."
 */
export function DeleteTagTypeButton({ tagTypeName }: { tagTypeName: string }): JSX.Element {
    // A context for updating the sidebar whenever another component updates tags or tag types
    const updateSidebar = useContext(UpdateSidebarContext);
    const navigate = useNavigate();

    const handleDeleteTagType = async () => {
        const response = await fetch(`http://localhost:1339/tagTypes/${tagTypeName}`, { method: "DELETE", credentials: "include" });
        const result = await response.json();
        if (response.ok) {
            alert("Tag Type successfully deleted");
            updateSidebar?.setUpdateSidebar(result);
            navigate(`/`);
        }
        else {
            alert(result.message);
        }
    }

    return <>
        <button onClick={handleDeleteTagType} className="delete">Delete Tag Type</button>
    </>
}