import { JSX } from "react";
import { LoginForm } from "../components/LoginForm";
import { SignUpForm } from "../components/SignUpForm";

export function LoginSignUp(): JSX.Element {
    return <main>
        <LoginForm />
        <SignUpForm />
    </main>
}