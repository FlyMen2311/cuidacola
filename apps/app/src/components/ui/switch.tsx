import { Pressable, View } from 'react-native';

type Props = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

export function Switch({ label, value, onChange, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      disabled={disabled}
      onPress={() => onChange(!value)}
      className="h-12 justify-center"
    >
      <View
        className={`h-8 w-14 justify-center rounded-full p-1 ${value ? 'bg-forest' : 'bg-line'}`}
      >
        <View className={`h-6 w-6 rounded-full bg-surface ${value ? 'self-end' : 'self-start'}`} />
      </View>
    </Pressable>
  );
}
