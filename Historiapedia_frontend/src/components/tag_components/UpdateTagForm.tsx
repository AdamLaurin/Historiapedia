import { FormEvent, JSX, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { UpdateSidebarContext } from "../../contexts/UpdateSidebarContext";

/**
 * A form used to update a Tag.
 * Makes use of the UpdateSidebarContext to allow for the sidebar to be reloaded to include the updated tag.
 * @param tagName the name of the tag to be updated.
 * @returns a form element with the class name "tagForm"
 */
export function UpdateTagForm({ tagName }: { tagName: string }): JSX.Element {
    const newName = useRef<HTMLInputElement>(null);
    const newType = useRef<HTMLInputElement>(null);
    const navigate = useNavigate();
    // A context for updating the sidebar whenever another component updates tags or tag types
    const updateSidebar = useContext(UpdateSidebarContext);

    const handleUpdate = async (event: FormEvent) => {
        event.preventDefault();
        // Check if name and type are null before sending to server, just to avoid unnecessary requests
        if (!newName.current && !newType.current) {
            alert("Error: enter a new name or type to update the Tag");
            return
        }

        const response = await fetch(`http://localhost:1339/tags/${tagName}?newName=${newName.current?.value || ''}&newType=${newType.current?.value || ''}`,
            { method: "PUT", credentials: "include" });
        const result = await response.json();
        if (response.ok) {
            updateSidebar?.setUpdateSidebar(result);
            alert("Tag updated successfully");
            navigate(`/page/tag/${newName.current?.value || tagName}`);
        }
        else {
            alert(result.message);
        }
    }

    return <form className="tagForm" onSubmit={handleUpdate}>
        <label>Update Tag</label>
        <input type="text" ref={newName} placeholder="Tag Name" />
        <input type="text" ref={newType} placeholder="Tag Type" />
        {/* <input type="submit" /> */}
        <button type="submit">Update Tag</button>
    </form>
}