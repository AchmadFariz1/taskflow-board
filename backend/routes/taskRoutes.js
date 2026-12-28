'use strict';

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  getTaskById,
  createTask,
  updateTask,
  moveTask,
  deleteTask,
} = require('../controllers/taskController');

router.use(authMiddleware);

router.post('/', createTask);
router.get('/:id', getTaskById);
router.put('/:id', updateTask);
router.patch('/:id/move', moveTask);
router.delete('/:id', deleteTask);

module.exports = router;
