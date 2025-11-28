import { JSX } from "react";
import { ContentPage } from "../../interfaces/ContentPage";
import { Link } from "react-router-dom";

/**
 * `ListArticles` component that renders a list of article titles as clickable links.
 * 
 * It receives an array of `ContentPage` entries and maps each one to a list item that links to
 * the corresponding article's detail page, based on its title.
 *
 * @component
 * @param {Object} props - The component props.
 * @param {ContentPage[]} props.entries - An array of `ContentPage` objects representing articles to display.
 * @returns {JSX.Element} A JSX element rendering a list of article titles as links.
 *
 * @example
 * <ListArticles entries={[{ _id: "1", title: "History of Tanks", paragraphs: "...", images: [], tags: [] }]} />
 */
export function ListArticles({entries}: {entries:ContentPage[] }):JSX.Element {
    return (
        <div>
            <h1>All Articles</h1>
            <ul className="allArticles">
                {entries.map((entry) => (
                    <li className="articleEntries" key={entry._id}>
                        <Link to={`/page/${entry.title}`}>
                            {entry.title}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
