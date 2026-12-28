import { useState } from 'react';
import TaskCard from './TaskCard';

const getDotClass = (title = '') => {
  const lower = title.toLowerCase();
  if (lower.includes('done') || lower.includes('selesai')) return 'done';
  if (lower.includes('progress') || lower.includes('doing'))
    return 'in-progress';
  return 'todo';
};

export default function BoardColumn({
  board,
  boardIndex,
  allBoards,
  tasks,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onMoveTask,
  onRenameBoard,
  onDeleteBoard,
  draggedTaskId,
  onDragStart,
  onDropTask,
}) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    onDropTask(board.id);
  };

  return (
    <section
      className={`kanban-column ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="column-header">
        <div className="column-title-group">
          <span className={`column-dot ${getDotClass(board.title)}`} />
          <h3 className="column-title">{board.title}</h3>
          <span className="column-count">{tasks.length}</span>
        </div>

        <div className="project-card-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            title="Tambah task ke kolom ini"
            onClick={() => onAddTask(board.id)}
          >
            +
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            title="Ubah nama kolom"
            onClick={() => onRenameBoard(board)}
          >
            ✎
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost btn-icon"
            title="Hapus kolom"
            onClick={() => onDeleteBoard(board)}
          >
            🗑
          </button>
        </div>
      </div>

      <div className="column-tasks">
        {tasks.length === 0 ? (
          <div className="column-empty">
            Belum ada task. Tarik kartu ke sini atau klik tambah.
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              boards={allBoards}
              currentBoardIndex={boardIndex}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onMove={onMoveTask}
              onDragStart={onDragStart}
              isDragging={draggedTaskId === task.id}
            />
          ))
        )}
      </div>

      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ justifyContent: 'flex-start', width: '100%' }}
        onClick={() => onAddTask(board.id)}
      >
        + Tambah task
      </button>
    </section>
  );
}
