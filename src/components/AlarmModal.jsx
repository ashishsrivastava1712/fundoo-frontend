/*
 * Component Name : AlarmModal
 * Description    : Pops up in real-time when a scheduled reminder is due with sound and visual badge.
 * Author         : Ashish Srivastava
 * Date           : 27/11/2026
 */

function AlarmModal({ alarm, onDismiss }) {
    if (!alarm) return null;

    return (
        <div className="alarm-overlay" role="dialog" aria-modal="true">
            <div className="alarm-modal">
                <div className="alarm-header">
                    <span className="alarm-icon">⏰</span>
                    <h3>Reminder Alert!</h3>
                    <span className="alarm-time">{alarm.time}</span>
                </div>
                <div className="alarm-body">
                    <h4>{alarm.title}</h4>
                    {alarm.description && <p>{alarm.description}</p>}
                </div>
                <div className="alarm-footer">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={onDismiss}
                        autoFocus
                    >
                        Dismiss Alarm
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AlarmModal;
