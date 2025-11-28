import { JSX, useState, useEffect, useContext, useRef } from "react";
import { UpdateArticleForm } from "./UpdateArticleForm";
import { useNavigate, useParams } from "react-router-dom";
import { ContentPage } from "../../interfaces/ContentPage";
import { UserContext } from "../../contexts/UserContext";

/**
 * `UpdateArticle` component that fetches and displays the details of a specific article
 * based on the `articletitle` parameter from the URL. It provides an interface for updating the article.
 *
 * This component handles loading and error states while fetching the article data.
 * Once the article is successfully retrieved, it renders the `UpdateArticleForm` for making edits.
 *
 * @component
 * @returns {JSX.Element} A JSX element displaying either a loading message, error message, or the update form.
 *
 * @example
 * // Rendered via route such as: /page/update/:articletitle
 * <UpdateArticle />
 */
export function UpdateArticle(): JSX.Element {
    const { articletitle } = useParams<{ articletitle: string }>();
    const [article, setArticle] = useState<ContentPage | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const loggedInUser = useContext(UserContext);
    const navigate = useNavigate();
    const timeout = useRef<NodeJS.Timeout | null>(null);


    useEffect(() => {
        const pingTimerMinutes = 5;

        // Setup the timer for regular pings to update or end the article hold on the backend
        async function holdPing() {
            const response = await fetch(`http://localhost:1339/holds/${articletitle}/${loggedInUser.user?.name}`, { method: "GET", credentials: "include" });
            if (response.ok) {
                // will ping again in 5 minutes
                if (timeout.current)
                    clearTimeout(timeout.current);
                timeout.current = setTimeout(holdPing, pingTimerMinutes * 60000);
            } else {
                alert("Your hold on the article has expired.");
                navigate(`/page/${articletitle}`);
            }
        };

        async function fetchArticle() {
            try {
                // Check hold status before loading the page
                const requestParameters: RequestInit = {
                    method: "POST",
                    body: JSON.stringify({
                        article: articletitle,
                        user: loggedInUser.user?.name
                    }),
                    headers: {
                        "Content-type": "application/json; charset=UTF-8"
                    },
                    credentials: "include"
                };
                const response = await fetch("http://localhost:1339/holds", requestParameters);
                if (response.ok) {
                    const res = await fetch(`http://localhost:1339/contentPages/${encodeURIComponent(articletitle!)}`);
                    if (!res.ok) {
                        throw new Error("Article not found");
                    }
                    const data = await res.json();
                    setArticle(data);
                    setError(null);

                    // Start the timer for regular pings every 5 minutes.
                    if (timeout.current)
                        clearTimeout(timeout.current);
                    timeout.current = setTimeout(holdPing, pingTimerMinutes * 60000);
                } else if (response.status == 401) {
                    setError("someone else is editing this article. Please try again later.");
                } else {
                    setError((await response.json()).message);
                }
            } catch (err: unknown) {
                if (err instanceof Error) {
                    setError(err.message || "Unknown error");
                }

            } finally {
                setLoading(false);
            }
        }

        if (articletitle) {
            fetchArticle();
        }

        // Cleanup timeout to prevent memory leak when unmount component
        return () => {
            if (timeout.current)
                clearTimeout(timeout.current);
        };
    }, [articletitle, loggedInUser.user, navigate]);


    if (loading) return <p>Loading...</p>;
    if (error) return <p>Error: {error}</p>;
    if (!article) return <p>Article not found.</p>;

    return (
        <main>
            <h2>Update Article: {article.title}</h2>
            <UpdateArticleForm article={article} />
        </main>
    );
}