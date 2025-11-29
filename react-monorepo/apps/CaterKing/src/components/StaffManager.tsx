import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';
import { Input } from '@react-monorepo/ui';
import { Label } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from '@react-monorepo/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@react-monorepo/ui';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@react-monorepo/ui';
import { Alert, AlertDescription } from '@react-monorepo/ui';
import {
  Plus,
  Users,
  UserPlus,
  Mail,
  Edit,
  Trash2,
  UserCheck,
  UserX,
  Clock,
  CheckCircle,
  AlertCircle,
  Award,
  Calendar,
  TrendingUp,
  Shield,
  Star,
} from 'lucide-react';
import { useCompany } from '../contexts/CompanyContext';
import { usePermissions } from '../hooks/usePermissions';
import { PermissionGuard } from './PermissionGuard';
// TODO: StaffService, StaffRepository, and staff types need to be migrated
// import { StaffService } from '../../packages/data/src/services/StaffService';
// import { StaffRepository } from '../../packages/data/src/repositories/StaffRepository';
// import type {
//   StaffMember,
//   StaffRole,
//   StaffCertification,
//   StaffSkill,
//   StaffAvailabilitySchedule,
//   StaffTimeOffRequest,
//   CertificationAlert,
//   ProficiencyLevel,
//   DayOfWeek,
// } from '../../packages/data/src/types/staff';

// Placeholder types until staff types are migrated
export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  company_id: string;
  skills?: string[];
  certifications?: StaffCertification[];
  [key: string]: any;
}

export interface StaffRole {
  id: string;
  name: string;
  slug: string;
  hierarchy_level: number;
  permissions: Record<string, boolean>;
  company_id: string;
}

export interface StaffCertification {
  id: string;
  staff_id: string;
  certification_name: string;
  certification_type: string;
  issue_date: string;
  expiration_date: string;
  issuing_organization: string;
}

export interface StaffSkill {
  id: string;
  staff_id: string;
  skill_name: string;
  proficiency_level: string;
}

export interface StaffAvailabilitySchedule {
  id: string;
  staff_id: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
}

export interface StaffTimeOffRequest {
  id: string;
  staff_id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
}

export interface CertificationAlert {
  id: string;
  staff_id: string;
  certification_name: string;
  expiration_date: string;
  days_until_expiration: number;
}

export type ProficiencyLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

// Placeholder services
class StaffService {
  async getCertificationAlerts(companyId: string, days: number): Promise<CertificationAlert[]> {
    console.warn('[StaffService] getCertificationAlerts not yet migrated');
    return [];
  }
  async onboardStaffMember(data: any): Promise<any> {
    console.warn('[StaffService] onboardStaffMember not yet migrated');
    return { success: false, error: 'Not yet migrated' };
  }
  async offboardStaffMember(staffId: string, companyId: string): Promise<any> {
    console.warn('[StaffService] offboardStaffMember not yet migrated');
    return { success: false, error: 'Not yet migrated' };
  }
  async createDefaultRoles(companyId: string): Promise<any> {
    console.warn('[StaffService] createDefaultRoles not yet migrated');
    return { success: false, error: 'Not yet migrated' };
  }
}

class StaffRepository {
  async loadByCompany(companyId: string): Promise<StaffMember[]> {
    console.warn('[StaffRepository] loadByCompany not yet migrated');
    return [];
  }
  async loadRoles(companyId: string): Promise<StaffRole[]> {
    console.warn('[StaffRepository] loadRoles not yet migrated');
    return [];
  }
  async findById(id: string, companyId: string): Promise<StaffMember | null> {
    console.warn('[StaffRepository] findById not yet migrated');
    return null;
  }
  async findRoleBySlug(slug: string, companyId: string): Promise<StaffRole | null> {
    console.warn('[StaffRepository] findRoleBySlug not yet migrated');
    return null;
  }
}

interface StaffManagerProps {
  onStaffUpdate?: () => void;
}

