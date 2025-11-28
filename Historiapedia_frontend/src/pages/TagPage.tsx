import { JSX, useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DeleteTagButton } from "../components/tag_components/DeleteTagButton";
import { UpdateTagForm } from "../components/tag_components/UpdateTagForm";
import "../styles/TagPage.css"
import { UserContext } from "../contexts/UserContext";

/**
 * The page for a specific tag. Displays all articles which have a that tag as links to those articles.
 * @param tagName a url parameter referring to the name of the tag to which the page refers.
 */
export function TagPage(): JSX.Element {
    const { tagName } = useParams();
    const [articlesList, setArticleList] = useState<Array<JSX.Element>>([]);
    const loggedInUser = useContext(UserContext);
    useEffect(() => {
        if (tagName)
            getArticlesByTag(tagName, setArticleList);
    }, [tagName]);

    return <main>
        <h1>{tagName}</h1>
        <ul>{articlesList}</ul>

        {tagName && loggedInUser.user && loggedInUser.user.role == "admin" && <>
            <UpdateTagForm tagName={tagName} />
            <DeleteTagButton tagName={tagName} />
        </>}
    </main>
}

// constructs the links to articles which have the relevant tag
async function getArticlesByTag(tagName: string, setArticleList: (val: Array<JSX.Element>) => void) {
    const response = await fetch(`http://localhost:1339/contentPages/byTag/${tagName}`, { method: "GET" });
    const result: { articles: Array<{ title: string }> } = await response.json();
    setArticleList(result.articles.map((article) => {
        return <li key={article.title}><Link to={`/page/${article.title}`}>{article.title}</Link></li>
    }));
}