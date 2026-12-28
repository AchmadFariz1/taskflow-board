const formatDate = (dateStr) => {
  if (!dateStr) return null;
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
};

export default function TaskCard({
  task,
  boards,
  currentBoardIndex,
  onEdit,
  onDelete,
  onMove,
  onDragStart,
  isDragging,
}) {
  const prevBoard = currentBoardIndex > 0 ? boards[currentBoardIndex - 1] : null;
  const nextBoard =
    currentBoardIndex < boards.length - 1
      ? boards[currentBoardIndex + 1]
      : null;

  return (
    <article
      className={`task-card ${isDragging ? 'dragging' : ''}`}
      draggable
      onDragStart={(e) => onDragStart(e, task)}
    >
      <div className="task-card-header">
        <h4 className="task-title">{task.title}</h4>
        <div className="project-card-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            title="Edit task"
            onClick={() => onEdit(task)}
          >
            ✎
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost btn-icon"
            title="Hapus task"
            onClick={() => onDelete(task)}
          >
            ✕
          </button>
        </div>
      </div>

      {task.description && <p className="task-desc">{task.description}</p>}

      <div className="task-meta">
        <span className={`priority-badge priority-${task.priority}`}>
          ● {task.priority}
        </span>
        {task.due_date && (
          <span className="due-date">📅 {formatDate(task.due_date)}</span>
        )}
      </div>

      {boards.length > 1 && (
        <div className="task-footer">
          <select
            className="move-select"
            aria-label="Pindahkan status task"
            value={task.board_id}
            onChange={(e) => onMove(task.id, Number(e.target.value))}
          >
            {boards.map((board) => (
              <option key={board.id} value={board.id}>
                → {board.title}
              </option>
            ))}
          </select>

          <div className="move-buttons">
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              style={{ minWidth: '24px', minHeight: '24px', padding: '2px' }}
              disabled={!prevBoard}
              title={
                prevBoard
                  ? `Pindah ke ${prevBoard.title}`
                  : 'Sudah di kolom paling kiri'
              }
              onClick={() => prevBoard && onMove(task.id, prevBoard.id)}
            >
              ←
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              style={{ minWidth: '24px', minHeight: '24px', padding: '2px' }}
              disabled={!nextBoard}
              title={
                nextBoard
                  ? `Pindah ke ${nextBoard.title}`
                  : 'Sudah di kolom paling kanan'
              }
              onClick={() => nextBoard && onMove(task.id, nextBoard.id)}
            >
              →
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
