import { NavLink, useLocation } from "react-router-dom";

export function Navbar() {
    const { pathname } = useLocation();
    const isTasksPage = pathname === "/tasks";
    const destination = isTasksPage
        ? { name: "Calendar", href: "/" } //having two differnet state of TasksPage depending on what page is shown
        : { name: "Tasks", href: "/tasks" }; //href (destination) (/) is main, (/tasks) is taskpage.

    return (
        <nav className="site-nav">
            <div className="container nav-row">
                <NavLink
                    className="brand-link"
                    to="/"
                >
                    <span className="brand-text">
                        <span className="brand-highlight" /*Logo to the right */>Planned</span>{" "}
                        Calendar
                    </span>
                </NavLink>

                <div className="nav-actions">
                    <div className="nav-links">
                        <NavLink
                            to={destination.href} //Destination depends on the function above!
                            className="nav-link"
                        /* Destination name becomes the button*/>
                            {destination.name} 
                        </NavLink >
                    </div>
                </div>
            </div>
        </nav>
    );
}
