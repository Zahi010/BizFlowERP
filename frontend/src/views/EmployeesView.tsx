import React, { useState, useEffect } from 'react';
import {
  UserCog,
  Plus,
  Search,
  Shield,
  Briefcase,
  CheckSquare,
  Square,
  Mail,
  Phone,
  Building,
  Calendar,
  Lock,
  UserCheck,
  Trash2,
  Ban,
  CheckCircle2,
} from 'lucide-react';
import { employeesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Employee, Task } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { CardSkeleton } from '../components/common/TableSkeleton';

export const EmployeesView: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role?.name === 'Administrator';
  const canManageEmployees = ['Administrator', 'Manager'].includes(user?.role?.name || '');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  // Form states
  const [employeeForm, setEmployeeForm] = useState({
    employee_code: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    department: 'Corporate Compliance',
    designation: 'Compliance Associate',
    status: 'Active',
  });

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    status: 'Pending',
    due_date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16),
    assigned_to_id: 1,
  });

  const DEPARTMENTS = [
    'Executive Management',
    'Operations',
    'Legal & Corporate Structuring',
    'Corporate Compliance',
    'Finance & Taxation',
    'Licensing & Liaisoning',
  ];

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [empRes, roleRes, taskRes] = await Promise.all([
        employeesApi.getEmployees(),
        employeesApi.getRoles(),
        employeesApi.getTasks(),
      ]);
      setEmployees(empRes.data);
      setRoles(roleRes.data);
      setTasks(taskRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await employeesApi.createEmployee(employeeForm);
      setIsEmployeeModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error creating employee');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await employeesApi.createTask(taskForm);
      setIsTaskModalOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleTask = async (id: number) => {
    try {
      await employeesApi.toggleTaskStatus(id);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const matchDept = departmentFilter === 'All' || emp.department === departmentFilter;
    const matchSearch =
      search === '' ||
      emp.full_name.toLowerCase().includes(search.toLowerCase()) ||
      emp.employee_code.toLowerCase().includes(search.toLowerCase()) ||
      emp.email.toLowerCase().includes(search.toLowerCase()) ||
      emp.designation.toLowerCase().includes(search.toLowerCase());
    return matchDept && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Employee & Role Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Role-Based Access Control (RBAC), case allocations, team departments & operational task tracking.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsTaskModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
          >
            <CheckSquare className="w-4 h-4" />
            <span>Create Task</span>
          </button>
          {canManageEmployees && (
          <button
            onClick={() => {
              setEmployeeForm({
                employee_code: `EMP-${employees.length + 1}`,
                first_name: '',
                last_name: '',
                email: '',
                phone: '',
                department: 'Corporate Compliance',
                designation: 'Associate Consultant',
                status: 'Active',
              });
              setIsEmployeeModalOpen(true);
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Employee</span>
          </button>
          )}
        </div>
      </div>

      {/* Role Permissions Matrix Banner */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-blue-600" /> Enterprise Role Hierarchy & Permissions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {roles.map((r) => (
            <div key={r.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 text-xs">
              <div className="font-bold text-slate-900 flex items-center justify-between">
                <span>{r.name}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">{r.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search employees by name, code, designation..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-blue-500"
          />
        </div>

        <div className="flex items-center space-x-1 text-xs">
          <span className="text-slate-400">Department:</span>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-hidden"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Employees Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full">
            <CardSkeleton count={6} />
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="col-span-full py-12 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200">
            No employees matching criteria.
          </div>
        ) : (
          filteredEmployees.map((emp) => (
          <div
            key={emp.id}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3 hover:border-blue-400 transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                  {emp.first_name[0]}
                  {emp.last_name[0]}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{emp.full_name}</h3>
                  <div className="text-[11px] text-slate-500 font-medium">{emp.designation}</div>
                </div>
              </div>
              <Badge status={emp.status} size="sm" />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Employee ID:</span>
                <span className="font-mono font-bold text-blue-600">{emp.employee_code}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Department:</span>
                <span className="font-medium text-slate-800">{emp.department}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Access Role:</span>
                <span className="font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-[10px] border border-blue-200">
                  {emp.role}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Active Cases:</span>
                <span className="font-bold text-slate-900">
                  {emp.active_applications_count || 0} applications
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1 truncate">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {emp.email}
              </span>
              <span>{emp.phone}</span>
            </div>

            {isAdmin && emp.user_id !== user?.id && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  onClick={async () => {
                    const action = emp.status === 'Frozen' ? 'unfreeze' : 'freeze';
                    if (!confirm(`Are you sure you want to ${action} ${emp.full_name}?`)) return;
                    try {
                      await employeesApi.toggleFreeze(emp.id);
                      loadData();
                    } catch (err: any) {
                      alert(err.response?.data?.detail || `Failed to ${action} staff member`);
                    }
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors inline-flex items-center gap-1 ${
                    emp.status === 'Frozen'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-600 hover:text-white'
                      : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-600 hover:text-white'
                  }`}
                >
                  {emp.status === 'Frozen' ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" /> Unfreeze
                    </>
                  ) : (
                    <>
                      <Ban className="w-3 h-3" /> Freeze
                    </>
                  )}
                </button>
                <button
                  onClick={async () => {
                    if (!confirm(`Permanently delete ${emp.full_name} and their login account?`)) return;
                    try {
                      await employeesApi.deleteEmployee(emp.id);
                      loadData();
                    } catch (err: any) {
                      alert(err.response?.data?.detail || 'Failed to delete staff member');
                    }
                  }}
                  className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </div>
            )}
          </div>
        )))}
      </div>

      {/* Tasks Table */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-blue-600" /> Operational Action Items & Tasks
            </h3>
            <p className="text-xs text-slate-500">
              Real-time work orders tracked across the corporate consulting team
            </p>
          </div>
          <button
            onClick={() => setIsTaskModalOpen(true)}
            className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
          >
            + New Task
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Task Details</th>
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3">Assigned Associate</th>
                <th className="py-2.5 px-3 text-right">Target Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3">
                    <button
                      onClick={() => handleToggleTask(t.id)}
                      className="text-slate-400 hover:text-blue-600"
                    >
                      {t.status === 'Completed' ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </td>
                  <td className="py-2.5 px-3">
                    <div
                      className={`font-semibold ${
                        t.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {t.title}
                    </div>
                    <div className="text-[11px] text-slate-500">{t.description}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <Badge status={t.priority} size="sm" />
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">
                    {t.assigned_to_name || 'Unassigned'}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-600 font-medium">
                    {t.due_date ? new Date(t.due_date).toLocaleDateString('en-IN') : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================= MODAL: ADD EMPLOYEE ======================= */}
      <Modal
        isOpen={isEmployeeModalOpen}
        onClose={() => setIsEmployeeModalOpen(false)}
        title="Add Staff Member"
        subtitle="Create an employee profile and assign operational department"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateEmployee} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">First Name *</label>
              <input
                type="text"
                required
                value={employeeForm.first_name}
                onChange={(e) => setEmployeeForm({ ...employeeForm, first_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Last Name *</label>
              <input
                type="text"
                required
                value={employeeForm.last_name}
                onChange={(e) => setEmployeeForm({ ...employeeForm, last_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={employeeForm.email}
                onChange={(e) => setEmployeeForm({ ...employeeForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={employeeForm.phone}
                onChange={(e) => setEmployeeForm({ ...employeeForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={employeeForm.department}
                onChange={(e) => setEmployeeForm({ ...employeeForm, department: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Designation</label>
              <input
                type="text"
                required
                value={employeeForm.designation}
                onChange={(e) => setEmployeeForm({ ...employeeForm, designation: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">System Role *</label>
              <select
                value={(employeeForm as any).role_id || ''}
                onChange={(e) => setEmployeeForm({ ...employeeForm, role_id: Number(e.target.value) } as any)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                <option value="">Default (Consultant)</option>
                {roles
                  .filter((r) => r.name !== 'Client')
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Login Password *</label>
              <input
                type="text"
                required
                value={(employeeForm as any).password ?? 'admin123'}
                onChange={(e) => setEmployeeForm({ ...employeeForm, password: e.target.value } as any)}
                placeholder="Initial login password"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEmployeeModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Add Staff
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: CREATE TASK ======================= */}
      <Modal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        title="Create Team Task"
        subtitle="Assign statutory work order to an associate"
        maxWidth="md"
      >
        <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Task Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Verify DIN KYC OTP and collect passport copy"
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assign Associate</label>
              <select
                value={taskForm.assigned_to_id}
                onChange={(e) =>
                  setTaskForm({ ...taskForm, assigned_to_id: parseInt(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Due Date *</label>
            <input
              type="datetime-local"
              required
              value={taskForm.due_date}
              onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Details</label>
            <textarea
              rows={2}
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              placeholder="Filing instructions, forms needed..."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsTaskModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Assign Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
