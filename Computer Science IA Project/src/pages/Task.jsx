import { useState } from "react";
import { initialTasks } from "../data/initialTasks.js";
import { savePlannerData } from "../data/firebaseCloud.js";

const BASE_TASK = {
    title: "",
    description: "",
    deadlineDay: "",
    deadlineMonth: "",
    deadlineYear: "",
    durationMinutes: "",
    requirement: "",
    severity: "Medium",
    difficulty: "Moderate",
};

const getDurationParts = (duration = "") => {
    const parts = String(duration).split(":").map(Number);
    if (parts.some(Number.isNaN)) return { hours: "", minutes: "" };

    if (parts.length === 3) {
        return {
            hours: String(parts[0]),
            minutes: String(parts[1]).padStart(2, "0"),
        };
    }

    if (parts.length === 2) {
        return {
            hours: String(parts[0]),
            minutes: String(parts[1]).padStart(2, "0"),
        };
    }

    if (parts.length === 1 && parts[0] >= 0) {
        return { 
            hours: String(Math.floor(parts[0] / 60)), 
            minutes: String(parts[0] % 60).padStart(2, "0") 
        }
    ;}
    return { hours: "", minutes: "" };
};

const formatDuration = (duration) => {
    const { hours, minutes } = getDurationParts(duration);
    if (!hours && !minutes) return "Not set";
    return `${hours} hr ${minutes} min`;
};

