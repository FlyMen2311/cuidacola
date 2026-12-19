import { TextInput, type TextInputProps } from 'react-native';

const heights = { line: 'min-h-13', short: 'min-h-24', tall: 'min-h-28' };

/**
 * A text box that is not part of a react-hook-form form (a review, a report, a reason): the same
 * look as `TextField`, including the green border while it has the focus.
 */
export function Field({ box = 'line', ...input }: TextInputProps & { box?: keyof typeof heights }) {
  return (
    <TextInput
      {...input}
      textAlignVertical={input.multiline ? 'top' : undefined}
      className={`${heights[box]} rounded-field border border-line bg-surface px-4 py-3 font-body text-base text-ink focus:border-forest`}
    />
  );
}
