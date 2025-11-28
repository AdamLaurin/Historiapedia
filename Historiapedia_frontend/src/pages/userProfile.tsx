import { JSX, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { User } from "../interfaces/User"
import "../styles/UserPage.css"
import { DisplayRecentArticles } from "../components/contentPage_Components/DisplayRecentArticles";


export function UserPage(): JSX.Element {
    const { name } = useParams();
    const [user, setUser] = useState<User | null>(null);

    useEffect(() => {
        if (name){
            getUserDetails(name, setUser)
        }

    }, [name]);

    if(!user) 
        return <p>No user found</p>

    return <main>
        <div id="userLayoutTop">
            <div id="userContent">
                <h1>{user.name}</h1>
                <p>{user.email}</p>
                <p>{user.bio}</p>
            </div>
            <div id="userImage">
                <img src="https://placehold.co/400"/>
            </div>
        </div>
        <div id="userRecents">
            <DisplayRecentArticles/>
        </div>
    </main>
}

async function getUserDetails(name: string, setUser: (user: User) => void){
    const response = await fetch(`http://localhost:1339/users/find/${name}`, { method: "GET" });
    
    if (!response.ok){
        console.error(`Error fetching user: ${response.statusText}`)
        return
    }

    const user: User = await response.json();
    setUser(user);
}