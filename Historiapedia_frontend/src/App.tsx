
import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { MainLayout } from './layouts/MainLayout'
import { SideBarPage } from './layouts/SideBarPage'
import { TagPage } from './pages/TagPage'
import { ErrorPage } from './pages/ErrorPage'
import { AllArticles } from './pages/AllArticles'
import { ArticlePage } from './pages/ArticlePage'
import { UpdateArticle } from './components/contentPage_Components/UpdateArticle'
import { AddArticle } from './components/contentPage_Components/AddArticle'
import { TagTypePage } from './pages/TagTypePage'
import { CreateTagOrTypePage } from './pages/CreateTagOrTypePage'
import { Home } from './pages/Home'
import { AboutUs } from './pages/AboutUs'
import { useEffect, useState } from 'react'
import { LoggedInContext } from './contexts/LoggedInContext'
import { LoginSignUp } from './pages/LoginSignup'

import { UserContext } from './contexts/UserContext'
import { UserPage } from './pages/userProfile'

async function getSessionUser(setUser: (val: { name: string, role: string }) => void) {
  const response = await fetch("http://localhost:1339/session/user", { method: "GET", credentials: "include" });
  if (response.ok) {
    const result = await response.json();
    setUser({ name: result.name, role: result.role });
  }
}




function App() {
  async function checkForLoggedIn() {
    try {
      /** Call auth, passing cookies to the back-end */
      const response = await fetch("http://localhost:1339/session/auth", { method: "GET", credentials: "include" });
      if (response.status === 200) {
        setIsLoggedIn(true);
        await getSessionUser(setUser);
      } else {
        setIsLoggedIn(false); // may be unnecessary, but do this just in case to be more secure
        setUser(null);
      }
    } catch {
      setIsLoggedIn(false);
      setUser(null);
    }
  }
  useEffect(() => {
    checkForLoggedIn();

    function handlePageHide() {
      // remove holds on any articles. "keepalive" ensures that the fetch is performed before the page closes.
      fetch(`http://localhost:1339/holds`, { method: "DELETE", credentials: "include", keepalive: true });
    }
    window.addEventListener("pagehide", handlePageHide);
    return () => window.removeEventListener("pagehide", handlePageHide);
  }, []);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<{ name: string, role: string } | null>(null);

  return (
    <>
      <LoggedInContext.Provider value={{ isLoggedIn, setIsLoggedIn }}>
        <UserContext.Provider value={{ user, setUser }}>
          <Routes>
            <Route path="/" element={<MainLayout />} >
              <Route index element={<Navigate to="page/home" />} />
              <Route path="page" element={<SideBarPage />}>
                {/* All pages with the side bar go in here */}
                <Route path="home" element={<Home />} />
                <Route path="about" element={<AboutUs />} />
                <Route path="createTagOrType" element={<CreateTagOrTypePage />} />
                <Route path="tag/:tagName" element={<TagPage />} />
                <Route path="allPages" element={<AllArticles />} />
                <Route path=":articletitle" element={<ArticlePage />} />
                <Route path=":articletitle/updated" element={<UpdateArticle />} />
                <Route path="new" element={<AddArticle />} />
                <Route path="tagType/:tagTypeName" element={<TagTypePage />} />
              </Route>
              {/* user pages will be out here since they don't have the sidebar layout */}
              <Route path="user/:name" element={<UserPage />} />
              <Route path="login" element={<LoginSignUp />} />
              <Route path="*" element={<ErrorPage />} />
            </Route>
          </Routes>
        </UserContext.Provider>
      </LoggedInContext.Provider>
    </>
  )
}

export default App
