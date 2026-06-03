import { PrismaClient } from '@prisma/client';
import { validationResult } from 'express-validator';
import { mockTasks, mockProjects, mockMembers } from './mockStore.js';

const prisma = new PrismaClient();

/**
 * Helper to check project membership capability using Prisma ORM.
 * Returns { project, isMember } or null if project doesn't exist.
 */
const checkMembership = async (projectId, userId) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        where: { userId }
      }
    }
  });
  if (!project) return null;
  const isMember = project.ownerId === userId || project.members.length > 0;
  return { project, isMember };
};

/**
 * Helper to check project membership capability using the Mock Datastore.
 * Returns { project, isMember } or null if project doesn't exist.
 */
const checkMembershipFallback = (projectId, userId) => {
  const project = mockProjects.find(p => p.id === projectId);
  if (!project) return null;
  const isMember = project.ownerId === userId || mockMembers.some(m => m.projectId === projectId && m.userId === userId);
  return { project, isMember };
};

/**
 * GET /api/projects/:id/tasks
 * Returns all tasks for a project. Accessible strictly to project members/owner.
 */
export const getTasks = async (req, res) => {
  const { id: projectId } = req.params;
  const userId = req.user.id;

  try {
    try {
      const membership = await checkMembership(projectId, userId);
      if (!membership) {
        return res.status(404).json({ error: 'Project not found' });
      }
      if (!membership.isMember) {
        return res.status(403).json({ error: 'Access denied: You are not a member of this project' });
      }

      const tasks = await prisma.task.findMany({
        where: { projectId },
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return res.status(200).json({ tasks });
    } catch (dbError) {
      console.warn('GET /api/projects/:id/tasks: Prisma error, querying mock cached state:', dbError.message);

      const membership = checkMembershipFallback(projectId, userId);
      if (!membership) {
        return res.status(404).json({ error: 'Project not found' });
      }
      if (!membership.isMember) {
        return res.status(403).json({ error: 'Access denied: You are not a member of this project' });
      }

      const tasks = mockTasks
        .filter(t => t.projectId === projectId)
        .map(t => ({
          ...t,
          _datasource: 'In-Memory Preview'
        }));

      return res.status(200).json({ tasks });
    }
  } catch (error) {
    console.error('getTasks error:', error);
    return res.status(500).json({ error: 'Internal server error while fetching tasks' });
  }
};

/**
 * POST /api/projects/:id/tasks
 * Deploys task created into the project spec.
 * Request elements validated and assigned.
 */
export const createTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id: projectId } = req.params;
  const { title, description, status, priority, dueDate, assignedTo } = req.body;
  const userId = req.user.id;

  try {
    try {
      const membership = await checkMembership(projectId, userId);
      if (!membership) {
        return res.status(404).json({ error: 'Project not found' });
      }
      if (!membership.isMember) {
        return res.status(403).json({ error: 'Access denied: You are not authorized to create tasks within this project' });
      }

      // Optionally verify assignedTo is valid if present
      if (assignedTo) {
        const assignedUser = await prisma.user.findUnique({ where: { id: assignedTo } });
        if (!assignedUser) {
          return res.status(400).json({ error: 'Assigned user does not exist' });
        }
      }

      const parsedDueDate = dueDate ? new Date(dueDate) : null;

      const task = await prisma.task.create({
        data: {
          title,
          description: description || null,
          status: status || 'todo',
          priority: priority || 'medium',
          dueDate: parsedDueDate,
          projectId,
          assignedTo: assignedTo || null
        },
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });

      return res.status(201).json({ task });
    } catch (dbError) {
      console.warn('POST /api/projects/:id/tasks: Prisma error, appending into mock datastore:', dbError.message);

      const membership = checkMembershipFallback(projectId, userId);
      if (!membership) {
        return res.status(404).json({ error: 'Project not found' });
      }
      if (!membership.isMember) {
        return res.status(403).json({ error: 'Access denied: You are not authorized to create tasks within this project' });
      }

      const taskId = `task-${Math.random().toString(36).substring(2, 11)}`;
      const parsedDueDate = dueDate ? new Date(dueDate) : null;

      const mockTaskObj = {
        id: taskId,
        title,
        description: description || null,
        status: status || 'todo',
        priority: priority || 'medium',
        dueDate: parsedDueDate,
        projectId,
        assignedTo: assignedTo || null,
        createdAt: new Date(),
        assignee: assignedTo ? {
          id: assignedTo,
          name: assignedTo === userId ? req.user.name : 'Assigned Member',
          email: assignedTo === userId ? req.user.email : 'assigned@example.com'
        } : null
      };

      mockTasks.unshift(mockTaskObj);

      return res.status(201).json({
        task: {
          ...mockTaskObj,
          _datasource: 'In-Memory Preview'
        }
      });
    }
  } catch (error) {
    console.error('createTask error:', error);
    return res.status(500).json({ error: 'Internal server error while creating task' });
  }
};

