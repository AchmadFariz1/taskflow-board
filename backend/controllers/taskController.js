'use strict';

const { Op } = require('sequelize');
const { Task, Board, Project, sequelize } = require('../models');

const findOwnedBoard = async (boardId, userId, transaction) => {
  return Board.findOne({
    where: { id: boardId },
    include: [
      {
        model: Project,
        as: 'project',
        where: { user_id: userId },
        attributes: ['id', 'user_id', 'name'],
      },
    ],
    transaction,
  });
};

const findOwnedTask = async (taskId, userId, transaction) => {
  return Task.findOne({
    where: { id: taskId },
    include: [
      {
        model: Board,
        as: 'board',
        include: [
          {
            model: Project,
            as: 'project',
            where: { user_id: userId },
            attributes: ['id', 'user_id', 'name'],
          },
        ],
      },
    ],
    transaction,
  });
};

const getTaskById = async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.user.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task tidak ditemukan.',
      });
    }

    return res.status(200).json({
      success: true,
      data: task,
    });
  } catch (err) {
    return next(err);
  }
};

const createTask = async (req, res, next) => {
  try {
    const {
      board_id,
      title,
      description,
      priority = 'medium',
      due_date = null,
      position,
    } = req.body;

    if (!board_id) {
      return res.status(400).json({
        success: false,
        message: 'board_id wajib diisi.',
      });
    }

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Judul task wajib diisi.',
      });
    }

    const board = await findOwnedBoard(board_id, req.user.id);
    if (!board) {
      return res.status(404).json({
        success: false,
        message: 'Board tidak ditemukan atau bukan milik Anda.',
      });
    }

    let taskPosition = position;
    if (taskPosition === undefined || taskPosition === null) {
      const count = await Task.count({ where: { board_id: board.id } });
      taskPosition = count;
    }

    const task = await Task.create({
      board_id: board.id,
      title: String(title).trim(),
      description: description ? String(description).trim() : null,
      priority,
      due_date: due_date || null,
      position: Number(taskPosition) || 0,
    });

    return res.status(201).json({
      success: true,
      message: 'Task berhasil dibuat.',
      data: task,
    });
  } catch (err) {
    return next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, priority, due_date, board_id, position } =
      req.body;

    const task = await findOwnedTask(id, req.user.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task tidak ditemukan.',
      });
    }

    if (title !== undefined && !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Judul task tidak boleh kosong.',
      });
    }

    let targetBoardId = task.board_id;
    if (board_id !== undefined && Number(board_id) !== task.board_id) {
      const targetBoard = await findOwnedBoard(board_id, req.user.id);
      if (!targetBoard) {
        return res.status(404).json({
          success: false,
          message: 'Board tujuan tidak ditemukan atau bukan milik Anda.',
        });
      }
      targetBoardId = targetBoard.id;
    }

    await task.update({
      board_id: targetBoardId,
      title: title !== undefined ? String(title).trim() : task.title,
      description:
        description !== undefined
          ? description
            ? String(description).trim()
            : null
          : task.description,
      priority: priority !== undefined ? priority : task.priority,
      due_date: due_date !== undefined ? due_date || null : task.due_date,
      position:
        position !== undefined && position !== null
          ? Number(position)
          : task.position,
    });

    const refreshed = await Task.findByPk(task.id);

    return res.status(200).json({
      success: true,
      message: 'Task berhasil diperbarui.',
      data: refreshed,
    });
  } catch (err) {
    return next(err);
  }
};

const moveTask = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { board_id, target_board_id, position } = req.body;
    const destinationBoardId = Number(target_board_id ?? board_id);

    if (!destinationBoardId) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'board_id (atau target_board_id) tujuan wajib diisi.',
      });
    }

    const task = await findOwnedTask(id, req.user.id, transaction);
    if (!task) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Task tidak ditemukan.',
      });
    }

    const targetBoard = await findOwnedBoard(
      destinationBoardId,
      req.user.id,
      transaction
    );
    if (!targetBoard) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Board tujuan tidak ditemukan atau bukan milik Anda.',
      });
    }

    const sourceBoardId = task.board_id;

    // Fetch existing tasks in target board (excluding the moved task)
    const targetTasks = await Task.findAll({
      where: {
        board_id: destinationBoardId,
        id: { [Op.ne]: task.id },
      },
      order: [
        ['position', 'ASC'],
        ['id', 'ASC'],
      ],
      transaction,
    });

    const rawPos =
      position !== undefined && position !== null
        ? Number(position)
        : targetTasks.length;
    const clampedPos = Math.max(0, Math.min(rawPos, targetTasks.length));

    // Insert moved task at target position and normalize indices
    targetTasks.splice(clampedPos, 0, task);

    await task.update(
      {
        board_id: destinationBoardId,
        position: clampedPos,
      },
      { transaction }
    );

    await Promise.all(
      targetTasks.map((t, index) => {
        if (t.id === task.id) return null;
        if (t.position !== index) {
          return t.update({ position: index }, { transaction });
        }
        return null;
      })
    );

    // Re-index source board if task moved across boards
    if (sourceBoardId !== destinationBoardId) {
      const sourceTasks = await Task.findAll({
        where: { board_id: sourceBoardId },
        order: [
          ['position', 'ASC'],
          ['id', 'ASC'],
        ],
        transaction,
      });

      await Promise.all(
        sourceTasks.map((t, index) =>
          t.position !== index ? t.update({ position: index }, { transaction }) : null
        )
      );
    }

    await transaction.commit();

    const updatedTask = await Task.findByPk(task.id);

    return res.status(200).json({
      success: true,
      message: 'Task berhasil dipindahkan.',
      data: updatedTask,
    });
  } catch (err) {
    await transaction.rollback();
    return next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await findOwnedTask(id, req.user.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task tidak ditemukan.',
      });
    }

    await task.destroy();

    return res.status(200).json({
      success: true,
      message: 'Task berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getTaskById,
  createTask,
  updateTask,
  moveTask,
  deleteTask,
};
