import React, { useState, useEffect } from 'react';
import {
  Users,
  Settings,
  Lock,
  Shield,
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  UserCheck,
  UserX,
} from 'lucide-react';
import { TeamMember } from '@react-monorepo/shared/types';
import { Button } from '@react-monorepo/ui';
import { Input } from '@react-monorepo/ui';
import { Card } from '@react-monorepo/ui';
import { Modal } from '@react-monorepo/ui';

interface Company {
  id: string;
  name: string;
  slug: string;
  contact_email?: string;
}

interface AccountsSettingsProps {
  company: Company;
  currentUser: TeamMember;
  teamMembers: TeamMember[];
  onUpdateCompany: (updates: Partial<Company>) => Promise<void>;
  onAddTeamMember: (member: Omit<TeamMember, 'id'>) => Promise<void>;
  onUpdateTeamMember: (
    id: string,
    updates: Partial<TeamMember>
  ) => Promise<void>;
  onDeleteTeamMember: (id: string) => Promise<void>;
  onChangePassword: (oldPassword: string, newPassword: string) => Promise<void>;
}

const AccountsSettings: React.FC<AccountsSettingsProps> = ({
  company,
  currentUser,
  teamMembers,
  onUpdateCompany,
  onAddTeamMember,
  onUpdateTeamMember,
  onDeleteTeamMember,
  onChangePassword,
}) => {
  const [activeTab, setActiveTab] = useState<'company' | 'team' | 'security'>(
    'company'
  );
  const [isEditing, setIsEditing] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);

  // Company form state
  const [companyForm, setCompanyForm] = useState({
    name: company.name,
    contact_email: company.contact_email || '',
  });

  // New member form state
  const [newMemberForm, setNewMemberForm] = useState({
    name: '',
    email: '',
    role: 'Prep Cook',
    skills: [] as string[],
    availability: 'available' as TeamMember['availability'],
    password: '',
  });

  // Password change form state
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Edit member form state
  const [editMemberForm, setEditMemberForm] = useState({
    name: '',
    email: '',
    role: 'Prep Cook',
    skills: [] as string[],
    availability: 'available' as TeamMember['availability'],
  });

  useEffect(() => {
    if (editingMember) {
      setEditMemberForm({
        name: editingMember.name,
        email: editingMember.email,
        role: editingMember.role,
        skills: editingMember.skills || [],
        availability: editingMember.availability,
      });
    }
  }, [editingMember]);

  const handleSaveCompany = async () => {
    try {
      await onUpdateCompany(companyForm);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update company:', error);
      alert('Failed to update company information');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberForm.name.trim() || !newMemberForm.email.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      await onAddTeamMember({
        name: newMemberForm.name,
        email: newMemberForm.email,
        role: newMemberForm.role,
        skills: newMemberForm.skills,
        availability: newMemberForm.availability,
        currentTasks: 0,
        password: newMemberForm.password || 'temp123',
      });

      setNewMemberForm({
        name: '',
        email: '',
        role: 'Prep Cook',
        skills: [],
        availability: 'available',
        password: '',
      });
      setShowAddMember(false);
    } catch (error) {
      console.error('Failed to add team member:', error);
      alert('Failed to add team member');
    }
  };

  const handleEditMember = async () => {
    if (!editingMember) return;

    try {
      await onUpdateTeamMember(editingMember.id, editMemberForm);
      setEditingMember(null);
    } catch (error) {
      console.error('Failed to update team member:', error);
      alert('Failed to update team member');
    }
  };

  const handleDeleteMember = async (member: TeamMember) => {
    if (member.id === currentUser.id) {
      alert('You cannot delete your own account');
      return;
    }

    if (
      !confirm(
        `Are you sure you want to delete ${member.name}? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await onDeleteTeamMember(member.id);
    } catch (error) {
      console.error('Failed to delete team member:', error);
      alert('Failed to delete team member');
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('New passwords do not match');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    try {
      await onChangePassword(
        passwordForm.oldPassword,
        passwordForm.newPassword
      );
      setPasswordForm({
        oldPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setShowChangePassword(false);
      alert('Password changed successfully');
    } catch (error) {
      console.error('Failed to change password:', error);
      alert('Failed to change password. Please check your current password.');
    }
  };

  const getRoleBadgeColor = (role: TeamMember['role']) => {
    switch (role) {
      case 'Head Chef':
        return 'bg-purple-100 text-purple-800';
      case 'Sous Chef':
        return 'bg-blue-100 text-blue-800';
      case 'Line Cook':
        return 'bg-green-100 text-green-800';
      case 'Prep Cook':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getAvailabilityIcon = (availability: TeamMember['availability']) => {
    switch (availability) {
      case 'available':
        return <UserCheck className="w-4 h-4 text-green-600" />;
      case 'busy':
        return <UserX className="w-4 h-4 text-red-600" />;
      case 'unavailable':
        return <UserX className="w-4 h-4 text-gray-600" />;
      default:
        return <UserCheck className="w-4 h-4 text-green-600" />;
    }
  };

  const canManageTeam =
    currentUser.role === 'Head Chef' || currentUser.role === 'Sous Chef';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Settings & Accounts
        </h1>
        <p className="text-gray-600">
          Manage your restaurant's settings, team members, and permissions
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('company')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'company'
                ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Settings className="w-4 h-4 inline mr-2" />
            Company Settings
          </button>
          <button
            onClick={() => setActiveTab('team')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'team'
                ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Users className="w-4 h-4 inline mr-2" />
            Team Management
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'security'
                ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Shield className="w-4 h-4 inline mr-2" />
            Security
          </button>
        </div>

        <div className="p-6">
          {/* Company Settings Tab */}
          {activeTab === 'company' && (
            <div className="space-y-6">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold">Company Information</h3>
                  {!isEditing ? (
                    <Button
                      onClick={() => setIsEditing(true)}
                      variant="outline"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button onClick={handleSaveCompany}>
                        <Save className="w-4 h-4 mr-2" />
                        Save
                      </Button>
                      <Button
                        onClick={() => setIsEditing(false)}
                        variant="outline"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Restaurant Name
                    </label>
                    {isEditing ? (
                      <Input
                        value={companyForm.name}
                        onChange={e =>
                          setCompanyForm(prev => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        placeholder="Restaurant name"
                      />
                    ) : (
                      <div className="p-3 bg-gray-50 rounded-lg text-gray-900">
                        {company.name}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company ID
                    </label>
                    <div className="p-3 bg-gray-50 rounded-lg text-gray-900">
                      {company.slug}
                      <span className="text-xs text-gray-500 block">
                        Cannot be changed
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Contact Email
                    </label>
                    {isEditing ? (
                      <Input
                        type="email"
                        value={companyForm.contact_email}
                        onChange={e =>
                          setCompanyForm(prev => ({
                            ...prev,
                            contact_email: e.target.value,
                          }))
                        }
                        placeholder="contact@restaurant.com"
                      />
                    ) : (
                      <div className="p-3 bg-gray-50 rounded-lg text-gray-900">
                        {company.contact_email || 'Not set'}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Team Management Tab */}
          {activeTab === 'team' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Team Members</h3>
                {canManageTeam && (
                  <Button onClick={() => setShowAddMember(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Team Member
                  </Button>
                )}
              </div>

              <div className="grid gap-4">
                {teamMembers.map(member => (
                  <Card key={member.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-gray-900">
                              {member.name}
                              {member.id === currentUser.id && (
                                <span className="text-sm text-blue-600 ml-2">
                                  (You)
                                </span>
                              )}
                            </h4>
                            {getAvailabilityIcon(member.availability)}
                          </div>
                          <p className="text-sm text-gray-600">
                            {member.email}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(member.role)}`}
                            >
                              {member.role}
                            </span>
                            <span className="text-xs text-gray-500 capitalize">
                              {member.availability}
                            </span>
                          </div>
                        </div>
                      </div>

                      {canManageTeam && (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingMember(member)}
                          >
                            <Edit className="w-3 h-3" />
                          </Button>
                          {member.id !== currentUser.id && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteMember(member)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>

              {!canManageTeam && (
                <div className="text-center p-6 bg-yellow-50 rounded-lg">
                  <Shield className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                  <p className="text-sm text-yellow-800">
                    Only Head Chefs and Sous Chefs can manage team members
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  Password & Security
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900">
                        Change Password
                      </h4>
                      <p className="text-sm text-gray-600">
                        Update your account password
                      </p>
                    </div>
                    <Button
                      onClick={() => setShowChangePassword(true)}
                      variant="outline"
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      Change Password
                    </Button>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  Account Information
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Your Role:</span>
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(currentUser.role)}`}
                    >
                      {currentUser.role}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">
                      Account Status:
                    </span>
                    <span className="flex items-center gap-1 text-sm text-green-600">
                      {getAvailabilityIcon(currentUser.availability)}
                      {currentUser.availability.charAt(0).toUpperCase() +
                        currentUser.availability.slice(1)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Email:</span>
                    <span className="text-sm text-gray-900">
                      {currentUser.email}
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Add Team Member Modal */}
      <Modal isOpen={showAddMember} onClose={() => setShowAddMember(false)}>
        <h3 className="text-lg font-semibold mb-4">Add Team Member</h3>
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Name
            </label>
            <Input
              value={newMemberForm.name}
              onChange={e =>
                setNewMemberForm(prev => ({ ...prev, name: e.target.value }))
              }
              placeholder="Full name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <Input
              type="email"
              value={newMemberForm.email}
              onChange={e =>
                setNewMemberForm(prev => ({ ...prev, email: e.target.value }))
              }
              placeholder="email@restaurant.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Role
            </label>
            <select
              value={newMemberForm.role}
              onChange={e =>
                setNewMemberForm(prev => ({
                  ...prev,
                  role: e.target.value as TeamMember['role'],
                }))
              }
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="Prep Cook">Prep Cook</option>
              <option value="Line Cook">Line Cook</option>
              <option value="Sous Chef">Sous Chef</option>
              {currentUser.role === 'Head Chef' && (
                <option value="Head Chef">Head Chef</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Availability
            </label>
            <select
              value={newMemberForm.availability}
              onChange={e =>
                setNewMemberForm(prev => ({
                  ...prev,
                  availability: e.target.value as TeamMember['availability'],
                }))
              }
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              Add Team Member
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddMember(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Team Member Modal */}
      <Modal isOpen={!!editingMember} onClose={() => setEditingMember(null)}>
        <h3 className="text-lg font-semibold mb-4">Edit Team Member</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Name
            </label>
            <Input
              value={editMemberForm.name}
              onChange={e =>
                setEditMemberForm(prev => ({ ...prev, name: e.target.value }))
              }
              placeholder="Full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <Input
              type="email"
              value={editMemberForm.email}
              onChange={e =>
                setEditMemberForm(prev => ({ ...prev, email: e.target.value }))
              }
              placeholder="email@restaurant.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Role
            </label>
            <select
              value={editMemberForm.role}
              onChange={e =>
                setEditMemberForm(prev => ({
                  ...prev,
                  role: e.target.value as TeamMember['role'],
                }))
              }
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="Prep Cook">Prep Cook</option>
              <option value="Line Cook">Line Cook</option>
              <option value="Sous Chef">Sous Chef</option>
              {currentUser.role === 'Head Chef' && (
                <option value="Head Chef">Head Chef</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Availability
            </label>
            <select
              value={editMemberForm.availability}
              onChange={e =>
                setEditMemberForm(prev => ({
                  ...prev,
                  availability: e.target.value as TeamMember['availability'],
                }))
              }
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleEditMember} className="flex-1">
              Save Changes
            </Button>
            <Button variant="outline" onClick={() => setEditingMember(null)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={showChangePassword}
        onClose={() => setShowChangePassword(false)}
      >
        <h3 className="text-lg font-semibold mb-4">Change Password</h3>
        <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Current Password
            </label>
            <Input
              type="password"
              value={passwordForm.oldPassword}
              onChange={e =>
                setPasswordForm(prev => ({
                  ...prev,
                  oldPassword: e.target.value,
                }))
              }
              placeholder="Enter current password"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              New Password
            </label>
            <Input
              type="password"
              value={passwordForm.newPassword}
              onChange={e =>
                setPasswordForm(prev => ({
                  ...prev,
                  newPassword: e.target.value,
                }))
              }
              placeholder="Enter new password"
              required
              minLength={6}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Confirm New Password
            </label>
            <Input
              type="password"
              value={passwordForm.confirmPassword}
              onChange={e =>
                setPasswordForm(prev => ({
                  ...prev,
                  confirmPassword: e.target.value,
                }))
              }
              placeholder="Confirm new password"
              required
              minLength={6}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              Change Password
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowChangePassword(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AccountsSettings;
