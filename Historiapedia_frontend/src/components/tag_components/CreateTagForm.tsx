import { FormEvent, JSX, useContext, useRef } from "react";
import { UpdateSidebarContext } from "../../contexts/UpdateSidebarContext";

/**
 * A form used for creating a tag.
 * Makes use of the UpdateSidebarContext to allow for the sidebar to be reloaded to include the new tag once it has been created.
 * @returns a form element with the class names "tagForm" and "createTagForm"
 */
export function CreateTagForm(): JSX.Element {
    const name = useRef<HTMLInputElement>(null);
    const type = useRef<HTMLInputElement>(null);
    // A context for updating the sidebar whenever another component updates tags or tag types
    const updateSidebar = useContext(UpdateSidebarContext);

    const handleCreateTag = async (event: FormEvent) => {
        event.preventDefault();
        // Check if name or type are null before sending to server, just to avoid unnecessary requests
        if (!name.current || !type.current) {
            alert("Error: enter a name and a type to create a Tag");
            return
        }

        const requestParameters: RequestInit = {
            method: "POST",
            body: JSON.stringify({
                name: name.current?.value || '',
                type: type.current?.value || ''
            }),
            headers: {
                "Content-type": "application/json; charset=UTF-8"
            },
            credentials: "include"
        };
        const response = await fetch(`http://localhost:1339/tags`, requestParameters);
        const result = await response.json();
        if (response.ok) {
            alert("Tag created successfully");
            updateSidebar?.setUpdateSidebar(result);
        }
        else {
            alert(result.message);
        }
    }

    return <form className={["tagForm", "createTagForm"].join(" ")} onSubmit={handleCreateTag}>
        <label>Create Tag</label>
        <input id="createTag-Name" type="text" ref={name} placeholder="Tag Name" />
        <input id="createTag-Type" type="text" ref={type} placeholder="Tag Type" />
        <button id="createTag-Submit" type="submit" className="create">Create</button>
    </form>
}