export function StaffManager({ onStaffUpdate }: StaffManagerProps) {
  const { currentCompany, currentEmployee } = useCompany();
  const { hasPermission, isAdmin, isManager } = usePermissions();
  const [staffService] = useState(() => new StaffService());
  const [staffRepo] = useState(() => new StaffRepository());

  // State management
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [certAlerts, setCertAlerts] = useState<CertificationAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog states
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [isEditStaffOpen, setIsEditStaffOpen] = useState(false);
  const [isAddCertOpen, setIsAddCertOpen] = useState(false);
  const [isTimeOffOpen, setIsTimeOffOpen] = useState(false);
  const [isRoleAssignOpen, setIsRoleAssignOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [newRoleSlug, setNewRoleSlug] = useState('');

  // Form states
  const [newStaffForm, setNewStaffForm] = useState({
    name: '',
    email: '',
    role: 'Line Cook',
    skills: [] as string[],
  });

  const [certForm, setCertForm] = useState({
    staff_id: '',
    certification_name: '',
    certification_type: 'food_safety' as const,
    issue_date: '',
    expiration_date: '',
    issuing_organization: '',
  });

  const [skillInput, setSkillInput] = useState('');
  const [activeTab, setActiveTab] = useState('staff');

  // Load data
  useEffect(() => {
    if (currentCompany?.id) {
      loadStaffData();
    }
  }, [currentCompany?.id]);

  const loadStaffData = async () => {
    if (!currentCompany?.id) return;

    setLoading(true);
    setError(null);

    try {
      // Load all staff
      const staffData = await staffRepo.loadByCompany(currentCompany.id);
      setStaff(staffData);

      // Load roles
      const rolesData = await staffRepo.loadRoles(currentCompany.id);
      setRoles(rolesData);

      // Check for expiring certifications
      const alerts = await staffService.getCertificationAlerts(currentCompany.id, 30);
      setCertAlerts(alerts);

      // Initialize default roles if none exist
      if (rolesData.length === 0) {
        const result = await staffService.createDefaultRoles(currentCompany.id);
        if (result.success && result.data) {
          setRoles(result.data);
        }
      }
    } catch (err) {
      setError(`Failed to load staff data: ${err}`);
      console.error('[StaffManager] Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle staff onboarding
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentCompany?.id) return;

    setLoading(true);
    try {
      const result = await staffService.onboardStaffMember(
        currentCompany.id,
        {
          email: newStaffForm.email,
          name: newStaffForm.name,
          role: newStaffForm.role,
        },
        newStaffForm.skills
      );

      if (result.success) {
        setNewStaffForm({
          name: '',
          email: '',
          role: 'Line Cook',
          skills: [],
        });
        setIsAddStaffOpen(false);
        await loadStaffData();
        onStaffUpdate?.();
      } else {
        setError(result.error || 'Failed to add staff member');
      }
    } catch (err) {
      setError(`Failed to add staff member: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle skill addition
  const handleAddSkill = () => {
    if (skillInput.trim() && !newStaffForm.skills.includes(skillInput.trim())) {
      setNewStaffForm({
        ...newStaffForm,
        skills: [...newStaffForm.skills, skillInput.trim()],
      });
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setNewStaffForm({
      ...newStaffForm,
      skills: newStaffForm.skills.filter((s) => s !== skill),
    });
  };

  // Handle staff deactivation
  const handleDeactivateStaff = async (staffId: string) => {
    if (!currentCompany?.id) return;

    const confirmed = window.confirm(
      'Are you sure you want to deactivate this staff member? They will no longer be able to access the system.'
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const result = await staffService.offboardStaffMember(staffId, currentCompany.id);
      if (result.success) {
        await loadStaffData();
        onStaffUpdate?.();
      } else {
        setError(result.error || 'Failed to deactivate staff member');
      }
    } catch (err) {
      setError(`Failed to deactivate staff member: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle role assignment
  const handleAssignRole = async () => {
    if (!currentCompany?.id || !selectedStaff || !currentEmployee?.id || !newRoleSlug) return;

    setLoading(true);
    try {
      const result = await staffService.assignRole(
        selectedStaff.id,
        newRoleSlug,
        currentCompany.id,
        currentEmployee.id
      );

      if (result.success) {
        setIsRoleAssignOpen(false);
        setSelectedStaff(null);
        setNewRoleSlug('');
        await loadStaffData();
        onStaffUpdate?.();
      } else {
        setError(result.error || 'Failed to assign role');
      }
    } catch (err) {
      setError(`Failed to assign role: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle certification add
  const handleAddCertification = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentCompany?.id || !certForm.staff_id) return;

    setLoading(true);
    try {
      const result = await staffService.addCertification({
        company_id: currentCompany.id,
        ...certForm,
      });

      if (result.success) {
        setCertForm({
          staff_id: '',
          certification_name: '',
          certification_type: 'food_safety',
          issue_date: '',
          expiration_date: '',
          issuing_organization: '',
        });
        setIsAddCertOpen(false);
        await loadStaffData();
      } else {
        setError(result.error || 'Failed to add certification');
      }
    } catch (err) {
      setError(`Failed to add certification: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading && staff.length === 0) {
    return (
      <Card className="w-full">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <span className="ml-3 text-gray-600">Loading staff...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="w-8 h-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Staff Management</h2>
            <p className="text-sm text-gray-600">
              Manage your team of {staff.filter((s) => s.is_active).length} active members
            </p>
          </div>
        </div>

        <PermissionGuard permission="canManageStaff">
          <Dialog open={isAddStaffOpen} onOpenChange={setIsAddStaffOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <UserPlus className="w-4 h-4" />
                Add Staff Member
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Staff Member</DialogTitle>
              <DialogDescription>
                Add a new staff member to your team. They will receive an invitation email.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddStaff} className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={newStaffForm.name}
                  onChange={(e) => setNewStaffForm({ ...newStaffForm, name: e.target.value })}
                  placeholder="John Smith"
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={newStaffForm.email}
                  onChange={(e) => setNewStaffForm({ ...newStaffForm, email: e.target.value })}
                  placeholder="john@example.com"
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="role">Role</Label>
                <Select
                  value={newStaffForm.role}
                  onValueChange={(value) => setNewStaffForm({ ...newStaffForm, role: value })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.role_name}>
                        {role.role_name}
                      </SelectItem>
                    ))}
                    {roles.length === 0 && (
                      <>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Manager">Manager</SelectItem>
                        <SelectItem value="Chef">Chef</SelectItem>
                        <SelectItem value="Line Cook">Line Cook</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Skills (Optional)</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    placeholder="e.g., Knife Skills"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSkill();
                      }
                    }}
                  />
                  <Button type="button" onClick={handleAddSkill} variant="outline">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {newStaffForm.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {newStaffForm.skills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => handleRemoveSkill(skill)}
                      >
                        {skill} ×
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddStaffOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Adding...' : 'Add Staff Member'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        </PermissionGuard>
      </div>

      {/* Role Assignment Dialog */}
      <Dialog open={isRoleAssignOpen} onOpenChange={setIsRoleAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Role to {selectedStaff?.name}</DialogTitle>
            <DialogDescription>
              Assign a role to this staff member to control their permissions and access.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Current Role</Label>
              <Badge className="mt-1">{selectedStaff?.role}</Badge>
            </div>
            <div>
              <Label>New Role *</Label>
              <Select value={newRoleSlug} onValueChange={setNewRoleSlug}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select new role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.role_slug}>
                      {role.role_name} (Level {role.hierarchy_level})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsRoleAssignOpen(false);
                setSelectedStaff(null);
                setNewRoleSlug('');
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleAssignRole} disabled={!newRoleSlug || loading}>
              {loading ? 'Assigning...' : 'Assign Role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="w-4 h-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Certification Alerts */}
      {certAlerts.length > 0 && (
        <Alert>
          <Award className="w-4 h-4" />
          <AlertDescription>
            <strong>{certAlerts.length} certification(s)</strong> expiring soon. Check the Certifications tab.
          </AlertDescription>
        </Alert>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="staff">
            <Users className="w-4 h-4 mr-2" />
            Staff ({staff.filter((s) => s.is_active).length})
          </TabsTrigger>
          <TabsTrigger value="certifications">
            <Award className="w-4 h-4 mr-2" />
            Certifications
          </TabsTrigger>
          <TabsTrigger value="availability">
            <Calendar className="w-4 h-4 mr-2" />
            Availability
          </TabsTrigger>
          <TabsTrigger value="time-off">
            <Clock className="w-4 h-4 mr-2" />
            Time Off
          </TabsTrigger>
        </TabsList>

        {/* Staff List Tab */}
        <TabsContent value="staff" className="space-y-4">
          {staff.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-4">No staff members yet</p>
                  <Button onClick={() => setIsAddStaffOpen(true)}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add Your First Staff Member
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {staff.map((member) => (
                <Card key={member.id} className={member.is_active ? '' : 'opacity-60'}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {member.is_active ? (
                          <UserCheck className="w-5 h-5 text-green-600" />
                        ) : (
                          <UserX className="w-5 h-5 text-gray-400" />
                        )}
                        <CardTitle className="text-lg">{member.name}</CardTitle>
                      </div>
                      <Badge variant={member.is_active ? 'default' : 'secondary'}>
                        {member.role}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Email */}
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Mail className="w-4 h-4" />
                      {member.email}
                    </div>

                    {/* Skills */}
                    {member.skills && member.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {member.skills.slice(0, 3).map((skill) => (
                          <Badge key={skill} variant="outline" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                        {member.skills.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{member.skills.length - 3} more
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Current workload */}
                    <div className="flex items-center gap-2 text-sm">
                      <TrendingUp className="w-4 h-4 text-blue-600" />
                      <span className="text-gray-600">
                        {member.current_tasks} active task{member.current_tasks !== 1 ? 's' : ''}
                      </span>
                    </div>

                    {/* Availability */}
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          member.availability === 'available'
                            ? 'bg-green-500'
                            : member.availability === 'busy'
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                      />
                      <span className="text-sm text-gray-600 capitalize">
                        {member.availability}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSelectedStaff(member);
                          setIsEditStaffOpen(true);
                        }}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      <PermissionGuard permission="canManageStaff">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedStaff(member);
                            setIsRoleAssignOpen(true);
                          }}
                          title="Change role"
                        >
                          <Shield className="w-4 h-4" />
                        </Button>
                      </PermissionGuard>
                      {member.is_active ? (
                        <PermissionGuard permission="canManageStaff">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeactivateStaff(member.id)}
                          >
                            <UserX className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>
                      ) : (
                        <PermissionGuard permission="canManageStaff">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-green-600"
                            onClick={async () => {
                              if (currentCompany?.id) {
                                await staffService.updateStaffProfile(member.id, currentCompany.id, {
                                  is_active: true,
                                  availability: 'available',
                                });
                                await loadStaffData();
                              }
                            }}
                          >
                            <UserCheck className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Certifications Tab */}
        <TabsContent value="certifications" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-lg font-semibold">Staff Certifications</h3>
              <p className="text-sm text-gray-600">
                Track food safety, allergen awareness, and other required certifications
              </p>
            </div>
            <Dialog open={isAddCertOpen} onOpenChange={setIsAddCertOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Certification
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Certification</DialogTitle>
                  <DialogDescription>
                    Add a certification or qualification for this staff member.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddCertification} className="space-y-4">
                  <div>
                    <Label>Staff Member *</Label>
                    <Select
                      value={certForm.staff_id}
                      onValueChange={(value) => setCertForm({ ...certForm, staff_id: value })}
                      required
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select staff member" />
                      </SelectTrigger>
                      <SelectContent>
                        {staff.filter((s) => s.is_active).map((member) => (
                          <SelectItem key={member.id} value={member.id}>
                            {member.name} - {member.role}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Certification Name *</Label>
                    <Input
                      value={certForm.certification_name}
                      onChange={(e) =>
                        setCertForm({ ...certForm, certification_name: e.target.value })
                      }
                      placeholder="ServSafe Food Handler"
                      required
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label>Type</Label>
                    <Select
                      value={certForm.certification_type}
                      onValueChange={(value: any) =>
                        setCertForm({ ...certForm, certification_type: value })
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="food_safety">Food Safety</SelectItem>
                        <SelectItem value="allergen_awareness">Allergen Awareness</SelectItem>
                        <SelectItem value="first_aid">First Aid</SelectItem>
                        <SelectItem value="servsafe">ServSafe</SelectItem>
                        <SelectItem value="haccp">HACCP</SelectItem>
                        <SelectItem value="alcohol_service">Alcohol Service</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Issuing Organization</Label>
                    <Input
                      value={certForm.issuing_organization}
                      onChange={(e) =>
                        setCertForm({ ...certForm, issuing_organization: e.target.value })
                      }
                      placeholder="ServSafe"
                      className="mt-1"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Issue Date</Label>
                      <Input
                        type="date"
                        value={certForm.issue_date}
                        onChange={(e) => setCertForm({ ...certForm, issue_date: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>Expiration Date</Label>
                      <Input
                        type="date"
                        value={certForm.expiration_date}
                        onChange={(e) =>
                          setCertForm({ ...certForm, expiration_date: e.target.value })
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsAddCertOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">Add Certification</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Certification Alerts */}
          {certAlerts.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-semibold text-sm text-gray-700">Expiring Soon</h4>
              {certAlerts.map((alert) => (
                <Alert
                  key={alert.certification.id}
                  variant={alert.severity === 'critical' ? 'destructive' : 'default'}
                >
                  <AlertCircle className="w-4 h-4" />
                  <AlertDescription>
                    <strong>{alert.staffMember.name}</strong>'s{' '}
                    <strong>{alert.certification.certification_name}</strong> expires in{' '}
                    <strong>{alert.daysUntilExpiration} days</strong>
                  </AlertDescription>
                </Alert>
              ))}
            </div>
          )}

          {/* Certification tab removed - functionality not implemented */}
        </TabsContent>

        {/* Availability Tab */}
        <TabsContent value="availability" className="space-y-4">
          {/* Availability tab removed - functionality not implemented */}
        </TabsContent>

        {/* Time Off Tab */}
        <TabsContent value="time-off" className="space-y-4">
          {/* Time-off tab removed - functionality not implemented */}
        </TabsContent>
      </Tabs>
    </div>
  );
}

