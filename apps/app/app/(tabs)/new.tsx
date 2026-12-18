import { ScrollView } from 'react-native';
import { CreateDebateForm } from '../../src/features/create/CreateDebateForm';

export default function NewDebateScreen() {
  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="w-full max-w-3xl self-center p-4 pb-16" keyboardShouldPersistTaps="handled">
      <CreateDebateForm />
    </ScrollView>
  );
}
