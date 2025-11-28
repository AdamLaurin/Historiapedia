import { FormEvent, JSX, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { UpdateSidebarContext } from "../../contexts/UpdateSidebarContext";

/**
 * A form used to update a Tag Type.
 * Makes use of the UpdateSidebarContext to allow for the sidebar to be reloaded to include the updated tag type.
 * @param tagTypeName the name of the tag to be updated.
 * @returns a form element with the class name "tagForm"
 */
export function UpdateTagTypeForm({ tagTypeName }: { tagTypeName: string }): JSX.Element {
    const newName = useRef<HTMLInputElement>(null);
    const navigate = useNavigate();
    // A context for updating the sidebar whenever another component updates tags or tag types
    const updateSidebar = useContext(UpdateSidebarContext);

    const handleUpdate = async (event: FormEvent) => {
        event.preventDefault();
        // Check if name is null before sending to server, just to avoid unnecessary requests
        if (!newName.current) {
            alert("Error: enter a new name to update the Tag Type");
            return
        }

        const response = await fetch(`http://localhost:1339/tagTypes/${tagTypeName}/${newName.current?.value || ''}`, { method: "PUT", credentials: "include" });
        const result = await response.json();
        if (response.ok) {
            updateSidebar?.setUpdateSidebar(result);
            alert("Tag updated successfully");
            navigate(`/page/tagType/${newName.current.value}`);
        }
        else {
            alert(result.message);
        }
    }

    return <form className="tagForm" onSubmit={handleUpdate}>
        <label>Update Tag Type</label>
        <input type="text" ref={newName} placeholder="Tag Name" />
        {/* <input type="submit" /> */}
        <button type="submit">Update Tag Type</button>
    </form>
}