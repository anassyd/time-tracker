import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { CalendarDays, Check, Mail, Pencil, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { createEmployeeSchema, updateEmployeeSchema } from '@time-tracker/shared';
import type { Employee, Leave } from '@time-tracker/shared';
import { useI18n } from '../../i18n/I18nProvider';
import { useAuth } from '../../auth/AuthProvider';
import { useAccounts, useDeleteEmployee, useInviteEmployee, useUpdateEmployee } from '../../features/employees/api';
import { useLeaves } from '../../features/leaves/api';
import { todayDate } from '../../lib/time';
import { LEAVE_TONE, LeavesModal, leaveTypeKey } from './LeavesModal';
import { apiFieldErrors } from '../../lib/api/fieldErrors';
import type { FieldErrors } from '../../lib/api/fieldErrors';
import { decodeToken } from '../../lib/jwt';
import { PageHeader } from '../../components/layout/AppLayout';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Input';
import { Input } from '@/components/shadcn/input';
import { PersonAvatar } from '../../components/ui/PersonAvatar';
import { Modal } from '../../components/ui/Modal';
import { Table, Td, Th, Tr } from '../../components/ui/Table';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';

const FIELDS = ['name', 'email', 'weeklyTargetHours'] as const;
type Field = (typeof FIELDS)[number];
const FORM_ID = 'invite-employee-form';

function InviteEmployeeModal({ onClose }: { onClose: () => void }): React.JSX.Element {
  const { t, errorMessage } = useI18n();
  const invite = useInviteEmployee();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [hours, setHours] = useState('40');
  const [errors, setErrors] = useState<FieldErrors<Field>>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const parsed = createEmployeeSchema.safeParse({ name, email, weeklyTargetHours: Number(hours) });
    if (!parsed.success) {
      const next: FieldErrors<Field> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'name') next.name = t('employees.error.name');
        if (field === 'email') next.email = t('employees.error.email');
        if (field === 'weeklyTargetHours') next.weeklyTargetHours = t('employees.error.hours');
      }
      setErrors(next);
      return;
    }
    setErrors({});
    try {
      const employee = await invite.mutateAsync(parsed.data);
      toast.success(t('employees.invited', { email: employee.email }));
      onClose();
    } catch (error: unknown) {
      setErrors(apiFieldErrors(error, FIELDS));
      toast.error(errorMessage(error));
    }
  };

  return (
    <Modal
      isOpen
      title={t('employees.add')}
      subtitle={t('employees.addSubtitle')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={invite.isPending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={FORM_ID} isLoading={invite.isPending} icon={<Mail className="size-4" aria-hidden="true" />}>
            {t('employees.sendInvite')}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <InputField
          label={t('employees.col.name')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
          autoComplete="off"
          maxLength={120}
          required
        />
        <InputField
          label={t('employees.col.email')}
          type="email"
          dir="ltr"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          autoComplete="off"
          maxLength={254}
          required
        />
        <InputField
          label={t('employees.col.weeklyTarget')}
          type="number"
          min={0}
          max={168}
          step={0.5}
          value={hours}
          onChange={(event) => setHours(event.target.value)}
          error={errors.weeklyTargetHours}
        />
        <p className="rounded-lg border border-blue-200/70 bg-blue-50/80 p-3 text-xs text-blue-800 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-100">
          {t('employees.inviteHint')}
        </p>
      </form>
    </Modal>
  );
}

const EDIT_FORM_ID = 'edit-employee-form';
const EDIT_FIELDS = ['name', 'weeklyTargetHours'] as const;
type EditField = (typeof EDIT_FIELDS)[number];

function EditEmployeeModal({ employee, onClose }: { employee: Employee; onClose: () => void }): React.JSX.Element {
  const { t, errorMessage } = useI18n();
  const update = useUpdateEmployee();
  const [name, setName] = useState(employee.name);
  const [hours, setHours] = useState(String(employee.weeklyTargetHours));
  const [errors, setErrors] = useState<FieldErrors<EditField>>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const parsed = updateEmployeeSchema.safeParse({ name, weeklyTargetHours: hours === '' ? Number.NaN : Number(hours) });
    if (!parsed.success) {
      const next: FieldErrors<EditField> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'name') next.name = t('employees.error.name');
        if (field === 'weeklyTargetHours') next.weeklyTargetHours = t('employees.error.hours');
      }
      setErrors(next);
      return;
    }
    setErrors({});
    try {
      const updated = await update.mutateAsync({ id: employee.id, input: parsed.data });
      toast.success(t('employees.updated', { name: updated.name }));
      onClose();
    } catch (error: unknown) {
      setErrors(apiFieldErrors(error, EDIT_FIELDS));
      toast.error(errorMessage(error));
    }
  };

  return (
    <Modal
      isOpen
      title={t('employees.editTitle', { name: employee.name })}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={update.isPending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={EDIT_FORM_ID} isLoading={update.isPending} icon={<Check className="size-4" aria-hidden="true" />}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id={EDIT_FORM_ID} className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <InputField
          label={t('employees.col.name')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
          autoComplete="off"
          maxLength={120}
          required
        />
        <InputField
          label={t('employees.col.email')}
          type="email"
          dir="ltr"
          value={employee.email}
          readOnly
          disabled
          hint={t('employees.emailReadOnly')}
        />
        <InputField
          label={t('employees.col.weeklyTarget')}
          type="number"
          min={0}
          max={168}
          step={0.5}
          value={hours}
          onChange={(event) => setHours(event.target.value)}
          error={errors.weeklyTargetHours}
        />
      </form>
    </Modal>
  );
}

function DeleteEmployeeModal({ employee, onClose }: { employee: Employee; onClose: () => void }): React.JSX.Element {
  const { t, errorMessage } = useI18n();
  const remove = useDeleteEmployee();

  const handleDelete = async (): Promise<void> => {
    try {
      await remove.mutateAsync(employee.id);
      toast.success(t('employees.deleted', { name: employee.name }));
      onClose();
    } catch (error: unknown) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Modal
      isOpen
      title={t('employees.deleteTitle', { name: employee.name })}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={remove.isPending}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={() => void handleDelete()}
            isLoading={remove.isPending}
            icon={<Trash2 className="size-4" aria-hidden="true" />}
          >
            {t('employees.deleteConfirm')}
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-600 dark:text-slate-300">{t('employees.deleteWarning')}</p>
      <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white" dir="ltr">
        {employee.email}
      </p>
    </Modal>
  );
}

export function EmployeesPage(): React.JSX.Element {
  const { t, format } = useI18n();
  const { session } = useAuth();
  const accounts = useAccounts();
  const [search, setSearch] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [deleting, setDeleting] = useState<Employee | null>(null);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [leavesFor, setLeavesFor] = useState<Employee | null>(null);
  const today = todayDate();
  const todaysLeaves = useLeaves({ from: today, to: today });
  const leaveToday = useMemo(() => {
    const map = new Map<string, Leave>();
    for (const leave of todaysLeaves.data?.items ?? []) map.set(leave.userId, leave);
    return map;
  }, [todaysLeaves.data]);
  const currentUserId = session?.access_token ? decodeToken(session.access_token)?.sub : undefined;

  const filtered = useMemo(() => {
    const items = accounts.data?.items ?? [];
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter((e) => e.name.toLowerCase().includes(query) || e.email.toLowerCase().includes(query));
  }, [accounts.data, search]);

  const employeeCount = (accounts.data?.items ?? []).filter((e) => e.role === 'employee').length;

  return (
    <>
      <PageHeader
        title={t('employees.title')}
        subtitle={t('employees.subtitle')}
        actions={
          <Button onClick={() => setIsInviting(true)} icon={<UserPlus className="size-4" aria-hidden="true" />}>
            {t('employees.add')}
          </Button>
        }
      />

      <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('employees.search')}
            aria-label={t('employees.search')}
            className="ps-9"
          />
        </div>
        {accounts.data ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('employees.count', { count: format.number(employeeCount) })}
          </p>
        ) : null}
      </Card>

      <Card className="overflow-hidden">
        {accounts.isPending ? (
          <TableSkeleton columns={5} />
        ) : accounts.error ? (
          <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            message={search ? t('employees.noMatch') : t('employees.empty')}
            icon={<Users className="size-6" aria-hidden="true" />}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>{t('employees.col.name')}</Th>
                <Th>{t('employees.col.email')}</Th>
                <Th>{t('employees.col.role')}</Th>
                <Th>{t('employees.col.weeklyTarget')}</Th>
                <Th>{t('employees.col.joined')}</Th>
                <Th className="text-end">{t('common.actions')}</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((employee) => {
                const isSelf = employee.id === currentUserId;
                const canDelete = employee.role === 'employee' && !isSelf;
                const todayLeave = leaveToday.get(employee.id);
                return (
                  <Tr key={employee.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <PersonAvatar name={employee.name} className="size-9" />
                        <span className="font-medium text-slate-900 dark:text-white">
                          {employee.name}
                          {isSelf ? <span className="ms-2 text-xs text-slate-600 dark:text-slate-400">{t('employees.you')}</span> : null}
                        </span>
                        {todayLeave ? (
                          <Badge tone={LEAVE_TONE[todayLeave.type]} className="shrink-0">
                            {t('leaves.todayBadge', { type: t(leaveTypeKey(todayLeave.type)) })}
                          </Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td>
                      <a href={`mailto:${employee.email}`} dir="ltr" className="text-blue-700 hover:underline dark:text-blue-300">
                        {employee.email}
                      </a>
                    </Td>
                    <Td>
                      <Badge tone={employee.role === 'admin' ? 'brand' : 'neutral'}>
                        {employee.role === 'admin' ? t('employees.role.admin') : t('employees.role.employee')}
                      </Badge>
                    </Td>
                    <Td className="tabular-nums">
                      {t('employees.hoursPerWeek', { hours: format.number(employee.weeklyTargetHours) })}
                    </Td>
                    <Td>{format.dateTime(employee.createdAt)}</Td>
                    <Td className="text-end">
                      <div className="flex items-center justify-end gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditing(employee)}
                        aria-label={t('employees.edit')}
                        title={t('employees.edit')}
                        icon={<Pencil className="size-4" aria-hidden="true" />}
                      >
                        <span className="hidden 2xl:inline">{t('employees.edit')}</span>
                      </Button>
                      {employee.role === 'employee' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setLeavesFor(employee)}
                          aria-label={t('employees.leaves')}
                          title={t('employees.leaves')}
                          icon={<CalendarDays className="size-4" aria-hidden="true" />}
                        >
                          <span className="hidden 2xl:inline">{t('employees.leaves')}</span>
                        </Button>
                      ) : null}
                      {canDelete ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                          onClick={() => setDeleting(employee)}
                          aria-label={t('employees.delete')}
                          title={t('employees.delete')}
                          icon={<Trash2 className="size-4" aria-hidden="true" />}
                        >
                          <span className="hidden 2xl:inline">{t('employees.delete')}</span>
                        </Button>
                      ) : null}
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      {isInviting ? <InviteEmployeeModal onClose={() => setIsInviting(false)} /> : null}
      {deleting ? <DeleteEmployeeModal employee={deleting} onClose={() => setDeleting(null)} /> : null}
      {editing ? <EditEmployeeModal employee={editing} onClose={() => setEditing(null)} /> : null}
      {leavesFor ? <LeavesModal employee={leavesFor} onClose={() => setLeavesFor(null)} /> : null}
    </>
  );
}
