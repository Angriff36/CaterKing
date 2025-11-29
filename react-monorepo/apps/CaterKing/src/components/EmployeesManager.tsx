import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';
import { Input } from '@react-monorepo/ui';
import { Label } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@react-monorepo/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@react-monorepo/ui';
import { Plus, Users, Trash2, UserCheck } from 'lucide-react';
import type { Employee } from '../App';

interface EmployeesManagerProps {
  employees: Employee[];
  setEmployees: (employees: Employee[]) => void;
}

export function EmployeesManager({ employees, setEmployees }: EmployeesManagerProps) {
  const [isAddingEmployee, setIsAddingEmployee] = useState(false);
  const [newEmployee, setNewEmployee] = useState({ name: '', role: '', skillLevel: 'beginner' as const });

  const addEmployee = () => {
    if (newEmployee.name && newEmployee.role) {
      const employee: Employee = {
        id: Date.now().toString(),
        name: newEmployee.name,
        role: newEmployee.role,
        skillLevel: newEmployee.skillLevel
      };
      setEmployees([...employees, employee]);
      setNewEmployee({ name: '', role: '', skillLevel: 'beginner' });
      setIsAddingEmployee(false);
    }
  };

  const deleteEmployee = (employeeId: string) => {
    setEmployees(employees.filter(employee => employee.id !== employeeId));
  };

  const getSkillLevelColor = (skillLevel: string) => {
    switch (skillLevel) {
      case 'beginner':
        return 'bg-green-100 text-green-800';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800';
      case 'advanced':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const skillLevelCounts = employees.reduce((counts, employee) => {
    counts[employee.skillLevel] = (counts[employee.skillLevel] || 0) + 1;
    return counts;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Employees</h1>
          <p className="text-muted-foreground">Manage your kitchen staff and their skill levels</p>
        </div>
        <Dialog open={isAddingEmployee} onOpenChange={setIsAddingEmployee}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Employee
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Employee</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="employeeName">Name</Label>
                <Input
                  id="employeeName"
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                  placeholder="John Smith"
                />
              </div>
              <div>
                <Label htmlFor="employeeRole">Role</Label>
                <Input
                  id="employeeRole"
                  value={newEmployee.role}
                  onChange={(e) => setNewEmployee({ ...newEmployee, role: e.target.value })}
                  placeholder="Head Chef, Sous Chef, Line Cook, etc."
                />
              </div>
              <div>
                <Label htmlFor="skillLevel">Skill Level</Label>
                <Select
                  value={newEmployee.skillLevel}
                  onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => 
                    setNewEmployee({ ...newEmployee, skillLevel: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsAddingEmployee(false)}>
                  Cancel
                </Button>
                <Button onClick={addEmployee}>Add Employee</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Skill Level Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Beginner</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{skillLevelCounts.beginner || 0}</div>
            <p className="text-xs text-muted-foreground">Entry level staff</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Intermediate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{skillLevelCounts.intermediate || 0}</div>
            <p className="text-xs text-muted-foreground">Experienced staff</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Advanced</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{skillLevelCounts.advanced || 0}</div>
            <p className="text-xs text-muted-foreground">Expert level staff</p>
          </CardContent>
        </Card>
      </div>

      {/* Employee List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {employees.map((employee) => (
          <Card key={employee.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-muted-foreground" />
                  <CardTitle className="text-lg">{employee.name}</CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteEmployee(employee.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-muted-foreground">Role</p>
                  <p>{employee.role}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Skill Level</p>
                  <Badge 
                    variant="outline"
                    className={getSkillLevelColor(employee.skillLevel)}
                  >
                    {employee.skillLevel}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {employees.length === 0 && (
        <div className="text-center py-12">
          <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3>No employees yet</h3>
          <p className="text-muted-foreground mb-4">Start by adding your kitchen staff members.</p>
          <Button onClick={() => setIsAddingEmployee(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Your First Employee
          </Button>
        </div>
      )}
    </div>
  );
}