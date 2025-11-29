import { useState, useEffect } from 'react';
import { User, AuthState, TeamMember } from '@react-monorepo/shared/types';

const STORAGE_KEY = 'kitchen_auth';

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    currentUser: null,
  });

  // Test team members with login credentials
  const teamMembers: TeamMember[] = [
    {
      id: '1',
      name: 'Alex Thompson',
      role: 'Head Chef',
      skills: ['sauces', 'proteins', 'leadership'],
      availability: 'available',
      currentTasks: 0,
      email: 'chef@test.com',
      password: 'test123',
    },
    {
      id: '2',
      name: 'Jordan Smith',
      role: 'Sous Chef',
      skills: ['management', 'proteins', 'training'],
      availability: 'available',
      currentTasks: 0,
      email: 'sous@test.com',
      password: 'test123',
    },
    {
      id: '3',
      name: 'Taylor Johnson',
      role: 'Line Cook',
      skills: ['grilling', 'proteins', 'plating'],
      availability: 'available',
      currentTasks: 0,
      email: 'line@test.com',
      password: 'test123',
    },
    {
      id: '4',
      name: 'Casey Wilson',
      role: 'Prep Cook',
      skills: ['vegetables', 'basic prep', 'portioning'],
      availability: 'available',
      currentTasks: 0,
      email: 'prep@test.com',
      password: 'test123',
    },
    {
      id: '5',
      name: 'Morgan Davis',
      role: 'Prep Cook',
      skills: ['vegetables', 'portioning', 'stocks'],
      availability: 'available',
      currentTasks: 0,
      email: 'prep2@test.com',
      password: 'test123',
    },
    {
      id: '6',
      name: 'Riley Brown',
      role: 'Pastry Chef',
      skills: ['baking', 'desserts', 'breads'],
      availability: 'available',
      currentTasks: 0,
      email: 'pastry@test.com',
      password: 'test123',
    },
  ];

  // Load auth state from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsedAuth = JSON.parse(stored);
        setAuthState(parsedAuth);
      } catch (error) {
        console.error('Failed to parse stored auth:', error);
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  // Save auth state to localStorage whenever it changes
  useEffect(() => {
    if (authState.isAuthenticated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(authState));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [authState]);

  const login = (email: string, password: string): boolean => {
    // Find team member by email and password
    const member = teamMembers.find(
      m => m.email === email && m.password === password
    );

    if (member) {
      const user: User = {
        id: member.id,
        name: member.name,
        role: member.role,
        email: member.email,
        skills: member.skills,
        availability: member.availability,
      };

      setAuthState({
        isAuthenticated: true,
        currentUser: user,
      });

      return true;
    }

    return false;
  };

  const logout = () => {
    setAuthState({
      isAuthenticated: false,
      currentUser: null,
    });
  };

  return {
    ...authState,
    login,
    logout,
    teamMembers,
  };
};
