import { JSX } from "react";
import { ContentPage } from "../../interfaces/ContentPage";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCookies } from "react-cookie";

/**
 * `UpdateArticleForm` component that renders a form allowing users to update the fields of an existing article.
 * 
 * The form supports editing the article's title, paragraphs, image URLs, and tags. It uses the initial article
 * data as default values and only submits modified values. Upon successful update, the user is redirected to the updated article's page.
 *
 * @component
 * @param {Object} props - Component props
 * @param {ContentPage} props.article - The article object to be updated
 * 
 * @returns {JSX.Element} A form UI for updating the selected article
 *
 * @example
 * <UpdateArticleForm article={article} />
 */
export function UpdateArticleForm({ article }: { article: ContentPage }): JSX.Element {

    const [oldTitle,] = useState<string>(article.title);
    const [oldParagraphs,] = useState<string>(article.paragraphs);
    const [oldImages,] = useState<string[]>(article.images);
    const [oldTags,] = useState<string[] | null>(article.tags);
    const [newTitle, setNewTitle] = useState<string | null>(null);
    const [newParagraphs, setNewParagraphs] = useState<string | null>(null);
    const [newImages, setNewImages] = useState<string[] | null>(null);
    const [newTags, setNewTags] = useState<string[] | null>(null);
    const navigate = useNavigate();
    const [, setHoldCookie] = useCookies(["hold"]);


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();


        const requestOptions: RequestInit = {
            method: "PUT",
            body: JSON.stringify({
                originalTitle: oldTitle,
                title: newTitle ?? oldTitle,
                paragraphs: newParagraphs ?? oldParagraphs,
                images: newImages ?? oldImages,
                tags: newTags ?? oldTags
            }),
            headers: {
                "Content-type": "application/json; charset=UTF-8",
            },
            credentials: "include"
        }
        try {
            const response = await fetch("http://localhost:1339/contentPages/updatedarticle", requestOptions);
            if (!response.ok)
                throw new Error()
            const result = await response.json();
            alert(`Successfully updated the article. redirecting to the ${result.title} page`);
            // remove the hold on the article
            fetch(`http://localhost:1339/holds`, { method: "DELETE", credentials: "include" });
            navigate(`/page/${result.title}`);
        } catch {
            alert("Failed to update article");
        }

    };
    const updateHoldCookie = () => {
        setHoldCookie("hold", oldTitle, { expires: new Date(Date.now() + 15 * 60000) });
    }

    return (
        <form onSubmit={handleSubmit} id="updateArticleForm">
            <label>
                <h3>Title:</h3>
                <input
                    type="text"
                    value={newTitle ?? oldTitle}
                    onChange={(e) => {
                        setNewTitle(e.target.value);
                        updateHoldCookie();
                    }}
                />
            </label>
            <br />
            <label>
                <h3>Paragraphs:</h3>
                <textarea rows={5} cols={50}
                    value={newParagraphs ?? oldParagraphs}
                    onChange={(e) => {
                        setNewParagraphs(e.target.value);
                        updateHoldCookie();
                    }}
                />
            </label>
            <br />
            <label>
                <h3>Images:</h3>
                {(newImages ?? oldImages).map((img: string, index: number) => (
                    <div key={index}>
                        <input
                            type="text"
                            value={img}
                            onChange={(e) => {
                                const updated = [...(newImages ?? oldImages)];
                                updated[index] = e.target.value;
                                setNewImages(updated);
                                updateHoldCookie();
                            }}
                        />
                        <button type="button" onClick={() => {
                            const updated = [...(newImages ?? oldImages)];
                            updated.splice(index, 1);
                            setNewImages(updated);
                            updateHoldCookie();
                        }}>Remove</button>
                    </div>
                ))}
                <button type="button" onClick={() => {
                    setNewImages([...(newImages ?? oldImages), ""]);
                    updateHoldCookie();
                }}>Add Image</button>
            </label>
            <br />
            <label>
                <h3>Tags (comma-separated):</h3>
                <input
                    type="text"
                    defaultValue={(oldTags ?? []).join(", ")}
                    onChange={(e) => {
                        const tagsArray = e.target.value.split(",").map(tag => tag.trim()).filter(Boolean);
                        setNewTags(tagsArray);
                        updateHoldCookie();
                    }}
                />
            </label>
            <br />
            <button type="submit" className="create">Update Article</button>
        </form>

    )
}
