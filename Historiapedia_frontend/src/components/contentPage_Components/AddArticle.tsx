
import { JSX, useState } from "react";
import { AddArticleForm } from "./AddArticleForm";
import { ContentPage } from "../../interfaces/ContentPage";
import { useNavigate } from "react-router-dom";

/**
 * `AddArticle` component responsible for rendering the form to add a new article (content page).
 * Once an article is successfully added, it navigates the user to the newly created article's detail page.
 *
 * @component
 * @example
 * return <AddArticle />;
 *
 * @returns {JSX.Element} A JSX element that renders the article creation form or redirects after creation.
 */
export function AddArticle(): JSX.Element {
    const [added,setAdded] = useState<ContentPage>();
    const navigate = useNavigate();
    return (
        <main>
            <>
                {added?
                    navigate(`/page/${added.title}`)
                :
                    <AddArticleForm setAdded={setAdded}/>
                }
            </>
        </main>
        
    )
}