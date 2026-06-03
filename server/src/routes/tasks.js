import express from 'express';
import { body } from 'express-validator';
import { updateTask, deleteTask, getTasks, createTask } from '../controllers/tasksController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// Input validators for Task requests
const writeTaskValidators = [
  body('title')
    .notEmpty()
    .withMessage('Task title is required')
    .trim(),
  body('status')
    .optional()
    .isIn(['todo', 'in_progress', 'done'])
    .withMessage('Status must be one of: "todo", "in_progress", "done"'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be one of: "low", "medium", "high"'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .custom((val) => !val || !isNaN(Date.parse(val)))
    .withMessage('dueDate must be a valid date or nullable ISO string')
];

const updateTaskValidators = [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty'),
  body('status')
    .optional()
    .isIn(['todo', 'in_progress', 'done'])
    .withMessage('Status must be one of: "todo", "in_progress", "done"'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be one of: "low", "medium", "high"'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .custom((val) => !val || !isNaN(Date.parse(val)))
    .withMessage('dueDate must be a valid date or nullable ISO string')
];

/**
 * Route: PATCH /api/tasks/:id
 * Access: Private (Requires token verification)
 * Updates any field of the specified task. Only accessible to project members.
 */
router.patch('/:id', authMiddleware, updateTaskValidators, updateTask);

/**
 * Route: DELETE /api/tasks/:id
 * Access: Private (Requires token verification)
 * Deletes the specified task record. Only accessible to project members.
 */
router.delete('/:id', authMiddleware, deleteTask);

// We also export helper routes or we can mount the project tasks endpoints here or map them.
export { writeTaskValidators };
export default router;