/**
 * PATCH /api/tasks/:id
 * Updates specified fields for target task. Accessible strictly to project members.
 */
export const updateTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id: taskId } = req.params;
  const { title, description, status, priority, dueDate, assignedTo } = req.body;
  const userId = req.user.id;

  try {
    try {
      const task = await prisma.task.findUnique({
        where: { id: taskId }
      });
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      const membership = await checkMembership(task.projectId, userId);
      if (!membership || !membership.isMember) {
        return res.status(403).json({ error: 'Access denied: You are not authorized to edit tasks in this project' });
      }

      if (assignedTo) {
        const assignedUser = await prisma.user.findUnique({ where: { id: assignedTo } });
        if (!assignedUser) {
          return res.status(400).json({ error: 'Assigned user does not exist' });
        }
      }

      const updateData = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (status !== undefined) updateData.status = status;
      if (priority !== undefined) updateData.priority = priority;
      if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
      if (assignedTo !== undefined) updateData.assignedTo = assignedTo;

      const updatedTask = await prisma.task.update({
        where: { id: taskId },
        data: updateData,
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });

      return res.status(200).json({ task: updatedTask });
    } catch (dbError) {
      console.warn('PATCH /api/tasks/:id: Prisma error, updating mock cached state:', dbError.message);

      const taskIndex = mockTasks.findIndex(t => t.id === taskId);
      if (taskIndex === -1) {
        return res.status(404).json({ error: 'Task not found' });
      }

      const task = mockTasks[taskIndex];
      const membership = checkMembershipFallback(task.projectId, userId);
      if (!membership || !membership.isMember) {
        return res.status(403).json({ error: 'Access denied: You are not authorized to edit tasks in this project' });
      }

      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (status !== undefined) task.status = status;
      if (priority !== undefined) task.priority = priority;
      if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : null;
      if (assignedTo !== undefined) {
        task.assignedTo = assignedTo;
        task.assignee = assignedTo ? {
          id: assignedTo,
          name: assignedTo === userId ? req.user.name : 'Assigned Member',
          email: assignedTo === userId ? req.user.email : 'assigned@example.com'
        } : null;
      }

      return res.status(200).json({
        task: {
          ...task,
          _datasource: 'In-Memory Preview'
        }
      });
    }
  } catch (error) {
    console.error('updateTask error:', error);
    return res.status(500).json({ error: 'Internal server error while updating task' });
  }
};

/**
 * DELETE /api/tasks/:id
 * Deletes specified task. Accessible strictly to project members.
 */
export const deleteTask = async (req, res) => {
  const { id: taskId } = req.params;
  const userId = req.user.id;

  try {
    try {
      const task = await prisma.task.findUnique({
        where: { id: taskId }
      });
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      const membership = await checkMembership(task.projectId, userId);
      if (!membership || !membership.isMember) {
        return res.status(403).json({ error: 'Access denied: You are not authorized to delete tasks in this project' });
      }

      await prisma.task.delete({
        where: { id: taskId }
      });

      return res.status(200).json({ message: 'Task deleted successfully' });
    } catch (dbError) {
      console.warn('DELETE /api/tasks/:id: Prisma error, deleting mock cached instance:', dbError.message);

      const taskIndex = mockTasks.findIndex(t => t.id === taskId);
      if (taskIndex === -1) {
        return res.status(404).json({ error: 'Task not found' });
      }

      const task = mockTasks[taskIndex];
      const membership = checkMembershipFallback(task.projectId, userId);
      if (!membership || !membership.isMember) {
        return res.status(403).json({ error: 'Access denied: You are not authorized to delete tasks in this project' });
      }

      mockTasks.splice(taskIndex, 1);

      return res.status(200).json({ message: 'Task deleted successfully' });
    }
  } catch (error) {
    console.error('deleteTask error:', error);
    return res.status(500).json({ error: 'Internal server error while deleting task' });
  }
};
