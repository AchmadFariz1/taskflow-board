'use strict';

const express = require('express');
const router = express.Router({ mergeParams: true });
const authMiddleware = require('../middleware/authMiddleware');
const {
  getBoardsByProject,
  createBoard,
  updateBoard,
  deleteBoard,
} = require('../controllers/boardController');

router.use(authMiddleware);

router.get('/', getBoardsByProject);
router.post('/', createBoard);
router.put('/:boardId', updateBoard);
router.delete('/:boardId', deleteBoard);

module.exports = router;
