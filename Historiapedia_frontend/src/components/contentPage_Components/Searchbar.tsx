import { JSX,useRef } from "react";
import { useNavigate } from "react-router-dom";

/**
 * `Searchbar` component that provides a simple input field and button
 * for navigating to a specific content page by its title.
 *
 * Users can enter a page title into the input field and submit the form to be redirected
 * to the corresponding page route (e.g., `/page/{title}`).
 *
 * If the input is empty when submitted, an alert is displayed indicating no pages were found.
 *
 * @component
 * @returns {JSX.Element} A JSX element rendering a search form.
 *
 * @example
 * <Searchbar />
 */
export function Searchbar(): JSX.Element {
    const navigate = useNavigate();
    const titleRef = useRef<HTMLInputElement>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (titleRef.current?.value) {
            navigate(`/page/${titleRef.current?.value}`)
        } else {
            alert("no pages were found!");
        }
    }

    return (
        <div id="searchbar">
            <form onSubmit={handleSubmit}>
                <input id="searchInput" type="text" placeholder="search..." ref={titleRef} />
                <button>Search</button>
            </form>
        </div>
    );
}
