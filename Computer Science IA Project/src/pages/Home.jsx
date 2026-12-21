import CalendarPage from "../components/CalendarPage.jsx";
import { useState, useEffect } from "react";

//example pre-set tasks, cap locks for actual task array!
const TASKS = [
    {
        id: 1,
        title: "Example Task #1",
        description: "Description of example task, should only hold up to 25 words. Description of example task, should only hold up to 25 words. yes Description of example task, should only hold up to 25 words.",
        deadline: "2026-12-31T23:59:59+07:00",
        deadlineLabel: "31 Dec 2026, 23:59",
    },
    {
        id: 2,
        title: "Example Task #2",
        description: "Description of example task, should only hold up to 25 words. Description of example task, should only hold up to 25 words. yes Description of example task, should only hold up to 25 words.",
        deadline: "2026-12-30T23:59:59+07:00",
        deadlineLabel: "30 Dec 2026, 23:59",
    },
    {
        id: 3,
        title: "Example Task #3",
        description: "Description of example task, should only hold up to 25 words. Description of example task, should only hold up to 25 words. yes Description of example task, should only hold up to 25 words.",
        deadline: "2026-12-29T23:59:59+07:00",
        deadlineLabel: "29 Dec 2026, 23:59",
    },
];

//Constant for calculating deadline time. Return if passed, and output in days, hours, minutes and seconds
const calculateTimeLeft = (deadline) => {
    const difference = deadline - Date.now();

    if (difference <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    }

    return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / (1000 * 60)) % 60),
        seconds: Math.floor((difference / 1000) % 60),
    };
};

//constant on outputing deadline time
const formatTimeLeft = ({ days, hours, minutes, seconds }) =>
    `${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;

//home function (main)
function Home({ calendarData }) {
    const [timeLeft, setTimeLeft] = useState(() =>
        Object.fromEntries(
            TASKS.map((task) => [task.id, calculateTimeLeft(new Date(task.deadline).getTime())]),
        ),
    );

    useEffect(() => {
        const updateTimeLeft = () => {
            setTimeLeft(
                Object.fromEntries(
                    TASKS.map((task) => [
                        task.id,
                        calculateTimeLeft(new Date(task.deadline).getTime()),
                    ]),
                ),
            );
        };

        updateTimeLeft();
        const timer = setInterval(updateTimeLeft, 1000);

        return () => clearInterval(timer);
    }, []);

    return (
        <main className="container home-page">
            <div className="home-grid">
                <section className="task-column">
                    <p className="section-heading">
                        -   Upcoming Events   -
                    </p>
                    {TASKS.map((task, index) => ( //Loop through TASKS array and outputing the html code below as many time as the loop
                        <div key={task.id}>
                            <section className="upcoming-task">
                                <div className="task-row">
                                    <div>
                                        <h2 className="task-title">
                                            {task.title}
                                        </h2>
                                        <p className="task-description upcoming-description">
                                            Description of example task, should only hold up to 25 words.
                                            Description of example task, should only hold up to 25 words. yes
                                            Description of example task, should only hold up to 25 words.
                                        </p>
                                        <div className="task-meta">
                                            <p>
                                                Time left: {formatTimeLeft(timeLeft[task.id])}
                                            </p>
                                            <p className="task-deadline">
                                                Deadline: {task.deadlineLabel}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </section>
                            {index < TASKS.length - 1 && (//Create a horizontal line below. UNLESS it's the last task  
                                <hr className="task-divider" />
                            )}
                        </div>
                    ))}
                </section>
                <section className="calendar-column">
                    <CalendarPage
                        initialEvents={calendarData?.events}
                        tasks={calendarData?.tasks}
                        firebaseSession={calendarData?.firebaseSession}
                        //Passing task, events and firebase session into the calendarpage.
                    />
                </section>
            </div>
        </main>
    );
}

export default Home;