function TaskList({ calendarData }) {
    const [tasks, setTasks] = useState(calendarData?.tasks ?? initialTasks);
    const [selectedTask, setSelectedTask] = useState(null);
    const [taskDraft, setTaskDraft] = useState(BASE_TASK);
    const [filter, setFilter] = useState("all");

    const visibleTasks = tasks.filter((task) => {
        if (filter === "high") 
            return task.severity === "High";
        if (filter === "incomplete") 
            return task.progress < 100;
        
        return true;
    });

    const updateDraft = (event) => {
        const { name, value } = event.target;
        setTaskDraft((current) => ({ ...current, [name]: value }));
    };

    const updateTaskProgress = (event) => {
        const progress = Number(event.target.value);
        const nextTasks = tasks.map((task) =>
            task.id === selectedTask.id ? { ...task, progress } : task,
        );

        setTasks(nextTasks);
        setSelectedTask((current) => ({ ...current, progress }));
        if (calendarData?.firebaseSession) {
            savePlannerData(calendarData.firebaseSession.idToken, calendarData.firebaseSession.uid, {
                tasks: nextTasks,
            }).catch((error) => console.error("Tasks could not be saved to Google Cloud.", error));
        }
    };

    const addTask = (event) => {
        event.preventDefault();
        if (!taskDraft.title.trim()) return;

        const day = Number(taskDraft.deadlineDay);
        const month = Number(taskDraft.deadlineMonth);
        const year = Number(taskDraft.deadlineYear);
        const deadlineDate = new Date(year, month - 1, day);
        const hasValidDeadline = taskDraft.deadlineDay && taskDraft.deadlineMonth && taskDraft.deadlineYear
            && deadlineDate.getFullYear() === year
            && deadlineDate.getMonth() === month - 1
            && deadlineDate.getDate() === day;
        const deadline = hasValidDeadline
            ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
            : "";
        const minutes = Number(taskDraft.durationMinutes) || 0;
        if (minutes < 0) return;
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        const duration = minutes ? `${String(hours).padStart(2, "0")}:${String(remainingMinutes).padStart(2, "0")}` : "";

        const newTask = {
            id: crypto.randomUUID(),
            title: taskDraft.title.trim(),
            description: taskDraft.description.trim(),
            duration: duration,
            requirement: taskDraft.requirement,
            severity: taskDraft.severity,
            difficulty: taskDraft.difficulty,
            deadline,
            deadlineLabel: hasValidDeadline ? `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}` : "No deadline set",
            progress: 0,
        };

        setTasks((current) => {
            const nextTasks = [...current, newTask];
            if (calendarData?.firebaseSession) {
                savePlannerData(calendarData.firebaseSession.idToken, calendarData.firebaseSession.uid, {
                    tasks: nextTasks,
                }).catch((error) => console.error("Tasks could not be saved to Google Cloud.", error));
            }
            return nextTasks;
        });
        setTaskDraft(BASE_TASK);
    };

    return (
        <main className="container task-page">
            <div className="task-workspace">
                <section className="task-list-column" aria-label="Task list">
                    <div className="task-panel-heading">
                        <div>
                            <p className="section-heading">Upcoming Tasks</p>
                            <p className="task-panel-subtitle">Select a task to see more information.</p>
                        </div>
                        <label className="task-filter">
                            <span>Filter</span>
                            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                                <option value="all">All tasks</option>
                                <option value="high">High severity</option>
                                <option value="incomplete">Incomplete</option>
                            </select>
                        </label>
                    </div>

                    <div className="task-scroll-box">
                        {visibleTasks.map((task) => (
                            <button
                                className="task-list-item"
                                key={task.id}
                                type="button"
                                onClick={() => setSelectedTask(task)}
                            >
                                <span className="task-list-item-title">{task.title}</span>
                                <span className="task-list-item-description">{task.description || "No description yet."}</span>
                                <span className="task-list-item-meta">
                                    <span>{task.deadlineLabel}</span>
                                    <span className="task-expand-icon" aria-hidden="true">⌄</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </section>

                <section className="task-add-column" aria-label="Add a task">
                    <div className="task-panel-heading">
                        <div>
                            <p className="section-heading">Adding Tasks</p>
                            <p className="task-panel-subtitle">Create a task for your workspace.</p>
                        </div>
                    </div>

                    <form className="task-form" onSubmit={addTask}>
                        <label className="task-form-field task-form-field--wide">
                            <span>Title</span>
                            <input name="title" value={taskDraft.title} onChange={updateDraft} placeholder="Task title" />
                        </label>
                        <label className="task-form-field task-form-field--wide">
                            <span>Description</span>
                            <textarea name="description" value={taskDraft.description} onChange={updateDraft} placeholder="Description" rows="4" />
                        </label>
                        <div className="task-form-grid">
                            <div className="task-form-field task-date-field">
                                <span>Deadline</span>
                                <div className="task-date-box">
                                    <input name="deadlineDay" type="number" min="1" max="31" step="1" value={taskDraft.deadlineDay} onChange={updateDraft} placeholder="Day" aria-label="Day" />
                                    <input name="deadlineMonth" type="number" min="1" max="12" step="1" value={taskDraft.deadlineMonth} onChange={updateDraft} placeholder="Month" aria-label="Month" />
                                    <input name="deadlineYear" type="number" min="2020" max="2100" step="1" value={taskDraft.deadlineYear} onChange={updateDraft} placeholder="Year" aria-label="Year" />
                                </div>
                            </div>
                            <label className="task-form-field">
                                <span>Duration [Minutes]</span>
                                <input name="durationMinutes" type="number" min="0" step="1" value={taskDraft.durationMinutes} onChange={updateDraft} placeholder="Minutes" />
                            </label>
                            <label className="task-form-field">
                                <span>Severity</span>
                                <select name="severity" value={taskDraft.severity} onChange={updateDraft}>
                                    <option>Low</option>
                                    <option>Medium</option>
                                    <option>High</option>
                                </select>
                            </label>
                            <label className="task-form-field">
                                <span>Difficulty</span>
                                <select name="difficulty" value={taskDraft.difficulty} onChange={updateDraft}>
                                    <option>Easy</option>
                                    <option>Moderate</option>
                                    <option>Challenging</option>
                                </select>
                            </label>
                        </div>
                        <label className="task-form-field task-form-field--wide">
                            <span>Requirement</span>
                            <input name="requirement" value={taskDraft.requirement} onChange={updateDraft} placeholder="What needs to be completed?" />
                        </label>
                        <button className="task-add-button" type="submit">+ Add task</button>
                    </form>
                </section>
            </div>

            {selectedTask && (
                <div className="task-modal-backdrop" onMouseDown={() => setSelectedTask(null)}>
                    <article className="task-modal" role="dialog" aria-modal="true" aria-label={selectedTask.title} onMouseDown={(event) => event.stopPropagation()}>
                        <button className="task-modal-close" type="button" aria-label="Close task details" onClick={() => setSelectedTask(null)}>×</button>
                        <h1 className="task-modal-title">{selectedTask.title}</h1>
                        <hr />
                        <p className="task-modal-description">{selectedTask.description || "No description yet."}</p>
                        <hr />
                        <div className="task-modal-details">
                            <div className="task-modal-detail-group">
                                <span className="task-modal-label">Deadline</span>
                                <strong>{selectedTask.deadlineLabel}</strong>
                                <span className="task-modal-label">Duration</span>
                                <strong>{formatDuration(selectedTask.duration)}</strong>
                            </div>
                            <div className="task-modal-detail-group">
                                <span className="task-modal-label">Progress</span>
                                <label className="task-range-field">
                                    <input
                                        className="task-progress-slider"
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={selectedTask.progress ?? 0}
                                        onChange={updateTaskProgress}
                                        aria-label={`Progress for ${selectedTask.title}`}
                                    />
                                    <span className="task-range-labels"><span>0%</span><span>100%</span></span>
                                    <span className="task-progress-value">{selectedTask.progress ?? 0}% completion</span>
                                </label>
                                <span className="task-modal-label">Requirement</span>
                                <strong>{selectedTask.requirement || "No requirement set"}</strong>
                            </div>
                        </div>
                        <div className="task-modal-tags">
                            <span>Severity: {selectedTask.severity}</span>
                            <span>Difficulty: {selectedTask.difficulty}</span>
                        </div>
                    </article>
                </div>
            )}
        </main>
    );
}

export default TaskList;
