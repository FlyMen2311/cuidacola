import { Pressable, View } from 'react-native';

import { SpaceKey } from './space-key';

type Props = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

export function Switch({ label, value, onChange, disabled = false }: Props) {
  const flip = () => onChange(!value);
  return (
    <SpaceKey onSpace={disabled ? undefined : flip}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: value, disabled }}
        aria-checked={value}
        disabled={disabled}
        onPress={flip}
        className="h-12 justify-center"
      >
        <View
          className={`h-8 w-14 justify-center rounded-full p-1 ${value ? 'bg-forest' : 'bg-line'}`}
        >
          <View
            className={`h-6 w-6 rounded-full bg-surface ${value ? 'self-end' : 'self-start'}`}
          />
        </View>
      </Pressable>
    </SpaceKey>
  );
}
