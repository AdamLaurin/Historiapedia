import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { JSX } from "react";
import { ContentPage } from "../../interfaces/ContentPage";

/**
 * `AddArticleForm` component that renders a form for creating a new content page (article).
 * It collects the article's title, paragraphs, image URLs, and tags, then submits the data to a backend API.
 * Upon successful submission, it updates the parent component's state and navigates to the newly created article's page.
 *
 * @component
 * @param {Object} props - Component props.
 * @param {(val: ContentPage) => void} props.setAdded - Callback function to update the parent state with the newly added article.
 *
 * @returns {JSX.Element} A form UI for inputting new article details and submitting them.
 *
 * @example
 * <AddArticleForm setAdded={setArticle} />
 */
export function AddArticleForm({ setAdded }: { setAdded: (val: ContentPage) => void }): JSX.Element {
    const [newTitle, setNewTitle] = useState<string>("");
    const [newParagraphs, setNewParagraphs] = useState<string>("");
    const [newImages, setNewImages] = useState<string[]>([]);
    const [newTags, setNewTags] = useState<string[]>([]);

    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const requestOptions: RequestInit = {
            method: "POST",
            body: JSON.stringify({
                title: newTitle,
                paragraphs: newParagraphs,
                images: newImages,
                tags: newTags
            }),
            headers: {
                "Content-type": "application/json; charset=UTF-8",
            },
            credentials: "include"
        };
        try {
            const response = await fetch("http://localhost:1339/contentPages/new", requestOptions);
            const result = await response.json();
            setAdded(result);
            alert(`Successfully added the article. redirecting to the ${result.title} page`);
            navigate(`/page/${result.title}`);
        } catch {
            alert("Failed to add article");
        }

    };

    return (
        <form onSubmit={handleSubmit} id="addArticleForm">
            <label>
                Title:
                <br/>
                <input
                    type="text"
                    value={newTitle}
                    id="articleName"
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                />
            </label>
            <br/>
            <label>
                Paragraphs:
                <br/>
                <textarea rows={10} cols={50}
                    value={newParagraphs}
                    id="articleParagraph"
                    onChange={(e) => setNewParagraphs(e.target.value)}
                    required
                />
            </label>
            <br/>
            <label>
                Images:
                <br/>
                {newImages.map((img, index) => (
                    <div key={index}>
                        <input
                            type="text"
                            value={img}
                            onChange={(e) => {
                                const updated = [...newImages];
                                updated[index] = e.target.value;
                                setNewImages(updated);
                            }}
                        />
                        <button type="button" onClick={() => {
                            const updated = [...newImages];
                            updated.splice(index, 1);
                            setNewImages(updated);
                        }}>Remove</button>
                    </div>
                ))}
                <button type="button" onClick={() => setNewImages([...newImages, ""])}>Add Image</button>
            </label>
            <br/>
            <label>
                Tags (comma-separated):
                <br/>
                <input
                    type="text"
                    id="articleTags"
                    onChange={(e) => {
                        const tagsArray = e.target.value.split(",").map(tag => tag.trim()).filter(Boolean);
                        setNewTags(tagsArray);
                    }}
                />
            </label>
            <br/>
            <button type="submit" className="create">Add Article</button>
        </form>
    );
}
