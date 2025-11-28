import { JSX, useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Tag } from "../interfaces/Tag";
import { UpdateTagTypeForm } from "../components/tag_components/UpdateTagTypeForm";
import { DeleteTagTypeButton } from "../components/tag_components/DeleteTagTypeButton";
import "../styles/TagPage.css"
import { UserContext } from "../contexts/UserContext";

/**
 * The page for a specific tag type. Displays all tags which are of that type as links to their tag pages.
 * @param tagTypeName a url parameter referring to the name of the tag type to which the page refers.
 */
export function TagTypePage(): JSX.Element {
    const { tagTypeName } = useParams();
    const [tagsList, setTagsList] = useState<Array<JSX.Element>>([]);
    const loggedInUser = useContext(UserContext);
    useEffect(() => {
        if (tagTypeName)
            getTagsWithType(tagTypeName, setTagsList);
    }, [tagTypeName]);

    return <main>
        <h1>{tagTypeName}</h1>
        <ul>{tagsList}</ul>

        {tagTypeName && loggedInUser.user && loggedInUser.user.role == "admin" && <>
            <UpdateTagTypeForm tagTypeName={tagTypeName} />
            <DeleteTagTypeButton tagTypeName={tagTypeName} />
        </>}
    </main>
}

// constructs the links to tag pages of tags with the relevant type
async function getTagsWithType(tagTypeName: string, setTagsList: (val: Array<JSX.Element>) => void) {
    const response = await fetch(`http://localhost:1339/tags/byType/${tagTypeName}`, { method: "GET" });
    const result: { tags: Array<Tag> } = await response.json();
    setTagsList(result.tags.map((tag) => {
        return <li><Link to={`/page/tag/${tag.name}`}>{tag.name}</Link></li>
    }));
}