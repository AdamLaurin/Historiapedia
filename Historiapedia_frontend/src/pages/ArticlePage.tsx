import { JSX, useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ContentPage } from "../interfaces/ContentPage";
import { ListArticlesTags } from "../components/contentPage_Components/ListArticleTags";
import { DeleteArticle } from "../components/contentPage_Components/DeleteArticle";
import { useCookies } from "react-cookie";
import { ListArticleImages } from "../components/contentPage_Components/ListArticleImages";
import { LoggedInContext } from "../contexts/LoggedInContext";

/**
 * `ArticlePage` component that displays the full content of a single article.
 * 
 * It fetches the article based on the `articletitle` parameter from the route and shows
 * the article title, content, images, and tags. If the user is logged in (determined via context),
 * additional controls for updating and deleting the article are rendered.
 * 
 * Additionally, this component stores a recent-view history in browser cookies,
 * updating the list of recently visited articles.
 *
 * @component
 * @returns {JSX.Element} A full page view of an individual article.
 *
 * @example
 * <ArticlePage />
 *
 * @remarks
 * - Uses the `useParams` hook from React Router to get the `articletitle`.
 * - Uses `react-cookie` to store and manage recently viewed articles.
 * - If the user is logged in (`LoggedInContext`), shows buttons for editing and deleting the article.
 * - If not logged in, only shows the article content.
 */
export function ArticlePage(): JSX.Element {
    
    
    const {articletitle}=useParams<{articletitle:string}>();
    const [cookies, setCookie] = useCookies(['recent']);
    const loggedIn = useContext(LoggedInContext);    
    const [article,setArticle] = useState<ContentPage | null>();
    useEffect(() => {
        async function fetchArticle() {
            try {
                const response = await fetch(`http:///localhost:1339/contentPages/${articletitle}`);
                if (!response.ok) {
                    setArticle(null);
                    return;
                }

                const data = await response.json();

                setArticle(data);

                if(articletitle) {
                    const recent = cookies.recent ? cookies.recent.split(",") : [];

                    // Remove if it already exists to avoid duplication
                    const filteredPages = recent.filter((title: string) => title !== articletitle);

                    // Add to beginning
                    filteredPages.unshift(articletitle);

                    // Limit to 5
                    const updatedPages = filteredPages.slice(0, 5);

                    setCookie("recent", updatedPages.join(","),{maxAge: 7 * 24 * 60 * 60 * 1000});
                }
            } catch(error) {
                console.error("Failed to fetch article:", error);
                setArticle(null)
            }
            
        }

        if (articletitle) {
            fetchArticle();
        }
    },[articletitle,cookies.recent,setCookie]);
    
    if(!article) {
        return <main>
            <div>
                Loading Article
            </div>
        </main>
    }
    if (loggedIn.isLoggedIn) {
        return (
            <main className="articleStuff">
                <div>
                    <h1>{article.title}</h1>
                    {/* favorite button */}
                </div>
                
                <h3>
                    {article.paragraphs}
                </h3>
                { /* Maybe implement a carousel for images */ }
                <ListArticleImages images={article.images} />
                <Link to={`/page/${article.title}/updated`}>
                    <button>Update Article</button>
                </Link>
                <ListArticlesTags tags={article.tags} />
                <DeleteArticle article = {article}/>
            </main>
        )
    } else {
        return (
            <main className="articleStuff">
                <div>
                    <h1>{article.title}</h1>
                    {/* favorite button */}
                </div>
                
                <h3>
                    {article.paragraphs}
                </h3>
                { /* Maybe implement a carousel for images */ }
                <ListArticleImages images={article.images} />
                {/* <Link to={`/page/${article.title}/updated`}>
                    <button>Update Article</button>
                </Link> */}
                <ListArticlesTags tags={article.tags} />
                {/* <DeleteArticle article = {article}/> */}
            </main>
        )
    }
}

