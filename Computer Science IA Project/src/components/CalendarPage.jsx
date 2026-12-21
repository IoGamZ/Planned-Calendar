import { useEffect, useRef, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid"; //Using Fullcalendar 
import interactionPlugin from "@fullcalendar/interaction";
import { initialEvents } from "../data/calendarEvents.js";
import { initialTasks } from "../data/initialTasks.js";
import { savePlannerData } from "../data/firebaseCloud.js"; //Import for cloud storage possibly via JSON file

//Setting constant for ranking system
const SEVERITY_RANK = { High: 3, Medium: 2, Low: 1 };
const DIFFICULTY_RANK = { Challenging: 3, Moderate: 2, Easy: 1 };
const getDifficultyRank = (difficulty) => typeof difficulty === "number" ? difficulty : DIFFICULTY_RANK[difficulty] || 0;

const durationToMinutes = (duration = "") => {
    const parts = duration.split(":").map(Number);
    if (parts.some(Number.isNaN)) return Infinity;
    if (parts.length === 3) return parts[0] * 60 + parts[1] + parts[2] / 60;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return Number(duration) || Infinity;
};

const formatMinutes = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.round(minutes % 60);
    if (!hours) return `${remainingMinutes} min`;
    if (!remainingMinutes) return `${hours} hr`;
    return `${hours} hr ${remainingMinutes} min`;
};

const getRecommendations = (start, events, tasks) => {
    const dayEnd = new Date(start);
    dayEnd.setHours(22, 0, 0, 0);
    const nextEventStart = events
        .map((event) => new Date(event.start))
        .filter((eventStart) => eventStart > start && eventStart < dayEnd)
        .sort((a, b) => a - b)[0];
    const availableMinutes = Math.max(0, (nextEventStart || dayEnd) - start) / 60000;
    const recommendations = tasks
        .filter((task) => task.progress < 100)
        .map((task) => ({ ...task, durationMinutes: durationToMinutes(task.duration) }))
        .filter((task) => task.durationMinutes <= availableMinutes)
        .sort((a, b) =>
            (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0)
            || getDifficultyRank(b.difficulty) - getDifficultyRank(a.difficulty),
        );

    return { availableMinutes, recommendations };
};

function CalendarPage({ initialEvents: savedEvents, tasks: savedTasks, firebaseSession }) {
    const [events, setEvents] = useState(savedEvents ?? initialEvents);
    const [dialog, setDialog] = useState(null);
    const clickTimer = useRef(null);
    const saveQueue = useRef(Promise.resolve());
    const eventsRef = useRef(savedEvents ?? initialEvents);
    const tasks = savedTasks ?? initialTasks;

    useEffect(() => () => window.clearTimeout(clickTimer.current), []);

    const saveEvents = (nextEvents) => {
        eventsRef.current = nextEvents;
        setEvents(nextEvents);
        if (firebaseSession) {
            saveQueue.current = saveQueue.current
                .catch(() => {})
                .then(() => savePlannerData(firebaseSession.idToken, firebaseSession.uid, { events: nextEvents }))
                .catch((error) => console.error("Calendar could not be saved to Google Cloud.", error));
        }
    };

    const closeDialog = () => setDialog(null);

    const handleDateClick = (info) => {
        // Delay the first click so a second click can become the create action.
        if (clickTimer.current) {
            window.clearTimeout(clickTimer.current);
            clickTimer.current = null;
            setDialog({ type: "create", date: info.date });
            return;
        }
        clickTimer.current = window.setTimeout(() => {
            clickTimer.current = null;
            const { availableMinutes, recommendations } = getRecommendations(info.date, eventsRef.current, tasks);
            setDialog({ type: "recommend", date: info.date, availableMinutes, recommendations });
        }, 280);
    };

    const handleCreate = (event) => {
        event.preventDefault();
        const title = event.currentTarget.elements.title.value.trim();
        const description = event.currentTarget.elements.description.value.trim();
        if (!title) return;
        const start = new Date(dialog.date);
        const end = new Date(start.getTime() + 60 * 60 * 1000);
        saveEvents([...eventsRef.current, { id: crypto.randomUUID(), title, start, end, extendedProps: { description } }]);
        closeDialog();
    };

    const handleEventDrop = ({ event }) => {
        saveEvents(eventsRef.current.map((item) => item.id === event.id ? { ...item, start: event.start, end: event.end } : item));
    };

    return (
        <section className="calendar-shell">
            <FullCalendar
            //FullCalendar Configuration
                className="calendar-container"
                plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                initialView="timeGridWeek" 
                initialDate={new Date()}
                headerToolbar={
                    { 
                        left: "prev,next today", 
                        center: "title", 
                        right: "timeGridWeek,timeGridDay" 
                    }
                }
                events={events} 
                editable selectable={false} 
                eventLongPressDelay={400} dayMaxEvents allDaySlot={false}
                slotMinTime="00:00:00" 
                slotMaxTime="24:00:00"  
                height="min(600px, 80vh)"
                dateClick={handleDateClick} 
                eventClick={({ event }) => setDialog({ type: "details", event })} 
                eventDrop={handleEventDrop}
            />

            {dialog?.type === "recommend" && <Dialog title="Recommended tasks" onClose={closeDialog}>
                <p className="dialog-copy">
                    {formatMinutes(dialog.availableMinutes)} available from {dialog.date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.
                </p>
                {dialog.recommendations.length ? (
                    <div className="recommendation-list">
                        {dialog.recommendations.map((task) => (
                            <div className="recommendation-item" key={task.id}>
                                <div>
                                    <strong>{task.title}</strong>
                                    <p>{task.description || "No description yet."}</p>
                                </div>
                                <span>{formatMinutes(task.durationMinutes)} · {task.severity} · {task.difficulty}</span>
                            </div>
                        ))}
                    </div>
                ) : <p className="dialog-copy">No incomplete tasks fit in this free period.</p>}
                <div className="dialog-actions"><button className="secondary-button" onClick={closeDialog}>Close</button><button className="primary-button" onClick={() => setDialog({ type: "create", date: dialog.date })}>Create task</button></div>
            </Dialog>}

            {dialog?.type === "create" && <Dialog title="Create event" onClose={closeDialog}>
                <form onSubmit={handleCreate}>
                    <label>Title<input name="title" autoFocus placeholder="e.g. Study for biology" /></label>
                    <label>Description<textarea name="description" placeholder="Optional details" rows="3" /></label>
                    <div className="dialog-actions"><button type="button" className="secondary-button" onClick={closeDialog}>Cancel</button><button type="submit" className="primary-button">Add event</button></div>
                </form>
            </Dialog>}

            {dialog?.type === "details" && <Dialog title={dialog.event.title} onClose={closeDialog}>
                <p className="dialog-copy">{dialog.event.extendedProps.description || "No description yet."}</p>
                <p className="event-time">{dialog.event.start?.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
                <div className="dialog-actions"><button className="primary-button" onClick={closeDialog}>Done</button></div>
            </Dialog>}
        </section>
    );
}

function Dialog({ title, onClose, children }) {
    return <div className="calendar-dialog-backdrop" onMouseDown={onClose}>
        <div className="calendar-dialog" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
            <button className="dialog-close" aria-label="Close" onClick={onClose}>×</button><h2>{title}</h2>{children}
        </div>
    </div>;
}

export default CalendarPage;
