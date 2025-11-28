import { FormEvent, JSX, useContext, useRef } from "react";
import { LoggedInContext } from "../contexts/LoggedInContext";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../contexts/UserContext";

/**
 * A form which allows a user to sign up with a new account.
 * Upon valid creation, signs the user in, sets the UserContext to the logged in user and the LoggedInContext to true,
 * then navigates to the home route ("/").
 * @returns a form element with the class name "tagForm"
 */
export function SignUpForm(): JSX.Element {
    const username = useRef<HTMLInputElement>(null);
    const password = useRef<HTMLInputElement>(null);
    const email = useRef<HTMLInputElement>(null);

    const login = useContext(LoggedInContext);
    const userContext = useContext(UserContext);
    const navigate = useNavigate();

    const handleSignup = async (event: FormEvent) => {
        event.preventDefault();

        const requestParameters: RequestInit = {
            method: "POST",
            body: JSON.stringify({
                name: username.current?.value || '',
                username: username.current?.value || '',
                email: email.current?.value,
                password: password.current?.value || '',
                bio: ""
            }),
            headers: {
                "Content-type": "application/json; charset=UTF-8"
            },
            credentials: "include"
        };
        const response = await fetch(`http://localhost:1339/users`, requestParameters);
        if (response.ok) {
            await fetch(`http://localhost:1339/session/login`, requestParameters);
            alert("You have successfully created an account");
            login.setIsLoggedIn(true);
            getSessionUser();
            navigate("/");
        } else {
            alert(response.body);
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

    return <form className="tagForm" onSubmit={handleSignup}>
        <label>Sign Up</label>
        <input type="text" ref={username} placeholder="Username" />
        <input type="text" ref={email} placeholder="Email" />
        <input type="password" ref={password} />
        <input type="submit" />
    </form>
}