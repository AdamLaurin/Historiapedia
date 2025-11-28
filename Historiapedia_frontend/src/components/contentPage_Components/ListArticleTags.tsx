import { JSX } from "react";

/**
 * `ListArticlesTags` component that displays a list of tags.
 * 
 * It takes an array of strings (tags) and renders each one as an item in an unordered list.
 *
 * @component
 * @param {Object} props - The component props.
 * @param {string[]} props.tags - An array of tag strings to be displayed.
 * @returns {JSX.Element} A JSX element that renders a list of tags.
 *
 * @example
 * <ListArticlesTags tags={["history", "vehicles", "technology"]} />
 */
export function ListArticlesTags({tags}: {tags:string[] }):JSX.Element {
    return (
        <div>
            <h2>All tags</h2>
            <ul>
                {tags.map((tag: string) => (
                    <li key={tag}>
                        {tag}
                    </li>
                ))}
            </ul>
        </div>
    );
}