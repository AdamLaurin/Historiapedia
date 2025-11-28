import { FormEvent, JSX, useContext, useRef } from "react";
import { LoggedInContext } from "../contexts/LoggedInContext";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../contexts/UserContext";

/**
 * A form which allows a user to log in to an existing account given valid credentials.
 * Upon validation, sets the UserContext to the logged in user and the LoggedInContext to true,
 * then navigates to the home route ("/").
 * @returns a form element with the class name "tagForm"
 */
export function LoginForm(): JSX.Element {
    const username = useRef<HTMLInputElement>(null);
    const password = useRef<HTMLInputElement>(null);
    const login = useContext(LoggedInContext);
    const userContext = useContext(UserContext);
    const navigate = useNavigate();

    const handleLogin = async (event: FormEvent) => {
        event.preventDefault();
        // Check if username or password are null before sending to server, just to avoid unnecessary requests
        if (!username.current?.value || !password.current?.value) {
            alert("Error: enter a username and password to login");
            return
        }

        const requestParameters: RequestInit = {
            method: "POST",
            body: JSON.stringify({
                username: username.current?.value || '',
                password: password.current?.value || ''
            }),
            headers: {
                "Content-type": "application/json; charset=UTF-8"
            },
            credentials: "include"
        };
        const response = await fetch(`http://localhost:1339/session/login`, requestParameters);
        if (response.ok) {
            login.setIsLoggedIn(true);
            await getSessionUser();
            console.log("logged it!");
            navigate("/");
        }
        else {
            const result = await response.json();
            console.log("failure!");
            alert(result.message);
        }
    }
    const getSessionUser = async () => {
        const response = await fetch("http://localhost:1339/session/user", { method: "GET", credentials: "include" });
        const result = await response.json();
        if (response.ok) {
            userContext.setUser({ name: result.name, role: result.role });
        } else {
            alert(result.message);
        }
    }

    return <form className="tagForm" onSubmit={handleLogin}>
        <label>Login</label>
        <input id="loginUsername" type="text" ref={username} placeholder="Username" />
        <input id="loginPassword" type="password" ref={password} />
        <input id="loginSubmit" type="submit" />
    </form>
}