'use strict';

const { Project, Board, Task } = require('../models');

const ensureProjectOwnership = async (projectId, userId) => {
  return Project.findOne({
    where: { id: projectId, user_id: userId },
  });
};

const getBoardsByProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const project = await ensureProjectOwnership(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan.',
      });
    }

    const boards = await Board.findAll({
      where: { project_id: project.id },
      include: [
        {
          model: Task,
          as: 'tasks',
        },
      ],
      order: [
        ['position', 'ASC'],
        ['id', 'ASC'],
        [{ model: Task, as: 'tasks' }, 'position', 'ASC'],
        [{ model: Task, as: 'tasks' }, 'id', 'ASC'],
      ],
    });

    return res.status(200).json({
      success: true,
      data: boards,
    });
  } catch (err) {
    return next(err);
  }
};

const createBoard = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { title, position } = req.body;

    const project = await ensureProjectOwnership(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan.',
      });
    }

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Judul board wajib diisi.',
      });
    }

    let boardPosition = position;
    if (boardPosition === undefined || boardPosition === null) {
      const count = await Board.count({ where: { project_id: project.id } });
      boardPosition = count;
    }

    const board = await Board.create({
      project_id: project.id,
      title: String(title).trim(),
      position: Number(boardPosition) || 0,
    });

    return res.status(201).json({
      success: true,
      message: 'Board berhasil dibuat.',
      data: {
        ...board.toJSON(),
        tasks: [],
      },
    });
  } catch (err) {
    return next(err);
  }
};

const updateBoard = async (req, res, next) => {
  try {
    const { projectId, boardId } = req.params;
    const { title, position } = req.body;

    const project = await ensureProjectOwnership(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan.',
      });
    }

    const board = await Board.findOne({
      where: { id: boardId, project_id: project.id },
    });

    if (!board) {
      return res.status(404).json({
        success: false,
        message: 'Board tidak ditemukan.',
      });
    }

    if (title !== undefined && !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Judul board tidak boleh kosong.',
      });
    }

    await board.update({
      title: title !== undefined ? String(title).trim() : board.title,
      position:
        position !== undefined && position !== null
          ? Number(position)
          : board.position,
    });

    return res.status(200).json({
      success: true,
      message: 'Board berhasil diperbarui.',
      data: board,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteBoard = async (req, res, next) => {
  try {
    const { projectId, boardId } = req.params;

    const project = await ensureProjectOwnership(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan.',
      });
    }

    const board = await Board.findOne({
      where: { id: boardId, project_id: project.id },
    });

    if (!board) {
      return res.status(404).json({
        success: false,
        message: 'Board tidak ditemukan.',
      });
    }

    await board.destroy();

    return res.status(200).json({
      success: true,
      message: 'Board berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getBoardsByProject,
  createBoard,
  updateBoard,
  deleteBoard,
};
