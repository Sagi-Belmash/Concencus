import { Link } from 'expo-router';
import { View } from 'react-native';

type Props = { current: 'queue' | 'log' };

/** Switch between the report queue and the audit log. */
export function AdminNav({ current }: Props) {
  const tab = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold ${active ? 'bg-primary text-onPrimary' : 'border border-border text-fg'}`;
  return (
    <View className="flex-row gap-2">
      <Link href="/admin" className={tab(current === 'queue')}>
        Reports
      </Link>
      <Link href="/admin/actions" className={tab(current === 'log')}>
        Audit log
      </Link>
    </View>
  );
}
