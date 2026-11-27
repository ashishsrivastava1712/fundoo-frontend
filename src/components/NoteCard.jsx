import { useState } from "react";

import ColorPicker from "./ColorPicker";

/*
 * Component Name : NoteCard
 * Description    : Displays a note and manages edit, colour, labels,
 *                  reminders and lifecycle actions.
 * Author         : Ashish Srivastava
 * Date           : 26/11/2026
 */

function NoteCard({
    note,
    labels = [],
    onPin,
    onArchive,
    onTrash,
    onUpdate,
    onDelete,
    onSetReminder,
    onAssignLabel,
    onRemoveLabel,
    onNotify
}) {

    const [reminderTime, setReminderTime] = useState("");
    const [showLabels, setShowLabels] = useState(false);
    const [showReminder, setShowReminder] = useState(false);
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState({ title: "", description: "", color: "" });
    const [saving, setSaving] = useState(false);

    const assignedLabels = note.labels || [];
    const now = new Date();
    const localMin = new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 16);

    const startEditing = () => {
        if (note.trashed || !onUpdate) {
            return;
        }
        setDraft({
            title: note.title || "",
            description: note.description || "",
            color: note.color || ""
        });
        setEditing(true);
    };

    const handleSave = async () => {
        if (!draft.title.trim()) {
            onNotify("Title cannot be empty.", "error");
            return;
        }
        setSaving(true);
        const ok = await onUpdate(note.id, draft);
        setSaving(false);
        if (ok !== false) {
            setEditing(false);
        }
    };

    const handleReminder = () => {
        if (!reminderTime) {
            return;
        }

        if (new Date(reminderTime) <= new Date()) {
            onNotify("Please select a future date and time.", "error");
            return;
        }

        onSetReminder(note.id, reminderTime);
        setReminderTime("");
        setShowReminder(false);
    };

    const handleLabelChange = (labelId) => {
        const isAssigned = assignedLabels.some((label) => label.id === labelId);

        if (isAssigned) {
            onRemoveLabel(labelId, note.id);
        } else {
            onAssignLabel(labelId, note.id);
        }
    };

    const cardStyle = (editing ? draft.color : note.color)
        ? { background: editing ? draft.color : note.color }
        : undefined;

    if (editing) {
        return (
            <article className="note-card editing" style={cardStyle}>
                <input
                    className="input"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    aria-label="Edit note title"
                    maxLength={255}
                    autoFocus
                />
                <textarea
                    className="input"
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    aria-label="Edit note description"
                    rows={4}
                />
                <ColorPicker
                    value={draft.color}
                    onChange={(color) => setDraft({ ...draft, color })}
                />
                <div className="edit-actions">
                    <button
                        type="button"
                        className="btn"
                        onClick={() => setEditing(false)}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleSave}
                        disabled={saving}
                    >
                        {saving ? "Saving..." : "Save"}
                    </button>
                </div>
            </article>
        );
    }

    return (
        <article
            className={`note-card ${note.pinned ? "pinned" : ""}`}
            style={cardStyle}
        >
            <div
                className={`note-body ${note.trashed ? "" : "editable"}`}
                onClick={startEditing}
                title={note.trashed ? undefined : "Click to edit"}
            >
                <div className="note-card-top">
                    <h3>{note.title}</h3>
                    {note.pinned && (
                        <span className="pin-badge" title="Pinned note">📌</span>
                    )}
                </div>

                <p className="note-description">{note.description}</p>
            </div>

            {note.reminderTime && (
                <div className="status-row">
                    <span className="status-badge reminder">
                        ⏰ {new Date(note.reminderTime).toLocaleString()}
                    </span>
                </div>
            )}

            {assignedLabels.length > 0 && (
                <div className="chip-row">
                    {assignedLabels.map((label) => (
                        <span className="chip" key={label.id}>
                            {label.name}
                            <button
                                type="button"
                                onClick={() => onRemoveLabel(label.id, note.id)}
                                title="Remove label"
                                aria-label={`Remove ${label.name}`}
                            >
                                ×
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {(note.archived || note.trashed) && (
                <div className="status-row">
                    {note.archived && (
                        <span className="status-badge archived">Archived</span>
                    )}
                    {note.trashed && (
                        <span className="status-badge trashed">In trash</span>
                    )}
                </div>
            )}

            {showLabels && (
                <div className="label-picker">
                    <p>Assign labels</p>
                    {labels.length === 0 ? (
                        <p>Create a label from the sidebar first.</p>
                    ) : (
                        labels.map((label) => (
                            <label className="label-option" key={label.id}>
                                <input
                                    type="checkbox"
                                    checked={assignedLabels.some(
                                        (item) => item.id === label.id
                                    )}
                                    onChange={() => handleLabelChange(label.id)}
                                />
                                {label.name}
                            </label>
                        ))
                    )}
                </div>
            )}

            {showReminder && (
                <div className="reminder-box">
                    <div className="reminder-inline">
                        <input
                            className="input"
                            type="datetime-local"
                            value={reminderTime}
                            min={localMin}
                            onChange={(e) => setReminderTime(e.target.value)}
                            aria-label="Reminder date and time"
                        />
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={handleReminder}
                            disabled={!reminderTime}
                        >
                            Set
                        </button>
                    </div>
                </div>
            )}

            <div className="note-actions">
                {note.trashed ? (
                    <>
                        <button
                            type="button"
                            className="action-btn"
                            onClick={() => onTrash(note.id)}
                        >
                            <span className="emoji">♻️</span>
                            Restore
                        </button>
                        {onDelete && (
                            <button
                                type="button"
                                className="action-btn danger"
                                onClick={() => {
                                    if (window.confirm("Delete this note forever? This cannot be undone.")) {
                                        onDelete(note.id);
                                    }
                                }}
                            >
                                <span className="emoji">❌</span>
                                Delete forever
                            </button>
                        )}
                    </>
                ) : (
                    <>
                        <button
                            type="button"
                            className="action-btn"
                            onClick={() => onPin(note.id)}
                        >
                            <span className="emoji">📌</span>
                            {note.pinned ? "Unpin" : "Pin"}
                        </button>

                        <button
                            type="button"
                            className="action-btn"
                            onClick={() => onArchive(note.id)}
                        >
                            <span className="emoji">📦</span>
                            {note.archived ? "Unarchive" : "Archive"}
                        </button>

                        <button
                            type="button"
                            className="action-btn danger"
                            onClick={() => onTrash(note.id)}
                        >
                            <span className="emoji">🗑️</span>
                            Trash
                        </button>

                        {onUpdate && (
                            <button
                                type="button"
                                className="action-btn"
                                onClick={startEditing}
                            >
                                <span className="emoji">✏️</span>
                                Edit
                            </button>
                        )}

                        <button
                            type="button"
                            className="action-btn"
                            onClick={() => setShowLabels(!showLabels)}
                        >
                            <span className="emoji">🏷️</span>
                            Labels
                        </button>

                        <button
                            type="button"
                            className="action-btn"
                            onClick={() => setShowReminder(!showReminder)}
                        >
                            <span className="emoji">⏰</span>
                            Remind
                        </button>
                    </>
                )}
            </div>
        </article>
    );
}

export default NoteCard;
