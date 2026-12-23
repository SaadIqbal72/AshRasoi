import { TopBar } from '../../../(waiter-and-cashier)/_components/TopBar';
import { staffContext } from '../../../(waiter-and-cashier)/_lib/data';
import { StatusStrip, WorkflowButtons, WorkflowScreen } from '../../_components/Workflow';
import { NoAccess, SampleNote } from '../../_components/Gate';
import { canEdit, canSee, getWorkflow } from '../../_lib/data';

export const metadata = { title: 'Workflow' };

export default async function Workflow() {
  const ctx = await staffContext('/dashboard/ai/workflow');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} />;
  const d = await getWorkflow(ctx.branch.branchId);
  const n8nUrl = process.env.N8N_EDITOR_URL || null;
  const edit = canEdit(ctx.branch.role);
  return (
    <>
      <TopBar title="Workflow" sub="How Bell works in n8n" who={ctx.who} newOrder={false}>
        <WorkflowButtons n8nUrl={n8nUrl} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <StatusStrip data={d} canEdit={edit} connected={!!process.env.N8N_BELL_WEBHOOK_URL || !!d.sample} />
        <WorkflowScreen data={d} canEdit={edit} n8nUrl={n8nUrl} />
      </div>
    </>
  );
}
