import { JSX, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { LoggedInContext } from "../contexts/LoggedInContext";
import { UserContext } from "../contexts/UserContext";

/**
 * A button which either redirects the user to the signin/up page or logs them out depending on the value of the LoggedInContext.
 * Logging out sets the UserContext to null and LoggedInContext to false, and navigates them to the home route ("/").
 * A logout also release any editing holds a user may have had on any articles they were editing.
 * @returns a logout button if LoggedInContext is true, otherwise a login/signup button.
 */
export function LoginButton(): JSX.Element {
    const loggedIn = useContext(LoggedInContext);
    const loggedInUser = useContext(UserContext);
    const navigate = useNavigate();
    const navToLogin = () => {
        navigate("/login");
    }
    const handleLogout = async () => {
        // remove the hold on the article
        await fetch(`http://localhost:1339/holds`, { method: "DELETE", credentials: "include" });
        // then logout
        await fetch("http://localhost:1339/session/logout", { method: "GET", credentials: "include" });
        loggedIn.setIsLoggedIn(false);
        loggedInUser.setUser(null);
        navigate("/");
    }

    return <> {loggedIn.isLoggedIn ?
        <button id="logout" onClick={handleLogout}>Logout</button> :
        <button onClick={navToLogin} className="create">Login/Signup</button>}
    </>

}