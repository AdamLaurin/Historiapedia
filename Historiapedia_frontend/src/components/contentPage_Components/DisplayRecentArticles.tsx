import { Link } from "react-router-dom";
import { useCookies } from "react-cookie";
import {JSX } from "react";

/**
 * `DisplayRecentArticles` component that displays a list of recently viewed articles,
 * retrieved from browser cookies. Each article title is displayed as a link to its respective page.
 * 
 * It expects a cookie named `recent` that contains a comma-separated list of article titles.
 * If no such cookie exists or the list is empty, a message indicating no recent activity is shown.
 * 
 * @component
 * @returns {JSX.Element} A component showing recent articles from cookies, or a fallback message.
 *
 * @example
 * <DisplayRecentArticles />
 */
export function DisplayRecentArticles(): JSX.Element {
    const [cookies,] = useCookies(['recent']);

    const recent = cookies.recent ? cookies.recent.split(",") : []
    return (
        <div>
            <h2>Recent Activity</h2>
            <ul className="recentArticles">
                {recent?
                recent.map((articleTitle: string) => (
                    <li className="recentArticleEntries" key={articleTitle}>
                        <Link to={`/page/${articleTitle}`}>
                            {articleTitle}
                        </Link>
                    </li>
                ))
                :
                <h3>No recent activity</h3>}
            </ul>
        </div>
    );
}
