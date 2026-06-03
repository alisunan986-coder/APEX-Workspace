import { PrismaClient } from '@prisma/client';
import { validationResult } from 'express-validator';
import { mockProjects, mockMembers, mockTasks, mockUsers } from './mockStore.js';

const prisma = new PrismaClient();

/**
 * GET /api/projects
 * Returns all projects where the logged-in user is the owner OR a listed project member
 */
export const getProjects = async (req, res) => {
  try {
    let projects = [];
    let usingFallback = false;

    try {
      projects = await prisma.project.findMany({
        where: {
          OR: [
            { ownerId: req.user.id },
            {
              members: {
                some: {
                  userId: req.user.id
                }
              }
            }
          ]
        },
        include: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          },
          tasks: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
    } catch (dbError) {
      console.warn('GET /api/projects: Prisma lookup failed, falling back to in-memory state:', dbError.message);
      usingFallback = true;
      
      // Filter in-memory project stores
      projects = mockProjects.filter(p => 
        p.ownerId === req.user.id || 
        mockMembers.some(m => m.projectId === p.id && m.userId === req.user.id)
      ).map(p => {
        // Hydrate details to match target DB schema payload structure
        const ownerDetails = {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email
        };

        const activeMembers = mockMembers.filter(m => m.projectId === p.id).map(m => ({
          id: m.id,
          projectId: m.projectId,
          userId: m.userId,
          role: m.role,
          user: {
            id: m.userId,
            name: m.userId === req.user.id ? req.user.name : 'Project Member',
            email: m.userId === req.user.id ? req.user.email : 'member@example.com'
          }
        }));

        const projectTasks = mockTasks.filter(t => t.projectId === p.id);

        return {
          ...p,
          owner: ownerDetails,
          members: activeMembers,
          tasks: projectTasks,
          _datasource: 'In-Memory Preview'
        };
      });
    }

    return res.status(200).json({ projects });
  } catch (error) {
    console.error('Get Projects error:', error);
    return res.status(500).json({ error: 'Internal server error while fetching projects' });
  }
};

/**
 * POST /api/projects
 * Accepts name and optional description
 * Deploys atomic transactional setup of project & member record
 */
export const createProject = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, description } = req.body;

  try {
    let project = null;
    let usingFallback = false;

    try {
      // Create Project and default ProjectMember record in a single transaction
      project = await prisma.$transaction(async (tx) => {
        const newProj = await tx.project.create({
          data: {
            name,
            description: description || null,
            ownerId: req.user.id
          },
          include: {
            owner: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        });

        // Insert owner into member relationship registry
        const membership = await tx.projectMember.create({
          data: {
            projectId: newProj.id,
            userId: req.user.id,
            role: 'owner'
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        });

        return {
          ...newProj,
          members: [membership],
          tasks: []
        };
      });
    } catch (dbError) {
      console.warn('POST /api/projects: Prisma insert failed, falling back to in-memory state:', dbError.message);
      usingFallback = true;

      const mockId = `proj-${Math.random().toString(36).substring(2, 11)}`;
      const mockMemberId = `mem-${Math.random().toString(36).substring(2, 11)}`;

      const newProj = {
        id: mockId,
        name,
        description: description || null,
        ownerId: req.user.id,
        createdAt: new Date()
      };

      const newMember = {
        id: mockMemberId,
        projectId: mockId,
        userId: req.user.id,
        role: 'owner'
      };

      mockProjects.unshift(newProj);
      mockMembers.push(newMember);

      project = {
        ...newProj,
        owner: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email
        },
        members: [
          {
            ...newMember,
            user: {
              id: req.user.id,
              name: req.user.name,
              email: req.user.email
            }
          }
        ],
        tasks: [],
        _datasource: 'In-Memory Preview'
      };
    }

    return res.status(201).json({ project });
  } catch (error) {
    console.error('Create Project error:', error);
    return res.status(500).json({ error: 'Internal server error while creating project' });
  }
};

/**
 * DELETE /api/projects/:id
 * Restricts deletion strictly to project owners
 * Relational cascade config handles dependent ProjectMember and Task entities 
 */
