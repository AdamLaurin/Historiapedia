import { JSX, useContext, useEffect, useState } from "react";
import { TagTypeListItem } from "./TagTypeListItem";
import { TagType } from "../../interfaces/TagType";
import { UpdateSidebarContext } from "../../contexts/UpdateSidebarContext";

/**
 * A list of TagTypeListItems, with Tag Types as links to their respective Tag Type pages, and a sub list
 * of up to three Tags as links to their respective Tag pages.
 * Makes use of the UpdateSidebarContext to update the list any time a Tag or Tag Type is created, deleted, or updated.
 * @returns An unordered list of TagTypeListItem components.
 */
export function TagTypeList(): JSX.Element {
    // A context for updating the sidebar whenever another component updates tags or tag types
    const updateSidebar = useContext(UpdateSidebarContext);
    // The list of tag types, formatted as an array of list items
    const [tagTypeList, setTagTypeList] = useState<Array<JSX.Element>>([]);

    useEffect(() => {
        generateTagTypeList(setTagTypeList);
    }, [updateSidebar?.updateSidebar]);

    return <ul>{tagTypeList}</ul>
}

// Gets all tag types and creates list items for them
async function generateTagTypeList(setTagTypeList: (val: Array<JSX.Element>) => void) {
    const response = await fetch("http://localhost:1339/tagTypes/all", { method: "GET" });
    if (response.ok) {
        const result: { tagTypes: TagType[] } = await response.json();
        setTagTypeList(result.tagTypes.map((tagType) => {
            return <TagTypeListItem tagType={tagType} />
        }));
    }
}