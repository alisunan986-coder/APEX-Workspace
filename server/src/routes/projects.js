import express from 'express';
import { body } from 'express-validator';
import { getProjects, createProject, deleteProject, inviteMember, removeMember, getMembers } from '../controllers/projectsController.js';
import { getTasks, createTask } from '../controllers/tasksController.js';
import { writeTaskValidators } from './tasks.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * Route: GET /api/projects
 * Access: Private (Requires token verification)
 * Retrieves projects the authenticated user owns or participates in.
 */
router.get('/', authMiddleware, getProjects);

/**
 * Route: POST /api/projects
 * Access: Private (Requires token verification)
 * Creates a brand new project and assigns the owner membership record.
 */
router.post(
  '/',
  authMiddleware,
  [
    body('name')
      .notEmpty()
      .withMessage('Project name is required')
      .trim()
  ],
  createProject
);

/**
 * Route: DELETE /api/projects/:id
 * Access: Private (Requires token verification & owner permission verification)
 * Deletes the specified project along with all cascade relations.
 */
router.delete('/:id', authMiddleware, deleteProject);

/**
 * Route: GET /api/projects/:id/tasks
 * Access: Private (Requires token verification)
 * Return all tasks for the specified project if user is a project member.
 */
router.get('/:id/tasks', authMiddleware, getTasks);

/**
 * Route: POST /api/projects/:id/tasks
 * Access: Private (Requires token verification)
 * Creates a task inside a specified project.
 */
router.post('/:id/tasks', authMiddleware, writeTaskValidators, createTask);

/**
 * Route: GET /api/projects/:id/members
 * Access: Private (Requires token verification)
 * Retrieves all members in the specified project.
 */
router.get('/:id/members', authMiddleware, getMembers);

/**
 * Route: POST /api/projects/:id/members
 * Access: Private (Requires token verification)
 * Invites a user via email to join the specified project.
 */
router.post(
  '/:id/members',
  authMiddleware,
  [
    body('email')
      .notEmpty()
      .withMessage('Email address is required')
      .isEmail()
      .withMessage('Please provide a valid email address')
      .trim()
  ],
  inviteMember
);

/**
 * Route: DELETE /api/projects/:id/members/:userId
 * Access: Private (Requires token verification)
 * Removes a member from the specified project. Only accessible by the owner.
 */
router.delete('/:id/members/:userId', authMiddleware, removeMember);

export default router;