export const deleteProject = async (req, res) => {
  const { id } = req.params;

  try {
    let resolvedDeletion = false;

    try {
      const project = await prisma.project.findUnique({
        where: { id }
      });

      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      // Check owner authentication capability
      if (project.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Only the project owner can delete it' });
      }

      // Perform deletion (Cascade on relation deletes members and tasks)
      await prisma.project.delete({
        where: { id }
      });
      resolvedDeletion = true;
    } catch (dbError) {
      console.warn('DELETE /api/projects/:id: Prisma deletion failed, operating on mock fallback state:', dbError.message);
      
      const projIndex = mockProjects.findIndex(p => p.id === id);
      if (projIndex === -1) {
        return res.status(404).json({ error: 'Project not found' });
      }

      const project = mockProjects[projIndex];
      
      if (project.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Only the project owner can delete it' });
      }

      // Remove from memory arrays
      mockProjects.splice(projIndex, 1);
      
      // Cascade delete members matching projectId in state
      for (let i = mockMembers.length - 1; i >= 0; i--) {
        if (mockMembers[i].projectId === id) {
          mockMembers.splice(i, 1);
        }
      }

      // Cascade delete tasks matching projectId in state
      for (let i = mockTasks.length - 1; i >= 0; i--) {
        if (mockTasks[i].projectId === id) {
          mockTasks.splice(i, 1);
        }
      }

      resolvedDeletion = true;
    }

    if (resolvedDeletion) {
      return res.status(200).json({ 
        message: 'Project and all cascading references deleted successfully' 
      });
    }

  } catch (error) {
    console.error('Delete Project error:', error);
    return res.status(500).json({ error: 'Internal server error while deleting project' });
  }
};

/**
 * POST /api/projects/:id/members
 * Accepts email in the body. If user not found, returns error. If already added, returns error.
 */
export const inviteMember = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    try {
      // 1. Find User by email in real database
      const userToInvite = await prisma.user.findUnique({
        where: { email: normalizedEmail }
      });

      if (!userToInvite) {
        return res.status(404).json({ error: 'User with this email does not exist' });
      }

      // 2. Find Project and check if caller is member/owner
      const project = await prisma.project.findUnique({
        where: { id },
        include: {
          members: {
            where: { userId: req.user.id }
          }
        }
      });

      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      const isCallerMember = project.ownerId === req.user.id || project.members.length > 0;
      if (!isCallerMember) {
        return res.status(403).json({ error: 'Access denied: You are not a member of this project' });
      }

      // 3. Check if target user is already a member
      const existingMembership = await prisma.projectMember.findFirst({
        where: {
          projectId: id,
          userId: userToInvite.id
        }
      });

      if (existingMembership || project.ownerId === userToInvite.id) {
        return res.status(400).json({ error: 'User is already a member' });
      }

      // 4. Create ProjectMember with role 'member'
      const newMember = await prisma.projectMember.create({
        data: {
          projectId: id,
          userId: userToInvite.id,
          role: 'member'
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });

      return res.status(201).json({
        message: 'Member invited successfully',
        member: {
          id: newMember.userId,
          name: newMember.user.name,
          email: newMember.user.email,
          role: newMember.role,
          memberId: newMember.id
        }
      });

    } catch (dbError) {
      console.warn('POST /api/projects/:id/members: Prisma DB failed, falling back to mock state:', dbError.message);

      // Fallback pathway
      const userToInvite = mockUsers.find(u => u.email === normalizedEmail);
      if (!userToInvite) {
        return res.status(404).json({ error: 'User with this email does not exist' });
      }

      const project = mockProjects.find(p => p.id === id);
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      const isCallerMember = project.ownerId === req.user.id || mockMembers.some(m => m.projectId === id && m.userId === req.user.id);
      if (!isCallerMember) {
        return res.status(403).json({ error: 'Access denied: You are not a member of this project' });
      }

      const isAlreadyMember = project.ownerId === userToInvite.id || mockMembers.some(m => m.projectId === id && m.userId === userToInvite.id);
      if (isAlreadyMember) {
        return res.status(400).json({ error: 'User is already a member' });
      }

      const mockMemberId = `mem-${Math.random().toString(36).substring(2, 11)}`;
      const newMockMember = {
        id: mockMemberId,
        projectId: id,
        userId: userToInvite.id,
        role: 'member'
      };

      mockMembers.push(newMockMember);

      return res.status(201).json({
        message: 'Member invited successfully',
        member: {
          id: userToInvite.id,
          name: userToInvite.name,
          email: userToInvite.email,
          role: 'member',
          memberId: mockMemberId,
          _datasource: 'In-Memory Preview'
        }
      });
    }
  } catch (error) {
    console.error('Invite Member error:', error);
    return res.status(500).json({ error: 'Internal server error while inviting project member' });
  }
};

