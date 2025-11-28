import { JSX, useEffect, useState } from "react";
import { ListArticles } from "../components/contentPage_Components/ListArticles";
import { ContentPage } from "../interfaces/ContentPage";

/**
 * `AllArticles` component that retrieves and displays a list of all available articles.
 * 
 * On component mount, it fetches article data from the backend and stores the results in local state.
 * It then renders the list using the `ListArticles` component.
 *
 * @component
 * @returns {JSX.Element} The main section containing the list of all articles.
 *
 * @example
 * <AllArticles />
 */
export function AllArticles(): JSX.Element {
    const [entries, setEntries] = useState<ContentPage[]>([]);

    useEffect(() => {
        callGetAllArticles(setEntries);
    },[]);

    return <main className="articleStuff">
        <ListArticles entries={entries}/>
    </main>
}

/**
 * Helper function that fetches all articles from the backend API and updates the state using the provided setter.
 *
 * @async
 * @function
 * @param {(val: ContentPage[]) => void} setEntries - Function to update the state with the fetched article entries.
 * 
 * @returns {Promise<void>}
 *
 * @example
 * callGetAllArticles(setEntries);
 */
async function callGetAllArticles(setEntries: (val: ContentPage[]) => void) {
    const response = await fetch("http://localhost:1339/contentPages/all", {method: "GET"});
    const result = await response.json();
    setEntries(result);
}