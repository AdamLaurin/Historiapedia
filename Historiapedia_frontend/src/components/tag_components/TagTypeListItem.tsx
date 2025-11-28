import { JSX, useContext, useEffect, useState } from "react";
import { Tag } from "../../interfaces/Tag";
import { Link } from "react-router-dom";
import { TagType } from "../../interfaces/TagType";
import { UpdateSidebarContext } from "../../contexts/UpdateSidebarContext";

/**
 * A list item for the Tag Type List. The list item contains the tag type and the first three tags associated with
 * it as a sub list. Each of these are links to their respective Tag or Tag Type pages.
 * A Tag type must have at least one associated tag in order to be displayed.
 * If a Tag Type has more than three Tags, the first three will be included followed by an ellipses, which is also a link to the Tag Type page.
 * @param tagType the tag type to be made into a list item
 * @returns a list item with its key as the name of the respective Tag Type.
 */
export function TagTypeListItem({ tagType }: { tagType: TagType }): JSX.Element {
    // A context for updating the sidebar whenever another component updates tags or tag types
    const updateSidebar = useContext(UpdateSidebarContext);
    // The list of tags associated with the tag type
    const [tags, setTags] = useState<Array<Tag>>([]);

    useEffect(() => {
        constructListItem(tagType.name, setTags);
    }, [tagType.name, updateSidebar?.updateSidebar]);

    return <> {tags.length > 0 ?
        <li key={tagType.name}>
            <Link to={`/page/tagType/${tagType.name}`}>{tagType.name}</Link>
            <ul className="tagLinks">
                <li key={tags[0].name}><Link to={`/page/tag/${tags[0].name}`}>{tags[0].name}</Link></li>
                {tags.length > 1 ? <li key={tags[1].name}><Link to={`/page/tag/${tags[1].name}`}>{tags[1].name}</Link></li> : <></>}
                {tags.length > 2 ? <li key={tags[2].name}><Link to={`/page/tag/${tags[2].name}`}>{tags[2].name}</Link></li> : <></>}
                {tags.length > 3 ? <li key={tagType.name + "_ellipses"}><Link to={`/page/tagType/${tagType.name}`}>...</Link></li> : <></>}
            </ul>
        </li> :
        <></>}
    </>
}

async function constructListItem(name: string, setTags: (val: Array<Tag>) => void) {
    const response = await fetch(`http://localhost:1339/tags/byType/${name}`, { method: "GET" });
    if (response.ok) {
        const result: { tags: Array<Tag> } = await response.json();
        setTags(result.tags);
    }
}