/**
 * DELETE /api/projects/:id/members/:userId
 * Removes a member from a project. Only the project owner can do this. Owner cannot remove themselves.
 */
export const removeMember = async (req, res) => {
  const { id, userId } = req.params;

  try {
    try {
      const project = await prisma.project.findUnique({
        where: { id }
      });

      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      if (project.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied: Only the project owner can remove members' });
      }

      if (userId === project.ownerId) {
        return res.status(400).json({ error: 'Owner cannot remove themselves' });
      }

      const membership = await prisma.projectMember.findFirst({
        where: {
          projectId: id,
          userId: userId
        }
      });

      if (!membership) {
        return res.status(404).json({ error: 'User is not a member of this project' });
      }

      await prisma.projectMember.delete({
        where: { id: membership.id }
      });

      return res.status(200).json({ message: 'Member removed successfully' });

    } catch (dbError) {
      console.warn('DELETE /api/projects/:id/members/:userId: Prisma DB failed, falling back to mock state:', dbError.message);

      const project = mockProjects.find(p => p.id === id);
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      if (project.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied: Only the project owner can remove members' });
      }

      if (userId === project.ownerId) {
        return res.status(400).json({ error: 'Owner cannot remove themselves' });
      }

      const memberIndex = mockMembers.findIndex(m => m.projectId === id && m.userId === userId);
      if (memberIndex === -1) {
        return res.status(404).json({ error: 'User is not a member of this project' });
      }

      mockMembers.splice(memberIndex, 1);

      return res.status(200).json({ message: 'Member removed successfully' });
    }
  } catch (error) {
    console.error('Remove Member error:', error);
    return res.status(500).json({ error: 'Internal server error while removing project member' });
  }
};

/**
 * GET /api/projects/:id/members
 * Returns all members of a project with their name, email, and role.
 */
export const getMembers = async (req, res) => {
  const { id } = req.params;

  try {
    try {
      const project = await prisma.project.findUnique({
        where: { id },
        include: {
          members: {
            where: { userId: req.user.id }
          }
        }
      });

      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      const isMember = project.ownerId === req.user.id || project.members.length > 0;
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied: You are not authorized to view members of this project' });
      }

      const memberships = await prisma.projectMember.findMany({
        where: { projectId: id },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });

      const members = memberships.map(m => ({
        id: m.userId,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
        memberId: m.id
      }));

      return res.status(200).json({ members });

    } catch (dbError) {
      console.warn('GET /api/projects/:id/members: Prisma DB failed, falling back to mock state:', dbError.message);

      const project = mockProjects.find(p => p.id === id);
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      const isMember = project.ownerId === req.user.id || mockMembers.some(m => m.projectId === id && m.userId === req.user.id);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied: You are not authorized to view members of this project' });
      }

      const members = mockMembers
        .filter(m => m.projectId === id)
        .map(m => {
          let memberUser = mockUsers.find(u => u.id === m.userId);
          if (!memberUser && m.userId === req.user.id) {
            memberUser = req.user;
          }
          return {
            id: m.userId,
            name: memberUser ? memberUser.name : 'Project Member',
            email: memberUser ? memberUser.email : 'member@example.com',
            role: m.role,
            memberId: m.id,
            _datasource: 'In-Memory Preview'
          };
        });

      return res.status(200).json({ members });
    }
  } catch (error) {
    console.error('Get Members error:', error);
    return res.status(500).json({ error: 'Internal server error while fetching project members' });
  }
};
