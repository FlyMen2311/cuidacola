import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { useThemeColor } from '../../hooks/use-theme-color';

// Original illustrations. The coat colours are part of the drawing, not of the UI theme.
const FUR = { dog: '#c98a52', cat: '#9aa4ad' };
const EAR = '#7a4e2d';
const MUZZLE = '#fbf0e3';
const BLUSH = '#ffb3a0';

type Props = { kind: 'dog' | 'cat'; size: number };

export function Pet({ kind, size }: Props) {
  const ink = useThemeColor('ink');
  const fur = FUR[kind];

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {kind === 'dog' ? (
        <>
          <Ellipse cx="22" cy="44" rx="11" ry="24" fill={EAR} transform="rotate(18 22 44)" />
          <Ellipse cx="78" cy="44" rx="11" ry="24" fill={EAR} transform="rotate(-18 78 44)" />
        </>
      ) : (
        <>
          <Path d="M20 46 24 14 46 30z" fill={fur} />
          <Path d="M80 46 76 14 54 30z" fill={fur} />
          <Path d="M27 34 28 23 37 30z" fill={BLUSH} />
          <Path d="M73 34 72 23 63 30z" fill={BLUSH} />
        </>
      )}
      <Circle cx="50" cy="55" r="30" fill={fur} />
      <Ellipse cx="50" cy="68" rx="17" ry="13" fill={MUZZLE} />
      <Circle cx="39" cy="50" r="4" fill={ink} />
      <Circle cx="61" cy="50" r="4" fill={ink} />
      <Circle cx="40.4" cy="48.6" r="1.3" fill="#ffffff" />
      <Circle cx="62.4" cy="48.6" r="1.3" fill="#ffffff" />
      <Path d="M44 61q6-4 12 0-2 6-6 6t-6-6z" fill={ink} />
      <Path
        d="M50 67v5m-7 0q4 4 7 0 3 4 7 0"
        fill="none"
        stroke={ink}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {kind === 'cat' ? (
        <Path
          d="M30 64 12 60M30 69 13 72M70 64 88 60M70 69 87 72"
          stroke={ink}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.45"
        />
      ) : null}
    </Svg>
  );
}
