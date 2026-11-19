import { useState } from "react";
import { initialTasks } from "../data/initialTasks.js";
import { savePlannerData } from "../data/firebaseCloud.js";

const BASE_TASK = {
    title: "",
    description: "",
    deadline: "",
    duration: "",
    requirement: "",
    severity: "Medium",
    difficulty: "Moderate",
};

function TaskList({ calendarData }) {
    const [tasks, setTasks] = useState(calendarData?.tasks ?? initialTasks);
    const [selectedTask, setSelectedTask] = useState(null);
    const [taskDraft, setTaskDraft] = useState(BASE_TASK);
    const [filter, setFilter] = useState("all");

    const visibleTasks = tasks.filter((task) => {
        if (filter === "high") return task.severity === "High";
        if (filter === "incomplete") return task.progress < 100;
        return true;
    });

    const updateDraft = (event) => {
        const { name, value } = event.target;
        setTaskDraft((current) => ({ ...current, [name]: value }));
    };

    const addTask = (event) => {
        event.preventDefault();
        if (!taskDraft.title.trim()) return;

        const newTask = {
            ...taskDraft,
            title: taskDraft.title.trim(),
            description: taskDraft.description.trim(),
            deadlineLabel: taskDraft.deadline || "No deadline set",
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
                            <label className="task-form-field">
                                <span>Deadline</span>
                                <input name="deadline" type="date" value={taskDraft.deadline} onChange={updateDraft} />
                            </label>
                            <label className="task-form-field">
                                <span>Duration</span>
                                <input name="duration" type="time" value={taskDraft.duration} onChange={updateDraft} />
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
                                <strong>{selectedTask.duration || "Not set"}</strong>
                            </div>
                            <div className="task-modal-detail-group">
                                <span className="task-modal-label">Progress</span>
                                <div className="task-progress"><span style={{ width: `${selectedTask.progress}%` }} /></div>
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
