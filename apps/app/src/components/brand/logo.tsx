import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useThemeColor } from '../../hooks/use-theme-color';
import { Text } from '../ui/text';
import { TAIL_PATH, TIP_PATH } from './mark';

/** Logo for use on dark (forest) backgrounds. */
export function Logo({ size = 28 }: { size?: number }) {
  const sun = useThemeColor('sun');
  const coral = useThemeColor('coral');

  return (
    <View accessible aria-label="Cuidacola" role="img" className="flex-row items-center gap-2">
      <Svg width={size} height={size} viewBox="14 14 72 72" aria-hidden>
        <Path d={TAIL_PATH} fill={sun} />
        <Path d={TIP_PATH} fill={coral} />
      </Svg>
      <Text className="font-heading text-lg text-sun-light">Cuidacola</Text>
    </View>
  );
}
