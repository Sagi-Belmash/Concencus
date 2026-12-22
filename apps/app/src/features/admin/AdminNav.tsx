import { useRouter } from 'expo-router';
import { UnderlineTabs, type TabItem } from '../../ui/Tabs';

type Props = { current: 'queue' | 'log' };

const TABS: TabItem<Props['current']>[] = [
  { key: 'queue', label: 'Reports' },
  { key: 'log', label: 'Audit log' },
];
const HREF = { queue: '/admin', log: '/admin/actions' } as const;

/** Switch between the report queue and the audit log. */
export function AdminNav({ current }: Props) {
  const router = useRouter();
  return <UnderlineTabs tabs={TABS} value={current} onChange={(key) => router.push(HREF[key])} label="Moderation sections" className="mt-4" />;
}
