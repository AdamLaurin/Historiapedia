import { useNavigate } from "react-router-dom";
import { ContentPage } from "../../interfaces/ContentPage";
import { JSX } from "react";

/**
 * Props for the `DeleteArticle` component.
 *
 * @interface DeleteArticleProps
 * @property {ContentPage} article - The content article to be deleted.
 */
interface DeleteArticleProps {
    article: ContentPage;
}

/**
 * `DeleteArticle` component that renders a button to delete a given content article.
 * When clicked, it confirms the action with the user, sends a DELETE request to the backend,
 * and navigates back to the list of all pages upon success.
 *
 * @component
 * @param {DeleteArticleProps} props - The props object.
 * @param {ContentPage} props.article - The content page object to delete.
 * 
 * @returns {JSX.Element} A button element that triggers the article deletion process.
 *
 * @example
 * <DeleteArticle article={someContentPage} />
 */
export function DeleteArticle({ article }: DeleteArticleProps): JSX.Element {
    const navigate = useNavigate();

    const handleDelete = async () => {
        if (!article) {
            return;
        }

        const confirm = window.confirm(`Are you sure you want to delete "${article.title}"?`);
        if (!confirm) {
            return;
        }

        try {
            const result = await fetch("http://localhost:1339/contentPages/removed", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ title: article.title }),
                credentials: "include"
            });

            if (result.ok) {
                alert("Article deleted successfully");
                navigate("/page/allPages");
            } else {
                const errMessage = await result.text();
                alert("Failed to delete:" + errMessage);
            }
        } catch (err) {
            console.error(err);
        }
    }

    return (
        <button onClick={handleDelete} className="delete" >
            Delete!
        </button>
    );

}
