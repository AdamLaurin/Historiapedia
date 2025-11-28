import { JSX } from "react";

export function AboutUs(): JSX.Element {
    return <main>
        <div id="aboutUsContent">
            <h4>Create by Adam Laurin, Leon Mogilny, and Jake Guitard Lacasse</h4>

            <p>This project was inspired by our collective interest in history. We wanted to create an encyclopedia type of website (think Wikipedia or Encyclopedia Britanica)
                which would contain pages about various topics related to history. Because each of our individual historical interests differ slightly, we also wanted to be
                able to separate articles based on topics/categories and want it to be easy for a user interested in specific topics to be able to select one topic and see the
                articles associated with it.</p>

            <p>In the vein of something like Wikipedia, we also thought it could be valuable to have certain users be able to update and edit pages as well. But we conceive of
                it as being less open to anyone to edit, so editing permissions are not given by default just because a user has a profile. This ensures some level of
                moderation and oversight as to the quality of the content. Nonetheless, anyone can view the articles.</p>
        </div>
    </main>
}