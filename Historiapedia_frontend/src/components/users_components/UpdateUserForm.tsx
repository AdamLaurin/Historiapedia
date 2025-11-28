import { FormEvent, JSX, useRef } from "react";
import { useNavigate } from "react-router-dom";

export function UpdateUserForm({ userName }: { userName: string }): JSX.Element {
    const newEmail = useRef<HTMLInputElement>(null);
    const newBio = useRef<HTMLInputElement>(null);

    const navigate = useNavigate();
    // A context for updating the sidebar whenever another component updates tags or tag types
    const handleUpdate = async (event: FormEvent) => {
        event.preventDefault();
        // Check if name and type are null before sending to server, just to avoid unnecessary requests
        if (!newBio.current && !newEmail.current) {
            alert("Error: enter a new email or bio to update the User");
            return
        }

        const response = await fetch(`http://localhost:1339/users/?name=${userName}?newEmail=${newEmail.current?.value || ''}&newBio=${newBio.current?.value || ''}`,
            { method: "PUT", credentials: "include" });
        const result = await response.json();
        if (response.ok) {
            alert("User updated successfully");
            navigate(`/users/${newEmail.current?.value || newBio}`);
        }
        else {
            alert(result.message);
        }
    }

    return <form onSubmit={handleUpdate}>
        <label>Update User</label>
        <input type="text" ref={newEmail} placeholder="Tag Name" />
        <input type="text" ref={newBio} placeholder="Tag Type" />
        <input type="submit" />
    </form>
}