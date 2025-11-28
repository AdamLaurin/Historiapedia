import { JSX, useContext } from "react";
import { UserContext } from "../contexts/UserContext";

export function Home(): JSX.Element {
    const loggedInUser = useContext(UserContext);
    return <main>
        <div id="welcomeMessage">    
            <h1>Welcome to Historiopedia{loggedInUser.user ? ' ' + loggedInUser.user.name : ''}!</h1>

            <p>This is your one stop shop for all sorts of articles on topics related to history, easily searchable by topic!</p>
            <p>As you can see, our selection is still in its infancy. If you want to create and edit articles and help contribute
                to this project, apply now for editor status. Otherwise, enjoy learning!</p>
        </div>
    </main>
}