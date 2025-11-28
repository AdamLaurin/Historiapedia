import { JSX } from "react";
import { useNavigate } from "react-router-dom";

/**
 * `NewArticleNavButton` component that renders a button to navigate to the "New Article" page.
 *
 * When clicked, it redirects the user to the `/page/new` route using the `useNavigate` hook from `react-router-dom`.
 *
 * @component
 * @returns {JSX.Element} A JSX element rendering a styled button for navigating to the article creation page.
 *
 * @example
 * <NewArticleNavButton />
 */
export function NewArticleNavButton(): JSX.Element {
    const navigate = useNavigate();
    const navigateNewArticlePage = () => {
        navigate("/page/new");
    }

    return <button onClick={navigateNewArticlePage} className="create">
        New Article
    </button>
}