import { BrowserRouter, Route, Routes, Outlet } from "react-router-dom";
import { useState } from "react";
import  Home  from "./pages/Home.jsx";
import  TaskList  from "./pages/Task.jsx";
import { Authentication } from "./pages/Authentication.jsx";
import { Navbar } from "./components/Navbar.jsx";
import { GoogleOAuthProvider } from "@react-oauth/google";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

//function to call navbar at the top of the screen (this usually overlapped with the main body but applied gap at the top of main body)
function WebsiteLayout({ showNavbar }) {
  return (
    <div className="app-shell">
      {showNavbar && <Navbar />}
      <main className="app-main">
        <Outlet/>
      </main>
    </div>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)
  const [calendarData, setCalendarData] = useState(null)

  const handleAuthenticated = (profile) => {
    setUser(profile)
    setIsCalendarOpen(false)
  }

  const handleCloudConnected = (connection) => {
    setCalendarData(connection)
    setIsCalendarOpen(true)
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || ""}>
      <BrowserRouter>
        <Routes>  
          <Route element={<WebsiteLayout showNavbar={Boolean(user && isCalendarOpen)} />}>
            <Route
              path="/"
              element={
                !user ? (
                  <Authentication onAuthenticated={handleAuthenticated} />
                ) : isCalendarOpen ? (
                    <Home calendarData={calendarData} />
                ) : (
                  <Authentication
                    user={user}
                    onComplete={handleCloudConnected}
                  />
                )
              }
            />
            <Route
              path="/tasks"
              element={
                !user ? (
                  <Authentication onAuthenticated={handleAuthenticated} />
                ) : isCalendarOpen ? (
                    <TaskList calendarData={calendarData} />
                ) : (
                  <Authentication
                    user={user}
                    onComplete={handleCloudConnected}
                  />
                )
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </GoogleOAuthProvider>
  )
}


export default App;
