import { JSX, useContext } from "react";
import { Navbar } from "./Navbar";
import { NewArticleNavButton } from "./contentPage_Components/NewArticleNavButton";
import { Searchbar } from "./contentPage_Components/Searchbar";
import { LoginButton } from "./LoginButton";
import { UserContext } from "../contexts/UserContext";
import { useNavigate } from "react-router-dom";

/**
 * A header with a search bar, a navbar, a button for logging in or out, and a button to create a new article if the user has permission.
 * Uses UserContext to determine whether the user can see the new article button based on the user's role.
 * @returns a header element.
 */
export function Header(): JSX.Element {
    const loggedInUser = useContext(UserContext);
    const navigate = useNavigate();
    const goToUserPage = () => {
        navigate(`/user/${loggedInUser.user?.name}`);
    }

    return (
        <header>
            <div className="mainHead">
                {(loggedInUser.user && ["admin", "editor"].includes(loggedInUser.user.role)) ?
                    <div id="headerLeftCorner">
                        <img id="historipediaIcon" src="public/images/historipedia.ico"  width={90}/>
                        <NewArticleNavButton /> 
                    </div>:
                    <img id="historipediaIcon" src="public/images/historipedia.ico"  width={90}/>}
                <Searchbar />
                <div>
                    {loggedInUser.user && <button onClick={goToUserPage}>User Page</button>}
                    <LoginButton />
                </div>
            </div>
            <Navbar />
        </header>
    )
}