import { JSX } from "react";
import { Link } from "react-router-dom";

/**
 * A navbar with three links. One to the home page, one to a page containing all articles, and one to the about us page.
 * @returns a nav element with the class name "navbar."
 */
export function Navbar(): JSX.Element {
    return <nav className="navbar">
        <Link to="/page/home">Home</Link>
        <Link to="/page/allPages">View All Pages</Link>
        <Link to="/page/about">About Us</Link>
    </nav>
}